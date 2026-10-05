import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Copy, Check, Moon, Sun, Code2, Folder, Eraser, Wand2, Undo2, Redo2 } from 'lucide-react';
import { CodeFile } from '../types';

interface CodeEditorProps {
  files: CodeFile[];
  activeFileId: string;
  onSelectFile: (id: string) => void;
  onCodeChange: (fileId: string, newContent: string) => void;
  onToggleMobileFiles?: () => void;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  files,
  activeFileId,
  onSelectFile,
  onCodeChange,
  onToggleMobileFiles,
}) => {
  const activeFile = files.find((f) => f.id === activeFileId) || files[0];
  const [copied, setCopied] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [fontSize, setFontSize] = useState(14);
  const [selectedText, setSelectedText] = useState('');

  // Undo / Redo history state
  const historyMapRef = useRef<Record<string, { past: string[]; future: string[] }>>({});
  const lastRecordedContentRef = useRef<string>('');
  const isUndoRedoActionRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  // Update canUndo and canRedo state for active file
  const updateCanUndoRedo = useCallback((fileId: string) => {
    const history = historyMapRef.current[fileId];
    if (history) {
      setCanUndo(history.past.length > 0);
      setCanRedo(history.future.length > 0);
    } else {
      setCanUndo(false);
      setCanRedo(false);
    }
  }, []);

  // Initialize or synchronize history when active file changes
  useEffect(() => {
    if (!activeFile) return;

    if (!historyMapRef.current[activeFile.id]) {
      historyMapRef.current[activeFile.id] = {
        past: [],
        future: [],
      };
    }
    lastRecordedContentRef.current = activeFile.content;
    updateCanUndoRedo(activeFile.id);
  }, [activeFile?.id, updateCanUndoRedo]);

  // Record history on content changes
  const recordChange = useCallback((fileId: string, newContent: string, immediate = false) => {
    if (isUndoRedoActionRef.current) {
      isUndoRedoActionRef.current = false;
      lastRecordedContentRef.current = newContent;
      return;
    }

    if (newContent === lastRecordedContentRef.current) return;

    if (!historyMapRef.current[fileId]) {
      historyMapRef.current[fileId] = { past: [], future: [] };
    }

    const saveToPast = () => {
      const history = historyMapRef.current[fileId];
      if (!history) return;

      const prev = lastRecordedContentRef.current;
      if (prev !== newContent) {
        history.past = [...history.past.slice(-50), prev];
        history.future = []; // Clear redo stack on new edit
        lastRecordedContentRef.current = newContent;
        updateCanUndoRedo(fileId);
      }
    };

    if (immediate) {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      saveToPast();
    } else {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        saveToPast();
      }, 350);
    }
  }, [updateCanUndoRedo]);

  // Handle Undo (Desfazer)
  const handleUndo = useCallback(() => {
    if (!activeFile) return;
    const history = historyMapRef.current[activeFile.id];
    if (!history || history.past.length === 0) return;

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    const previousContent = history.past[history.past.length - 1];
    history.past = history.past.slice(0, -1);
    history.future = [activeFile.content, ...history.future.slice(0, 50)];

    isUndoRedoActionRef.current = true;
    lastRecordedContentRef.current = previousContent;
    onCodeChange(activeFile.id, previousContent);
    updateCanUndoRedo(activeFile.id);
  }, [activeFile, onCodeChange, updateCanUndoRedo]);

  // Handle Redo (Refazer)
  const handleRedo = useCallback(() => {
    if (!activeFile) return;
    const history = historyMapRef.current[activeFile.id];
    if (!history || history.future.length === 0) return;

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    const nextContent = history.future[0];
    history.future = history.future.slice(1);
    history.past = [...history.past.slice(-50), activeFile.content];

    isUndoRedoActionRef.current = true;
    lastRecordedContentRef.current = nextContent;
    onCodeChange(activeFile.id, nextContent);
    updateCanUndoRedo(activeFile.id);
  }, [activeFile, onCodeChange, updateCanUndoRedo]);

  const lineCount = activeFile ? activeFile.content.split('\n').length : 1;

  const handleScroll = () => {
    if (textareaRef.current && lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const VOID_TAGS = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
    'link', 'meta', 'param', 'source', 'track', 'wbr'
  ]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Undo shortcut: Ctrl+Z or Cmd+Z
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      handleUndo();
      return;
    }

    // Redo shortcut: Ctrl+Y or Ctrl+Shift+Z or Cmd+Shift+Z
    if (
      ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
      ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
    ) {
      e.preventDefault();
      handleRedo();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      if (!textareaRef.current || !activeFile) return;

      const start = textareaRef.current.selectionStart;
      const end = textareaRef.current.selectionEnd;
      const content = activeFile.content;

      const newContent = content.substring(0, start) + '  ' + content.substring(end);
      recordChange(activeFile.id, newContent, true);
      onCodeChange(activeFile.id, newContent);

      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2;
        }
      }, 0);
    } else if (e.key === 'Enter') {
      if (!textareaRef.current || !activeFile) return;

      const start = textareaRef.current.selectionStart;
      const end = textareaRef.current.selectionEnd;

      if (start === end) {
        const content = activeFile.content;
        const prevChar = content[start - 1];
        const nextTwo = content.substring(start, start + 2);

        // Smart enter between HTML tags: <div>|</div> -> <div>\n  \n</div>
        if (prevChar === '>' && nextTwo === '</') {
          e.preventDefault();
          const newContent = content.substring(0, start) + '\n  \n' + content.substring(end);
          recordChange(activeFile.id, newContent, true);
          onCodeChange(activeFile.id, newContent);

          setTimeout(() => {
            if (textareaRef.current) {
              const newPos = start + 3; // Position inside the indented line
              textareaRef.current.selectionStart = textareaRef.current.selectionEnd = newPos;
            }
          }, 0);
        }
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!activeFile) return;
    const newValue = e.target.value;
    const cursorPos = e.target.selectionStart;

    // Check if user typed '>'
    if (cursorPos > 0 && newValue[cursorPos - 1] === '>') {
      const textBefore = newValue.substring(0, cursorPos);
      const tagMatch = textBefore.match(/<([a-zA-Z][a-zA-Z0-9-]*)(?:\s+[^>]*?)?>$/);

      if (tagMatch) {
        const fullMatch = tagMatch[0];
        const tagName = tagMatch[1];

        const isClosingTag = fullMatch.startsWith('</');
        const isCommentOrDoc = fullMatch.startsWith('<!');
        const isSelfClosing = fullMatch.trim().endsWith('/>');
        const isVoid = VOID_TAGS.has(tagName.toLowerCase());

        if (!isClosingTag && !isCommentOrDoc && !isSelfClosing && !isVoid) {
          const textAfter = newValue.substring(cursorPos);
          const closeTag = `</${tagName}>`;

          if (!textAfter.startsWith(closeTag)) {
            const finalContent = newValue.substring(0, cursorPos) + closeTag + textAfter;
            recordChange(activeFile.id, finalContent, false);
            onCodeChange(activeFile.id, finalContent);

            setTimeout(() => {
              if (textareaRef.current) {
                textareaRef.current.selectionStart = textareaRef.current.selectionEnd = cursorPos;
              }
            }, 0);
            return;
          }
        }
      }
    }

    recordChange(activeFile.id, newValue, false);
    onCodeChange(activeFile.id, newValue);
  };

  const handleSelect = () => {
    if (textareaRef.current && activeFile) {
      const start = textareaRef.current.selectionStart;
      const end = textareaRef.current.selectionEnd;
      if (start !== end) {
        setSelectedText(activeFile.content.substring(start, end));
      } else {
        setSelectedText('');
      }
    }
  };

  const handleCopy = () => {
    if (activeFile) {
      navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleFormatCode = () => {
    if (!activeFile) return;

    let formatted = activeFile.content;
    try {
      if (activeFile.name.endsWith('.html') || activeFile.name.endsWith('.xml')) {
        let indent = 0;
        formatted = activeFile.content
          .split('\n')
          .map((line) => {
            const trimmed = line.trim();
            if (!trimmed) return '';
            if (trimmed.startsWith('</')) indent = Math.max(0, indent - 1);
            const pad = '  '.repeat(indent);
            if (
              trimmed.startsWith('<') &&
              !trimmed.startsWith('</') &&
              !trimmed.endsWith('/>') &&
              !trimmed.includes('</') &&
              !trimmed.startsWith('<!')
            ) {
              indent++;
            }
            return pad + trimmed;
          })
          .join('\n');
      } else if (activeFile.name.endsWith('.js') || activeFile.name.endsWith('.css') || activeFile.name.endsWith('.json')) {
        let indent = 0;
        formatted = activeFile.content
          .split('\n')
          .map((line) => {
            const trimmed = line.trim();
            if (!trimmed) return '';
            if (trimmed.startsWith('}') || trimmed.startsWith(']')) indent = Math.max(0, indent - 1);
            const pad = '  '.repeat(indent);
            if (trimmed.endsWith('{') || trimmed.endsWith('[')) indent++;
            return pad + trimmed;
          })
          .join('\n');
      }
      recordChange(activeFile.id, formatted, true);
      onCodeChange(activeFile.id, formatted);
    } catch (e) {
      console.log('Erro ao formatar código');
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 border-r border-slate-800 overflow-hidden">
      
      {/* Editor Top Bar */}
      <div className="bg-slate-900 border-b border-slate-800 flex items-center justify-between px-2 select-none overflow-hidden gap-1">
        
        {/* Left Section: Pinned Folder Icon + Scrollable File Tabs */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-hidden py-1">
          {onToggleMobileFiles && (
            <button
              onClick={onToggleMobileFiles}
              className="md:hidden flex items-center justify-center p-2 rounded-lg text-xs font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30 hover:bg-sky-500/30 transition-all shrink-0 active:scale-95"
              title="Abrir arquivos do projeto"
            >
              <Folder className="w-4 h-4 text-sky-400" />
            </button>
          )}

          {/* Open Files Tabs Container (Scrolls independently) */}
          <div className="flex items-center gap-1 overflow-x-auto py-0.5 min-w-0 flex-1 scrollbar-none">
            {files.map((file) => {
              const isActive = file.id === activeFileId;
              return (
                <button
                  key={file.id}
                  onClick={() => onSelectFile(file.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-t-lg text-xs font-semibold transition-all border-t-2 shrink-0 ${
                    isActive
                      ? 'bg-slate-950 text-sky-400 border-sky-400 font-bold shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-850 border-transparent'
                  }`}
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">{file.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Editor Utilities & Setinhas de Desfazer/Refazer (Sempre visíveis em Celular, Tablet e Computador) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 py-1">
          
          {/* Botões com Setinhas de Desfazer e Refazer */}
          <div className="flex items-center bg-slate-950 rounded-lg p-0.5 border border-slate-800 shadow-inner">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className="px-2 py-1.5 sm:px-2.5 sm:py-1 rounded-md text-slate-200 hover:text-sky-300 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-all flex items-center gap-1 active:scale-90"
              title="Desfazer alteração (Ctrl+Z)"
              aria-label="Desfazer alteração"
            >
              <Undo2 className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="text-[11px] font-bold hidden lg:inline">Desfazer</span>
            </button>

            <div className="w-px h-4 bg-slate-800 my-auto mx-0.5" />

            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              className="px-2 py-1.5 sm:px-2.5 sm:py-1 rounded-md text-slate-200 hover:text-sky-300 hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-all flex items-center gap-1 active:scale-90"
              title="Refazer alteração (Ctrl+Y)"
              aria-label="Refazer alteração"
            >
              <Redo2 className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="text-[11px] font-bold hidden lg:inline">Refazer</span>
            </button>
          </div>

          <button
            onClick={handleFormatCode}
            title="Formatar Código"
            className="p-1.5 text-slate-400 hover:text-sky-300 hover:bg-slate-800 rounded transition-colors text-xs flex items-center gap-1 active:scale-90"
          >
            <Wand2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              if (activeFile) {
                recordChange(activeFile.id, '', true);
                onCodeChange(activeFile.id, '');
              }
            }}
            title="Limpar todo o Código"
            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors text-xs flex items-center gap-1 active:scale-90"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={handleCopy}
            title="Copiar Código"
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors text-xs flex items-center gap-1 active:scale-90"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            title="Alternar Tema Claro/Escuro"
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors hidden sm:flex"
          >
            {isDarkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>

          <div className="hidden sm:flex items-center text-[11px] text-slate-400 bg-slate-800 rounded px-1.5 py-0.5 ml-1">
            <button onClick={() => setFontSize(Math.max(10, fontSize - 1))} className="px-1 hover:text-white">-</button>
            <span>{fontSize}px</span>
            <button onClick={() => setFontSize(Math.min(24, fontSize + 1))} className="px-1 hover:text-white">+</button>
          </div>
        </div>
      </div>

      {/* Code Textarea Canvas */}
      {activeFile ? (
        <div className={`flex-1 flex overflow-hidden ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-white text-slate-900'}`}>
          
          {/* Line Numbers */}
          <div
            ref={lineNumbersRef}
            className={`py-3 px-2 text-right select-none font-mono text-xs overflow-hidden shrink-0 ${
              isDarkMode ? 'bg-slate-950 text-slate-600 border-r border-slate-850' : 'bg-slate-100 text-slate-400 border-r border-slate-200'
            }`}
            style={{ fontSize: `${fontSize}px`, lineHeight: '1.5' }}
          >
            {Array.from({ length: lineCount }).map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={activeFile.content}
            onChange={handleChange}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            onSelect={handleSelect}
            spellCheck={false}
            readOnly={activeFile.isReadOnly}
            style={{ fontSize: `${fontSize}px`, lineHeight: '1.5' }}
            className={`flex-1 p-3 font-mono outline-none resize-none overflow-auto whitespace-pre tab-4 ${
              isDarkMode ? 'bg-slate-950 text-slate-200 selection:bg-sky-500/30' : 'bg-white text-slate-900 selection:bg-sky-200'
            }`}
          />
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-slate-500 text-sm font-medium">
          Nenhum arquivo selecionado
        </div>
      )}

      {/* Status Bar */}
      <div className="bg-slate-900 text-slate-400 text-[11px] px-3 py-1 flex items-center justify-between font-mono border-t border-slate-800 select-none">
        <div className="flex items-center gap-3">
          <span className="text-sky-400 font-semibold">{activeFile?.name}</span>
          <span>{lineCount} linhas</span>
        </div>
        <div className="flex items-center gap-2">
          {activeFile && (
            <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[10px] uppercase font-bold">
              {activeFile.name.includes('.')
                ? activeFile.name.split('.').pop()?.toUpperCase()
                : String(activeFile.language).toUpperCase()}
            </span>
          )}
          <span>UTF-8</span>
        </div>
      </div>

    </div>
  );
};

