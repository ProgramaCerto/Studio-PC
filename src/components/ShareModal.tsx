import React, { useState } from 'react';
import { X, Download, Share2, FileText, Hash, Copy, Check, Github, Link2 } from 'lucide-react';
import { Project } from '../types';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  onExportZip: () => void;
  onOpenGitHubExport?: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  project,
  onExportZip,
  onOpenGitHubExport,
}) => {
  const [copiedId, setCopiedId] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;

  const projectUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/${project.id}`
    : `https://estudio-programacerto.netlify.app/${project.id}`;

  const handleCopyId = () => {
    navigator.clipboard.writeText(project.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(projectUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(project, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${project.title.toLowerCase().replace(/\s+/g, '_')}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-800 text-slate-100">
        
        {/* Header */}
        <div className="bg-slate-950 p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-extrabold text-white">Exportar "{project.title}"</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4 bg-slate-900 text-slate-200">
          
          {/* Direct URL Share Box */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <span className="block text-[10px] text-slate-500 uppercase font-bold">Link Direto do Projeto</span>
              <p className="font-mono text-xs font-bold text-sky-400 select-all truncate">
                {projectUrl}
              </p>
            </div>
            <button
              onClick={handleCopyLink}
              className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-xl shadow active:scale-95 transition-all shrink-0 flex items-center gap-1.5"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-slate-950" />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5 text-slate-950" />
                  <span>Copiar Link</span>
                </>
              )}
            </button>
          </div>

          {/* Project ID Box */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <span className="block text-[10px] text-slate-500 uppercase font-bold">ID do Projeto</span>
              <p className="font-mono text-xs font-bold text-sky-400 select-all truncate">
                {project.id}
              </p>
            </div>
            <button
              onClick={handleCopyId}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs px-3.5 py-2 rounded-xl shadow active:scale-95 transition-all shrink-0 flex items-center gap-1.5"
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
          
          {/* ZIP */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-100">Código Fonte em ZIP</h3>
              <p className="text-xs text-slate-400">Todos os arquivos HTML, CSS e JS empacotados.</p>
            </div>
            <button
              onClick={() => {
                onExportZip();
                onClose();
              }}
              className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-xl shadow active:scale-95 transition-all shrink-0 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ZIP</span>
            </button>
          </div>

          {/* GitHub Export */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-slate-100">Exportar para o GitHub</h3>
                {project.githubRepo && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <Link2 className="w-2.5 h-2.5" />
                    Vinculado
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate">
                {project.githubRepo
                  ? `Sincronizar com ${project.githubRepo.fullName}`
                  : 'Criar repositório e vincular projeto'}
              </p>
            </div>
            {onOpenGitHubExport && (
              <button
                onClick={() => {
                  onClose();
                  onOpenGitHubExport();
                }}
                className={`text-white font-bold text-xs px-4 py-2 rounded-xl shadow active:scale-95 transition-all shrink-0 flex items-center gap-1.5 ${
                  project.githubRepo
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-slate-800 hover:bg-slate-700 border border-slate-700'
                }`}
              >
                <Github className="w-3.5 h-3.5" />
                <span>{project.githubRepo ? 'Sincronizar' : 'GitHub'}</span>
              </button>
            )}
          </div>

          {/* JSON */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-slate-100">Arquivo de Projeto (.json)</h3>
              <p className="text-xs text-slate-400">Para reimportar backup no Studio PC.</p>
            </div>
            <button
              onClick={handleDownloadJson}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs px-4 py-2 rounded-xl shadow active:scale-95 transition-all shrink-0 flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>JSON</span>
            </button>
          </div>

        </div>

        {/* Footer */}
        <div className="bg-slate-950 p-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
