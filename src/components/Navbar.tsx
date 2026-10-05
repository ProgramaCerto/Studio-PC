import React, { useState } from 'react';
import { Play, Save, Share2, Download, Sparkles, Folder, Compass, Code2, Check, Terminal, MoreVertical, X, Globe, Lock, User, LogIn, ChevronDown, LogOut, Info, Github, Hash, Link2, ArrowLeft, AlertCircle } from 'lucide-react';

const LOGO_URL = 'https://2.gravatar.com/userimage/283287275/fc4a8638f5117d89f29a1064b9acd917?size=256';

interface NavbarProps {
  activeTab: 'editor' | 'explore' | 'my-projects';
  setActiveTab: (tab: 'editor' | 'explore' | 'my-projects') => void;
  projectTitle: string;
  setProjectTitle: (title: string) => void;
  projectId?: string;
  isPublic?: boolean;
  onTogglePublish?: () => void;
  onRunProject: () => void;
  onStopProject?: () => void;
  onSaveProject: () => void;
  onRemixProject: () => void;
  onExportZip: () => void;
  onOpenShareModal: () => void;
  onOpenGitHubExport?: () => void;
  onOpenLoginModal?: () => void;
  onOpenProfileModal?: () => void;
  onLogout?: () => void;
  onOpenProjectInfo?: () => void;
  isRunning: boolean;
  isSavedRecently: boolean;
  onToggleMobileFiles?: () => void;
  userName?: string;
  userEmail?: string;
  isLoggedIn?: boolean;
  isGitHubLinked?: boolean;
  isGuest?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  projectTitle,
  setProjectTitle,
  projectId = '',
  isPublic = false,
  onTogglePublish,
  onRunProject,
  onStopProject,
  onSaveProject,
  onRemixProject,
  onExportZip,
  onOpenShareModal,
  onOpenGitHubExport,
  onOpenLoginModal,
  onOpenProfileModal,
  onLogout,
  onOpenProjectInfo,
  isRunning,
  isSavedRecently,
  onToggleMobileFiles,
  userName = 'Convidado',
  userEmail = 'convidado@estudio.com',
  isLoggedIn = false,
  isGitHubLinked = false,
  isGuest = false,
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const projectUrl = typeof window !== 'undefined' && projectId
    ? `${window.location.origin}/${projectId}`
    : '';

