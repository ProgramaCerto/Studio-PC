import { useState, useEffect } from 'react';
import JSZip from 'jszip';
import { supabase } from './lib/supabase';
import { fetchUserProjectsFromSupabase, saveProjectToSupabase, deleteProjectFromSupabase, fetchAllPublicProjectsFromSupabase, fetchProjectByIdFromSupabase } from './lib/supabaseProjects';
import { Navbar } from './components/Navbar';
import { FileExplorer } from './components/FileExplorer';
import { CodeEditor } from './components/CodeEditor';
import { LiveStage } from './components/LiveStage';
import { AssetLibraryModal } from './components/AssetLibraryModal';
import { ExploreGallery } from './components/ExploreGallery';
import { MyProjectsView } from './components/MyProjectsView';
import { ShareModal } from './components/ShareModal';
import { LoginModal, UserProfile } from './components/LoginModal';
import { CreateProjectModal } from './components/CreateProjectModal';
import { ProjectInfoModal } from './components/ProjectInfoModal';
import { GitHubExportModal } from './components/GitHubExportModal';
import { CloneProjectModal } from './components/CloneProjectModal';
import { ProfileModal } from './components/ProfileModal';
import { PRESET_PROJECTS } from './data/presetProjects';
import { CodeFile, FileLanguage, Project, ProjectGitHubSync } from './types';
import { AlertTriangle } from 'lucide-react';
import { generate10DigitId, ensure10DigitId } from './lib/idGenerator';

const STORAGE_KEY = 'webcode_studio_projects_v2';
const USER_STORAGE_KEY = 'webcode_studio_user';
const ACTIVE_TAB_KEY = 'webcode_studio_active_tab';
const CURRENT_PROJECT_ID_KEY = 'webcode_studio_current_project_id';
const ACTIVE_FILE_ID_KEY = 'webcode_studio_active_file_id';

// Helper to parse Route from URL pathname or query
interface ParsedRoute {
  tab: 'editor' | 'explore' | 'my-projects';
  projectId: string | null;
  authModal: 'login' | 'register' | null;
  isGuestLinkInvalid?: boolean;
}

const parseCurrentRoute = (): ParsedRoute => {
  try {
    const rawPath = window.location.pathname.replace(/^\/+|\/+$/g, '').trim().toLowerCase();
    
    if (!rawPath) {
      return { tab: 'my-projects', projectId: null, authModal: null };
    }

    // Se a URL contiver projeto.convidado (ex: /10.projeto.convidado), é uma sessão temporária de convidado que não existe salva
    if (rawPath.includes('projeto.convidado')) {
      return { tab: 'my-projects', projectId: null, authModal: null, isGuestLinkInvalid: true };
    }

    if (rawPath === 'entrar' || rawPath === 'login') {
      return { tab: 'my-projects', projectId: null, authModal: 'login' };
    }
    if (rawPath === 'cadastrar' || rawPath === 'cadastro' || rawPath === 'register' || rawPath === 'registro') {
      return { tab: 'my-projects', projectId: null, authModal: 'register' };
    }
    if (rawPath === 'projetos' || rawPath === 'my-projects') {
      return { tab: 'my-projects', projectId: null, authModal: null };
    }
    if (rawPath === 'explorar' || rawPath === 'explore') {
      return { tab: 'explore', projectId: null, authModal: null };
    }
    if (rawPath === 'editor') {
      return { tab: 'editor', projectId: null, authModal: null };
    }

    const segments = rawPath.split('/');
    const first = segments[0];
    if (first && first !== 'index.html' && first !== 'api' && first !== 'assets' && first !== 'preview') {
      return { tab: 'editor', projectId: decodeURIComponent(first), authModal: null };
    }

    const urlParams = new URLSearchParams(window.location.search);
    const queryId = urlParams.get('id') || urlParams.get('p') || urlParams.get('proj');
    if (queryId) return { tab: 'editor', projectId: queryId, authModal: null };
  } catch (e) {}
  return { tab: 'my-projects', projectId: null, authModal: null };
};

// Helper to load initial saved projects (defaults to empty array if user has no projects saved)
const loadInitialProjects = (): Project[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed.map((p) => ({
          ...p,
          id: ensure10DigitId(p.id),
        }));
      }
    }
  } catch (e) {}
  return [];
};

