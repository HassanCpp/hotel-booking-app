import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { KnowledgeApi, type RagCitation, type RagQueryResponse } from '../../api/knowledge';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: RagCitation[];
  confidence?: 'HIGH' | 'MEDIUM' | 'FALLBACK';
  timestamp: Date;
}

interface PropertyConciergeWidgetProps {
  propertyId: string;
  propertyName: string;
}

export const PropertyConciergeWidget: React.FC<PropertyConciergeWidgetProps> = ({
  propertyId,
  propertyName,
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Welcome to ${propertyName}! I am your Virtual Concierge, grounded in our verified property policies, dining schedules, and house rules. How may I assist you with your stay?`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const suggestedPrompts = [
    'What are the check-in and check-out times?',
    'What are the breakfast hours and locations?',
    'Is the swimming pool heated and what are the hours?',
    'What is your pet policy and fees?',
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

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
      // Prepare history for coreference resolution
      const history = messages.slice(-4).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response: RagQueryResponse = await KnowledgeApi.askPropertyConcierge(
        propertyId,
        textToSend,
        history
      );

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
      const errorMsg: Message = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content:
          'I apologize, but our concierge service is temporarily unavailable. Please ask our front desk upon check-in!',
        confidence: 'FALLBACK',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden flex flex-col h-[520px]">
      {/* Widget Header */}
      <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-900 px-6 py-4 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-700/60 border border-emerald-500/40 flex items-center justify-center text-emerald-200">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif font-semibold text-sm tracking-tight text-white">
                Virtual Concierge
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-700/80 text-emerald-200 border border-emerald-600/50">
                <Sparkles className="w-2.5 h-2.5" />
                Verified Policy RAG
              </span>
            </div>
            <p className="text-[11px] text-emerald-200/80 mt-0.5">
              Instant answers about {propertyName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Online</span>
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
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-emerald-800 text-white rounded-br-xs shadow-xs'
                  : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs shadow-xs'
              }`}
            >
              <div className="whitespace-pre-wrap">{m.content}</div>

              {/* Citations block for assistant responses */}
              {m.citations && m.citations.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1">
                  <div className="text-[10px] font-semibold text-emerald-800 flex items-center gap-1 uppercase tracking-wider">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Verified Source Policy:</span>
                  </div>
                  {m.citations.map((c, idx) => (
                    <div
                      key={idx}
                      className="text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded-lg border border-slate-100"
                    >
                      <span className="font-semibold text-slate-700">{c.title}</span>
                      <span className="block italic text-[9.5px] mt-0.5 text-slate-600">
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
          <div className="flex items-center gap-2 text-xs text-slate-500 bg-white border border-slate-200/80 p-3 rounded-2xl max-w-[70%]">
            <RefreshCw className="w-3.5 h-3.5 text-emerald-700 animate-spin" />
            <span>Consulting verified property knowledge...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompts */}
      {messages.length <= 2 && (
        <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[11px] no-scrollbar">
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider shrink-0">
            Suggested:
          </span>
          {suggestedPrompts.map((prompt, i) => (
            <button
              key={i}
              onClick={() => handleSend(prompt)}
              className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-emerald-800 hover:border-emerald-300 shrink-0 transition-colors text-[11px] cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input Box */}
      <div className="p-3 bg-white border-t border-slate-200">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder={`Ask about amenities, check-in, dining, parking, or house rules...`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            className="flex-1 text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700 focus:border-emerald-700 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-2.5 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 hover:from-emerald-900 hover:to-emerald-800 text-white disabled:opacity-50 transition-all cursor-pointer shadow-xs"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
