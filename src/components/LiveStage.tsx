import React, { useState, useEffect, useRef } from 'react';
import { Maximize2, Minimize2, RefreshCw, Smartphone, Monitor, X, Play } from 'lucide-react';
import { CodeFile } from '../types';

interface LiveStageProps {
  files: CodeFile[];
  projectId?: string;
  isRunning: boolean;
  onRun: () => void;
  onStop: () => void;
  displayMode: 'modal' | 'docked';
  onCloseModal?: () => void;
}

export const LiveStage: React.FC<LiveStageProps> = ({
  files,
  isRunning,
  onRun,
  onStop,
  displayMode,
  onCloseModal,
}) => {
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeSrc, setIframeSrc] = useState<string>('');

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const frameParentRef = useRef<HTMLDivElement>(null);
  const [parentSize, setParentSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  useEffect(() => {
    const el = frameParentRef.current;
    if (!el) return;
    const updateSize = () => {
      setParentSize({
        width: el.clientWidth,
        height: el.clientHeight,
      });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Build iframe HTML
  const compileProject = () => {
    const htmlFile =
      files.find((f) => f.name.toLowerCase() === 'index.html' || f.name.toLowerCase().endsWith('/index.html')) ||
      files.find((f) => f.name.toLowerCase().endsWith('.html') || f.name.toLowerCase().endsWith('.htm')) ||
      files[0];

    if (!htmlFile) return;

    let compiledHtml = htmlFile.content;

    // Helper to escape regex special characters
    const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Inject inline styles
    files.forEach((f) => {
      if (f.name.endsWith('.css')) {
        const baseName = f.name.split('/').pop() || f.name;
        const escFullName = escapeRegExp(f.name);
        const escBaseName = escapeRegExp(baseName);

        const linkPattern = new RegExp(`<link[^>]*href=["'](\\./|/)?(${escFullName}|${escBaseName})["'][^>]*>`, 'gi');
        const styleTag = `<style>\n/* ${f.name} */\n${f.content}\n</style>`;

        if (linkPattern.test(compiledHtml)) {
          compiledHtml = compiledHtml.replace(linkPattern, styleTag);
        } else {
          compiledHtml = compiledHtml.replace('</head>', `${styleTag}\n</head>`);
        }
      }
    });

    // Inject JS scripts
    files.forEach((f) => {
      if (f.name.endsWith('.js') || f.name.endsWith('.ts') || f.name.endsWith('.jsx') || f.name.endsWith('.tsx')) {
        const baseName = f.name.split('/').pop() || f.name;
        const escFullName = escapeRegExp(f.name);
        const escBaseName = escapeRegExp(baseName);

        const scriptPattern = new RegExp(`<script[^>]*src=["'](\\./|/)?(${escFullName}|${escBaseName})["'][^>]*></script>`, 'gi');
        const scriptTag = `<script>\n// ${f.name}\ntry {\n${f.content}\n} catch(err) { console.error(err.message); }\n</script>`;

        if (scriptPattern.test(compiledHtml)) {
          compiledHtml = compiledHtml.replace(scriptPattern, scriptTag);
        } else {
          compiledHtml = compiledHtml.replace('</body>', `${scriptTag}\n</body>`);
        }
      }
    });

    const blob = new Blob([compiledHtml], { type: 'text/html' });
    const blobUrl = URL.createObjectURL(blob);
    setIframeSrc(blobUrl);
  };

  useEffect(() => {
    if (isRunning) {
      compileProject();
    }
  }, [files, isRunning]);

  const toggleFullscreen = () => {
    if (!stageContainerRef.current) return;
    if (!document.fullscreenElement) {
      stageContainerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const stageContent = (
    <div
      ref={stageContainerRef}
      className={`flex flex-col bg-slate-950 h-full w-full overflow-hidden border border-slate-800 shadow-2xl relative ${
        displayMode === 'modal' ? 'rounded-none sm:rounded-2xl border-0 sm:border-2 sm:border-sky-500/40' : ''
      }`}
    >
      {/* Execution Window Top Control Bar */}
      <div className="bg-slate-900 text-slate-100 px-2.5 sm:px-4 py-2 flex items-center justify-between gap-1.5 sm:gap-2 border-b border-slate-800 shrink-0 select-none">
        
        {/* Left: Status & Reload */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`} />
            <span className="font-extrabold text-[11px] sm:text-xs tracking-wider uppercase text-slate-200 whitespace-nowrap">
              <span className="hidden sm:inline">{isRunning ? 'Executando Projeto' : 'Projeto Parado'}</span>
              <span className="sm:hidden">{isRunning ? 'Executando' : 'Parado'}</span>
            </span>
          </div>

          <div className="h-4 w-px bg-slate-800 hidden xs:block" />

          <button
            onClick={compileProject}
            title="Atualizar Execução"
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-100 transition-colors shrink-0 active:scale-95 flex items-center gap-1.5 text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Atualizar</span>
          </button>
        </div>

        {/* Center: Desktop / Mobile Viewport Selector */}
        <div className="flex items-center bg-slate-950 p-0.5 sm:p-1 rounded-lg text-xs font-semibold gap-0.5 sm:gap-1 border border-slate-800 shrink-0">
          <button
            onClick={() => setViewportMode('desktop')}
            className={`px-2 sm:px-3 py-1 rounded-md transition-all text-[11px] sm:text-xs ${
              viewportMode === 'desktop' ? 'bg-sky-500 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Modo Computador (Desktop)"
          >
            <Monitor className="w-3.5 h-3.5 inline sm:mr-1" />
            <span className="hidden sm:inline">Desktop</span>
          </button>
          <button
            onClick={() => setViewportMode('mobile')}
            className={`px-2 sm:px-3 py-1 rounded-md transition-all text-[11px] sm:text-xs ${
              viewportMode === 'mobile' ? 'bg-sky-500 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Modo Celular (Mobile)"
          >
            <Smartphone className="w-3.5 h-3.5 inline sm:mr-1" />
            <span className="hidden sm:inline">Mobile</span>
          </button>
        </div>

        {/* Right: Fullscreen & Primary Prominent Close Button */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            onClick={toggleFullscreen}
            title="Tela Cheia"
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-100 transition-colors hidden sm:block"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {displayMode === 'modal' && onCloseModal && (
            <button
              onClick={() => {
                onStop();
                onCloseModal();
              }}
              className="p-1.5 sm:p-2 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white rounded-xl shadow-lg transition-all active:scale-95 flex items-center justify-center border border-rose-400/40 shrink-0"
              title="Fechar Execução (X)"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          )}
        </div>
      </div>

      {/* Screen Frame Container */}
      <div
        ref={frameParentRef}
        className="flex-1 bg-slate-950 flex items-center justify-center p-2 sm:p-4 overflow-hidden relative w-full h-full"
      >
        {(() => {
          const DESKTOP_TARGET_WIDTH = 1280;
          const isDesktop = viewportMode === 'desktop';
          
          let scaleFactor = 1;
          let isScaled = false;

          if (isDesktop && parentSize.width > 0 && parentSize.width < DESKTOP_TARGET_WIDTH) {
            scaleFactor = parentSize.width / DESKTOP_TARGET_WIDTH;
            isScaled = true;
          }

          let containerStyle: React.CSSProperties = {};
          if (isScaled) {
            containerStyle = {
              width: `${DESKTOP_TARGET_WIDTH}px`,
              height: `${parentSize.height / scaleFactor}px`,
              transform: `scale(${scaleFactor})`,
              transformOrigin: 'top left',
            };
          }

          return (
            <div
              style={containerStyle}
              className={`bg-white overflow-hidden shadow-2xl flex flex-col transition-all duration-200 ${
                isScaled ? 'absolute top-0 left-0 border-0' : 'border border-slate-800'
              } ${
                viewportMode === 'mobile'
                  ? 'w-[360px] h-[640px] max-h-full rounded-3xl border-8 border-slate-900 shadow-sky-900/20 shrink-0 mx-auto'
                  : isScaled
                  ? ''
                  : 'w-full h-full rounded-xl'
              }`}
            >
              {isRunning && iframeSrc ? (
                <iframe
                  ref={iframeRef}
                  src={iframeSrc}
                  title="Studio PC Live Preview"
                  className="w-full h-full border-none bg-white"
                  sandbox="allow-scripts allow-modals allow-same-origin allow-forms"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-400 p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-4 text-sky-400 shadow-inner">
                    <Play className="w-8 h-8 fill-current ml-1" />
                  </div>
                  <h3 className="text-slate-100 font-extrabold text-lg mb-1">Painel de Execução</h3>
                  <p className="text-xs text-slate-400 max-w-sm mb-6">
                    Pressione o botão <strong className="text-emerald-400">Executar ▶</strong> para compilar o código e visualizar o resultado em tempo real.
                  </p>
                  <button
                    onClick={onRun}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg transition-all active:scale-95 flex items-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Iniciar Execução Agora</span>
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );

  if (displayMode === 'modal') {
    return (
      <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 md:p-6 animate-in fade-in duration-200 select-none">
        <div className="w-full max-w-6xl h-full sm:h-[85vh] flex flex-col overflow-hidden shadow-2xl">
          {stageContent}
        </div>
      </div>
    );
  }

  return stageContent;
};

