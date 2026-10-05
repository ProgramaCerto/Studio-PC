import React, { useState } from 'react';
import { Search, Terminal, Play, Calendar, Hash, Copy, Check, Info } from 'lucide-react';
import { Project } from '../types';

interface ExploreGalleryProps {
  projects: Project[];
  onSelectProjectToEdit: (project: Project) => void;
  onExecuteProject?: (project: Project) => void;
  onCloneProject?: (project: Project) => void;
  onOpenProjectInfo?: (project: Project) => void;
  onCreateNewBlankProject?: () => void;
}

export const ExploreGallery: React.FC<ExploreGalleryProps> = ({
  projects,
  onSelectProjectToEdit,
  onExecuteProject,
  onCloneProject,
  onOpenProjectInfo,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyId = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredProjects = projects.filter((proj) => {
    const isPublic = Boolean(proj.isPublic);
    const matchesSearch =
      proj.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proj.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proj.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      proj.id.toLowerCase().includes(searchTerm.toLowerCase());
    return isPublic && matchesSearch;
  });

  return (
    <div className="flex-1 bg-slate-950 text-slate-100 overflow-y-auto p-4 sm:p-8 select-none">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Search Bar Only */}
        <div className="w-full">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar projetos públicos por nome, autor ou ID..."
              className="w-full bg-slate-900 border border-slate-800 rounded-2xl pl-11 pr-4 py-3.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500/50 transition-all shadow-inner"
            />
          </div>
        </div>

        {/* Projects Grid or Empty State */}
        {filteredProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center bg-slate-900/50 border border-slate-800/80 rounded-2xl my-8">
            <div className="w-14 h-14 bg-slate-800/80 rounded-2xl flex items-center justify-center mb-4 text-sky-400">
              <Terminal className="w-7 h-7" />
            </div>
            <h3 className="text-base font-bold text-slate-200 mb-1">Nenhum projeto público encontrado</h3>
            <p className="text-xs text-slate-400 max-w-md leading-relaxed">
              Apenas projetos definidos com o status <strong className="text-sky-400">Público</strong> são exibidos na aba Explorar. Projetos privados permanecem protegidos na sua aba "Meus Projetos".
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                className="bg-slate-900 rounded-2xl border border-slate-800 hover:border-sky-500/50 shadow-lg transition-all overflow-hidden flex flex-col group"
              >
                {/* Card Header Preview */}
                <div className="h-36 bg-slate-950 relative flex items-center justify-center p-4 border-b border-slate-800 group-hover:border-slate-700 transition-colors">
                  <div className="text-center text-slate-400">
                    <Terminal className="w-9 h-9 text-sky-400 mb-2 mx-auto" />
                    <div className="flex items-center gap-1.5 justify-center flex-wrap">
                      <span className="text-[11px] font-mono text-slate-500 bg-slate-900 px-2.5 py-1 rounded-full border border-slate-800">
                        {project.files.length} arquivo(s)
                      </span>
                      <button
                        onClick={(e) => handleCopyId(e, project.id)}
                        className="text-[10px] font-mono bg-slate-900 hover:bg-slate-800 text-sky-400 border border-slate-800 px-2.5 py-1 rounded-full flex items-center gap-1 transition-all active:scale-95"
                        title="Clique para copiar o ID do Projeto"
                      >
                        <Hash className="w-2.5 h-2.5 text-sky-400" />
                        <span>ID: {project.id}</span>
                        {copiedId === project.id ? (
                          <Check className="w-2.5 h-2.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-2.5 h-2.5 text-slate-500" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="absolute inset-0 bg-slate-950/85 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-4">
                    <button
                      onClick={() => onExecuteProject ? onExecuteProject(project) : onSelectProjectToEdit(project)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-1.5 transition-all active:scale-95 border border-emerald-500/30"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Executar</span>
                    </button>
                    <button
                      onClick={() => onCloneProject ? onCloneProject(project) : onSelectProjectToEdit(project)}
                      className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg flex items-center gap-1.5 transition-all active:scale-95 border border-sky-500/30"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Clonar & Editar</span>
                    </button>
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h3 className="font-bold text-slate-100 text-base group-hover:text-sky-400 transition-colors">
                        {project.title}
                      </h3>
                      {onOpenProjectInfo && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenProjectInfo(project);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-200 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors shrink-0"
                          title="Informações do Projeto"
                        >
                          <Info className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 mb-4 leading-relaxed">
                      {project.description}
                    </p>
                  </div>

                  <div>
                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 mb-3">
                      <span>por <strong className="text-slate-200">{project.author}</strong></span>
                      <span className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>{project.createdAt || project.updatedAt}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/60">
                      <button
                        onClick={() => onExecuteProject ? onExecuteProject(project) : onSelectProjectToEdit(project)}
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2 px-3 rounded-xl shadow flex items-center justify-center gap-1.5 transition-all active:scale-95 border border-emerald-500/30"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Executar</span>
                      </button>

                      <button
                        onClick={() => onCloneProject ? onCloneProject(project) : onSelectProjectToEdit(project)}
                        className="w-full bg-slate-800 hover:bg-slate-700 text-sky-400 hover:text-sky-300 font-bold text-xs py-2 px-3 rounded-xl shadow flex items-center justify-center gap-1.5 transition-all active:scale-95 border border-slate-700/60"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Clonar</span>
                      </button>
                    </div>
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
