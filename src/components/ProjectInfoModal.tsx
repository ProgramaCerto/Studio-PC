import React, { useState, useEffect } from 'react';
import { Info, X, Save, Calendar, FileCode, Check, Copy, Hash } from 'lucide-react';
import { Project } from '../types';

interface ProjectInfoModalProps {
  isOpen: boolean;
  project: Project | null;
  onClose: () => void;
  onSave: (projectId: string, newTitle: string, newDescription: string) => void;
}

export const ProjectInfoModal: React.FC<ProjectInfoModalProps> = ({
  isOpen,
  project,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (project) {
      setTitle(project.title || '');
      setDescription(project.description || '');
      setCopiedId(false);
    }
  }, [project]);

  if (!isOpen || !project) return null;

  const handleCopyId = () => {
    navigator.clipboard.writeText(project.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim() || 'Projeto Sem Nome';
    const cleanDesc = description.trim();
    onSave(project.id, cleanTitle, cleanDesc);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 1000);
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
            <p className="text-xs text-slate-400">Visualize e edite os dados do projeto</p>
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
              <span className="block text-[10px] text-slate-500 uppercase font-bold">Criado Em</span>
              <span className="font-semibold text-slate-200">{project.createdAt || project.updatedAt}</span>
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

        {/* Form to Edit Name and Description */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">
              Nome do Projeto <span className="text-sky-400">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Descrição do Projeto</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Sem descrição cadastrada."
              className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition-all resize-none"
            />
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
              className={`px-5 py-2.5 font-bold text-xs rounded-xl shadow-lg flex items-center gap-1.5 active:scale-95 transition-all ${
                isSaved
                  ? 'bg-emerald-600 text-white'
                  : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
              }`}
            >
              {isSaved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>{isSaved ? 'Alterações Salvas!' : 'Salvar Alterações'}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
