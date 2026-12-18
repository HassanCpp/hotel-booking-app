import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  Mic,
  Search,
  Trash2,
  Building2,
  Clock,
  Sparkles,
  Bot,
  User as UserIcon,
  ArrowRight,
  Lock,
  RefreshCw,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  KnowledgeApi,
  type GuestChatSummary,
  type GuestChatDetail,
} from '../../api/knowledge';

export const GuestChatsPage: React.FC = () => {
  const { user, isLoading: authLoading } = useAuth();
  const [chats, setChats] = useState<GuestChatSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [channelFilter, setChannelFilter] = useState<'' | 'TEXT' | 'VOICE'>('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<GuestChatDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchChats = useCallback(async () => {
    if (!user) {
      setLoadingList(false);
      return;
    }
    setLoadingList(true);
    try {
      const res = await KnowledgeApi.getGuestChats({
        channel: channelFilter || undefined,
        search: debouncedSearch || undefined,
        limit: 50,
      });
      const list = res.chats || [];
      setChats(list);
      if (list.length > 0 && (!selectedId || !list.some((c) => c.sessionId === selectedId))) {
        setSelectedId(list[0].sessionId);
      } else if (list.length === 0) {
        setSelectedId(null);
        setDetail(null);
      }
    } catch (err) {
      console.error('Failed to load guest chats:', err);
    } finally {
      setLoadingList(false);
    }
  }, [user, channelFilter, debouncedSearch, selectedId]);

  useEffect(() => {
    fetchChats();
  }, [user, channelFilter, debouncedSearch]);

  useEffect(() => {
    if (!user || !selectedId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    KnowledgeApi.getGuestChatById(selectedId)
      .then((res) => {
        if (!cancelled) setDetail(res);
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, selectedId]);

  const handleDelete = async (sessionId: string) => {
    if (!window.confirm('Delete this conversation from your chat history?')) return;
    try {
      await KnowledgeApi.deleteGuestChat(sessionId);
      setChats((prev) => {
        const next = prev.filter((c) => c.sessionId !== sessionId);
        if (selectedId === sessionId) {
          setSelectedId(next[0]?.sessionId || null);
        }
        return next;
      });
    } catch {
      alert('Could not delete chat session. Please try again.');
    }
  };

  const handleContinueInConcierge = (sessionId: string) => {
    window.dispatchEvent(
      new CustomEvent('open-concierge-session', { detail: { sessionId } })
    );
  };

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-sm text-slate-500">
        Loading your conversations...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-serif font-semibold text-slate-900">
          Sign in to View Past AI Chats
        </h1>
        <p className="text-sm text-slate-600">
          Your private text and voice concierge conversations are linked to your account.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold transition-colors"
        >
          <span>Return to Marketplace</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-emerald-100 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-serif font-semibold text-slate-900">
                My Concierge Conversations
              </h1>
              <p className="text-xs text-slate-500">
                Review your past hotel discovery, policy, and booking chats — or continue right where you left off.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchChats}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-700 ${loadingList ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-concierge-session', { detail: {} }))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold shadow-xs cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Open AI Concierge</span>
          </button>
        </div>
      </div>

      {/* Main Split-Pane Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[600px]">
        {/* Left: Conversation List */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-emerald-100 shadow-xs flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search your messages..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: '', label: 'All' },
                  { id: 'TEXT', label: 'Text' },
                  { id: 'VOICE', label: 'Voice' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id || 'all'}
                  type="button"
                  onClick={() => setChannelFilter(tab.id)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    channelFilter === tab.id
                      ? 'bg-emerald-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <span className="ml-auto text-[11px] text-slate-400 font-mono">
                {chats.length} {chats.length === 1 ? 'chat' : 'chats'}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[600px]">
            {loadingList ? (
              <div className="p-10 text-center text-xs text-slate-400">
                Loading conversations...
              </div>
            ) : chats.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <MessageSquare className="w-9 h-9 text-emerald-200 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">No past chats found</p>
                <p className="text-[11px] text-slate-400">
                  Start a conversation with our AI Concierge to see your history here.
                </p>
              </div>
            ) : (
              chats.map((chat) => {
                const isSelected = chat.sessionId === selectedId;
                return (
                  <div
                    key={chat._id}
                    onClick={() => setSelectedId(chat.sessionId)}
                    className={`p-4 cursor-pointer transition-colors group ${
                      isSelected
                        ? 'bg-emerald-50/80 border-l-4 border-l-emerald-700'
                        : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase ${
                          chat.channel === 'VOICE'
                            ? 'bg-violet-100 text-violet-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {chat.channel === 'VOICE' ? (
                          <Mic className="w-2.5 h-2.5" />
                        ) : (
                          <MessageSquare className="w-2.5 h-2.5" />
                        )}
                        {chat.channel}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(chat.lastActivityAt).toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <h3 className="text-xs font-semibold text-slate-900 line-clamp-1">
                      {chat.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                      {chat.lastMessagePreview}
                    </p>

                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 min-w-0">
                        <span>{chat.messageCount} turns</span>
                        {chat.property?.name && (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium truncate">
                            <Building2 className="w-3 h-3 shrink-0" />
                            <span className="truncate">{chat.property.name}</span>
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(chat.sessionId);
                        }}
                        className="p-1 rounded text-slate-300 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                        title="Delete chat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Transcript Detail */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-emerald-100 shadow-xs flex flex-col overflow-hidden">
          {!selectedId || !detail ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-2">
              {loadingDetail ? (
                <p className="text-xs text-slate-400">Loading conversation transcript...</p>
              ) : (
                <>
                  <Bot className="w-10 h-10 text-emerald-200" />
                  <p className="text-sm font-serif font-semibold text-slate-700">
                    Select a conversation to view its transcript
                  </p>
                  <p className="text-xs text-slate-400 max-w-sm">
                    Every text and voice session with our Hotel Marketplace AI Concierge is saved here for your reference.
                  </p>
                </>
              )}
            </div>
          ) : (
            <>
              {/* Transcript Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        detail.channel === 'VOICE'
                          ? 'bg-violet-100 text-violet-700'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {detail.channel === 'VOICE' ? (
                        <Mic className="w-3 h-3" />
                      ) : (
                        <MessageSquare className="w-3 h-3" />
                      )}
                      {detail.channel} Session
                    </span>
                    {detail.property && (
                      <Link
                        to={detail.property.slug ? `/properties/${detail.property.slug}` : '/search'}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-50"
                      >
                        <Building2 className="w-3 h-3" />
                        <span>{detail.property.name}</span>
                      </Link>
                    )}
                  </div>
                  <h2 className="text-sm font-serif font-semibold text-slate-900 mt-1.5 truncate">
                    {detail.title}
                  </h2>
                  <p className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                    <Clock className="w-3 h-3" />
                    <span>
                      Started {new Date(detail.createdAt).toLocaleString()} · {detail.messages.length} messages
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleContinueInConcierge(detail.sessionId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Continue in Concierge</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(detail.sessionId)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Delete conversation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Messages Stream */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-[#FAFBF9] max-h-[540px]">
                {detail.messages.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={idx}
                      className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                    >
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                          isUser
                            ? 'bg-emerald-800 text-white'
                            : 'bg-white border border-emerald-200 text-emerald-800'
                        }`}
                      >
                        {isUser ? <UserIcon className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                      </div>

                      <div className={`max-w-[78%] space-y-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`px-4 py-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap shadow-2xs ${
                            isUser
                              ? 'bg-emerald-800 text-white rounded-tr-sm'
                              : 'bg-white border border-slate-200/80 text-slate-800 rounded-tl-sm'
                          }`}
                        >
                          {msg.content}
                        </div>

                        {!isUser && msg.citations && msg.citations.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {msg.citations.map((cit, cIdx) => (
                              <span
                                key={cIdx}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/70 text-[10px] text-emerald-800"
                              >
                                <BookOpen className="w-2.5 h-2.5" />
                                <span>{cit.title}</span>
                              </span>
                            ))}
                          </div>
                        )}

                        <div
                          className={`text-[10px] text-slate-400 ${
                            isUser ? 'text-right' : 'text-left'
                          }`}
                        >
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
