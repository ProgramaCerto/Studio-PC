import React, { useState, useEffect } from 'react';
import { Info, X, Calendar, FileCode, Check, Copy, Hash } from 'lucide-react';
import { Project } from '../types';

interface ProjectInfoModalProps {
  isOpen: boolean;
  project: Project | null;
  onClose: () => void;
}

export const ProjectInfoModal: React.FC<ProjectInfoModalProps> = ({
  isOpen,
  project,
  onClose,
}) => {
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (project) {
      setCopiedId(false);
    }
  }, [project]);

  if (!isOpen || !project) return null;

  const handleCopyId = () => {
    navigator.clipboard.writeText(project.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain flex flex-col items-center justify-start sm:justify-center p-3 sm:p-6 py-6 sm:py-8 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-8 w-full max-w-lg shadow-2xl relative space-y-5 my-auto shrink-0">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-100 bg-slate-800/50 hover:bg-slate-800 rounded-xl transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-3 bg-sky-500/10 border border-sky-500/20 text-sky-400 rounded-2xl">
            <Info className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-100">Informações do Projeto</h2>
            <p className="text-xs text-slate-400">Detalhes e identificação do projeto</p>
          </div>
        </div>

        {/* ID do Projeto Badge */}
        <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-slate-300 min-w-0">
            <Hash className="w-4 h-4 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <span className="block text-[10px] text-slate-500 uppercase font-bold">ID do Projeto</span>
              <span className="font-mono text-xs font-bold text-sky-400 select-all truncate block">
                {project.id}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyId}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white rounded-xl flex items-center gap-1.5 font-semibold text-[11px] shrink-0 active:scale-95 transition-all"
            title="Copiar ID do Projeto"
          >
            {copiedId ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copiar ID</span>
              </>
            )}
          </button>
        </div>

        {/* Info Badges */}
        <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3 rounded-2xl border border-slate-800 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <Calendar className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <span className="block text-[10px] text-slate-500 uppercase font-bold">Atualizado Em</span>
              <span className="font-semibold text-slate-200">{project.updatedAt || project.createdAt}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <FileCode className="w-4 h-4 text-sky-400 shrink-0" />
            <div>
              <span className="block text-[10px] text-slate-500 uppercase font-bold">Arquivos</span>
              <span className="font-semibold text-slate-200">{project.files?.length || 0} arquivo(s)</span>
            </div>
          </div>
        </div>

        {/* Fixed Project Name & Description */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Nome do Projeto
              </label>
              <span className="text-[10px] font-bold text-slate-500 uppercase bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                Fixo
              </span>
            </div>
            <div className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm font-bold text-slate-100 select-all">
              {project.title || 'Projeto Sem Nome'}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              Descrição do Projeto
            </label>
            <div className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-300 leading-relaxed min-h-[80px] whitespace-pre-wrap">
              {project.description || 'Sem descrição cadastrada.'}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end">
            <button
              type="button"
              onClick={onClose}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-xs py-3 rounded-xl border border-slate-700 transition-all active:scale-95"
            >
              Fechar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

