import React, { useState } from 'react';
import {
  Play,
  Save,
  Download,
  Code2,
  Check,
  MoreVertical,
  X,
  ChevronDown,
  Info,
  Github,
} from 'lucide-react';

interface NavbarProps {
  activeTab?: 'editor' | 'explore' | 'my-projects';
  setActiveTab?: (tab: 'editor' | 'explore' | 'my-projects') => void;
  projectTitle: string;
  setProjectTitle?: (title: string) => void;
  projectId?: string;
  isPublic?: boolean;
  onTogglePublish?: () => void;
  onRunProject: () => void;
  onStopProject?: () => void;
  onSaveProject: () => void;
  onRemixProject?: () => void;
  onExportZip: () => void;
  onOpenShareModal?: () => void;
  onOpenGitHubExport?: () => void;
  onOpenProjectInfo?: () => void;
  isRunning: boolean;
  isSavedRecently: boolean;
  onToggleMobileFiles?: () => void;
  userName?: string;
  userUsername?: string;
  userEmail?: string;
  userAvatarUrl?: string;
  isGitHubLinked?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  projectTitle,
  onRunProject,
  onSaveProject,
  onExportZip,
  onOpenGitHubExport,
  onOpenProjectInfo,
  isRunning,
  isSavedRecently,
  userName = 'Usuário',
  userUsername = 'usuario',
  userEmail = '',
  userAvatarUrl,
  isGitHubLinked = false,
}) => {
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const displayName = userName?.trim() || 'Usuário';
  const userInitial = displayName.replace(/^@/, '').charAt(0).toUpperCase() || 'U';
  const cleanHandle = (
    userUsername ||
    (userEmail ? userEmail.split('@')[0] : '') ||
    displayName.toLowerCase().replace(/\s+/g, '_')
  )
    .replace(/^@/, '')
    .trim();

  return (
    <>
      <header className="bg-slate-900 text-slate-100 border-b border-slate-800 shadow-lg sticky top-0 z-40 select-none">
        <div className="max-w-full mx-auto px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2">
          
          {/* Left: Studio PC Icon + Brand Name + Fixed Project Title */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            {/* Brand Icon & Title */}
            <div className="flex items-center gap-2 text-white shrink-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center shadow-md border border-sky-400/40 shrink-0">
                <Code2 className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
              <div className="hidden sm:flex flex-col leading-none">
                <span className="text-sm font-extrabold tracking-tight text-slate-100">
                  Studio PC
                </span>
                <span className="text-[9px] font-bold uppercase tracking-widest text-sky-400">
                  Editor Integrado
                </span>
              </div>
            </div>

            <div className="h-5 w-px bg-slate-800 shrink-0" />

            {/* Fixed Project Title */}
            <div className="flex items-center gap-1.5 min-w-0">
              <div
                title={`Projeto: ${projectTitle}`}
                className="font-bold text-xs text-slate-200 bg-slate-950/90 px-2.5 sm:px-3 py-1.5 rounded-lg max-w-[140px] sm:max-w-[220px] md:max-w-[280px] truncate border border-slate-800 select-none"
              >
                {projectTitle}
              </div>
            </div>
          </div>

          {/* Right: Save, Run, Profile Avatar Card, and 3-Dots Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            
            {/* Salvar Button */}
            <button
              type="button"
              onClick={onSaveProject}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl font-bold text-xs transition-all border active:scale-95 ${
                isSavedRecently
                  ? 'bg-emerald-600/20 text-emerald-400 border-emerald-500/40'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              title="Salvar Projeto"
            >
              {isSavedRecently ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Save className="w-3.5 h-3.5 text-sky-400" />
              )}
              <span className="hidden md:inline">{isSavedRecently ? 'Salvo!' : 'Salvar'}</span>
            </button>

            {/* Executar Button (Icon Only) */}
            <button
              type="button"
              onClick={onRunProject}
              title="Executar Projeto"
              className={`flex items-center justify-center bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 active:scale-95 text-white p-2 rounded-xl font-extrabold text-xs shadow-md shadow-emerald-950/50 transition-all border border-emerald-400/30 shrink-0 ${
                isRunning ? 'ring-2 ring-emerald-400/50' : ''
              }`}
            >
              <Play className="w-4 h-4 fill-white" />
            </button>

            {/* User Profile Avatar & Dropdown Card (Shows ONLY Avatar + Name + @username) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsProfileDropdownOpen(!isProfileDropdownOpen);
                  setIsMoreMenuOpen(false);
                }}
                title={`Perfil de ${displayName}`}
                className="flex items-center gap-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 p-1 sm:px-2.5 sm:py-1 rounded-xl transition-all select-none shrink-0 active:scale-95 group"
              >
                {userAvatarUrl ? (
                  <img
                    src={userAvatarUrl}
                    alt={displayName}
                    className="w-7 h-7 sm:w-6.5 sm:h-6.5 rounded-full object-cover ring-1 ring-sky-400/40 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 sm:w-6.5 sm:h-6.5 rounded-full bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center font-extrabold text-xs sm:text-[11px] text-white shadow-sm ring-1 ring-sky-400/40 shrink-0">
                    {userInitial}
                  </div>
                )}
                <span className="text-xs font-bold text-slate-200 hidden sm:inline truncate max-w-[100px] md:max-w-[130px] group-hover:text-white">
                  {displayName}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 hidden sm:block transition-transform duration-200 ${
                    isProfileDropdownOpen ? 'rotate-180 text-sky-400' : 'group-hover:text-slate-200'
                  }`}
                />
              </button>

              {isProfileDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsProfileDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-60 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-3.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="flex items-center gap-3 p-2.5 bg-slate-950/90 rounded-xl border border-slate-800/80">
                      {userAvatarUrl ? (
                        <img
                          src={userAvatarUrl}
                          alt={displayName}
                          className="w-11 h-11 rounded-full object-cover ring-2 ring-sky-500/40 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-sky-500 via-blue-600 to-indigo-600 flex items-center justify-center font-extrabold text-base text-white shadow ring-2 ring-sky-400/40 shrink-0">
                          {userInitial}
                        </div>
                      )}
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-sm font-extrabold text-slate-100 truncate">
                          {displayName}
                        </span>
                        <span className="text-xs font-mono font-semibold text-sky-400 truncate mt-0.5">
                          @{cleanHandle || 'usuario'}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 3-Dots Button (More Options: Informações do Projeto, Exportar ZIP, Exportar GitHub) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsMoreMenuOpen(!isMoreMenuOpen);
                  setIsProfileDropdownOpen(false);
                }}
                className="p-2 bg-slate-950 hover:bg-slate-800 rounded-xl text-slate-300 hover:text-white border border-slate-800 active:scale-95 transition-all"
                title="Mais Opções"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {/* Desktop Dropdown for 3-Dots */}
              {isMoreMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40 hidden sm:block"
                    onClick={() => setIsMoreMenuOpen(false)}
                  />
                  <div className="hidden sm:block absolute right-0 mt-2 w-60 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-2 z-50 space-y-1 animate-in fade-in zoom-in-95 duration-150">
                    {onOpenProjectInfo && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenProjectInfo();
                          setIsMoreMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors text-left"
                      >
                        <Info className="w-4 h-4 text-sky-400 shrink-0" />
                        <span>Informações do Projeto</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onExportZip();
                        setIsMoreMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors text-left"
                    >
                      <Download className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Exportar projeto (.ZIP)</span>
                    </button>

                    {onOpenGitHubExport && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenGitHubExport();
                          setIsMoreMenuOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <Github className="w-4 h-4 text-slate-100 shrink-0" />
                          <span>Exportar para GitHub</span>
                        </div>
                        {isGitHubLinked && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" title="Vinculado ao GitHub" />
                        )}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Mobile Drawer for 3-Dots Menu */}
      {isMoreMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end sm:hidden animate-in fade-in duration-200"
          onClick={() => setIsMoreMenuOpen(false)}
        >
          <div
            className="bg-slate-900 border-l border-slate-800 w-72 max-w-[85vw] h-full p-5 flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="font-extrabold text-sm text-slate-100">Opções do Projeto</h3>
                <button
                  type="button"
                  onClick={() => setIsMoreMenuOpen(false)}
                  className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2.5">
                {onOpenProjectInfo && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProjectInfo();
                      setIsMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 bg-slate-950 border border-slate-800 hover:border-sky-500/40 p-3.5 rounded-2xl text-xs font-bold text-slate-100 active:scale-95 transition-all"
                  >
                    <Info className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Informações do Projeto</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onExportZip();
                    setIsMoreMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 bg-slate-950 border border-slate-800 hover:border-emerald-500/40 p-3.5 rounded-2xl text-xs font-bold text-slate-100 active:scale-95 transition-all"
                >
                  <Download className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Exportar projeto (.ZIP)</span>
                </button>

                {onOpenGitHubExport && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenGitHubExport();
                      setIsMoreMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 bg-slate-950 border border-slate-800 hover:border-slate-700 p-3.5 rounded-2xl text-xs font-bold text-slate-100 active:scale-95 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <Github className="w-4 h-4 text-white shrink-0" />
                      <span>Exportar para GitHub</span>
                    </div>
                    {isGitHubLinked && (
                      <span className="text-[10px] font-extrabold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/30">
                        Vinculado
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