  const handleCopyId = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!projectId) return;
    navigator.clipboard.writeText(projectId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!projectUrl) return;
    navigator.clipboard.writeText(projectUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const userInitial = userName.trim().replace(/^@/, '').charAt(0) || 'u';

  return (
    <>
      <header className="bg-slate-950 text-slate-100 border-b border-slate-800 shadow-lg sticky top-0 z-40 select-none">
        <div className="max-w-full mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
          
          {/* Left: Brand Logo & Desktop Navigation Tabs */}
          <div className="flex items-center gap-3">
            <div 
              onClick={() => setActiveTab('my-projects')}
              className="flex items-center gap-2.5 cursor-pointer text-white hover:opacity-90 transition-opacity"
            >
              <img 
                src={LOGO_URL} 
                alt="Logo Studio PC" 
                className="w-9 h-9 rounded-xl object-cover shadow-md border border-sky-400/40 shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className="flex flex-col leading-none">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-100">Studio PC</span>
              </div>
            </div>

            {/* Desktop Navigation Tabs */}
            <nav className="hidden md:flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setActiveTab('my-projects')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'my-projects'
                    ? 'bg-sky-500 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Folder className="w-3.5 h-3.5" />
                <span>Projetos</span>
              </button>

              <button
                onClick={() => setActiveTab('explore')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'explore'
                    ? 'bg-sky-500 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Explorar</span>
              </button>

              {activeTab === 'editor' && (
                <button
                  onClick={() => setActiveTab('editor')}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-500 text-white shadow"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Editor</span>
                </button>
              )}
            </nav>
          </div>

          {/* Center: Title & Executar Controls */}
          <div className="flex items-center gap-2">
            {activeTab === 'editor' && (
              <>
                {/* Botão Sair do Projeto -> /projetos */}
                <button
                  onClick={() => setActiveTab('my-projects')}
                  title="Sair deste projeto e voltar para /projetos"
                  className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-2 sm:px-3 py-1.5 rounded-xl font-bold text-xs border border-slate-800 transition-all active:scale-95 shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Projetos</span>
                </button>

                {/* Run / Executar Control - Icon only on mobile, Icon+Text on sm+ */}
                <button
                  onClick={onRunProject}
                  title="Executar Projeto (Abre a Tela de Execução)"
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-2.5 sm:px-4 py-1.5 rounded-xl font-bold text-xs shadow-md transition-all border border-emerald-500/40 shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span className="hidden sm:inline">Executar</span>
                </button>

                {/* Editable Title & Public/Private Badge */}
                <div className="relative hidden md:flex items-center gap-1.5">
                  {isEditingTitle ? (
                    <input
                      type="text"
                      value={projectTitle}
                      onChange={(e) => setProjectTitle(e.target.value)}
                      onBlur={() => setIsEditingTitle(false)}
                      onKeyDown={(e) => e.key === 'Enter' && setIsEditingTitle(false)}
                      autoFocus
                      className="bg-slate-800 border border-sky-400 text-slate-100 font-semibold px-2.5 py-1 rounded-lg text-xs outline-none max-w-[120px] md:max-w-[160px]"
                    />
                  ) : (
                    <span
                      onClick={() => setIsEditingTitle(true)}
                      title="Clique para renomear o projeto"
                      className="font-semibold text-xs text-slate-300 hover:text-white bg-slate-900/80 hover:bg-slate-800 px-2.5 py-1.5 rounded-lg cursor-pointer max-w-[120px] md:max-w-[160px] truncate border border-slate-800 transition-colors"
                    >
                      {projectTitle}
                    </span>
                  )}

                  {/* Visibility Status Badge */}
                  <button
                    onClick={onTogglePublish}
                    title={isPublic ? 'Projeto é Público (Clique para Despublicar)' : 'Projeto é Privado (Clique para Publicar)'}
                    className={`px-2 py-1 rounded-lg text-[10px] font-extrabold flex items-center gap-1 transition-all active:scale-95 border ${
                      isPublic
                        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/30'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {isPublic ? <Globe className="w-3 h-3 text-emerald-400" /> : <Lock className="w-3 h-3 text-amber-400" />}
                    <span>{isPublic ? 'Público' : 'Privado'}</span>
                  </button>

                  {/* Project ID & Direct Link copy badge (Oculto para convidados, pois projetos não são persistidos na nuvem) */}
                  {isGuest ? (
                    <div
                      title="Modo Convidado: Projetos não são salvos na nuvem e não possuem um identificador permanente."
                      className="hidden xl:flex items-center gap-1 bg-amber-500/10 border border-amber-500/30 text-amber-300 px-2 py-1 rounded-lg text-[10px] font-mono select-none"
                    >
                      <AlertCircle className="w-3 h-3 text-amber-400 shrink-0" />
                      <span className="font-semibold">Projeto Convidado</span>
                    </div>
                  ) : (
                    projectId && (
                      <button
                        onClick={handleCopyLink}
                        title={`ID do Projeto: ${projectId}. Clique para copiar o link direto completo`}
                        className="hidden xl:flex items-center gap-1 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-sky-500/40 text-slate-300 hover:text-sky-400 px-2 py-1 rounded-lg text-[10px] font-mono transition-all active:scale-95"
                      >
                        <Hash className="w-3 h-3 text-sky-400" />
                        <span className="font-bold">{projectId}</span>
                        {copiedLink ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Link2 className="w-3 h-3 text-slate-400 group-hover:text-sky-400" />
                        )}
                      </button>
                    )
                  )}
                </div>
              </>
            )}
          </div>

          {/* Right: Actions & User Profile Badge */}
          <div className="flex items-center gap-1.5">
            {activeTab === 'editor' && (
              <>
                {/* Salvar Button - Icon only on mobile, Icon+Text on sm+ */}
                <button
                  onClick={onSaveProject}
                  className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg font-bold text-xs transition-all border active:scale-95 ${
                    isSavedRecently
                      ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/40'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-800'
                  }`}
                  title="Salvar alterações do projeto"
                >
                  {isSavedRecently ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5 text-sky-400" />}
                  <span className="hidden sm:inline">{isSavedRecently ? 'Salvo' : 'Salvar'}</span>
                </button>

                {/* Desktop Extra Action Buttons */}
                <div className="hidden lg:flex items-center gap-1.5">
                  <button
                    onClick={onRemixProject}
                    title="Clonar este projeto para edição"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold text-xs bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Clonar</span>
                  </button>

                  <button
                    onClick={onOpenShareModal}
                    title="Exportar código fonte e backup"
                    className="px-3 py-1.5 rounded-lg font-bold text-xs bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 transition-all flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-300" />
                    <span>Exportar</span>
                  </button>

                  {onOpenGitHubExport && (
                    <button
                      onClick={onOpenGitHubExport}
                      title={isGitHubLinked ? "Sincronizar com repositório GitHub" : "Exportar e vincular projeto ao GitHub"}
                      className={`px-3 py-1.5 rounded-lg font-bold text-xs border transition-all flex items-center gap-1.5 ${
                        isGitHubLinked
                          ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-600/30'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-800'
                      }`}
                    >
                      <Github className="w-3.5 h-3.5" />
                      <span>{isGitHubLinked ? 'GitHub (Vinculado)' : 'GitHub'}</span>
                    </button>
                  )}
                </div>

                {/* 3-Dots Button (More Options for Mobile & Small Screens) */}
                <button
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="lg:hidden p-1.5 bg-slate-900 hover:bg-slate-800 rounded-lg text-slate-300 border border-slate-800 active:scale-95 transition-all"
                  title="Mais Opções"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </>
            )}

            {/* User Profile / Login Badge Button & Dropdown Menu */}
            <div className="relative">
              <button
                onClick={() => {
                  if (isLoggedIn) {
                    setIsProfileDropdownOpen(!isProfileDropdownOpen);
                  } else {
                    if (onOpenLoginModal) onOpenLoginModal();
                  }
                }}
                title={isLoggedIn ? `Perfil de ${userName}` : 'Fazer Login / Criar Conta'}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 p-1 sm:px-2.5 sm:py-1 rounded-xl transition-all select-none shrink-0 active:scale-95 group"
              >
                {isLoggedIn ? (
                  <>
                    <div className="w-7 h-7 sm:w-6.5 sm:h-6.5 rounded-full bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center font-extrabold text-xs sm:text-[11px] text-white shadow-sm ring-1 ring-sky-400/40 shrink-0">
                      {userInitial}
                    </div>
                    <span className="text-xs font-bold text-slate-200 hidden sm:inline truncate max-w-[100px] md:max-w-[130px] group-hover:text-white">
                      {userName}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 hidden sm:block transition-transform duration-200 ${isProfileDropdownOpen ? 'rotate-180 text-sky-400' : 'group-hover:text-slate-200'}`} />
                  </>
                ) : (
                  <>
                    <div className="w-7 h-7 sm:w-6.5 sm:h-6.5 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0 border border-sky-500/40">
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-sky-400 hidden sm:inline">
                      Entrar
                    </span>
                  </>
                )}
              </button>

              {/* Profile Dropdown Menu */}
              {isLoggedIn && isProfileDropdownOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setIsProfileDropdownOpen(false)} 
                  />
                  <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-3">
                    {/* User Info */}
                    <div className="flex items-center gap-2.5 p-2 bg-slate-950/60 rounded-xl border border-slate-800/80">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center font-extrabold text-sm text-white shadow ring-1 ring-sky-400/40 shrink-0">
                        {userInitial}
                      </div>
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-xs font-bold text-slate-100 truncate">{userName}</span>
                        <span className="text-[11px] font-medium text-slate-400 truncate">{userEmail || 'Modo Convidado'}</span>
                      </div>
                    </div>

                    <div className="h-px bg-slate-800/80" />

                    {/* Manage Profile Option */}
                    <button
                      onClick={() => {
                        setIsProfileDropdownOpen(false);
                        if (onOpenProfileModal) onOpenProfileModal();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-200 hover:text-white hover:bg-slate-800/80 border border-transparent hover:border-slate-700 transition-all active:scale-95"
                    >
                      <User className="w-4 h-4 text-sky-400 shrink-0" />
                      <span>Gerenciar Perfil</span>
                    </button>

                    {/* Logout Option */}
                    <button
                      onClick={() => {
                        setIsProfileDropdownOpen(false);
                        if (onLogout) onLogout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 border border-transparent hover:border-rose-900/40 transition-all active:scale-95"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Sair</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

        </div>
      </header>

      {/* Actions Sheet Drawer for 3-dots menu */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col justify-end lg:hidden animate-in fade-in duration-200"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div 
            className="bg-slate-900 border-t border-slate-800 rounded-t-3xl p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-sm text-slate-100">Ações e Conta</h3>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {onOpenProjectInfo && (
                <button
                  onClick={() => {
                    onOpenProjectInfo();
                    setIsMobileMenuOpen(false);
                  }}
                  className="flex items-center justify-center gap-2 bg-slate-950 border border-slate-800 hover:border-sky-500/50 p-3 rounded-2xl text-xs font-bold text-sky-400 active:scale-95 transition-all"
                >
                  <Info className="w-4 h-4 text-sky-400" />
                  <span>Informações do Projeto</span>
                </button>
              )}

              <button
                onClick={() => {
                  if (isLoggedIn) {
                    if (onOpenProfileModal) onOpenProfileModal();
                  } else {
                    if (onOpenLoginModal) onOpenLoginModal();
                  }
                  setIsMobileMenuOpen(false);
                }}
                className="flex items-center justify-center gap-2 bg-slate-950 border border-slate-800 hover:border-sky-500/50 p-3 rounded-2xl text-xs font-bold text-slate-200 active:scale-95 transition-all"
              >
                <User className="w-4 h-4 text-sky-400" />
                <span>{isLoggedIn ? `Gerenciar Perfil (${userName})` : 'Entrar / Criar Conta'}</span>
              </button>

              <button
                onClick={() => {
                  if (onTogglePublish) onTogglePublish();
                  setIsMobileMenuOpen(false);
                }}
                className={`flex items-center justify-center gap-2 p-3 rounded-2xl text-xs font-bold active:scale-95 transition-all shadow-md border ${
                  isPublic
                    ? 'bg-amber-950/60 text-amber-300 border-amber-500/40 hover:bg-amber-900/60'
                    : 'bg-sky-600 hover:bg-sky-500 text-white border-sky-400/40'
                }`}
              >
                {isPublic ? <Lock className="w-4 h-4 text-amber-400" /> : <Globe className="w-4 h-4 text-white" />}
                <span>{isPublic ? 'Despublicar Projeto' : 'Publicar Projeto'}</span>
              </button>

              <button
                onClick={() => {
                  onRemixProject();
                  setIsMobileMenuOpen(false);
                }}
                className="flex items-center justify-center gap-2 bg-slate-950 border border-slate-800 hover:border-amber-500/50 p-3 rounded-2xl text-xs font-bold text-slate-200 active:scale-95 transition-all"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Clonar Projeto</span>
              </button>

              <button
                onClick={() => {
                  onExportZip();
                  setIsMobileMenuOpen(false);
                }}
                className="flex items-center justify-center gap-2 bg-slate-950 border border-slate-800 hover:border-sky-500/50 p-3 rounded-2xl text-xs font-bold text-slate-200 active:scale-95 transition-all"
              >
                <Download className="w-4 h-4 text-sky-400" />
                <span>Exportar ZIP</span>
              </button>

              {onOpenGitHubExport && (
                <button
                  onClick={() => {
                    onOpenGitHubExport();
                    setIsMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-center gap-2 bg-slate-950 border p-3 rounded-2xl text-xs font-bold active:scale-95 transition-all ${
                    isGitHubLinked
                      ? 'border-emerald-500/50 text-emerald-300 hover:border-emerald-400'
                      : 'border-slate-800 hover:border-sky-500/50 text-slate-200'
                  }`}
                >
                  <Github className="w-4 h-4 text-white" />
                  <span>{isGitHubLinked ? 'Sincronizar GitHub' : 'Exportar GitHub'}</span>
                </button>
              )}


            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 border-t border-slate-800 backdrop-blur-xl flex items-center justify-around py-2.5 px-4 text-slate-400 select-none shadow-2xl">
        <button
          onClick={() => setActiveTab('my-projects')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold transition-all ${
            activeTab === 'my-projects' ? 'text-sky-400' : 'hover:text-slate-200'
          }`}
        >
          <Folder className="w-5 h-5" />
          <span>Projetos</span>
        </button>

        <button
          onClick={() => setActiveTab('explore')}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold transition-all ${
            activeTab === 'explore' ? 'text-sky-400' : 'hover:text-slate-200'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span>Explorar</span>
        </button>
      </nav>
    </>
  );
};
