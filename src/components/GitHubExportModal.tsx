import React, { useState, useEffect } from 'react';
import {
  X,
  Github,
  UploadCloud,
  Check,
  ExternalLink,
  Lock,
  Globe,
  RefreshCw,
  Unlink,
  Link2,
  AlertCircle,
  FolderGit2,
  LogOut,
  ShieldCheck,
  CheckCircle2,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Project, ProjectGitHubSync } from '../types';
import {
  GitHubAuthData,
  GITHUB_DIRECT_TOKEN_URL,
  getStoredGitHubAuth,
  clearGitHubAuth,
  createGitHubRepository,
  pushProjectFilesToGitHub,
  connectWithGitHubToken,
} from '../lib/githubService';

interface GitHubExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  onUpdateProjectGitHub: (projectId: string, githubData: ProjectGitHubSync | undefined) => void;
}

export const GitHubExportModal: React.FC<GitHubExportModalProps> = ({
  isOpen,
  onClose,
  project,
  onUpdateProjectGitHub,
}) => {
  // Auth state (Token)
  const [authData, setAuthData] = useState<GitHubAuthData | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Form state (Repository settings)
  const [repoName, setRepoName] = useState('');
  const [repoDescription, setRepoDescription] = useState('');
  const [isPrivateRepo, setIsPrivateRepo] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');

  // Sync / Upload state
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ current: number; total: number; file: string } | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncSuccessUrl, setSyncSuccessUrl] = useState<string | null>(null);

  // Load stored GitHub credentials & initialize form
  useEffect(() => {
    if (isOpen) {
      const stored = getStoredGitHubAuth();
      setAuthData(stored);
      setAuthError(null);
      setSyncError(null);
      setSyncSuccessUrl(null);
      setSyncProgress(null);

      // Clean default repo name from project title
      const sanitized = (project.title || 'meu-projeto')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'meu-projeto';

      setRepoName(sanitized);
      setRepoDescription(project.description || `Projeto ${project.title} desenvolvido no Studio PC.`);
      setIsPrivateRepo(false);
      setCommitMessage(
        project.githubRepo
          ? `Atualização do projeto (${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })})`
          : 'Exportação inicial do projeto pelo Studio PC'
      );
    }
  }, [isOpen, project]);

  // Connect via Personal Access Token (PAT)
  const handleConnectWithToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tokenInput.trim();
    if (!clean) {
      setAuthError('Por favor, cole seu Token de Acesso Pessoal do GitHub.');
      return;
    }

    setIsConnecting(true);
    setAuthError(null);
    try {
      const auth = await connectWithGitHubToken(clean);
      setAuthData(auth);
      setTokenInput('');

      confetti({
        particleCount: 80,
        spread: 80,
        origin: { y: 0.6 },
      });
    } catch (err: any) {
      console.error('Erro ao validar token do GitHub:', err);
      setAuthError(err.message || 'Falha ao validar o Token do GitHub.');
    } finally {
      setIsConnecting(false);
    }
  };

  // Custom confirmation dialog state (replaces window.confirm which is blocked in iframes)
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmText: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    description: '',
    confirmText: 'Confirmar',
    onConfirm: () => {},
  });

  // Disconnect GitHub Account
  const handleDisconnect = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Desconectar Token do GitHub',
      description: 'Tem certeza que deseja remover o token e desconectar sua conta do GitHub deste navegador?',
      confirmText: 'Sim, Desconectar',
      onConfirm: () => {
        clearGitHubAuth();
        setAuthData(null);
        setTokenInput('');
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  // Create repository and Push files / Sync
  const handleExportAndLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authData) return;

    setIsSyncing(true);
    setSyncError(null);
    setSyncSuccessUrl(null);
    setSyncProgress({ current: 0, total: project.files.length, file: 'Iniciando exportação...' });

    try {
      let targetOwner = authData.user.login;
      let targetRepoName = repoName.trim();
      let targetBranch = 'main';
      let isPrivate = isPrivateRepo;

      // If project is already linked, push directly to linked repo
      if (project.githubRepo) {
        targetOwner = project.githubRepo.owner;
        targetRepoName = project.githubRepo.repo;
        targetBranch = project.githubRepo.branch || 'main';
      } else {
        // Create new repository on GitHub account
        const createdRepo = await createGitHubRepository(
          authData.token,
          targetRepoName,
          repoDescription,
          isPrivateRepo
        );
        targetRepoName = createdRepo.name;
        targetBranch = createdRepo.default_branch || 'main';
        isPrivate = createdRepo.private;
      }

      // Push all project files
      const result = await pushProjectFilesToGitHub(
        authData.token,
        targetOwner,
        targetRepoName,
        project.files,
        project.title,
        project.description,
        commitMessage.trim() || 'Atualização via Studio PC',
        targetBranch,
        (current, total, file) => {
          setSyncProgress({ current, total, file });
        }
      );

      // Save repository link to project
      const githubSyncData: ProjectGitHubSync = {
        owner: targetOwner,
        repo: targetRepoName,
        fullName: `${targetOwner}/${targetRepoName}`,
        url: result.url,
        branch: targetBranch,
        isPrivate,
        lastSyncedAt: result.syncedAt,
      };

      onUpdateProjectGitHub(project.id, githubSyncData);
      setSyncSuccessUrl(result.url);

      confetti({
        particleCount: 100,
        spread: 90,
        origin: { y: 0.6 },
      });
    } catch (err: any) {
      setSyncError(err.message || 'Erro ao exportar projeto para o GitHub.');
    } finally {
      setIsSyncing(false);
      setSyncProgress(null);
    }
  };

  // Unlink project from repo
  const handleUnlink = () => {
    setConfirmDialog({
      isOpen: true,
      title: 'Desvincular repositório',
      description: `Tem certeza que deseja desvincular o projeto do repositório "${project.githubRepo?.fullName}"?`,
      confirmText: 'Sim, Desvincular',
      onConfirm: () => {
        onUpdateProjectGitHub(project.id, undefined);
        setSyncSuccessUrl(null);
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 select-none animate-fadeIn">
      <div className="bg-slate-900 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-800 text-slate-100 flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="bg-slate-950 px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-900 border border-slate-800 text-white rounded-2xl flex items-center justify-center shadow-inner">
              <Github className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white">Exportar para o GitHub</h2>
                {project.githubRepo && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <Link2 className="w-2.5 h-2.5" />
                    Vinculado
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                {project.githubRepo
                  ? 'Repositório conectado ao projeto'
                  : 'Conecte via Token e envie seus arquivos para o GitHub'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          
          {/* STEP 1: Connect Account via Personal Access Token (PAT) */}
          {!authData ? (
            <div className="space-y-4 animate-fadeIn">
              <div className="bg-slate-950 p-5 sm:p-6 rounded-3xl border border-slate-800 space-y-5 shadow-inner">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-500/20 to-blue-600/20 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0 shadow-lg">
                    <KeyRound className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-100">Conectar com Token do GitHub</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Informe seu Personal Access Token (PAT) para criar repositórios e sincronizar projetos.
                    </p>
                  </div>
                </div>

                {/* Instructions & Quick Link to Generate Token */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-200">Como obter seu Token:</span>
                    <a
                      href={GITHUB_DIRECT_TOKEN_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sky-400 hover:text-sky-300 font-bold bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 px-2.5 py-1 rounded-lg transition-all"
                    >
                      <span>Gerar Token no GitHub</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <ol className="text-[11px] text-slate-400 space-y-1 list-decimal list-inside leading-relaxed">
                    <li>Clique em <strong className="text-slate-200">Gerar Token no GitHub</strong> acima (escopo <code className="text-sky-400 font-mono">repo</code> já selecionado).</li>
                    <li>Role até o fim da página do GitHub, clique em <strong className="text-emerald-400">Generate token</strong> e copie o código gerado.</li>
                    <li>Cole o token no campo abaixo para vincular sua conta.</li>
                  </ol>
                </div>

                {authError && (
                  <div className="p-3.5 bg-rose-950/60 border border-rose-900/60 rounded-2xl text-xs text-rose-300 flex items-start gap-2 text-left animate-fadeIn">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                <form onSubmit={handleConnectWithToken} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-300">
                      Token de Acesso Pessoal (GitHub Token) <span className="text-sky-400">*</span>
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showToken ? 'text' : 'password'}
                        required
                        placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                        value={tokenInput}
                        onChange={(e) => {
                          setTokenInput(e.target.value);
                          setAuthError(null);
                        }}
                        className="w-full bg-slate-900 border border-slate-700 focus:border-sky-500 focus:ring-1 focus:ring-sky-500 rounded-xl pl-10 pr-10 py-3 text-xs font-mono text-slate-100 placeholder-slate-500 outline-none transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowToken(!showToken)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-200 transition-colors"
                        title={showToken ? 'Ocultar token' : 'Mostrar token'}
                      >
                        {showToken ? <EyeOff className="w-4 h-4 text-sky-400" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isConnecting || !tokenInput.trim()}
                    className="w-full py-3.5 px-6 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-50 text-white font-extrabold text-xs sm:text-sm rounded-2xl shadow-xl shadow-sky-500/20 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
                  >
                    {isConnecting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Verificando Token...</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="w-4 h-4" />
                        <span>Conectar por Token</span>
                      </>
                    )}
                  </button>
                </form>

                <div className="pt-2 border-t border-slate-900 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Seu token fica salvo apenas localmente no seu navegador</span>
                </div>
              </div>
            </div>
          ) : (
            /* STEP 2: Connected Profile & Repository Configuration (Nome & Público/Privado) */
            <div className="space-y-4 animate-fadeIn">
              
              {/* Connected Profile Badge */}
              <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={authData.user.avatar_url}
                    alt={authData.user.login}
                    className="w-9 h-9 rounded-full border border-sky-400/40 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs sm:text-sm text-slate-100 truncate">
                        {authData.user.name || authData.user.login}
                      </span>
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded-full font-bold">
                        Token Ativo
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono block truncate">
                      @{authData.user.login}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDisconnect}
                  title="Desconectar token"
                  className="p-1.5 hover:bg-slate-800 text-slate-500 hover:text-rose-400 rounded-lg text-xs transition-colors flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">Trocar Token</span>
                </button>
              </div>

              {/* Success Notification */}
              {syncSuccessUrl && (
                <div className="bg-emerald-950/40 border border-emerald-500/40 p-4 rounded-2xl space-y-2 animate-fadeIn">
                  <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs sm:text-sm">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Projeto exportado para o GitHub com sucesso!</span>
                  </div>
                  <p className="text-xs text-emerald-200/80">
                    Todos os {project.files.length} arquivo(s) foram enviados para o repositório.
                  </p>
                  <div className="pt-1">
                    <a
                      href={syncSuccessUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow transition-all active:scale-95"
                    >
                      <Github className="w-4 h-4" />
                      <span>Abrir Repositório no GitHub</span>
                      <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
                    </a>
                  </div>
                </div>
              )}

              {/* Sync Error */}
              {syncError && (
                <div className="p-3 bg-rose-950/60 border border-rose-900/60 rounded-xl text-xs text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-rose-200">Erro:</p>
                    <p>{syncError}</p>
                  </div>
                </div>
              )}

              {/* Export Form: Name, Public/Private & Commit Message */}
              <form onSubmit={handleExportAndLink} className="space-y-4">
                
                {/* If already linked, show current link */}
                {project.githubRepo ? (
                  <div className="bg-slate-950 p-4 rounded-2xl border border-sky-500/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="p-2 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20 shrink-0">
                          <FolderGit2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] text-slate-500 uppercase font-bold block">Repositório Vinculado</span>
                          <a
                            href={project.githubRepo.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs sm:text-sm font-bold text-sky-400 hover:text-sky-300 hover:underline flex items-center gap-1 truncate"
                          >
                            <span className="truncate">{project.githubRepo.fullName}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleUnlink}
                        title="Desvincular repositório"
                        className="p-1.5 hover:bg-slate-800 text-slate-500 hover:text-amber-400 rounded-lg text-xs flex items-center gap-1 transition-colors shrink-0"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline text-[11px]">Desvincular</span>
                      </button>
                    </div>

                    <div className="text-[11px] text-slate-400 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
                      <span>Última sincronização:</span>
                      <strong className="text-slate-200">{project.githubRepo.lastSyncedAt || 'Recentemente'}</strong>
                    </div>
                  </div>
                ) : (
                  /* Repository Naming Inputs & Public/Private Switch */
                  <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1.5">
                        Nome do Repositório <span className="text-sky-400">*</span>
                      </label>
                      <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 focus-within:border-sky-500 rounded-xl px-3 py-2 text-xs">
                        <span className="text-slate-500 font-mono select-none">{authData.user.login}/</span>
                        <input
                          type="text"
                          required
                          placeholder="meu-projeto-web"
                          value={repoName}
                          onChange={(e) => setRepoName(e.target.value)}
                          className="bg-transparent text-slate-100 font-mono flex-1 outline-none font-bold"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        O repositório será criado no seu perfil com este nome.
                      </p>
                    </div>

                    {/* Visibility Toggle: Público / Privado */}
                    <div>
                      <label className="block text-xs font-bold text-slate-200 mb-1.5">
                        Visibilidade do Repositório
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setIsPrivateRepo(false)}
                          className={`p-3 rounded-2xl border text-left transition-all ${
                            !isPrivateRepo
                              ? 'bg-sky-500/15 border-sky-500/60 text-sky-200'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold text-xs">
                            <Globe className="w-4 h-4 text-emerald-400" />
                            <span>Público</span>
                            {!isPrivateRepo && <CheckCircle2 className="w-3.5 h-3.5 ml-auto text-sky-400" />}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1">Qualquer pessoa pode ver</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsPrivateRepo(true)}
                          className={`p-3 rounded-2xl border text-left transition-all ${
                            isPrivateRepo
                              ? 'bg-amber-500/15 border-amber-500/60 text-amber-200'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold text-xs">
                            <Lock className="w-4 h-4 text-amber-400" />
                            <span>Privado</span>
                            {isPrivateRepo && <CheckCircle2 className="w-3.5 h-3.5 ml-auto text-amber-400" />}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1">Apenas você pode ver</p>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Commit Message Box */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Mensagem de Envio
                  </label>
                  <input
                    type="text"
                    value={commitMessage}
                    onChange={(e) => setCommitMessage(e.target.value)}
                    placeholder="Atualização do projeto"
                    className="w-full bg-slate-950 border border-slate-700 focus:border-sky-500 rounded-xl px-3.5 py-2 text-xs text-slate-100 outline-none"
                  />
                </div>

                {/* Progress bar while uploading files */}
                {isSyncing && syncProgress && (
                  <div className="bg-slate-950 p-3.5 rounded-2xl border border-sky-500/30 space-y-2 animate-fadeIn">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-bold flex items-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-400" />
                        Sincronizando com o GitHub...
                      </span>
                      <span className="text-sky-400 font-mono font-bold">
                        {syncProgress.current} / {syncProgress.total}
                      </span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                      <div
                        className="bg-gradient-to-r from-sky-500 to-blue-600 h-full transition-all duration-200"
                        style={{
                          width: `${Math.min(100, (syncProgress.current / Math.max(1, syncProgress.total)) * 100)}%`,
                        }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-400 block font-mono truncate">
                      Enviando: {syncProgress.file}
                    </span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all"
                  >
                    Fechar
                  </button>

                  <button
                    type="submit"
                    disabled={isSyncing || (!project.githubRepo && !repoName.trim())}
                    className="px-5 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 disabled:opacity-50 text-white font-extrabold text-xs rounded-xl shadow-lg flex items-center gap-2 active:scale-95 transition-all"
                  >
                    {isSyncing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Enviando...</span>
                      </>
                    ) : project.githubRepo ? (
                      <>
                        <UploadCloud className="w-4 h-4" />
                        <span>Sincronizar com GitHub</span>
                      </>
                    ) : (
                      <>
                        <Github className="w-4 h-4" />
                        <span>Confirmar e Exportar</span>
                      </>
                    )}
                  </button>
                </div>

              </form>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-950 px-5 py-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <span className="flex items-center gap-1 font-semibold text-slate-400">
            <Github className="w-3.5 h-3.5" />
            Studio PC
          </span>
          <span>Conexão via Token</span>
        </div>

      </div>

      {/* Confirmation Sub-Modal (replaces window.confirm) */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm w-full shadow-2xl space-y-4 text-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-500/15 text-amber-400 border border-amber-500/30 rounded-xl shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white">{confirmDialog.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{confirmDialog.description}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-all"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl shadow-lg transition-all active:scale-95"
              >
                {confirmDialog.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
