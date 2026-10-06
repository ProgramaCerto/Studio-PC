import React, { useState } from 'react';
import {
  FilePlus,
  FolderPlus,
  Download,
  Trash2,
  Edit2,
  Folder,
  FolderOpen,
  FileCode,
  X,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { CodeFile, FileLanguage, ProjectFolder } from '../types';

interface FileExplorerProps {
  files: CodeFile[];
  folders?: ProjectFolder[];
  activeFileId: string;
  onSelectFile: (id: string) => void;
  onCreateFile: (name: string, language: FileLanguage) => void;
  onDeleteFile: (id: string) => void;
  onRenameFile: (id: string, newName: string) => void;
  onCreateFolder?: (folderName: string) => void;
  onDeleteFolder?: (folderId: string, folderName: string) => void;
  onRenameFolder?: (folderId: string, oldName: string, newName: string) => void;
  onOpenAssetLibrary?: () => void;
  onDownloadSingleFile?: (file: CodeFile) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  files,
  folders = [],
  activeFileId,
  onSelectFile,
  onCreateFile,
  onDeleteFile,
  onRenameFile,
  onCreateFolder,
  onDeleteFolder,
  onRenameFolder,
  onDownloadSingleFile,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [creationMode, setCreationMode] = useState<'file' | 'folder' | null>(null);
  const [targetFolderForNewFile, setTargetFolderForNewFile] = useState<string>('');
  const [newItemName, setNewItemName] = useState('');

  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState('');

  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});

  const allFolders: ProjectFolder[] = React.useMemo(() => {
    const map = new Map<string, ProjectFolder>();
    for (const f of folders) {
      const clean = f.name.replace(/^\/+|\/+$/g, '').trim();
      if (clean) {
        map.set(clean.toLowerCase(), { ...f, name: clean });
      }
    }
    for (const file of files) {
      if (file.name.includes('/')) {
        const folderPart = file.name.split('/')[0].trim();
        if (folderPart && !map.has(folderPart.toLowerCase())) {
          map.set(folderPart.toLowerCase(), {
            id: `folder-${folderPart.toLowerCase()}`,
            name: folderPart,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [folders, files]);

  const toggleFolderCollapse = (folderName: string) => {
    setCollapsedFolders((prev) => ({
      ...prev,
      [folderName]: !prev[folderName],
    }));
  };

  const getFileBadge = (fileName: string) => {
    const baseName = fileName.split('/').pop() || fileName;
    const ext = baseName.includes('.') ? baseName.split('.').pop()?.toLowerCase() || '' : '';
    
    switch (ext) {
      case 'html': case 'htm':
        return <span className="text-amber-400 font-mono font-bold text-[10px] px-1 bg-amber-400/10 rounded shrink-0">HTML</span>;
      case 'css':
        return <span className="text-sky-400 font-mono font-bold text-[10px] px-1 bg-sky-400/10 rounded shrink-0">CSS</span>;
      case 'js':
        return <span className="text-yellow-400 font-mono font-bold text-[10px] px-1 bg-yellow-400/10 rounded shrink-0">JS</span>;
      case 'jsx':
        return <span className="text-cyan-400 font-mono font-bold text-[10px] px-1 bg-cyan-400/10 rounded shrink-0">JSX</span>;
      case 'ts':
        return <span className="text-blue-400 font-mono font-bold text-[10px] px-1 bg-blue-400/10 rounded shrink-0">TS</span>;
      case 'tsx':
        return <span className="text-indigo-400 font-mono font-bold text-[10px] px-1 bg-indigo-400/10 rounded shrink-0">TSX</span>;
      case 'py':
        return <span className="text-emerald-400 font-mono font-bold text-[10px] px-1 bg-emerald-400/10 rounded shrink-0">PY</span>;
      case 'json':
        return <span className="text-emerald-300 font-mono font-bold text-[10px] px-1 bg-emerald-400/10 rounded shrink-0">JSON</span>;
      case 'php':
        return <span className="text-violet-400 font-mono font-bold text-[10px] px-1 bg-violet-400/10 rounded shrink-0">PHP</span>;
      case 'sql':
        return <span className="text-orange-400 font-mono font-bold text-[10px] px-1 bg-orange-400/10 rounded shrink-0">SQL</span>;
      case 'cpp': case 'c': case 'h': case 'hpp':
        return <span className="text-rose-400 font-mono font-bold text-[10px] px-1 bg-rose-400/10 rounded shrink-0">C++</span>;
      case 'java':
        return <span className="text-red-400 font-mono font-bold text-[10px] px-1 bg-red-400/10 rounded shrink-0">JAVA</span>;
      case 'cs':
        return <span className="text-purple-400 font-mono font-bold text-[10px] px-1 bg-purple-400/10 rounded shrink-0">C#</span>;
      case 'go':
        return <span className="text-teal-400 font-mono font-bold text-[10px] px-1 bg-teal-400/10 rounded shrink-0">GO</span>;
      case 'rs':
        return <span className="text-amber-500 font-mono font-bold text-[10px] px-1 bg-amber-500/10 rounded shrink-0">RS</span>;
      case 'rb':
        return <span className="text-rose-500 font-mono font-bold text-[10px] px-1 bg-rose-500/10 rounded shrink-0">RB</span>;
      case 'md': case 'markdown':
        return <span className="text-slate-300 font-mono font-bold text-[10px] px-1 bg-slate-400/10 rounded shrink-0">MD</span>;
      case 'sh': case 'bash':
        return <span className="text-lime-400 font-mono font-bold text-[10px] px-1 bg-lime-400/10 rounded shrink-0">SH</span>;
      case 'yml': case 'yaml':
        return <span className="text-fuchsia-400 font-mono font-bold text-[10px] px-1 bg-fuchsia-400/10 rounded shrink-0">YML</span>;
      default:
        if (ext) {
          return <span className="text-sky-300 font-mono font-bold text-[10px] px-1 bg-sky-400/10 rounded shrink-0">{ext.toUpperCase().slice(0, 4)}</span>;
        }
        return <FileCode className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    }
  };

  const resolveLanguageFromExt = (fileName: string): FileLanguage => {
    const ext = fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() || 'plain' : 'plain';
    const langMap: Record<string, FileLanguage> = {
      html: 'html', htm: 'html', css: 'css', js: 'javascript', jsx: 'javascript',
      ts: 'typescript', tsx: 'typescript', py: 'python', json: 'json', php: 'php',
      sql: 'sql', cpp: 'cpp', c: 'cpp', java: 'java', cs: 'csharp', rb: 'ruby',
      rs: 'rust', go: 'go', sh: 'shell', bash: 'shell', md: 'markdown',
      markdown: 'markdown', yml: 'yaml', yaml: 'yaml', xml: 'xml', svg: 'xml',
    };
    return langMap[ext] || ext;
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rawName = newItemName.trim().replace(/^\/+|\/+$/g, '');
    if (!rawName) return;

    if (creationMode === 'folder') {
      const cleanFolderName = rawName.replace(/[\\/:*?"<>|]/g, '-');
      if (cleanFolderName && onCreateFolder) {
        onCreateFolder(cleanFolderName);
        setCollapsedFolders((prev) => ({ ...prev, [cleanFolderName]: false }));
      }
    } else if (creationMode === 'file') {
      const finalFileName =
        targetFolderForNewFile && !rawName.includes('/')
          ? `${targetFolderForNewFile}/${rawName}`
          : rawName;
      const lang = resolveLanguageFromExt(finalFileName);
      onCreateFile(finalFileName, lang);
      if (targetFolderForNewFile) {
        setCollapsedFolders((prev) => ({ ...prev, [targetFolderForNewFile]: false }));
      }
    }

    setNewItemName('');
    setTargetFolderForNewFile('');
    setCreationMode(null);
  };

  const handleRenameSubmit = (file: CodeFile) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      const folderPrefix = file.name.includes('/') ? file.name.split('/')[0] + '/' : '';
      const finalName = trimmed.includes('/') ? trimmed : folderPrefix + trimmed;
      onRenameFile(file.id, finalName);
    }
    setEditingFileId(null);
  };

  const handleRenameFolderSubmit = (folder: ProjectFolder) => {
    const trimmed = editingFolderName.trim().replace(/[\\/:*?"<>|]/g, '-');
    if (trimmed && trimmed !== folder.name && onRenameFolder) {
      onRenameFolder(folder.id, folder.name, trimmed);
    }
    setEditingFolderId(null);
  };

  const handleSelectFileItem = (id: string) => {
    onSelectFile(id);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const renderFileRow = (file: CodeFile, insideFolder = false) => {
    const isActive = file.id === activeFileId;
    const isEditing = file.id === editingFileId;
    const displayName = insideFolder && file.name.includes('/')
      ? file.name.split('/').slice(1).join('/')
      : file.name;

    return (
      <div
        key={file.id}
        onClick={() => handleSelectFileItem(file.id)}
        className={`group flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
          insideFolder ? 'ml-4' : ''
        } ${
          isActive
            ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold'
            : 'hover:bg-slate-900/80 text-slate-400 hover:text-slate-200'
        }`}
      >
        <div className="flex items-center gap-2 truncate min-w-0">
          {getFileBadge(file.name)}
          {isEditing ? (
            <input
              type="text"
              value={editingName}
              onChange={(e) => setEditingName(e.target.value)}
              onBlur={() => handleRenameSubmit(file)}
              onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(file)}
              onClick={(e) => e.stopPropagation()}
              autoFocus
              className="text-xs px-1.5 py-0.5 text-slate-100 bg-slate-900 border border-sky-400 rounded outline-none max-w-[110px]"
            />
          ) : (
            <span className="truncate">{displayName}</span>
          )}
        </div>

        <div className={`flex items-center gap-0.5 shrink-0 ${isActive ? 'opacity-100' : 'opacity-100 md:opacity-0 group-hover:opacity-100'}`}>
          {onDownloadSingleFile && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDownloadSingleFile(file);
              }}
              className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-sky-400"
              title="Baixar este arquivo"
            >
              <Download className="w-3 h-3" />
            </button>
          )}

          {!file.isReadOnly && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingFileId(file.id);
                  setEditingName(displayName);
                }}
                className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200"
                title="Renomear arquivo"
              >
                <Edit2 className="w-3 h-3" />
              </button>

              {files.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteFile(file.id);
                  }}
                  className="p-1 hover:bg-rose-500/20 rounded text-slate-400 hover:text-rose-400"
                  title="Excluir arquivo"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  const rootFiles = files.filter((f) => !f.name.includes('/'));

  const content = (
    <div className="w-full sm:w-72 md:w-60 bg-slate-950 border-r border-slate-800 flex flex-col h-full select-none shrink-0 text-slate-300">
      
      {/* File Tree Header with + Arquivo and + Pasta icons */}
      <div className="p-3 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between gap-1">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider truncate">
          <Folder className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="truncate">Arquivos do Projeto</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setCreationMode('file');
              setTargetFolderForNewFile('');
              setNewItemName('');
            }}
            className={`p-1.5 rounded-lg transition-colors ${
              creationMode === 'file'
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                : 'hover:bg-slate-800 text-slate-300 hover:text-sky-400'
            }`}
            title="Novo Arquivo"
          >
            <FilePlus className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setCreationMode('folder');
              setTargetFolderForNewFile('');
              setNewItemName('');
            }}
            className={`p-1.5 rounded-lg transition-colors ${
              creationMode === 'folder'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                : 'hover:bg-slate-800 text-slate-300 hover:text-amber-400'
            }`}
            title="Nova Pasta"
          >
            <FolderPlus className="w-4 h-4" />
          </button>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 md:hidden hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* New File / New Folder Input Form */}
      {creationMode && (
        <form onSubmit={handleCreateSubmit} className="p-2.5 bg-slate-900 border-b border-slate-800 space-y-2 animate-fadeIn">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className={creationMode === 'folder' ? 'text-amber-400 flex items-center gap-1' : 'text-sky-400 flex items-center gap-1'}>
              {creationMode === 'folder' ? (
                <>
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>Nova Pasta</span>
                </>
              ) : (
                <>
                  <FilePlus className="w-3.5 h-3.5" />
                  <span>
                    {targetFolderForNewFile ? `Novo Arquivo em "${targetFolderForNewFile}/"` : 'Novo Arquivo'}
                  </span>
                </>
              )}
            </span>
          </div>

          <input
            type="text"
            placeholder={creationMode === 'folder' ? 'ex: componentes ou assets' : 'ex: script.js ou style.css'}
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            autoFocus
            className="w-full text-xs p-2 bg-slate-950 border border-sky-500/50 rounded-lg text-slate-100 outline-none focus:ring-1 focus:ring-sky-400"
          />

          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => {
                setCreationMode(null);
                setTargetFolderForNewFile('');
                setNewItemName('');
              }}
              className="text-[11px] px-2.5 py-1 text-slate-400 hover:text-slate-200 rounded"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`text-[11px] px-3 py-1 rounded-lg font-bold text-slate-950 ${
                creationMode === 'folder'
                  ? 'bg-amber-400 hover:bg-amber-300'
                  : 'bg-sky-500 hover:bg-sky-400'
              }`}
            >
              Criar
            </button>
          </div>
        </form>
      )}

      {/* Folders & Files Tree List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {allFolders.map((folder) => {
          const isCollapsed = Boolean(collapsedFolders[folder.name]);
          const isEditingFolder = editingFolderId === folder.id;
          const folderFiles = files.filter(
            (f) => f.name.toLowerCase().startsWith(`${folder.name.toLowerCase()}/`)
          );

          return (
            <div key={folder.id} className="space-y-0.5">
              <div
                onClick={() => toggleFolderCollapse(folder.name)}
                className="group flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold cursor-pointer hover:bg-slate-900/90 text-slate-200 transition-colors"
              >
                <div className="flex items-center gap-1.5 truncate min-w-0">
                  {isCollapsed ? (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  {isCollapsed ? (
                    <Folder className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />
                  )}
                  {isEditingFolder ? (
                    <input
                      type="text"
                      value={editingFolderName}
                      onChange={(e) => setEditingFolderName(e.target.value)}
                      onBlur={() => handleRenameFolderSubmit(folder)}
                      onKeyDown={(e) => e.key === 'Enter' && handleRenameFolderSubmit(folder)}
                      onClick={(e) => e.stopPropagation()}
                      autoFocus
                      className="text-xs px-1.5 py-0.5 text-slate-100 bg-slate-900 border border-amber-400 rounded outline-none max-w-[110px]"
                    />
                  ) : (
                    <span className="truncate font-bold text-slate-200">{folder.name}</span>
                  )}
                  <span className="text-[10px] text-slate-500 font-mono ml-0.5">
                    ({folderFiles.length})
                  </span>
                </div>

                <div className="flex items-center gap-0.5 shrink-0 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCreationMode('file');
                      setTargetFolderForNewFile(folder.name);
                      setNewItemName('');
                    }}
                    className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-sky-400"
                    title={`Novo arquivo dentro de "${folder.name}"`}
                  >
                    <FilePlus className="w-3 h-3" />
                  </button>

                  {onRenameFolder && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingFolderId(folder.id);
                        setEditingFolderName(folder.name);
                      }}
                      className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200"
                      title="Renomear pasta"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                  )}

                  {onDeleteFolder && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteFolder(folder.id, folder.name);
                      }}
                      className="p-1 hover:bg-rose-500/20 rounded text-slate-400 hover:text-rose-400"
                      title="Excluir pasta"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {!isCollapsed && (
                <div className="space-y-0.5 border-l border-slate-800/80 ml-3 pl-1">
                  {folderFiles.length === 0 ? (
                    <div className="py-1.5 pl-4 text-[11px] text-slate-600 italic">
                      Pasta vazia
                    </div>
                  ) : (
                    folderFiles.map((file) => renderFileRow(file, true))
                  )}
                </div>
              )}
            </div>
          );
        })}

        {rootFiles.map((file) => renderFileRow(file, false))}
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-slate-800 bg-slate-900/40 text-[11px] text-slate-500 flex items-center justify-between font-medium">
        <span>{files.length} arquivo(s)</span>
        <span>{allFolders.length} pasta(s)</span>
      </div>

    </div>
  );

  return (
    <>
      <aside className="hidden md:flex h-full shrink-0">
        {content}
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex justify-start md:hidden animate-in fade-in duration-200">
          <div className="h-full w-4/5 max-w-xs shadow-2xl">
            {content}
          </div>
          <div className="flex-1" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
};