export default function App() {
  const initialRoute = parseCurrentRoute();

  // Active Tab State
  const [activeTab, setActiveTab] = useState<'editor' | 'explore' | 'my-projects'>(initialRoute.tab);
  
  // User Profile & Authentication State
  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const stored = localStorage.getItem(USER_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed.isLoggedIn === 'boolean') {
          return parsed;
        }
      }
    } catch (e) {}
    return {
      name: 'Visitante',
      email: '',
      isLoggedIn: false,
    };
  });

  const isGuest = Boolean(
    user.isLoggedIn && (user.isGuest || user.id?.startsWith('guest') || user.role === 'Visitante' || user.id === 'guest')
  );
  const [invalidGuestNotice, setInvalidGuestNotice] = useState<boolean>(Boolean(initialRoute.isGuestLinkInvalid));

  const [authMode, setAuthMode] = useState<'login' | 'register'>(initialRoute.authModal || 'login');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(() => !user.isLoggedIn || Boolean(initialRoute.authModal));
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);


  // Guarantee login modal stays open if user is not authenticated
  useEffect(() => {
    if (!user.isLoggedIn) {
      setIsLoginModalOpen(true);
    }
  }, [user.isLoggedIn]);

  // Saved Projects State
  const [savedProjects, setSavedProjects] = useState<Project[]>(loadInitialProjects);
  const [publicDbProjects, setPublicDbProjects] = useState<Project[]>([]);

  // Sync public projects from Supabase when Explore tab is opened
  useEffect(() => {
    if (activeTab === 'explore') {
      fetchAllPublicProjectsFromSupabase().then((publics) => {
        setPublicDbProjects(publics);
      });
    }
  }, [activeTab]);

  // Combine user saved projects and public projects from Supabase
  const exploreProjectsList = [
    ...savedProjects,
    ...publicDbProjects.filter((p) => !savedProjects.some((sp) => sp.id === p.id)),
  ];

  // Current Active Project - prioritized strictly by URL ID first
  const [currentProject, setCurrentProject] = useState<Project>(() => {
    const projects = loadInitialProjects();
    const urlId = initialRoute.projectId;
    if (urlId) {
      const foundInStored = projects.find((p) => p.id === urlId);
      if (foundInStored) return foundInStored;
      const foundInPresets = PRESET_PROJECTS.find((p) => p.id === urlId);
      if (foundInPresets) return foundInPresets;
    }
    return projects[0] || PRESET_PROJECTS[0];
  });

  // Sync User Projects from Supabase on Login/Session Restore
  useEffect(() => {
    if (user.isLoggedIn && user.id && !isGuest) {
      fetchUserProjectsFromSupabase(user.id).then((projects) => {
        setSavedProjects(projects);
        const urlId = initialRoute.projectId;
        if (urlId) {
          const matching = projects.find((p) => p.id === urlId);
          if (matching) {
            setCurrentProject(matching);
            if (matching.files[0]) setActiveFileId(matching.files[0].id);
          }
        }
      });
    } else if (!user.isLoggedIn) {
      setSavedProjects([]);
    }
  }, [user.id, user.isLoggedIn, isGuest]);

  // If initial URL has a project ID not present locally, fetch from Supabase
  useEffect(() => {
    const urlId = initialRoute.projectId;
    if (urlId && currentProject.id !== urlId) {
      fetchProjectByIdFromSupabase(urlId).then((remoteProj) => {
        if (remoteProj) {
          setCurrentProject(remoteProj);
          setSavedProjects((prev) => [remoteProj, ...prev.filter((p) => p.id !== remoteProj.id)]);
          setActiveTab('editor');
          if (remoteProj.files[0]) setActiveFileId(remoteProj.files[0].id);
        }
      });
    }
  }, []);


  // Handle browser Back / Forward (popstate)
  useEffect(() => {
    const handlePopState = async () => {
      const route = parseCurrentRoute();
      if (route.isGuestLinkInvalid) {
        setInvalidGuestNotice(true);
        setActiveTab('my-projects');
      }

      if (route.authModal) {
        setAuthMode(route.authModal);
        setIsLoginModalOpen(true);
      } else if (user.isLoggedIn) {
        setIsLoginModalOpen(false);
      }

      setActiveTab(route.tab);

      if (route.projectId) {
        const existing =
          savedProjects.find((p) => p.id === route.projectId) ||
          loadInitialProjects().find((p) => p.id === route.projectId) ||
          PRESET_PROJECTS.find((p) => p.id === route.projectId);

        if (existing) {
          setCurrentProject(existing);
          if (existing.files[0]) setActiveFileId(existing.files[0].id);
          setActiveTab('editor');
        } else {
          const fetched = await fetchProjectByIdFromSupabase(route.projectId);
          if (fetched) {
            setCurrentProject(fetched);
            setSavedProjects((prev) => [fetched, ...prev.filter((p) => p.id !== fetched.id)]);
            if (fetched.files[0]) setActiveFileId(fetched.files[0].id);
            setActiveTab('editor');
          }
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [savedProjects, user.isLoggedIn]);

  // Keep Browser URL in Sync with Current View State:
  // - If in 'editor': URL shows /10.projeto.convidado for guests, or /<projectId> for logged-in users
  // - If on 'explore': URL shows /explorar
  // - If on 'my-projects': URL shows /projetos
  // - If direct auth route is requested (/entrar ou /cadastrar)
  useEffect(() => {
    try {
      let targetPath = '/projetos';

      if (activeTab === 'editor' && currentProject && currentProject.id) {
        targetPath = isGuest ? '/10.projeto.convidado' : `/${encodeURIComponent(currentProject.id)}`;
      } else if (activeTab === 'explore') {
        targetPath = '/explorar';
      } else if (activeTab === 'my-projects') {
        targetPath = '/projetos';
      } else if (isLoginModalOpen) {
        targetPath = authMode === 'register' ? '/cadastrar' : '/entrar';
      }

      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    } catch (e) {}
  }, [isLoginModalOpen, authMode, activeTab, currentProject?.id, isGuest]);


  // Active File within current project
  const [activeFileId, setActiveFileId] = useState<string>(() => {
    try {
      const savedFileId = localStorage.getItem(ACTIVE_FILE_ID_KEY);
      const projects = loadInitialProjects();
      const savedProjId = localStorage.getItem(CURRENT_PROJECT_ID_KEY);
      const proj = (savedProjId && projects.find((p) => p.id === savedProjId)) || projects[0] || PRESET_PROJECTS[0];
      if (savedFileId && proj.files.some((f) => f.id === savedFileId)) {
        return savedFileId;
      }
      return proj.files[0]?.id || 'f1';
    } catch (e) {
      return 'f1';
    }
  });

  // Stage Running State & Execution Screen Overlay State
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isExecutionModalOpen, setIsExecutionModalOpen] = useState<boolean>(false);

  // Saved feedback flag
  const [isSavedRecently, setIsSavedRecently] = useState<boolean>(false);

  // Modals & Drawers
  const [isAssetLibraryOpen, setIsAssetLibraryOpen] = useState<boolean>(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [isGitHubModalOpen, setIsGitHubModalOpen] = useState<boolean>(false);
  const [gitHubTargetProject, setGitHubTargetProject] = useState<Project | null>(null);
  const [isMobileFileExplorerOpen, setIsMobileFileExplorerOpen] = useState<boolean>(false);
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState<boolean>(false);
  const [isProjectInfoModalOpen, setIsProjectInfoModalOpen] = useState<boolean>(false);
  const [selectedInfoProject, setSelectedInfoProject] = useState<Project | null>(null);
  const [isCloneModalOpen, setIsCloneModalOpen] = useState<boolean>(false);
  const [projectToClone, setProjectToClone] = useState<Project | null>(null);

  // Open GitHub Export & Sync Modal
  const handleOpenGitHubExport = (targetProject?: Project) => {
    const proj = targetProject || currentProject;
    setGitHubTargetProject(proj);
    setIsGitHubModalOpen(true);
  };

  // Update Project with linked GitHub repository data
  const handleUpdateProjectGitHub = (projectId: string, githubData: ProjectGitHubSync | undefined) => {
    setSavedProjects((prev) =>
      prev.map((p) => {
        if (p.id === projectId) {
          return { ...p, githubRepo: githubData, updatedAt: new Date().toLocaleDateString('pt-BR') };
        }
        return p;
      })
    );
    if (currentProject.id === projectId) {
      setCurrentProject((prev) => ({
        ...prev,
        githubRepo: githubData,
        updatedAt: new Date().toLocaleDateString('pt-BR'),
      }));
    }
    if (gitHubTargetProject?.id === projectId) {
      setGitHubTargetProject((prev) =>
        prev ? { ...prev, githubRepo: githubData, updatedAt: new Date().toLocaleDateString('pt-BR') } : null
      );
    }
    // Sync with Supabase if logged in
    if (user.isLoggedIn && user.id && !isGuest) {
      const target = savedProjects.find((p) => p.id === projectId) || currentProject;
      saveProjectToSupabase(user.id, { ...target, githubRepo: githubData });
    }
  };

  // Persist Active Tab to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_TAB_KEY, activeTab);
    } catch (e) {}
  }, [activeTab]);

  // Persist Current Project ID and auto-sync changes to savedProjects
  useEffect(() => {
    try {
      localStorage.setItem(CURRENT_PROJECT_ID_KEY, currentProject.id);
      setSavedProjects((prev) => {
        const idx = prev.findIndex((p) => p.id === currentProject.id);
        if (idx !== -1) {
          if (JSON.stringify(prev[idx]) !== JSON.stringify(currentProject)) {
            const updated = [...prev];
            updated[idx] = currentProject;
            return updated;
          }
          return prev;
        } else {
          return [currentProject, ...prev];
        }
      });
    } catch (e) {}
  }, [currentProject]);

  // Persist Active File ID to LocalStorage
  useEffect(() => {
    try {
      if (activeFileId) {
        localStorage.setItem(ACTIVE_FILE_ID_KEY, activeFileId);
      }
    } catch (e) {}
  }, [activeFileId]);

  // Persist Saved Projects to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedProjects));
    } catch (e) {}
  }, [savedProjects]);

  // Handle Title Change
  const handleTitleChange = (newTitle: string) => {
    setCurrentProject((prev) => ({ ...prev, title: newTitle, updatedAt: new Date().toLocaleDateString('pt-BR') }));
  };

  // Handle File Content Change
  const handleCodeChange = (fileId: string, newContent: string) => {
    setCurrentProject((prev) => ({
      ...prev,
      files: prev.files.map((f) => (f.id === fileId ? { ...f, content: newContent } : f)),
      updatedAt: new Date().toLocaleDateString('pt-BR'),
    }));
  };

  // Run Project: opens external Netlify site in a new tab with project ID & opens execution screen
  const handleRunProject = (targetProject?: Project) => {
    const proj = targetProject || currentProject;
    if (proj && proj.id) {
      if (proj.id !== currentProject.id) {
        setCurrentProject(proj);
        if (proj.files.length > 0) {
          setActiveFileId(proj.files[0].id);
        }
      }

      const encodedId = encodeURIComponent(proj.id);
      const executeUrl = `https://executar-projeto-pc.netlify.app/?id=${encodedId}`;
      try {
        window.open(executeUrl, '_blank');
      } catch (e) {
        console.error('Erro ao abrir janela de execução:', e);
      }
    }

    setIsRunning(true);
    setIsExecutionModalOpen(true);
  };

  // Stop Project: stops execution & resets
  const handleStopProject = () => {
    setIsRunning(false);
  };

  // Create New File in Active Project
  const handleCreateFile = (name: string, language: FileLanguage) => {
    const ext = name.includes('.') ? name.split('.').pop()?.toLowerCase() || '' : String(language);
    
    let initialContent = `// ${name}\n`;
    switch (ext) {
      case 'html': case 'htm':
        initialContent = `<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="UTF-8">\n  <title>${name}</title>\n</head>\n<body>\n\n</body>\n</html>`;
        break;
      case 'css':
        initialContent = `/* ${name} */\n`;
        break;
      case 'js': case 'jsx': case 'javascript':
        initialContent = `// ${name}\nconsole.log("Olá do JavaScript!");\n`;
        break;
      case 'ts': case 'tsx': case 'typescript':
        initialContent = `// ${name}\nconst mensagem: string = "Olá do TypeScript!";\nconsole.log(mensagem);\n`;
        break;
      case 'py': case 'python':
        initialContent = `# ${name}\nprint("Olá do Python!")\n`;
        break;
      case 'json':
        initialContent = `{\n  "nome": "${name.replace(/\.[^/.]+$/, '')}"\n}`;
        break;
      case 'php':
        initialContent = `<?php\n// ${name}\necho "Olá do PHP!";\n?>`;
        break;
      case 'sql':
        initialContent = `-- ${name}\nSELECT * FROM usuario;\n`;
        break;
      case 'cpp': case 'c': case 'h': case 'hpp':
        initialContent = `// ${name}\n#include <iostream>\n\nint main() {\n    std::cout << "Olá do C++!" << std::endl;\n    return 0;\n}\n`;
        break;
      case 'java':
        initialContent = `// ${name}\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Olá do Java!");\n    }\n}\n`;
        break;
      case 'cs': case 'csharp':
        initialContent = `// ${name}\nusing System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Olá do C#!");\n    }\n}\n`;
        break;
      case 'go':
        initialContent = `// ${name}\npackage main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Olá do Go!")\n}\n`;
        break;
      case 'rs': case 'rust':
        initialContent = `// ${name}\nfn main() {\n    println!("Olá do Rust!");\n}\n`;
        break;
      case 'rb': case 'ruby':
        initialContent = `# ${name}\nputs "Olá do Ruby!"\n`;
        break;
      case 'sh': case 'bash': case 'shell':
        initialContent = `#!/bin/bash\n# ${name}\necho "Olá do Shell!"\n`;
        break;
      case 'md': case 'markdown':
        initialContent = `# ${name}\n\nDocumento em Markdown.\n`;
        break;
      case 'yml': case 'yaml':
        initialContent = `# ${name}\nversao: '1.0'\n`;
        break;
      case 'xml': case 'svg':
        initialContent = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- ${name} -->\n`;
        break;
      default:
        initialContent = `// ${name}\n`;
        break;
    }

    const newFile: CodeFile = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      language,
      content: initialContent,
    };

    setCurrentProject((prev) => ({
      ...prev,
      files: [...prev.files, newFile],
    }));
    setActiveFileId(newFile.id);
  };

  // Delete File
  const handleDeleteFile = (fileId: string) => {
    setCurrentProject((prev) => {
      const updatedFiles = prev.files.filter((f) => f.id !== fileId);
      if (activeFileId === fileId && updatedFiles.length > 0) {
        setActiveFileId(updatedFiles[0].id);
      }
      return { ...prev, files: updatedFiles };
    });
  };

  // Rename File
  const handleRenameFile = (fileId: string, newName: string) => {
    setCurrentProject((prev) => ({
      ...prev,
      files: prev.files.map((f) => (f.id === fileId ? { ...f, name: newName } : f)),
    }));
  };

  // Insert Code Snippet from Asset Library
  const handleInsertCodeSnippet = (targetFileName: string, snippetCode: string) => {
    setCurrentProject((prev) => {
      const fileIndex = prev.files.findIndex((f) => f.name === targetFileName);
      if (fileIndex !== -1) {
        const updatedFiles = [...prev.files];
        updatedFiles[fileIndex] = {
          ...updatedFiles[fileIndex],
          content: updatedFiles[fileIndex].content + '\n\n' + snippetCode,
        };
        return { ...prev, files: updatedFiles };
      } else {
        const activeIdx = prev.files.findIndex((f) => f.id === activeFileId);
        if (activeIdx !== -1) {
          const updatedFiles = [...prev.files];
          updatedFiles[activeIdx] = {
            ...updatedFiles[activeIdx],
            content: updatedFiles[activeIdx].content + '\n\n' + snippetCode,
          };
          return { ...prev, files: updatedFiles };
        }
      }
      return prev;
    });
  };

  // Save Project to Saved Projects list & Supabase
  const handleSaveProject = async () => {
    setSavedProjects((prev) => {
      const idx = prev.findIndex((p) => p.id === currentProject.id);
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = currentProject;
        return updated;
      } else {
        return [currentProject, ...prev];
      }
    });

    if (user.isLoggedIn && user.id && !isGuest) {
      const dbId = await saveProjectToSupabase(user.id, currentProject);
      if (dbId && dbId !== currentProject.id) {
        setCurrentProject((prev) => ({ ...prev, id: dbId }));
      }
    }

    setIsSavedRecently(true);
    setTimeout(() => setIsSavedRecently(false), 2000);
  };

  // Trigger Clone Project Modal
  const handleStartCloneProject = (project: Project) => {
    setProjectToClone(project);
    setIsCloneModalOpen(true);
  };

  // Confirm Clone Project with custom Title & Description from Modal
  const handleConfirmCloneProject = async (originalProject: Project, newTitle: string, newDescription: string) => {
    const newId = generate10DigitId();
    const cloned: Project = {
      ...originalProject,
      id: newId,
      title: newTitle || `${originalProject.title} (Cópia)`,
      description: newDescription || originalProject.description || 'Projeto clonado e editável.',
      author: user.isLoggedIn ? (user.name || 'Você') : 'Você',
      createdAt: new Date().toLocaleDateString('pt-BR'),
      updatedAt: new Date().toLocaleDateString('pt-BR'),
      isPublic: false,
      githubRepo: undefined,
      files: originalProject.files.map((f) => ({
        ...f,
        id: 'f-' + Math.random().toString(36).substr(2, 9),
      })),
    };

    setCurrentProject(cloned);
    setSavedProjects((prev) => [cloned, ...prev.filter((p) => p.id !== cloned.id)]);
    if (cloned.files[0]) {
      setActiveFileId(cloned.files[0].id);
    }
    setActiveTab('editor');

    if (user.isLoggedIn && user.id && !isGuest) {
      await saveProjectToSupabase(user.id, cloned);
    }

    try {
      window.history.pushState(null, '', `/${newId}`);
    } catch (e) {}
  };

  // Remix Project (Creates a clone via Modal)
  const handleRemixProject = () => {
    handleStartCloneProject(currentProject);
  };

  // Trigger Create Project Modal
  const handleStartCreateProject = () => {
    setIsCreateProjectModalOpen(true);
  };

  // Confirm Create Project with custom Title & Description from Modal
  const handleConfirmCreateProject = async (title: string, description: string) => {
    const newProj: Project = {
      id: generate10DigitId(),
      title: title || 'Novo Projeto Web',
      description: description || 'Aplicação web customizada em HTML, CSS e JavaScript',
      author: user.name || 'Você',
      createdAt: new Date().toLocaleDateString('pt-BR'),
      updatedAt: new Date().toLocaleDateString('pt-BR'),
      isPublic: false,
      tags: ['Web'],
      likes: 0,
      views: 0,
      files: [
        {
          id: 'f-html',
          name: 'index.html',
          language: 'html',
          content: `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;800&display=swap" rel="stylesheet">
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    <p>${description || 'Modifique os arquivos no editor e clique em Executar ▶ para visualizar as alterações.'}</p>
    <button class="action-btn" onclick="triggerAction()">Executar Ação Interativa</button>
  </div>
  <script src="script.js"></script>
</body>
</html>`,
        },
        {
          id: 'f-css',
          name: 'style.css',
          language: 'css',
          content: `body {
  font-family: 'Plus Jakarta Sans', sans-serif;
  background-color: #0F172A;
  color: #F8FAFC;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  margin: 0;
  padding: 24px;
}

.card {
  background-color: #1E293B;
  border: 1px solid #334155;
  border-radius: 20px;
  padding: 32px;
  max-width: 480px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.3);
  text-align: center;
}

h1 {
  font-size: 20px;
  font-weight: 800;
  color: #38BDF8;
  margin-top: 0;
}

p {
  font-size: 14px;
  color: #94A3B8;
  line-height: 1.6;
}

.action-btn {
  background: linear-gradient(135deg, #38BDF8, #2563EB);
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 12px;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  margin-top: 16px;
  transition: transform 0.1s ease;
}

.action-btn:active {
  transform: scale(0.96);
}`,
        },
        {
          id: 'f-js',
          name: 'script.js',
          language: 'javascript',
          content: `function triggerAction() {
  console.log('Projeto ${title} - Ação disparada com sucesso!');
  alert('Execução executada com sucesso!');
}`,
        },
      ],
    };

    setCurrentProject(newProj);
    setActiveFileId(newProj.files[0].id);
    setActiveTab('editor');
    setIsRunning(false);

    if (user.isLoggedIn && user.id && !isGuest) {
      const dbId = await saveProjectToSupabase(user.id, newProj);
      if (dbId && dbId !== newProj.id) {
        setSavedProjects((prev) =>
          prev.map((p) => (p.id === newProj.id ? { ...p, id: dbId } : p))
        );
        setCurrentProject((prev) => ({ ...prev, id: dbId }));
      }
    }
  };

  // Save Project Title & Description from Project Info Modal
  const handleSaveProjectInfo = async (projectId: string, newTitle: string, newDescription: string) => {
    setSavedProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, title: newTitle, description: newDescription, updatedAt: new Date().toLocaleDateString('pt-BR') }
          : p
      )
    );

    if (currentProject.id === projectId) {
      const updated = {
        ...currentProject,
        title: newTitle,
        description: newDescription,
        updatedAt: new Date().toLocaleDateString('pt-BR'),
      };
      setCurrentProject(updated);

      if (user.isLoggedIn && user.id && !isGuest) {
        saveProjectToSupabase(user.id, updated);
      }
    } else {
      const target = savedProjects.find((p) => p.id === projectId);
      if (target && user.isLoggedIn && user.id && !isGuest) {
        saveProjectToSupabase(user.id, {
          ...target,
          title: newTitle,
          description: newDescription,
          updatedAt: new Date().toLocaleDateString('pt-BR'),
        });
      }
    }
  };

  // Export Zip File
  const handleExportZip = async () => {
    try {
      const zip = new JSZip();
      currentProject.files.forEach((f) => {
        zip.file(f.name, f.content);
      });

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${currentProject.title.toLowerCase().replace(/\s+/g, '_')}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Erro ao gerar arquivo ZIP.');
    }
  };

  // Helper to detect language from file extension
  const detectLanguage = (fileName: string): FileLanguage => {
    if (fileName.endsWith('.html') || fileName.endsWith('.htm')) return 'html';
    if (fileName.endsWith('.css')) return 'css';
    if (fileName.endsWith('.js') || fileName.endsWith('.jsx') || fileName.endsWith('.ts') || fileName.endsWith('.tsx')) return 'javascript';
    if (fileName.endsWith('.json')) return 'json';
    if (fileName.endsWith('.md')) return 'markdown';
    if (fileName.endsWith('.xml') || fileName.endsWith('.svg')) return 'xml';
    return 'html';
  };

  // Helper to read file as text safely without throwing exceptions
  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      try {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string) || '');
        reader.onerror = () => resolve('');
        reader.readAsText(file, 'UTF-8');
      } catch {
        resolve('');
      }
    });
  };

  // Helper to process uploaded files (handles text files, folders & .zip archives)
  const processUploadedFiles = async (fileList: FileList | File[]): Promise<CodeFile[]> => {
    const resultFiles: CodeFile[] = [];
    const filesArray = Array.from(fileList);

    // List of directory names and files to ignore during folder import
    const IGNORED_DIRS = ['node_modules', '.git', 'dist', 'build', '.next', '.vscode', '.idea', 'coverage', '__MACOSX', '.cache', '.turbo'];

    const filePromises = filesArray.map(async (file) => {
      const relPath = (file as any).webkitRelativePath || file.name;
      const normalizedPath = relPath.replace(/\\/g, '/');
      const parts = normalizedPath.split('/');

      // Skip ignored folders or hidden OS files
      const isIgnored = parts.some((p) => IGNORED_DIRS.includes(p)) || file.name.startsWith('.');
      if (isIgnored) return null;

      if (file.name.endsWith('.zip')) {
        try {
          const zip = await JSZip.loadAsync(file);
          const zipFiles: CodeFile[] = [];
          for (const relativePath of Object.keys(zip.files)) {
            const zipObj = zip.files[relativePath];
            if (!zipObj.dir) {
              const cleanName = relativePath.split('/').pop() || relativePath;
              if (!cleanName.startsWith('.') && !relativePath.includes('__MACOSX')) {
                const content = await zipObj.async('text');
                zipFiles.push({
                  id: 'f-' + Math.random().toString(36).substr(2, 9),
                  name: cleanName,
                  content: content,
                  language: detectLanguage(cleanName),
                });
              }
            }
          }
          return zipFiles;
        } catch (err) {
          console.error('Erro ao descompactar .zip:', err);
          return null;
        }
      }

      // Drop root folder name from relative path (e.g. 'meu-projeto/src/index.html' -> 'src/index.html')
      let displayPath = parts.length > 1 ? parts.slice(1).join('/') : file.name;
      if (!displayPath || displayPath.trim() === '') displayPath = file.name;

      // Skip directory entries or empty non-text placeholders
      if (file.size === 0 && !displayPath.includes('.')) return null;

      const content = await readFileAsText(file);
      return {
        id: 'f-' + Math.random().toString(36).substr(2, 9),
        name: displayPath,
        content: content,
        language: detectLanguage(displayPath),
      } as CodeFile;
    });

    const processed = await Promise.all(filePromises);
    for (const item of processed) {
      if (Array.isArray(item)) {
        resultFiles.push(...item);
      } else if (item) {
        resultFiles.push(item);
      }
    }

    return resultFiles;
  };

  // Import Files, Folders or Project JSON
  const handleImportFiles = async (fileList: FileList) => {
    if (!fileList || fileList.length === 0) return;

    const filesArray = Array.from(fileList);

    // 1. Check if any uploaded file is a Project JSON exported from WebCode
    const jsonFiles = filesArray.filter((f) => f.name.endsWith('.json'));
    for (const jsonFile of jsonFiles) {
      try {
        const text = await readFileAsText(jsonFile);
        const parsed = JSON.parse(text);
        if (parsed && parsed.files && Array.isArray(parsed.files) && parsed.files.length > 0) {
          const importedProject: Project = {
            ...parsed,
            id: 'imp-' + Math.random().toString(36).substr(2, 9),
            title: parsed.title || 'Projeto Importado',
            createdAt: new Date().toLocaleDateString('pt-BR'),
            updatedAt: new Date().toLocaleDateString('pt-BR'),
          };
          setCurrentProject(importedProject);
          setSavedProjects((prev) => [importedProject, ...prev]);
          if (importedProject.files[0]) setActiveFileId(importedProject.files[0].id);
          setActiveTab('editor');
          alert(`Projeto "${importedProject.title}" importado com sucesso!`);
          return;
        }
      } catch (e) {
        // Not a project JSON, proceed to standard code files
      }
    }

    // 2. Process all uploaded folder code files
    const importedCodeFiles = await processUploadedFiles(fileList);

    if (importedCodeFiles.length > 0) {
      let folderName = '';
      if (fileList[0] && (fileList[0] as any).webkitRelativePath) {
        folderName = (fileList[0] as any).webkitRelativePath.split('/')[0] || '';
      }

      const firstFileName = fileList[0].name.split('.')[0] || 'Importado';
      const newProjTitle = folderName 
        ? `Projeto ${folderName}` 
        : `Projeto ${firstFileName.charAt(0).toUpperCase() + firstFileName.slice(1)}`;

      const newProject: Project = {
        id: 'proj-' + Math.random().toString(36).substr(2, 9),
        title: newProjTitle,
        description: `Projeto criado a partir de pasta/arquivos importados (${importedCodeFiles.length} arquivos).`,
        author: user.name || 'Desenvolvedor',
        createdAt: new Date().toLocaleDateString('pt-BR'),
        updatedAt: new Date().toLocaleDateString('pt-BR'),
        files: importedCodeFiles,
        tags: ['Importado'],
        likes: 0,
        views: 1,
        isPublic: false,
      };

      // Find best default file to activate in the editor (e.g. index.html or App.tsx or first file)
      const primaryFile = importedCodeFiles.find(
        (f) => f.name.toLowerCase() === 'index.html' || f.name.toLowerCase().endsWith('/index.html')
      ) || importedCodeFiles[0];

      setCurrentProject(newProject);
      setSavedProjects((prev) => [newProject, ...prev]);
      setActiveFileId(primaryFile.id);
      setActiveTab('editor');
      alert(`Pasta importada com sucesso! Projeto "${newProjTitle}" aberto no editor com ${importedCodeFiles.length} arquivo(s).`);
    } else {
      alert('Nenhum arquivo de código válido foi encontrado para importação.');
    }
  };

  // Export Project JSON
  const handleExportProjectJson = (project: Project) => {
    const jsonStr = JSON.stringify(project, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/\s+/g, '_')}_projeto.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import single file or multiple files into current active project
  const handleImportSingleFileToCurrentProject = async (fileOrList: File | FileList) => {
    try {
      const filesToImport = fileOrList instanceof FileList ? Array.from(fileOrList) : [fileOrList];
      const newCodeFiles = await processUploadedFiles(filesToImport);

      if (newCodeFiles.length > 0) {
        const updatedFiles = [...currentProject.files, ...newCodeFiles];
        const updatedProj = {
          ...currentProject,
          files: updatedFiles,
          updatedAt: new Date().toLocaleDateString('pt-BR'),
        };

        setCurrentProject(updatedProj);
        setSavedProjects((prev) =>
          prev.map((p) => (p.id === updatedProj.id ? updatedProj : p))
        );
        setActiveFileId(newCodeFiles[0].id);
        setActiveTab('editor');
        alert(`${newCodeFiles.length} arquivo(s) adicionado(s) ao projeto!`);
      } else {
        alert('Não foi possível ler o arquivo enviado.');
      }
    } catch (e) {
      alert('Erro ao importar arquivo.');
    }
  };

  // Download single file locally
  const handleDownloadSingleFile = (file: CodeFile) => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Toggle Public / Private state of current project
  const handleTogglePublishCurrentProject = () => {
    const newStatus = !currentProject.isPublic;
    const updated = {
      ...currentProject,
      isPublic: newStatus,
      updatedAt: new Date().toLocaleDateString('pt-BR'),
    };
    setCurrentProject(updated);
    setSavedProjects((prev) => {
      const idx = prev.findIndex((p) => p.id === updated.id);
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = updated;
        return copy;
      }
      return [updated, ...prev];
    });

    if (user.isLoggedIn && user.id && !isGuest) {
      saveProjectToSupabase(user.id, updated);
    }
  };

  // Toggle Public / Private state of any saved project
  const handleTogglePublishAnyProject = (projectToToggle: Project) => {
    const updated = {
      ...projectToToggle,
      isPublic: !projectToToggle.isPublic,
      updatedAt: new Date().toLocaleDateString('pt-BR'),
    };
    if (currentProject.id === projectToToggle.id) {
      setCurrentProject(updated);
    }
    setSavedProjects((prev) =>
      prev.map((p) => (p.id === projectToToggle.id ? updated : p))
    );

    if (user.isLoggedIn && user.id && !isGuest) {
      saveProjectToSupabase(user.id, updated);
    }
  };

  // User Login & Logout Handlers
  const handleLogin = (newUser: UserProfile) => {
    setUser(newUser);
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));
    } catch (e) {}
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {}
    const loggedOutUser: UserProfile = {
      name: 'Visitante',
      email: '',
      isLoggedIn: false,
    };
    setUser(loggedOutUser);
    setSavedProjects([]);
    try {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(loggedOutUser));
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    setIsLoginModalOpen(true);
  };

  // Delete Project
  const handleDeleteProject = (projectId: string) => {
    setSavedProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (user.isLoggedIn && user.id && !isGuest) {
      deleteProjectFromSupabase(user.id, projectId);
    }
  };

  // Duplicate Project
  const handleDuplicateProject = (project: Project) => {
    handleStartCloneProject(project);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">
      
      {/* Navbar with prominent Executar ▶ and Publicar/Privado toggles */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        projectTitle={currentProject.title}
        setProjectTitle={handleTitleChange}
        projectId={currentProject.id}
        isPublic={currentProject.isPublic}
        onTogglePublish={handleTogglePublishCurrentProject}
        onRunProject={handleRunProject}
        onStopProject={handleStopProject}
        onSaveProject={handleSaveProject}
        onRemixProject={handleRemixProject}
        onExportZip={handleExportZip}
        onOpenShareModal={() => setIsShareModalOpen(true)}
        onOpenGitHubExport={() => handleOpenGitHubExport(currentProject)}
        onOpenLoginModal={() => {
          setAuthMode('login');
          setIsLoginModalOpen(true);
        }}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onLogout={handleLogout}
        onOpenProjectInfo={() => {
          setSelectedInfoProject(currentProject);
          setIsProjectInfoModalOpen(true);
        }}
        isRunning={isRunning}
        isSavedRecently={isSavedRecently}
        onToggleMobileFiles={() => setIsMobileFileExplorerOpen(!isMobileFileExplorerOpen)}
        userName={user.name}
        userEmail={user.email}
        isLoggedIn={user.isLoggedIn}
        isGitHubLinked={Boolean(currentProject.githubRepo)}
        isGuest={isGuest}
      />

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden relative pb-14 md:pb-0">
        
        {activeTab === 'editor' && (
          <div className="flex-1 flex w-full h-full overflow-hidden">
            
            {/* File Explorer Tree */}
            <FileExplorer
              files={currentProject.files}
              activeFileId={activeFileId}
              onSelectFile={setActiveFileId}
              onCreateFile={handleCreateFile}
              onDeleteFile={handleDeleteFile}
              onRenameFile={handleRenameFile}
              onOpenAssetLibrary={() => setIsAssetLibraryOpen(true)}
              onDownloadSingleFile={handleDownloadSingleFile}
              isMobileOpen={isMobileFileExplorerOpen}
              onCloseMobile={() => setIsMobileFileExplorerOpen(false)}
            />

            {/* Code Editor Full Canvas */}
            <CodeEditor
              files={currentProject.files}
              activeFileId={activeFileId}
              onSelectFile={setActiveFileId}
              onCodeChange={handleCodeChange}
              onToggleMobileFiles={() => setIsMobileFileExplorerOpen(!isMobileFileExplorerOpen)}
            />
          </div>
        )}

        {activeTab === 'explore' && (
          <ExploreGallery
            projects={exploreProjectsList}
            onSelectProjectToEdit={(p) => {
              setCurrentProject(p);
              if (p.files[0]) setActiveFileId(p.files[0].id);
              setActiveTab('editor');
            }}
            onExecuteProject={(p) => {
              handleRunProject(p);
            }}
            onCloneProject={(p) => {
              handleStartCloneProject(p);
            }}
            onOpenProjectInfo={(p) => {
              setSelectedInfoProject(p);
              setIsProjectInfoModalOpen(true);
            }}
            onCreateNewBlankProject={handleStartCreateProject}
          />
        )}

        {activeTab === 'my-projects' && (
          <MyProjectsView
            savedProjects={savedProjects}
            onOpenProject={(p) => {
              setCurrentProject(p);
              if (p.files[0]) setActiveFileId(p.files[0].id);
              setActiveTab('editor');
            }}
            onExecuteProject={(p) => {
              handleRunProject(p);
            }}
            onTogglePublishProject={handleTogglePublishAnyProject}
            onCreateNewProject={handleStartCreateProject}
            onDeleteProject={handleDeleteProject}
            onDuplicateProject={handleDuplicateProject}
            onExportProjectJson={handleExportProjectJson}
            onOpenGitHubExport={(p) => handleOpenGitHubExport(p)}
            onOpenProjectInfo={(p) => {
              setSelectedInfoProject(p);
              setIsProjectInfoModalOpen(true);
            }}
          />
        )}

      </main>

      {/* Execution Screen Modal (Triggered by Executar ▶ button) */}
      {isExecutionModalOpen && (
        <LiveStage
          files={currentProject.files}
          projectId={currentProject.id}
          isRunning={isRunning}
          onRun={() => setIsRunning(true)}
          onStop={handleStopProject}
          displayMode="modal"
          onCloseModal={() => {
            handleStopProject();
            setIsExecutionModalOpen(false);
          }}
        />
      )}

      {/* Asset Library Modal */}
      <AssetLibraryModal
        isOpen={isAssetLibraryOpen}
        onClose={() => setIsAssetLibraryOpen(false)}
        files={currentProject.files}
        onInsertCodeSnippet={handleInsertCodeSnippet}
      />

      {/* Share / Export Modal */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        project={currentProject}
        onExportZip={handleExportZip}
        onOpenGitHubExport={() => handleOpenGitHubExport(currentProject)}
      />

      {/* GitHub Export & Sync Modal */}
      <GitHubExportModal
        isOpen={isGitHubModalOpen}
        onClose={() => {
          setIsGitHubModalOpen(false);
          setGitHubTargetProject(null);
        }}
        project={gitHubTargetProject || currentProject}
        onUpdateProjectGitHub={handleUpdateProjectGitHub}
      />

      {/* Login / Authentication Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => {
          if (user.isLoggedIn) {
            setIsLoginModalOpen(false);
          }
        }}
        currentUser={user}
        onLogin={(newUser) => {
          handleLogin(newUser);
          setIsLoginModalOpen(false);
        }}
        onLogout={handleLogout}
        initialMode={authMode}
        onModeChange={(mode) => setAuthMode(mode)}
      />

      {/* User Profile & Account Deletion Modal */}
      {user.isLoggedIn && (
        <ProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          currentUser={user}
          savedProjectsCount={savedProjects.length}
          onAccountDeleted={() => {
            handleLogout();
            setSavedProjects([]);
            try {
              localStorage.removeItem(STORAGE_KEY);
            } catch (e) {}
            setIsProfileModalOpen(false);
            setAuthMode('login');
            setIsLoginModalOpen(true);
          }}
        />
      )}

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={isCreateProjectModalOpen}
        onClose={() => setIsCreateProjectModalOpen(false)}
        onCreate={handleConfirmCreateProject}
      />

      {/* Project Info & Edit Modal */}
      <ProjectInfoModal
        isOpen={isProjectInfoModalOpen}
        project={selectedInfoProject}
        onClose={() => {
          setIsProjectInfoModalOpen(false);
          setSelectedInfoProject(null);
        }}
        onSave={handleSaveProjectInfo}
      />

      {/* Clone Project Modal */}
      <CloneProjectModal
        isOpen={isCloneModalOpen}
        project={projectToClone}
        onClose={() => {
          setIsCloneModalOpen(false);
          setProjectToClone(null);
        }}
        onConfirmClone={handleConfirmCloneProject}
      />

      {/* Modal de Alerta para Link de Convidado Inválido */}
      {invalidGuestNotice && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-6 text-slate-100 shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/30">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-slate-100">
                Link de Convidado Temporário
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Os links do tipo <span className="font-mono text-amber-300 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">projeto.convidado</span> pertencem a sessões locais de visitantes e <strong>não ficam salvos na nuvem</strong>.
              </p>
              <p className="text-[11px] text-slate-400">
                Para ter projetos salvos permanentemente e poder compartilhá-los com outras pessoas, acesse ou crie sua conta!
              </p>
            </div>
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setInvalidGuestNotice(false);
                  setAuthMode('login');
                  setIsLoginModalOpen(true);
                }}
                className="w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs py-2.5 rounded-xl transition-all shadow-md shadow-sky-500/20"
              >
                Fazer Login ou Criar Conta
              </button>
              <button
                type="button"
                onClick={() => setInvalidGuestNotice(false)}
                className="w-full bg-slate-950 hover:bg-slate-800 text-slate-300 font-bold text-xs py-2.5 rounded-xl border border-slate-800 transition-all"
              >
                Entendi, continuar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
