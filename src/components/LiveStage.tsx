import React, { useState, useEffect, useRef } from 'react';
import { Maximize2, Minimize2, Terminal, RefreshCw, Smartphone, Monitor, Trash2, X, Play, ExternalLink, Copy, Check, Hash } from 'lucide-react';
import { CodeFile, ConsoleLog } from '../types';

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
  projectId,
  isRunning,
  onRun,
  onStop,
  displayMode,
  onCloseModal,
}) => {
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleLog[]>([]);
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);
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

    // Console Interceptor
    const consoleInterceptor = `
<script>
(function() {
  function sendLog(type, args) {
    try {
      const msg = Array.from(args).map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
      window.parent.postMessage({ type: 'WEBCODE_CONSOLE_LOG', logLevel: type, message: msg }, '*');
    } catch(e){}
  }
  const origLog = console.log;
  const origWarn = console.warn;
  const origError = console.error;
  
  console.log = function() { origLog.apply(console, arguments); sendLog('log', arguments); };
  console.warn = function() { origWarn.apply(console, arguments); sendLog('warn', arguments); };
  console.error = function() { origError.apply(console, arguments); sendLog('error', arguments); };
  
  window.onerror = function(msg, url, line, col, error) {
    sendLog('error', ['Erro na linha ' + line + ': ' + msg]);
    return false;
  };
})();
</script>
`;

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

    if (compiledHtml.includes('</head>')) {
      compiledHtml = compiledHtml.replace('</head>', `${consoleInterceptor}\n</head>`);
    } else {
      compiledHtml = consoleInterceptor + compiledHtml;
    }

    const blob = new Blob([compiledHtml], { type: 'text/html' });
    const blobUrl = URL.createObjectURL(blob);
    setIframeSrc(blobUrl);
  };

  useEffect(() => {
    if (isRunning) {
      compileProject();
    }
  }, [files, isRunning]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'WEBCODE_CONSOLE_LOG') {
        const newLog: ConsoleLog = {
          id: Math.random().toString(),
          type: event.data.logLevel,
          message: event.data.message,
          timestamp: new Date().toLocaleTimeString(),
        };
        setConsoleLogs((prev) => [...prev.slice(-49), newLog]);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleClearLogs = () => setConsoleLogs([]);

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
            title="Recarregar"
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-100 transition-colors shrink-0 active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Center: Desktop / Mobile Viewport Selector */}
        <div className="flex items-center bg-slate-950 p-0.5 sm:p-1 rounded-lg text-xs font-semibold gap-0.5 sm:gap-1 border border-slate-800 shrink-0">
          <button
            onClick={() => setViewportMode('desktop')}
            className={`px-2 sm:px-3 py-1 rounded-md transition-all text-[11px] sm:text-xs ${
              viewportMode === 'desktop' ? 'bg-sky-500 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Modo Desktop"
          >
            <Monitor className="w-3.5 h-3.5 inline sm:mr-1" />
            <span className="hidden sm:inline">Desktop</span>
          </button>
          <button
            onClick={() => setViewportMode('mobile')}
            className={`px-2 sm:px-3 py-1 rounded-md transition-all text-[11px] sm:text-xs ${
              viewportMode === 'mobile' ? 'bg-sky-500 text-white font-bold shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Modo Mobile"
          >
            <Smartphone className="w-3.5 h-3.5 inline sm:mr-1" />
            <span className="hidden sm:inline">Mobile</span>
          </button>
        </div>

        {/* Right: Console, External Link, Fullscreen & Primary Prominent Close Button */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {projectId && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  const encodedId = encodeURIComponent(projectId);
                  const url = `https://executar-projeto-pc.netlify.app/?id=${encodedId}`;
                  window.open(url, '_blank');
                }}
                className="px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 sm:gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 transition-colors"
                title="Abrir página de execução"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Abrir em outra página</span>
              </button>
            </div>
          )}

          <button
            onClick={() => setIsConsoleOpen(!isConsoleOpen)}
            className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 sm:gap-1.5 transition-colors border ${
              isConsoleOpen ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
            title="Console de Erros"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Console</span>
            {consoleLogs.length > 0 && (
              <span className="bg-amber-500 text-slate-950 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                {consoleLogs.length}
              </span>
            )}
          </button>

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
              title="Fechar (X)"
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
                  title="WebCode Studio Live Preview"
                  className="w-full h-full border-none bg-white"
                  sandbox="allow-scripts allow-modals allow-same-origin allow-forms"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-400 p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center mb-4 text-sky-400 shadow-inner">
                    <Play className="w-8 h-8 fill-current ml-1" />
                  </div>
                  <h3 className="text-slate-100 font-extrabold text-lg mb-1">Tela de Execução</h3>
                  <p className="text-xs text-slate-400 max-w-sm mb-6">
                    Pressione o botão <strong className="text-emerald-400">Executar ▶</strong> para compilar o código e visualizar o resultado.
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

      {/* Console Drawer */}
      {isConsoleOpen && (
        <div className="bg-slate-900 border-t border-slate-800 h-40 flex flex-col">
          <div className="bg-slate-950 px-4 py-1.5 flex items-center justify-between border-b border-slate-800 text-xs">
            <span className="font-bold text-slate-300 flex items-center gap-2">
              <Terminal className="w-3.5 h-3.5 text-amber-400" />
              <span>Console do Navegador</span>
            </span>
            <button
              onClick={handleClearLogs}
              className="text-slate-400 hover:text-rose-400 text-xs flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpar</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 font-mono text-xs space-y-1 bg-slate-950/80 text-slate-200">
            {consoleLogs.length === 0 ? (
              <div className="text-slate-600 italic text-[11px]">Nenhum evento registrado.</div>
            ) : (
              consoleLogs.map((log) => (
                <div
                  key={log.id}
                  className={`flex items-start justify-between gap-2 p-1.5 rounded border-l-2 ${
                    log.type === 'error'
                      ? 'bg-rose-950/40 border-rose-500 text-rose-200'
                      : log.type === 'warn'
                      ? 'bg-amber-950/40 border-amber-500 text-amber-200'
                      : 'bg-slate-900 border-sky-500 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 text-[10px]">{log.timestamp}</span>
                    <span>{log.message}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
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
