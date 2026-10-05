import React, { useState } from 'react';
import { X, Sparkles, Music, Image as ImageIcon, Layout, Check, Plus } from 'lucide-react';
import { ASSET_LIBRARY } from '../data/assetLibrary';
import { AssetItem, CodeFile } from '../types';

interface AssetLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  files: CodeFile[];
  onInsertCodeSnippet: (targetFileName: string, snippetCode: string) => void;
}

export const AssetLibraryModal: React.FC<AssetLibraryModalProps> = ({
  isOpen,
  onClose,
  onInsertCodeSnippet,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'sprites' | 'sounds' | 'widgets'>('all');
  const [insertedId, setInsertedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredAssets = ASSET_LIBRARY.filter(
    (asset) => selectedCategory === 'all' || asset.category === selectedCategory
  );

  const handleInsert = (asset: AssetItem) => {
    onInsertCodeSnippet(asset.codeSnippet.targetFile, asset.codeSnippet.code);
    setInsertedId(asset.id);
    setTimeout(() => setInsertedId(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md overflow-y-auto overscroll-contain flex flex-col items-center justify-start sm:justify-center p-3 sm:p-6 py-6 sm:py-8">
      <div className="bg-slate-900 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[calc(100dvh-2rem)] sm:max-h-[85vh] flex flex-col overflow-hidden border border-slate-800 text-slate-100 my-auto shrink-0">
        
        {/* Modal Header */}
        <div className="bg-slate-950 p-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-sky-500/20 rounded-xl flex items-center justify-center text-sky-400 border border-sky-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">Componentes & Ativos de Código</h2>
              <p className="text-xs text-slate-400">Adicione componentes UI, sintetizadores de áudio e efeitos prontos com 1 clique.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Categories Bar */}
        <div className="bg-slate-950/60 p-3 border-b border-slate-800 flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-1.5 rounded-xl font-bold text-xs transition-all ${
              selectedCategory === 'all'
                ? 'bg-sky-500 text-white shadow'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            Todos os Ativos
          </button>
          <button
            onClick={() => setSelectedCategory('sprites')}
            className={`px-4 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
              selectedCategory === 'sprites'
                ? 'bg-sky-500 text-white shadow'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Ícones & Vetores</span>
          </button>
          <button
            onClick={() => setSelectedCategory('sounds')}
            className={`px-4 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
              selectedCategory === 'sounds'
                ? 'bg-sky-500 text-white shadow'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>Sintetizadores de Som</span>
          </button>
          <button
            onClick={() => setSelectedCategory('widgets')}
            className={`px-4 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all ${
              selectedCategory === 'widgets'
                ? 'bg-sky-500 text-white shadow'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layout className="w-3.5 h-3.5" />
            <span>Widgets & Layouts</span>
          </button>
        </div>

        {/* Assets Grid */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-950/40">
          {filteredAssets.map((asset) => {
            const isJustInserted = insertedId === asset.id;

            return (
              <div
                key={asset.id}
                className="bg-slate-900 border border-slate-800 hover:border-sky-500/50 rounded-2xl p-4 flex flex-col justify-between shadow-md transition-all group"
              >
                <div>
                  <div className="h-28 bg-slate-950 rounded-xl flex items-center justify-center p-2 mb-3 border border-slate-800 group-hover:border-slate-700 transition-colors">
                    {asset.previewSvg ? (
                      <div dangerouslySetInnerHTML={{ __html: asset.previewSvg }} />
                    ) : asset.category === 'sounds' ? (
                      <div className="text-center text-sky-400 font-bold flex flex-col items-center gap-1">
                        <Music className="w-8 h-8" />
                        <span className="text-[11px] text-slate-400">Web Audio API</span>
                      </div>
                    ) : (
                      <div className="text-center text-sky-400 font-bold flex flex-col items-center gap-1">
                        <Layout className="w-8 h-8" />
                        <span className="text-[11px] text-slate-400">Componente UI</span>
                      </div>
                    )}
                  </div>

                  <h3 className="font-extrabold text-slate-100 text-sm mb-1">{asset.name}</h3>
                  <p className="text-slate-400 text-xs line-clamp-2 mb-3">{asset.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-1 rounded-md border border-slate-800">
                    Alvo: {asset.codeSnippet.targetFile}
                  </span>

                  <button
                    onClick={() => handleInsert(asset)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      isJustInserted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow active:scale-95'
                    }`}
                  >
                    {isJustInserted ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Inserido!</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Inserir</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-950 p-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-colors"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
