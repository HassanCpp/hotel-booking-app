import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Bot,
  X,
  Send,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import { KnowledgeApi, type RagCitation, type RagQueryResponse } from '../../api/knowledge';
import { api } from '../../api/client';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: RagCitation[];
  confidence?: 'HIGH' | 'MEDIUM' | 'FALLBACK';
  timestamp: Date;
}

export const FloatingChatbotWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const location = useLocation();

  // Active property context
  const [currentProperty, setCurrentProperty] = useState<{ id: string; name: string } | null>(null);

  // Persistent surveillance session ID across tab/page reloads
  const [sessionId] = useState<string>(() => {
    let sid = sessionStorage.getItem('hotel_concierge_session_id');
    if (!sid) {
      sid = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      sessionStorage.setItem('hotel_concierge_session_id', sid);
    }
    return sid;
  });

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am your AI Hotel Concierge, powered by verified property knowledge. Ask me anything about check-in policies, room amenities, breakfast hours, pet guidelines, or house rules!',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-detect property context based on route (Marketplace slug or Portal property ID)
  useEffect(() => {
    const marketplaceMatch = location.pathname.match(/\/properties\/([^/]+)/);
    const portalMatch = location.pathname.match(/\/portal\/properties\/([^/]+)/);

    if (marketplaceMatch && marketplaceMatch[1]) {
      const slug = marketplaceMatch[1];
      api
        .get(`/marketplace/properties/${slug}`)
        .then((res) => {
          if (res.data?.data?.property) {
            const p = res.data.data.property;
            setCurrentProperty({ id: p._id, name: p.name });
            setMessages((prev) => [
              ...prev,
              {
                id: `ctx-${Date.now()}`,
                role: 'assistant',
                content: `You are currently viewing "${p.name}". I can answer any questions regarding this property's specific policies, dining, and amenities!`,
                timestamp: new Date(),
              },
            ]);
          }
        })
        .catch(() => {
          setCurrentProperty(null);
        });
    } else if (portalMatch && portalMatch[1]) {
      const propId = portalMatch[1];
      api
        .get(`/portal/properties/${propId}`)
        .then((res) => {
          if (res.data?.data?.property) {
            const p = res.data.data.property;
            setCurrentProperty({ id: p._id, name: p.name });
          }
        })
        .catch(() => {
          setCurrentProperty(null);
        });
    } else if (location.pathname.startsWith('/portal')) {
      // In Portal: auto-load hotel's primary property
      api
        .get('/portal/properties')
        .then((res) => {
          const props = res.data?.data?.properties || res.data?.data;
          if (Array.isArray(props) && props.length > 0) {
            setCurrentProperty({ id: props[0]._id, name: props[0].name });
          }
        })
        .catch(() => {});
    } else {
      // On marketplace landing/search: auto-load featured property
      api
        .get('/marketplace/home-feed')
        .then((res) => {
          const featured = res.data?.data?.featured?.[0];
          if (featured) {
            setCurrentProperty({ id: featured._id, name: featured.name });
          }
        })
        .catch(() => {});
    }
  }, [location.pathname]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, loading, isOpen]);

  const suggestedPrompts = currentProperty
    ? [
        `What are the check-in and check-out times?`,
        `What time is breakfast served?`,
        `Is the pool heated and what are the hours?`,
        `What is the pet policy fee?`,
      ]
    : [
        `What are the standard check-in hours?`,
        `What are the platform cancellation policies?`,
        `Are pets allowed in the properties?`,
      ];

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || input).trim();
    if (!textToSend || loading) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.slice(-4).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      let response: RagQueryResponse;

      if (currentProperty) {
        response = await KnowledgeApi.askPropertyConcierge(
          currentProperty.id,
          textToSend,
          history,
          sessionId
        );
      } else {
        // Fallback or generic platform inquiry
        const propRes = await api.get('/marketplace/home-feed').catch(() => ({ data: { data: {} } }));
        const firstProp = propRes.data?.data?.featured?.[0];
        if (firstProp) {
          setCurrentProperty({ id: firstProp._id, name: firstProp.name });
          response = await KnowledgeApi.askPropertyConcierge(
            firstProp._id,
            textToSend,
            history,
            sessionId
          );
        } else {
          response = {
            answer:
              'Welcome to Hotel AI Concierge! Please select a hotel property to ask specific questions about its rules, amenities, and dining options.',
            citations: [],
            confidence: 'HIGH',
            route: 'SMALL_TALK',
            latencyMs: 100,
          };
        }
      }

      const botMsg: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        citations: response.citations,
        confidence: response.confidence,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content:
            'I apologize, but our concierge service is momentarily resting. Please try asking again in a few moments!',
          confidence: 'FALLBACK',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside aria-label="Virtual Concierge Assistant" className="fixed bottom-6 right-6 z-[9999] print:hidden">
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group relative flex items-center gap-3 bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-900 text-white pl-4 pr-5 py-3.5 rounded-full shadow-2xl hover:shadow-emerald-900/40 hover:scale-105 active:scale-95 transition-all duration-300 border border-emerald-600/30 cursor-pointer"
        >
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-emerald-700 flex items-center justify-center text-emerald-200">
              <Bot className="w-5 h-5" />
            </div>
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-emerald-900 animate-pulse"></span>
          </div>
          <div className="text-left">
            <span className="text-xs font-serif font-semibold block leading-tight text-white">
              AI Concierge
            </span>
            <span className="text-[10px] text-emerald-300/80 font-mono block">
              {currentProperty ? currentProperty.name : 'Ask Property Rules'}
            </span>
          </div>
        </button>
      )}

      {/* Floating Chat Window */}
      {isOpen && (
        <div
          className={`bg-white rounded-3xl border border-emerald-100 shadow-2xl overflow-hidden flex flex-col transition-all duration-300 ${
            isExpanded
              ? 'w-[92vw] sm:w-[540px] h-[85vh] max-h-[750px]'
              : 'w-[90vw] sm:w-[380px] h-[540px]'
          }`}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-950 px-5 py-3.5 text-white flex items-center justify-between border-b border-emerald-800/60 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-800/80 border border-emerald-600/40 flex items-center justify-center text-emerald-200">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-serif font-semibold text-xs text-white">
                    Virtual Concierge
                  </h3>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] font-semibold bg-emerald-800 text-emerald-200 border border-emerald-700">
                    <Sparkles className="w-2.5 h-2.5 text-emerald-300" />
                    RAG Grounded
                  </span>
                </div>
                <p className="text-[10px] text-emerald-300/80 truncate max-w-[200px]">
                  {currentProperty ? currentProperty.name : 'Hotel Marketplace Guide'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-slate-300">
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1.5 rounded-lg hover:bg-emerald-800/60 hover:text-white transition-colors cursor-pointer"
                title={isExpanded ? 'Collapse' : 'Expand'}
              >
                {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg hover:bg-emerald-800/60 hover:text-white transition-colors cursor-pointer"
                title="Close Concierge"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFBF9]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-emerald-800 text-white rounded-br-xs shadow-xs'
                      : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs shadow-xs'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{m.content}</div>

                  {/* Attached Citations */}
                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1">
                      <div className="text-[9px] font-semibold text-emerald-800 flex items-center gap-1 uppercase tracking-wider">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Verified Source Policy:</span>
                      </div>
                      {m.citations.map((c, idx) => (
                        <div
                          key={idx}
                          className="text-[9.5px] text-slate-500 bg-slate-50 p-1.5 rounded-lg border border-slate-100"
                        >
                          <span className="font-semibold text-slate-700">{c.title}</span>
                          <span className="block italic text-[9px] mt-0.5 text-slate-600">
                            "{c.snippet}"
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <span className="text-[9px] font-mono text-slate-400 mt-1 px-1">
                  {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200/80 p-2.5 rounded-2xl max-w-[80%]">
                <RefreshCw className="w-3.5 h-3.5 text-emerald-700 animate-spin" />
                <span>Consulting verified property knowledge...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggested Prompts */}
          {messages.length <= 3 && (
            <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
              <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
                Ask:
              </span>
              {suggestedPrompts.map((prompt, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(prompt)}
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-emerald-800 hover:border-emerald-300 shrink-0 transition-colors text-[10px] cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input Box */}
          <div className="p-2.5 bg-white border-t border-slate-200 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                placeholder={
                  currentProperty
                    ? `Ask about ${currentProperty.name}...`
                    : 'Ask about hotel policies, breakfast, check-in...'
                }
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
                className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700 focus:border-emerald-700 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="p-2 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 hover:from-emerald-900 hover:to-emerald-800 text-white disabled:opacity-50 transition-all cursor-pointer shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
};
