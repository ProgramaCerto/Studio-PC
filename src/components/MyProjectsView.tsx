import React, { useState } from 'react';
import { Folder, Plus, Download, Trash2, Copy, Code2, Calendar, Terminal, Play, Globe, Lock, MoreVertical, Info, Hash, Check, Github, Link2 } from 'lucide-react';
import { Project } from '../types';

interface MyProjectsViewProps {
  savedProjects: Project[];
  onOpenProject: (project: Project) => void;
  onExecuteProject: (project: Project) => void;
  onTogglePublishProject?: (project: Project) => void;
  onCreateNewProject: () => void;
  onDeleteProject: (projectId: string) => void;
  onDuplicateProject: (project: Project) => void;
  onExportProjectJson: (project: Project) => void;
  onOpenProjectInfo?: (project: Project) => void;
  onOpenGitHubExport?: (project: Project) => void;
}

export const MyProjectsView: React.FC<MyProjectsViewProps> = ({
  savedProjects,
  onOpenProject,
  onExecuteProject,
  onTogglePublishProject,
  onCreateNewProject,
  onDeleteProject,
  onDuplicateProject,
  onExportProjectJson,
  onOpenProjectInfo,
  onOpenGitHubExport,
}) => {
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyProjectId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex-1 bg-slate-950 text-slate-100 overflow-y-auto p-4 sm:p-8 select-none">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900 p-6 rounded-3xl border border-slate-800 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-sky-500/10 text-sky-400 rounded-2xl border border-sky-500/20">
              <Folder className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-100">Projetos Salvos</h1>
              <p className="text-xs text-slate-400">Seus projetos locais armazenados com segurança</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onCreateNewProject}
              className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl shadow flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Projeto</span>
            </button>
          </div>
        </div>

        {/* Saved Projects Grid */}
        {savedProjects.length === 0 ? (
          <div className="bg-slate-900 rounded-3xl p-12 text-center border border-dashed border-slate-800 space-y-3">
            <Terminal className="w-12 h-12 text-slate-600 mx-auto" />
            <h3 className="font-bold text-slate-200 text-base">Nenhum projeto salvo no momento</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Crie um novo projeto do zero ou selecione um modelo na aba Explorar.
            </p>
            <button
              onClick={onCreateNewProject}
              className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs px-5 py-2.5 rounded-xl shadow transition-all"
            >
              Criar Novo Projeto
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedProjects.map((proj) => (
              <div
                key={proj.id}
                className="bg-slate-900 rounded-2xl border border-slate-800 hover:border-sky-500/50 p-5 shadow-lg transition-all flex flex-col justify-between group relative"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Terminal className="w-5 h-5 text-sky-400 shrink-0" />
                      <span className="text-[10px] font-mono bg-slate-950 text-slate-400 border border-slate-800 px-2 py-0.5 rounded">
                        {proj.files.length} arquivo(s)
                      </span>
                      {/* Project ID Badge */}
                      <button
                        onClick={(e) => handleCopyProjectId(e, proj.id)}
                        className="text-[10px] font-mono bg-slate-950 hover:bg-slate-800 text-sky-400 border border-slate-800 hover:border-sky-500/40 px-2 py-0.5 rounded flex items-center gap-1 transition-all active:scale-95"
                        title="Clique para copiar o ID do Projeto"
                      >
                        <Hash className="w-2.5 h-2.5 text-sky-400" />
                        <span className="truncate max-w-[110px]">ID: {proj.id}</span>
                        {copiedId === proj.id ? (
                          <Check className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Copy className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {/* Public / Private Badge */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onTogglePublishProject) onTogglePublishProject(proj);
                        }}
                        title={proj.isPublic ? 'Projeto é Público (Clique para alterar)' : 'Projeto é Privado (Clique para Publicar)'}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1 border transition-all active:scale-95 ${
                          proj.isPublic
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/30'
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        {proj.isPublic ? (
                          <>
                            <Globe className="w-3 h-3 text-emerald-400" />
                            <span>Público</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3 text-amber-400" />
                            <span>Privado</span>
                          </>
                        )}
                      </button>

                      {/* 3 Dots Menu Button */}
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(activeMenuId === proj.id ? null : proj.id);
                          }}
                          className="p-1.5 bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 rounded-lg transition-colors"
                          title="Mais Opções"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {/* Dropdown Menu */}
                        {activeMenuId === proj.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 top-8 z-30 w-52 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl py-1.5 text-xs text-slate-200 space-y-0.5 animate-fadeIn"
                          >
                             <button
                              onClick={() => {
                                setActiveMenuId(null);
                                if (onOpenProjectInfo) onOpenProjectInfo(proj);
                              }}
                              className="w-full text-left px-3.5 py-2 hover:bg-slate-800 flex items-center gap-2 font-medium text-slate-200"
                            >
                              <Info className="w-4 h-4 text-sky-400" />
                              <span>Informações do Projeto</span>
                            </button>

                            <button
                              onClick={(e) => {
                                setActiveMenuId(null);
                                e.stopPropagation();
                                const url = `${window.location.origin}/${proj.id}`;
                                navigator.clipboard.writeText(url);
                                setCopiedId(proj.id);
                                setTimeout(() => setCopiedId(null), 2000);
                              }}
                              className="w-full text-left px-3.5 py-2 hover:bg-slate-800 flex items-center gap-2 font-medium text-slate-300"
                            >
                              <Link2 className="w-4 h-4 text-sky-400" />
                              <span>Copiar Link Direto</span>
                            </button>

                            <button
                              onClick={(e) => {
                                setActiveMenuId(null);
                                handleCopyProjectId(e, proj.id);
                              }}
                              className="w-full text-left px-3.5 py-2 hover:bg-slate-800 flex items-center gap-2 font-medium text-slate-300"
                            >
                              <Hash className="w-4 h-4 text-sky-400" />
                              <span>Copiar ID do Projeto</span>
                            </button>

                            <button
                              onClick={() => {
                                setActiveMenuId(null);
                                onDuplicateProject(proj);
                              }}
                              className="w-full text-left px-3.5 py-2 hover:bg-slate-800 flex items-center gap-2 font-medium text-slate-300"
                            >
                              <Copy className="w-4 h-4 text-slate-400" />
                              <span>Duplicar Projeto</span>
                            </button>

                            <button
                              onClick={() => {
                                setActiveMenuId(null);
                                onExportProjectJson(proj);
                              }}
                              className="w-full text-left px-3.5 py-2 hover:bg-slate-800 flex items-center gap-2 font-medium text-slate-300"
                            >
                              <Download className="w-4 h-4 text-slate-400" />
                              <span>Exportar Projeto (.json)</span>
                            </button>

                            {onOpenGitHubExport && (
                              <button
                                onClick={() => {
                                  setActiveMenuId(null);
                                  onOpenGitHubExport(proj);
                                }}
                                className={`w-full text-left px-3.5 py-2 hover:bg-slate-800 flex items-center gap-2 font-medium ${
                                  proj.githubRepo ? 'text-emerald-400' : 'text-slate-300'
                                }`}
                              >
                                <Github className="w-4 h-4" />
                                <span>{proj.githubRepo ? 'Sincronizar GitHub' : 'Exportar para o GitHub'}</span>
                              </button>
                            )}

                            <button
                              onClick={() => {
                                setActiveMenuId(null);
                                if (onTogglePublishProject) onTogglePublishProject(proj);
                              }}
                              className="w-full text-left px-3.5 py-2 hover:bg-slate-800 flex items-center gap-2 font-medium text-slate-300"
                            >
                              {proj.isPublic ? (
                                <>
                                  <Lock className="w-4 h-4 text-amber-400" />
                                  <span>Tornar Privado</span>
                                </>
                              ) : (
                                <>
                                  <Globe className="w-4 h-4 text-emerald-400" />
                                  <span>Tornar Público</span>
                                </>
                              )}
                            </button>

                            <div className="my-1 border-t border-slate-800" />

                            <button
                              onClick={() => {
                                setActiveMenuId(null);
                                if (confirm(`Excluir o projeto "${proj.title}"?`)) {
                                  onDeleteProject(proj.id);
                                }
                              }}
                              className="w-full text-left px-3.5 py-2 hover:bg-rose-950/40 text-rose-400 flex items-center gap-2 font-medium"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>Excluir Projeto</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <h3
                    onClick={() => {
                      if (onOpenProjectInfo) onOpenProjectInfo(proj);
                    }}
                    className="font-bold text-slate-100 text-base mb-1 group-hover:text-sky-400 cursor-pointer transition-colors"
                  >
                    {proj.title}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                    {proj.description || 'Sem descrição cadastrada.'}
                  </p>
                </div>

                <div>
                  <div className="text-[11px] text-slate-500 mb-3 flex items-center gap-1 font-mono">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Criado em: {proj.createdAt || proj.updatedAt}</span>
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-1.5">
                    <button
                      onClick={() => onOpenProject(proj)}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs py-2 px-2.5 rounded-xl shadow flex items-center justify-center gap-1 transition-all active:scale-95"
                      title="Abrir projeto no editor de código"
                    >
                      <Code2 className="w-3.5 h-3.5 text-sky-400" />
                      <span>Abrir</span>
                    </button>

                    <button
                      onClick={() => onExecuteProject(proj)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-2.5 rounded-xl shadow flex items-center justify-center gap-1 transition-all active:scale-95 border border-emerald-500/30"
                      title="Executar projeto imediatamente"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Executar</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
};
