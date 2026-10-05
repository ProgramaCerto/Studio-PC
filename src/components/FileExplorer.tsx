import React, { useState } from 'react';
import { Plus, Download, Trash2, Edit2, Sparkles, Folder, FileCode, X } from 'lucide-react';
import { CodeFile, FileLanguage } from '../types';

interface FileExplorerProps {
  files: CodeFile[];
  activeFileId: string;
  onSelectFile: (id: string) => void;
  onCreateFile: (name: string, language: FileLanguage) => void;
  onDeleteFile: (id: string) => void;
  onRenameFile: (id: string, newName: string) => void;
  onOpenAssetLibrary?: () => void;
  onDownloadSingleFile?: (file: CodeFile) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({
  files,
  activeFileId,
  onSelectFile,
  onCreateFile,
  onDeleteFile,
  onRenameFile,
  onOpenAssetLibrary,
  onDownloadSingleFile,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const getFileBadge = (fileName: string) => {
    const ext = fileName.includes('.') ? fileName.split('.').pop()?.toLowerCase() || '' : '';
    
    switch (ext) {
      case 'html': case 'htm':
        return <span className="text-amber-400 font-mono font-bold text-[10px] px-1 bg-amber-400/10 rounded">HTML</span>;
      case 'css':
        return <span className="text-sky-400 font-mono font-bold text-[10px] px-1 bg-sky-400/10 rounded">CSS</span>;
      case 'js':
        return <span className="text-yellow-400 font-mono font-bold text-[10px] px-1 bg-yellow-400/10 rounded">JS</span>;
      case 'jsx':
        return <span className="text-cyan-400 font-mono font-bold text-[10px] px-1 bg-cyan-400/10 rounded">JSX</span>;
      case 'ts':
        return <span className="text-blue-400 font-mono font-bold text-[10px] px-1 bg-blue-400/10 rounded">TS</span>;
      case 'tsx':
        return <span className="text-indigo-400 font-mono font-bold text-[10px] px-1 bg-indigo-400/10 rounded">TSX</span>;
      case 'py':
        return <span className="text-emerald-400 font-mono font-bold text-[10px] px-1 bg-emerald-400/10 rounded">PY</span>;
      case 'json':
        return <span className="text-emerald-300 font-mono font-bold text-[10px] px-1 bg-emerald-400/10 rounded">JSON</span>;
      case 'php':
        return <span className="text-violet-400 font-mono font-bold text-[10px] px-1 bg-violet-400/10 rounded">PHP</span>;
      case 'sql':
        return <span className="text-orange-400 font-mono font-bold text-[10px] px-1 bg-orange-400/10 rounded">SQL</span>;
      case 'cpp': case 'c': case 'h': case 'hpp':
        return <span className="text-rose-400 font-mono font-bold text-[10px] px-1 bg-rose-400/10 rounded">C++</span>;
      case 'java':
        return <span className="text-red-400 font-mono font-bold text-[10px] px-1 bg-red-400/10 rounded">JAVA</span>;
      case 'cs':
        return <span className="text-purple-400 font-mono font-bold text-[10px] px-1 bg-purple-400/10 rounded">C#</span>;
      case 'go':
        return <span className="text-teal-400 font-mono font-bold text-[10px] px-1 bg-teal-400/10 rounded">GO</span>;
      case 'rs':
        return <span className="text-amber-500 font-mono font-bold text-[10px] px-1 bg-amber-500/10 rounded">RS</span>;
      case 'rb':
        return <span className="text-rose-500 font-mono font-bold text-[10px] px-1 bg-rose-500/10 rounded">RB</span>;
      case 'md': case 'markdown':
        return <span className="text-slate-300 font-mono font-bold text-[10px] px-1 bg-slate-400/10 rounded">MD</span>;
      case 'sh': case 'bash':
        return <span className="text-lime-400 font-mono font-bold text-[10px] px-1 bg-lime-400/10 rounded">SH</span>;
      case 'yml': case 'yaml':
        return <span className="text-fuchsia-400 font-mono font-bold text-[10px] px-1 bg-fuchsia-400/10 rounded">YML</span>;
      default:
        if (ext) {
          return <span className="text-sky-300 font-mono font-bold text-[10px] px-1 bg-sky-400/10 rounded">{ext.toUpperCase().slice(0, 4)}</span>;
        }
        return <FileCode className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newFileName.trim();
    if (!cleanName) return;

    const ext = cleanName.includes('.') ? cleanName.split('.').pop()?.toLowerCase() || 'plain' : 'plain';
    const langMap: Record<string, FileLanguage> = {
      html: 'html',
      htm: 'html',
      css: 'css',
      js: 'javascript',
      jsx: 'javascript',
      ts: 'typescript',
      tsx: 'typescript',
      py: 'python',
      json: 'json',
      php: 'php',
      sql: 'sql',
      cpp: 'cpp',
      c: 'cpp',
      java: 'java',
      cs: 'csharp',
      rb: 'ruby',
      rs: 'rust',
      go: 'go',
      sh: 'shell',
      bash: 'shell',
      md: 'markdown',
      markdown: 'markdown',
      yml: 'yaml',
      yaml: 'yaml',
      xml: 'xml',
      svg: 'xml',
    };

    const lang: FileLanguage = langMap[ext] || ext;

    onCreateFile(cleanName, lang);
    setNewFileName('');
    setIsCreating(false);
  };

  const handleRenameSubmit = (id: string) => {
    if (editingName.trim()) {
      onRenameFile(id, editingName.trim());
    }
    setEditingFileId(null);
  };

  const handleSelectFileItem = (id: string) => {
    onSelectFile(id);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const content = (
    <div className="w-full sm:w-72 md:w-60 bg-slate-950 border-r border-slate-800 flex flex-col h-full select-none shrink-0 text-slate-300">
      
      {/* File Tree Header */}
      <div className="p-3 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-200 uppercase tracking-wider">
          <Folder className="w-4 h-4 text-sky-400" />
          <span>Arquivos do Projeto</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsCreating(true)}
            className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition-colors"
            title="Novo Arquivo"
          >
            <Plus className="w-4 h-4" />
          </button>
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="p-1 md:hidden hover:bg-slate-800 rounded text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* New File Input Form */}
      {isCreating && (
        <form onSubmit={handleCreateSubmit} className="p-2 bg-slate-900 border-b border-slate-800">
          <input
            type="text"
            placeholder="ex: script.js ou style.css"
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            autoFocus
            className="w-full text-xs p-2 bg-slate-950 border border-sky-500/50 rounded-lg text-slate-100 outline-none focus:ring-1 focus:ring-sky-400"
          />
          <div className="flex gap-2 mt-2 justify-end">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="text-[11px] px-2 py-0.5 text-slate-400 hover:text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="text-[11px] px-2 py-0.5 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded font-bold"
            >
              Criar
            </button>
          </div>
        </form>
      )}

      {/* File List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {files.map((file) => {
          const isActive = file.id === activeFileId;
          const isEditing = file.id === editingFileId;

          return (
            <div
              key={file.id}
              onClick={() => handleSelectFileItem(file.id)}
              className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                isActive
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold'
                  : 'hover:bg-slate-900/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                {getFileBadge(file.name)}
                {isEditing ? (
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onBlur={() => handleRenameSubmit(file.id)}
                    onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(file.id)}
                    autoFocus
                    className="text-xs px-1 text-slate-100 bg-slate-900 border border-sky-400 rounded outline-none max-w-[100px]"
                  />
                ) : (
                  <span className="truncate">{file.name}</span>
                )}
              </div>

              {/* Options */}
              <div className={`flex items-center gap-1 ${isActive ? 'opacity-100' : 'opacity-100 md:opacity-0 group-hover:opacity-100'}`}>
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
                        setEditingName(file.name);
                      }}
                      className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200"
                      title="Renomear"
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
                        title="Excluir Arquivo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-slate-800 bg-slate-900/40 text-[11px] text-slate-500 text-center font-medium">
        <span>{files.length} arquivo(s) no projeto</span>
      </div>

    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex h-full shrink-0">
        {content}
      </aside>

      {/* Mobile Drawer Overlay */}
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
