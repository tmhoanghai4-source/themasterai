
import React, { useState, useRef, useEffect } from 'react';
import { AIMode, Language, Message, Attachment, GroundingSource } from './types';
import { UI_TRANSLATIONS } from './constants';
import { sendMessageStream, translateMessage, clearChatMemory } from './geminiService';
import MarkdownRenderer from './components/MarkdownRenderer';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [mode, setMode] = useState<AIMode>(AIMode.CHAT);
  const [language, setLanguage] = useState<Language>(Language.VIETNAMESE); 
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  
  const [isIntroActive, setIsIntroActive] = useState(true);
  const [introText, setIntroText] = useState('');

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const t = UI_TRANSLATIONS[language];

  useEffect(() => {
    const fullText = "TheMaster";
    let i = 0;
    const interval = setInterval(() => {
      setIntroText(fullText.slice(0, i + 1));
      i++;
      if (i >= fullText.length) {
        clearInterval(interval);
        setTimeout(() => setIsIntroActive(false), 800);
      }
    }, 80);
    return () => clearInterval(interval);
  }, []);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isThinking]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  const handleLanguageChange = async (newLang: Language) => {
    setLanguage(newLang);
    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.role === 'assistant' && !isThinking) {
      setIsThinking(true);
      try {
        const translatedContent = await translateMessage(lastMessage.content, newLang);
        setMessages(prev => prev.map(m => 
          m.id === lastMessage.id ? { ...m, content: translatedContent } : m
        ));
      } catch (err) {
        console.error("Trans error");
      } finally {
        setIsThinking(false);
      }
    }
  };

  const evaluateMathLocally = (expr: string): string | null => {
    // Basic math regex: numbers, operators, parens, spaces
    const mathRegex = /^[0-9+\-*/().\s]+$/;
    if (!mathRegex.test(expr)) return null;
    
    // Check if it actually contains an operator to avoid treating plain numbers as math
    if (!/[+\-*/]/.test(expr)) return null;

    try {
      // Use Function constructor for a slightly safer eval of pure math
      const result = new Function(`return ${expr}`)();
      if (typeof result === 'number' && isFinite(result)) {
        return result.toString();
      }
    } catch (e) {
      return null;
    }
    return null;
  };

  const handleSend = async () => {
    const trimmedInput = input.trim();
    if (!trimmedInput || isThinking) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmedInput,
      attachments: attachments.length > 0 ? [...attachments] : undefined,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setAttachments([]);

    // Local Math Calculation Check
    const localResult = evaluateMathLocally(trimmedInput);
    if (localResult && attachments.length === 0) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `🔢 **Kết quả tính toán:** ${localResult}`,
        timestamp: Date.now()
      }]);
      return;
    }

    setIsThinking(true);
    const controller = new AbortController();
    setAbortController(controller);

    let assistantContent = '';
    let currentSources: GroundingSource[] = [];
    const assistantId = (Date.now() + 1).toString();

    try {
      const stream = sendMessageStream(trimmedInput, messages, mode, language, attachments, controller.signal);
      
      setMessages(prev => [...prev, {
        id: assistantId,
        role: 'assistant',
        content: '',
        thought: '',
        timestamp: Date.now()
      }]);

      let assistantThought = '';
      for await (const chunk of stream) {
        assistantContent += chunk.text;
        assistantThought += (chunk as any).thought || '';
        
        if (chunk.sources && chunk.sources.length > 0) {
          currentSources = [...currentSources, ...chunk.sources];
          currentSources = Array.from(new Map(currentSources.map(item => [item.uri, item])).values());
        }

        setMessages(prev => prev.map(m => 
          m.id === assistantId ? { ...m, content: assistantContent, thought: assistantThought, groundingSources: currentSources } : m
        ));
      }
    } catch (err: any) {
      console.error(err);
      setMessages(prev => prev.map(m => 
        m.id === assistantId ? { ...m, content: `⚠️ Core connection failed: ${err.message || 'Unknown error'}` } : m
      ));
    } finally {
      setIsThinking(false);
      setAbortController(null);
    }
  };

  const handleStop = () => {
    if (abortController) {
      abortController.abort();
      setIsThinking(false);
      setAbortController(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      const newAttachment: Attachment = {
        name: file.name,
        type: file.type.startsWith('image/') ? 'image' : 'file',
        mimeType: file.type,
        data: base64
      };
      setAttachments(prev => [...prev, newAttachment]);
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            const base64 = result.split(',')[1];
            const newAttachment: Attachment = {
              name: `pasted-image-${Date.now()}.png`,
              type: 'image',
              mimeType: file.type,
              data: base64
            };
            setAttachments(prev => [...prev, newAttachment]);
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  if (isIntroActive) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0a0a0a] flex flex-col items-center justify-center">
        <div className="relative w-28 h-28 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-[2.5rem] flex items-center justify-center text-4xl font-black text-white shadow-[0_0_60px_rgba(37,99,235,0.4)] animate-pulse">
          TM
        </div>
        <div className="mt-8 text-3xl font-black tracking-tighter text-white font-mono uppercase">
          {introText}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#0a0a0a] text-neutral-200 overflow-hidden font-sans">
      <aside className={`
        fixed lg:static z-40 h-full bg-[#0d0d0d] border-r border-neutral-800/50 transition-all duration-500
        ${isSidebarOpen ? 'w-72 opacity-100' : 'w-0 opacity-0 -translate-x-full lg:translate-x-0 lg:w-0 overflow-hidden'}
      `}>
        <div className="flex flex-col h-full p-6">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-xs font-black text-white shadow-lg">TM</div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">TheMaster</h1>
            </div>
            <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-neutral-800 rounded-lg transition-colors">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>

          <button 
            onClick={() => { 
              if(!isThinking) { 
                setMessages([]); 
                setAttachments([]); 
                clearChatMemory();
              } 
            }}
            disabled={isThinking}
            className="flex items-center gap-3 w-full p-4 mb-8 bg-neutral-800/30 hover:bg-neutral-800/60 border border-neutral-700/20 rounded-2xl text-sm font-semibold transition-all group shadow-sm disabled:opacity-50"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            {t.newChat}
          </button>

          <div className="flex-1 overflow-y-auto no-scrollbar space-y-6">
            <div>
              <p className="px-2 mb-3 text-[10px] uppercase tracking-[0.2em] text-neutral-600 font-black">History</p>
              {messages.length > 0 ? (
                <div className="px-4 py-3 text-sm text-neutral-300 border-l-4 border-blue-600 bg-blue-600/5 rounded-r-2xl font-medium truncate">
                  {messages[messages.length - 1].content.slice(0, 40)}...
                </div>
              ) : (
                <div className="px-4 py-3 text-xs text-neutral-700 italic font-medium uppercase tracking-widest opacity-40">Ready</div>
              )}
            </div>
          </div>

          <div className="mt-auto pt-6 border-t border-neutral-800/40">
            <div className="flex items-center gap-4 p-3 rounded-2xl hover:bg-neutral-800/30 transition-all cursor-default group">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-xs font-black text-white shadow-xl group-hover:scale-110 transition-transform">TM</div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-bold truncate text-neutral-100">TheMaster Core</p>
                <p className="text-[11px] text-neutral-500 truncate font-medium uppercase tracking-widest">TM v2.0 - v2.D</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative min-w-0 bg-[#0a0a0a]">
        <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between p-4 lg:p-6 bg-transparent">
          <div className="flex items-center gap-4">
            {!isSidebarOpen && (
              <button 
                onClick={() => setIsSidebarOpen(true)} 
                className="p-2.5 hover:bg-neutral-800/60 rounded-xl transition-all border border-neutral-800/40 bg-[#0a0a0a]/50 backdrop-blur-md"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
              </button>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            <select 
              value={language} 
              onChange={(e) => handleLanguageChange(e.target.value as Language)}
              className="bg-neutral-900/40 backdrop-blur-md px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest text-neutral-500 border border-neutral-800/40 focus:ring-0 focus:outline-none cursor-pointer hover:text-neutral-300 transition-colors"
            >
              {Object.values(Language).map(l => (
                <option key={l} value={l} className="bg-neutral-900">{l}</option>
              ))}
            </select>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 lg:p-10 space-y-12 scroll-smooth no-scrollbar pt-24">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-2xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-1000 opacity-60">
              <div className="relative group">
                <div className="absolute -inset-2 bg-gradient-to-r from-blue-600 to-emerald-600 rounded-[2.5rem] blur-2xl opacity-20 group-hover:opacity-40 transition duration-1000"></div>
                <div className="relative w-24 h-24 rounded-[2.5rem] bg-[#0d0d0d] border border-neutral-800 flex items-center justify-center shadow-2xl">
                  <div className="w-10 h-10 rounded-full bg-blue-500 animate-pulse font-black text-white flex items-center justify-center text-[10px]">TM</div>
                </div>
              </div>
              <div className="space-y-4">
                <h2 className="text-4xl font-black tracking-tight text-white uppercase">THEMASTER</h2>
                <p className="text-neutral-500 text-lg font-medium leading-relaxed tracking-wide uppercase text-[10px] tracking-[0.4em]">
                  Version 2.D • Enterprise Intelligence
                </p>
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div key={m.id} className={`flex gap-4 lg:gap-8 ${m.role === 'user' ? 'justify-end' : ''} animate-in fade-in slide-in-from-bottom-4 duration-500`}>
              {m.role === 'assistant' && (
                <div className="w-11 h-11 rounded-2xl bg-[#0d0d0d] border border-neutral-800 flex-shrink-0 flex items-center justify-center text-xs font-black overflow-hidden shadow-2xl self-start mt-1">
                   <div className="w-full h-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white text-[10px]">TM</div>
                </div>
              )}
              <div className={`max-w-[90%] lg:max-w-[80%] space-y-4`}>
                <div className={`p-6 rounded-[2rem] shadow-2xl leading-relaxed text-[15px] ${
                  m.role === 'user' 
                    ? 'bg-neutral-800/80 text-white border border-neutral-700/40 rounded-tr-none ml-auto' 
                    : 'bg-neutral-900/40 text-neutral-300 border border-neutral-800/40 rounded-tl-none'
                }`}>
                  {m.role === 'assistant' && m.thought && (
                    <details className="mb-6 group">
                      <summary className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-neutral-600 cursor-pointer hover:text-neutral-400 transition-colors list-none">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500/50 animate-pulse" />
                        Thinking Process
                        <svg className="w-3 h-3 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="6 9 12 15 18 9"></polyline></svg>
                      </summary>
                      <div className="mt-4 pl-4 border-l border-neutral-800/60 text-neutral-500 text-sm font-serif italic leading-relaxed">
                        <MarkdownRenderer content={m.thought} />
                      </div>
                    </details>
                  )}
                  
                  <MarkdownRenderer content={m.content} />
                  
                  {m.role === 'assistant' && (
                    <div className="mt-4 flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <button className="p-1.5 hover:bg-neutral-800 rounded-lg text-neutral-600 hover:text-emerald-500 transition-colors" title="Helpful">
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>
                        </button>
                        <button className="p-1.5 hover:bg-neutral-800 rounded-lg text-neutral-600 hover:text-red-500 transition-colors" title="Not helpful">
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3"></path></svg>
                        </button>
                      </div>
                      <button className="text-[10px] font-bold text-neutral-600 hover:text-neutral-400 uppercase tracking-widest transition-colors">
                        Copy
                      </button>
                    </div>
                  )}
                  
                  {m.role === 'assistant' && m.groundingSources && m.groundingSources.length > 0 && (
                    <div className="mt-6 pt-4 border-t border-neutral-800/60 flex flex-wrap gap-2">
                      {m.groundingSources.map((source, sIdx) => (
                        <a 
                          key={sIdx}
                          href={source.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-neutral-800/50 border border-neutral-700/30 text-[10px] text-blue-400 hover:text-blue-300 transition-all flex items-center gap-2 group"
                        >
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                          <span className="truncate max-w-[120px] font-bold">{source.title}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {isThinking && (
            <div className="flex gap-4 lg:gap-8 items-center animate-in fade-in duration-300">
              <div className="w-11 h-11 rounded-2xl bg-[#0d0d0d] border border-neutral-800 flex items-center justify-center shadow-2xl">
                <div className="w-5 h-5 rounded-full border-2 border-t-blue-500 border-neutral-700 animate-spin"></div>
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-xs text-neutral-600 font-black uppercase tracking-[0.2em] animate-pulse">
                  {mode === AIMode.DEEP ? "Analyzing Deeply..." : "Processing Detail..."}
                </p>
                <button 
                  onClick={handleStop}
                  className="text-[9px] text-red-500/60 hover:text-red-500 font-bold uppercase tracking-widest transition-colors text-left"
                >
                  Stop Generation
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="p-6 lg:p-10">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 rounded-[2.5rem] blur-xl opacity-0 group-focus-within:opacity-100 transition duration-500"></div>
              <div className="relative bg-[#0d0d0d] border border-neutral-800/60 rounded-[2.5rem] shadow-2xl overflow-visible">
                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-3 p-4 border-b border-neutral-800/40 bg-neutral-900/20">
                    {attachments.map((att, idx) => (
                      <div key={idx} className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-neutral-800/50 border border-neutral-700/30 text-[11px] text-neutral-300 animate-in zoom-in-95 duration-200">
                        <span className="truncate max-w-[120px] font-bold">{att.name}</span>
                        <button onClick={() => setAttachments(prev => prev.filter((_, i) => i !== idx))} className="text-neutral-500 hover:text-red-500 transition-colors">
                          <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="px-6 pt-4">
                  <textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onPaste={handlePaste}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={`Hỏi TheMaster (${t.modes[mode]})`}
                    disabled={isThinking}
                    className="w-full bg-transparent border-none outline-none focus:outline-none focus:ring-0 focus:border-none text-[16px] resize-none py-2 max-h-60 min-h-[44px] text-neutral-100 placeholder-neutral-700 font-medium"
                    rows={1}
                  />
                </div>

                <div className={`
                  flex items-center justify-between px-6 py-3 border-t border-neutral-800/40 bg-neutral-900/10
                  ${isThinking ? 'opacity-50 pointer-events-none' : ''}
                `}>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isThinking}
                      className="p-2 hover:bg-neutral-800/50 rounded-lg text-neutral-500 hover:text-blue-400 transition-all"
                      title="Upload file"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />

                    <div className="relative">
                      <button 
                        onClick={() => { setIsToolsMenuOpen(!isToolsMenuOpen); setIsModeMenuOpen(false); }}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${isToolsMenuOpen ? 'bg-neutral-800 text-blue-400' : 'text-neutral-500 hover:bg-neutral-800/50 hover:text-neutral-300'}`}
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>
                        Công cụ
                      </button>
                      
                      {isToolsMenuOpen && (
                        <div className="absolute bottom-full left-0 mb-4 w-56 bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl py-2 animate-in slide-in-from-bottom-2 duration-200 z-50">
                          <p className="px-4 py-2 text-[9px] font-black uppercase tracking-widest text-neutral-600">Specialized Tools</p>
                          {[AIMode.CODE, AIMode.MATH, AIMode.TRADING].map(m => (
                            <button
                              key={m}
                              onClick={() => { setMode(m); setIsToolsMenuOpen(false); }}
                              className={`w-full text-left px-4 py-3 text-xs font-bold transition-colors flex items-center justify-between ${mode === m ? 'text-blue-400 bg-blue-500/5' : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'}`}
                            >
                              <div className="flex flex-col">
                                <span>{t.modes[m]}</span>
                                <span className="text-[9px] font-medium text-neutral-600">
                                  {m === AIMode.CODE ? "Lập trình & Phát triển" : m === AIMode.MATH ? "Giải toán & Khoa học" : "Phân tích thị trường"}
                                </span>
                              </div>
                              {mode === m && <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(37,99,235,0.8)]" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => window.open('https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&controls=0&modestbranding=1&rel=0', '_blank')}
                      className="hidden sm:flex items-center gap-3 px-4 py-2 rounded-xl bg-blue-600/10 border border-blue-500/20 hover:bg-blue-600/20 transition-all group"
                    >
                      <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Nâng cấp Pro Free</span>
                      <div className="px-1.5 py-0.5 rounded bg-blue-600 text-[8px] font-black text-white uppercase">Pro</div>
                    </button>

                    <div className="relative">
                      <button 
                        onClick={() => { setIsModeMenuOpen(!isModeMenuOpen); setIsToolsMenuOpen(false); }}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-800/50 border border-neutral-700/30 text-[11px] font-bold text-neutral-300 hover:bg-neutral-800 transition-all"
                      >
                        {t.modes[mode]}
                        <svg className={`w-3 h-3 transition-transform ${isModeMenuOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="6 9 12 15 18 9"></polyline></svg>
                      </button>

                      {isModeMenuOpen && (
                        <div className="absolute bottom-full right-0 mb-4 w-64 bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl py-2 animate-in slide-in-from-bottom-2 duration-200 z-50 overflow-hidden">
                          <p className="px-4 py-2 text-[9px] font-black uppercase tracking-widest text-neutral-600">TheMaster Core v2.D</p>
                          {[AIMode.CHAT, AIMode.FAST, AIMode.DEEP, AIMode.CREATIVE].map(m => (
                            <button
                              key={m}
                              onClick={() => { setMode(m); setIsModeMenuOpen(false); }}
                              className={`w-full text-left px-4 py-3.5 text-xs font-bold transition-colors flex items-center justify-between ${mode === m ? 'text-blue-400 bg-blue-500/5' : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200'}`}
                            >
                              <div className="flex flex-col">
                                <span>{t.modes[m]}</span>
                                <span className="text-[9px] font-medium text-neutral-600">
                                  {m === AIMode.FAST ? "Trả lời nhanh & Hiệu quả" : m === AIMode.DEEP ? "Giải quyết các vấn đề phức tạp" : m === AIMode.CREATIVE ? "Sáng tạo & Đột phá" : "Trò chuyện thông minh"}
                                </span>
                              </div>
                              {mode === m && <svg className="w-4 h-4 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={handleSend}
                      disabled={!input.trim() || isThinking}
                      className={`
                        p-2.5 rounded-xl transition-all focus:outline-none focus:ring-0
                        ${!input.trim() || isThinking 
                          ? 'text-neutral-800 bg-transparent' 
                          : 'text-white bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/20'
                        }
                      `}
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <p className="text-[9px] text-center text-neutral-700 font-black uppercase tracking-[0.3em] opacity-40">
              TheMaster Core v2.D • Enterprise Intelligence
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
