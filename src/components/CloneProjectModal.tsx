import React, { useState, useEffect } from 'react';
import { Copy, X, ArrowRight, Sparkles, FolderGit2 } from 'lucide-react';
import { Project } from '../types';

interface CloneProjectModalProps {
  isOpen: boolean;
  project: Project | null;
  onClose: () => void;
  onConfirmClone: (originalProject: Project, newTitle: string, newDescription: string) => void;
}

export const CloneProjectModal: React.FC<CloneProjectModalProps> = ({
  isOpen,
  project,
  onClose,
  onConfirmClone,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (project) {
      setTitle(`${project.title} (Cópia)`);
      setDescription(project.description || 'Cópia clonada com arquivos e recursos customizados.');
    }
  }, [project, isOpen]);

  if (!isOpen || !project) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim() || `${project.title} (Cópia)`;
    const cleanDesc = description.trim() || project.description || '';
    onConfirmClone(project, cleanTitle, cleanDesc);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl relative space-y-6">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-100 bg-slate-800/50 hover:bg-slate-800 rounded-xl transition-all"
          title="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="p-3 bg-sky-500/10 border border-sky-500/20 text-sky-400 rounded-2xl">
            <Copy className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-100">Clonar / Duplicar Projeto</h2>
            <p className="text-xs text-slate-400">
              Crie uma cópia independente de <strong className="text-sky-400 font-semibold">{project.title}</strong>
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">
              Nome do Novo Projeto Clonado <span className="text-sky-400">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nome do projeto clonado"
              className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Descrição do Projeto</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva esta versão do projeto..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-all resize-none"
            />
          </div>

          <div className="bg-slate-950/70 border border-slate-800/80 rounded-2xl p-3.5 text-xs text-slate-400 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-300">Cópia 100% editável e isolada</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Todos os {project.files.length} arquivos serão duplicados com um novo ID numérico de 10 dígitos. Suas alterações não afetarão o projeto original.
              </p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs rounded-xl transition-all shadow-lg shadow-sky-500/20 active:scale-95 flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Confirmar Clonagem & Abrir</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
