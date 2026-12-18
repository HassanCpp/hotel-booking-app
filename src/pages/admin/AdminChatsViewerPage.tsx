import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShieldCheck,
  Search,
  RefreshCw,
  MessageSquare,
  Mic,
  AlertTriangle,
  CheckCircle2,
  Radio,
  Trash2,
  Download,
  Copy,
  Check,
  Building2,
  Globe,
  Monitor,
  Clock,
  User as UserIcon,
  Bot,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flag,
  X,
  FileJson,
  FileText,
  Zap,
} from 'lucide-react';
import {
  KnowledgeApi,
  type ChatSessionItem,
  type AdminChatStats,
} from '../../api/knowledge';

function parseUserAgentSummary(ua?: string): string {
  if (!ua || ua === 'Unknown' || ua === 'Web Client') return ua || 'Unknown Client';
  const browser = ua.includes('Edg/')
    ? 'Edge'
    : ua.includes('Chrome/')
    ? 'Chrome'
    : ua.includes('Firefox/')
    ? 'Firefox'
    : ua.includes('Safari/')
    ? 'Safari'
    : 'Browser';
  const os = ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Mac OS')
    ? 'macOS'
    : ua.includes('Android')
    ? 'Android'
    : ua.includes('iPhone') || ua.includes('iPad')
    ? 'iOS'
    : ua.includes('Linux')
    ? 'Linux'
    : 'OS';
  return `${browser} · ${os}`;
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return '—';
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const FLAG_REASON_PRESETS = [
  'OUT_OF_SCOPE_INQUIRY',
  'UNVERIFIED_POLICY_FALLBACK',
  'PROMPT_INJECTION_ATTEMPT',
  'BOOKING_DISPUTE',
  'FLAGGED_BY_ADMIN',
];

export const AdminChatsViewerPage: React.FC = () => {
  // List & pagination state
  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [stats, setStats] = useState<AdminChatStats>({
    total: 0,
    active: 0,
    flagged: 0,
    resolved: 0,
    voiceCount: 0,
    textCount: 0,
    totalMessages: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [loadingList, setLoadingList] = useState(true);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | 'ACTIVE' | 'FLAGGED' | 'RESOLVED'>('');
  const [channelFilter, setChannelFilter] = useState<'' | 'TEXT' | 'VOICE'>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Active transcript inspector state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<ChatSessionItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [flagReason, setFlagReason] = useState('FLAGGED_BY_ADMIN');
  const [copiedSid, setCopiedSid] = useState(false);
  const [expandedCitations, setExpandedCitations] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchSessions = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await KnowledgeApi.getAdminChatSessions({
        status: statusFilter || undefined,
        channel: channelFilter || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        search: debouncedSearch || undefined,
        page,
        limit: 25,
      });
      const list = res.sessions || [];
      setSessions(list);
      if (res.stats) setStats(res.stats);
      setTotalPages(Math.max(1, res.pagination?.totalPages || 1));
      setTotalFiltered(res.pagination?.total || list.length);

      if (list.length > 0) {
        setSelectedId((prev) => {
          if (prev && list.some((s) => s._id === prev)) return prev;
          return list[0]._id;
        });
      } else {
        setSelectedId(null);
        setSelectedSession(null);
      }
    } catch (err) {
      console.error('Failed to load Super Admin chat sessions:', err);
    } finally {
      setLoadingList(false);
    }
  }, [statusFilter, channelFilter, dateFrom, dateTo, debouncedSearch, page]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  useEffect(() => {
    if (!selectedId) {
      setSelectedSession(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    setExpandedCitations({});
    KnowledgeApi.getAdminChatSessionById(selectedId)
      .then((full) => {
        if (!cancelled) {
          setSelectedSession(full);
          setFlagReason(full.flagReason || 'FLAGGED_BY_ADMIN');
        }
      })
      .catch((err) => {
        console.error('Failed to inspect session:', err);
        if (!cancelled) setSelectedSession(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const handleStatusChange = async (newStatus: 'ACTIVE' | 'RESOLVED' | 'FLAGGED') => {
    if (!selectedSession) return;
    setUpdatingStatus(true);
    try {
      const updated = await KnowledgeApi.updateAdminChatSessionStatus(
        selectedSession._id,
        newStatus,
        newStatus === 'FLAGGED' ? flagReason.trim() || 'FLAGGED_BY_ADMIN' : undefined
      );
      setSelectedSession(updated);
      setSessions((prev) =>
        prev.map((s) =>
          s._id === updated._id
            ? { ...s, status: updated.status, flagReason: updated.flagReason }
            : s
        )
      );
      // Refresh KPI counts quietly
      fetchSessions();
    } catch {
      alert('Failed to update chat session status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDeleteSession = async (id: string) => {
    if (!window.confirm('[SUPER ADMIN] Permanently delete this chat session from MongoDB?')) {
      return;
    }
    try {
      await KnowledgeApi.deleteAdminChatSession(id);
      if (selectedId === id) {
        setSelectedId(null);
        setSelectedSession(null);
      }
      await fetchSessions();
    } catch {
      alert('Failed to delete chat session.');
    }
  };

  const handleCopySessionId = () => {
    if (!selectedSession) return;
    navigator.clipboard?.writeText(selectedSession.sessionId).catch(() => {});
    setCopiedSid(true);
    setTimeout(() => setCopiedSid(false), 1800);
  };

  const handleExport = (format: 'json' | 'txt') => {
    if (!selectedSession) return;
    const guestLabel =
      selectedSession.guestName ||
      selectedSession.guestId?.fullName ||
      selectedSession.guestEmail ||
      'Anonymous';

    let content = '';
    let mime = 'text/plain;charset=utf-8';

    if (format === 'json') {
      content = JSON.stringify(selectedSession, null, 2);
      mime = 'application/json;charset=utf-8';
    } else {
      const lines: string[] = [
        `=== SUPER ADMIN CHAT TRANSCRIPT EXPORT ===`,
        `Session ID : ${selectedSession.sessionId}`,
        `Channel    : ${selectedSession.channel || 'TEXT'}`,
        `Status     : ${selectedSession.status}${selectedSession.flagReason ? ` (${selectedSession.flagReason})` : ''}`,
        `Guest      : ${guestLabel} (${selectedSession.guestEmail || selectedSession.guestId?.email || 'No email'})`,
        `IP Address : ${selectedSession.ipAddress || 'Unknown'}`,
        `Property   : ${selectedSession.propertyId?.name || 'Platform-Wide'}`,
        `Started    : ${new Date(selectedSession.createdAt).toISOString()}`,
        `Messages   : ${selectedSession.messages?.length || 0}`,
        `==========================================\n`,
      ];
      for (const m of selectedSession.messages || []) {
        const ts = new Date(m.timestamp).toLocaleString();
        const who = m.role === 'user' ? 'GUEST' : 'AI CONCIERGE';
        const meta = m.role === 'assistant' ? ` [${m.route || 'GENERAL'}${m.latencyMs ? ` · ${m.latencyMs}ms` : ''}]` : '';
        lines.push(`[${ts}] ${who}${meta}:\n${m.content}\n`);
      }
      content = lines.join('\n');
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chat-${selectedSession.sessionId}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const avgLatencyMs = useMemo(() => {
    const msgs = selectedSession?.messages || [];
    const latencies = msgs
      .filter((m) => m.role === 'assistant' && typeof m.latencyMs === 'number' && m.latencyMs > 0)
      .map((m) => m.latencyMs as number);
    if (latencies.length === 0) return null;
    return Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length);
  }, [selectedSession]);

  const hasActiveFilters = Boolean(statusFilter || channelFilter || dateFrom || dateTo || debouncedSearch);

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setChannelFilter('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      {/* Executive Header */}
      <div className="bg-white p-5 rounded-2xl border border-emerald-100/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-900 to-emerald-700 text-white flex items-center justify-center shadow-sm shadow-emerald-900/20">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-serif font-semibold text-slate-900">
                Platform Chats Surveillance Viewer
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <ShieldCheck className="w-3 h-3" />
                SUPER ADMIN ONLY
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Real-time audit console for all guest text and voice concierge conversations across the marketplace.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchSessions}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-emerald-50/60 hover:border-emerald-200 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-emerald-700 ${loadingList ? 'animate-spin' : ''}`} />
          <span>Refresh Live Feed</span>
        </button>
      </div>

      {/* KPI Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="text-[11px] font-medium text-slate-500">Total Sessions</div>
          <div className="text-2xl font-serif font-bold text-slate-900 mt-1">
            {stats.total.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Platform-wide</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-emerald-100 shadow-2xs">
          <div className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
            <MessageSquare className="w-3 h-3" /> Text Chats
          </div>
          <div className="text-2xl font-serif font-bold text-emerald-900 mt-1">
            {stats.textCount.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">LangGraph & RAG</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-violet-100 shadow-2xs">
          <div className="text-[11px] font-medium text-violet-700 flex items-center gap-1">
            <Mic className="w-3 h-3" /> Voice Calls
          </div>
          <div className="text-2xl font-serif font-bold text-violet-900 mt-1">
            {stats.voiceCount.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Marin WebRTC</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-sky-100 shadow-2xs">
          <div className="text-[11px] font-medium text-sky-700">Active</div>
          <div className="text-2xl font-serif font-bold text-sky-900 mt-1">
            {stats.active.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Open threads</div>
        </div>

        <div
          className={`p-3.5 rounded-xl border shadow-2xs ${
            stats.flagged > 0
              ? 'bg-rose-50/70 border-rose-200'
              : 'bg-white border-slate-200/80'
          }`}
        >
          <div className="text-[11px] font-medium text-rose-700 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Flagged
          </div>
          <div className="text-2xl font-serif font-bold text-rose-700 mt-1">
            {stats.flagged.toLocaleString()}
          </div>
          <div className="text-[10px] text-rose-600/80 mt-0.5">Needs audit</div>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="text-[11px] font-medium text-slate-500">Total Messages</div>
          <div className="text-2xl font-serif font-bold text-slate-900 mt-1">
            {stats.totalMessages.toLocaleString()}
          </div>
          <div className="text-[10px] text-emerald-700 mt-0.5">{stats.resolved} resolved</div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-3.5 rounded-2xl border border-emerald-100/80 shadow-xs flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[230px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search guest name, email, IP, session ID, or message text..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
          />
        </div>

        {/* Status Pills */}
        <div className="flex items-center bg-slate-100/80 p-1 rounded-xl gap-0.5">
          {(
            [
              { id: '', label: 'All' },
              { id: 'ACTIVE', label: 'Active' },
              { id: 'FLAGGED', label: 'Flagged' },
              { id: 'RESOLVED', label: 'Resolved' },
            ] as const
          ).map((s) => (
            <button
              key={s.id || 'all-st'}
              type="button"
              onClick={() => {
                setStatusFilter(s.id);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                statusFilter === s.id
                  ? s.id === 'FLAGGED'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'bg-emerald-800 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Channel Pills */}
        <div className="flex items-center bg-slate-100/80 p-1 rounded-xl gap-0.5">
          {(
            [
              { id: '', label: 'All Channels' },
              { id: 'TEXT', label: 'Text' },
              { id: 'VOICE', label: 'Voice' },
            ] as const
          ).map((c) => (
            <button
              key={c.id || 'all-ch'}
              type="button"
              onClick={() => {
                setChannelFilter(c.id);
                setPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                channelFilter === c.id
                  ? c.id === 'VOICE'
                    ? 'bg-violet-700 text-white shadow-2xs'
                    : 'bg-emerald-800 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Date Range */}
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white"
            title="From date"
          />
          <span>to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white"
            title="To date"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* 3-Column Split-Pane Surveillance Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[680px]">
        {/* COLUMN 1: SESSION INBOX */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-emerald-100/80 shadow-xs flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <span className="text-xs font-semibold text-slate-800">
              Conversations ({totalFiltered})
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              Page {page}/{totalPages}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 max-h-[620px]">
            {loadingList ? (
              <div className="p-10 text-center text-xs text-slate-400">Loading sessions...</div>
            ) : sessions.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <MessageSquare className="w-8 h-8 text-slate-200 mx-auto" />
                <p className="text-xs font-medium text-slate-500">No matching chat sessions</p>
              </div>
            ) : (
              sessions.map((s) => {
                const isSelected = s._id === selectedId;
                const displayName =
                  s.guestName || s.guestId?.fullName || s.guestEmail || s.guestId?.email || 'Anonymous Guest';
                const displayEmail = s.guestEmail || s.guestId?.email || s.ipAddress || 'No email';
                return (
                  <div
                    key={s._id}
                    onClick={() => setSelectedId(s._id)}
                    className={`p-3.5 cursor-pointer transition-colors border-l-4 ${
                      isSelected
                        ? 'bg-emerald-50/80 border-l-emerald-700'
                        : s.status === 'FLAGGED'
                        ? 'bg-rose-50/20 hover:bg-rose-50/40 border-l-rose-400'
                        : 'hover:bg-slate-50 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                            s.status === 'FLAGGED'
                              ? 'bg-rose-100 text-rose-700'
                              : s.channel === 'VOICE'
                              ? 'bg-violet-100 text-violet-700'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {displayName[0]?.toUpperCase() || 'G'}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {displayName}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate font-mono">
                            {displayEmail}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatRelativeTime(s.lastActivityAt)}
                      </span>
                    </div>

                    {s.lastMessagePreview && (
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-2 leading-snug">
                        <span className="text-slate-400 font-semibold mr-1">
                          {s.lastMessageRole === 'user' ? 'Guest:' : 'AI:'}
                        </span>
                        {s.lastMessagePreview}
                      </p>
                    )}

                    <div className="flex items-center flex-wrap gap-1.5 mt-2">
                      <span
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                          s.channel === 'VOICE'
                            ? 'bg-violet-100 text-violet-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {s.channel === 'VOICE' ? <Mic className="w-2.5 h-2.5" /> : <MessageSquare className="w-2.5 h-2.5" />}
                        {s.channel || 'TEXT'}
                      </span>

                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                          s.status === 'FLAGGED'
                            ? 'bg-rose-100 text-rose-700'
                            : s.status === 'RESOLVED'
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-sky-100 text-sky-700'
                        }`}
                      >
                        {s.status}
                      </span>

                      <span className="text-[10px] text-slate-400 ml-auto font-mono">
                        {s.messageCount} msgs
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="px-3 py-2.5 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <span className="text-[11px] text-slate-500 font-mono">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* COLUMN 2: TRANSCRIPT TIMELINE */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-emerald-100/80 shadow-xs flex flex-col overflow-hidden">
          {!selectedSession ? (
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-2">
              {loadingDetail ? (
                <p className="text-xs text-slate-400">Loading full transcript...</p>
              ) : (
                <>
                  <Radio className="w-10 h-10 text-emerald-200" />
                  <p className="text-sm font-serif font-semibold text-slate-700">
                    Select a session to inspect its full transcript
                  </p>
                  <p className="text-xs text-slate-400 max-w-xs">
                    Click any conversation on the left to review turns, RAG citations, latency telemetry, and moderation controls.
                  </p>
                </>
              )}
            </div>
          ) : (
            <>
              {/* Transcript Header */}
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-serif font-semibold text-slate-900 truncate">
                      {selectedSession.guestName ||
                        selectedSession.guestId?.fullName ||
                        selectedSession.guestEmail ||
                        'Anonymous Guest'}
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase ${
                        selectedSession.status === 'FLAGGED'
                          ? 'bg-rose-100 text-rose-700 border border-rose-200'
                          : selectedSession.status === 'RESOLVED'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {selectedSession.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10.5px] text-slate-500 mt-0.5 font-mono truncate">
                    <span>{selectedSession.sessionId}</span>
                    <span>•</span>
                    <span>{selectedSession.messages?.length || 0} messages</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleExport('txt')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    title="Export readable TXT transcript"
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-700" />
                    <span>TXT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('json')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    title="Export full JSON payload"
                  >
                    <FileJson className="w-3.5 h-3.5 text-emerald-700" />
                    <span>JSON</span>
                  </button>
                </div>
              </div>

              {/* Flag Alert Banner */}
              {selectedSession.status === 'FLAGGED' && (
                <div className="px-5 py-2.5 bg-rose-50 border-b border-rose-200 flex items-center gap-2 text-xs text-rose-800">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>
                    <strong>Flagged Session:</strong> {selectedSession.flagReason || 'FLAGGED_BY_ADMIN'}
                  </span>
                </div>
              )}

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAFBF9] max-h-[600px]">
                {loadingDetail ? (
                  <div className="py-12 text-center text-xs text-slate-400">Loading messages...</div>
                ) : !selectedSession.messages || selectedSession.messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    No messages recorded in this session yet (e.g., voice session opened without spoken turns).
                  </div>
                ) : (
                  selectedSession.messages.map((msg, idx) => {
                    const isUser = msg.role === 'user';
                    const isOutOfScope = msg.route === 'OUT_OF_SCOPE';
                    const isFallback = msg.confidence === 'FALLBACK';
                    const hasCitations = Boolean(msg.citations && msg.citations.length > 0);
                    const citationsOpen = Boolean(expandedCitations[idx]);

                    return (
                      <div
                        key={idx}
                        className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                      >
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                            isUser
                              ? 'bg-slate-800 text-white'
                              : isOutOfScope || isFallback
                              ? 'bg-rose-100 text-rose-700 border border-rose-200'
                              : 'bg-emerald-800 text-white'
                          }`}
                        >
                          {isUser ? <UserIcon className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                        </div>

                        <div className={`max-w-[82%] space-y-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                          <div
                            className={`px-4 py-3 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap shadow-2xs ${
                              isUser
                                ? 'bg-slate-900 text-white rounded-tr-sm'
                                : isOutOfScope
                                ? 'bg-rose-50/80 border border-rose-200 text-slate-800 rounded-tl-sm'
                                : 'bg-white border border-slate-200/80 text-slate-800 rounded-tl-sm'
                            }`}
                          >
                            {msg.content}
                          </div>

                          {/* Metadata Diagnostics Row */}
                          <div
                            className={`flex items-center flex-wrap gap-1.5 text-[10px] ${
                              isUser ? 'justify-end' : 'justify-start'
                            }`}
                          >
                            <span className="text-slate-400 font-mono">
                              {new Date(msg.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })}
                            </span>

                            {!isUser && msg.route && (
                              <span
                                className={`px-1.5 py-0.5 rounded font-mono font-semibold text-[9.5px] ${
                                  isOutOfScope
                                    ? 'bg-rose-100 text-rose-700'
                                    : msg.route === 'VOICE_CONCIERGE'
                                    ? 'bg-violet-100 text-violet-700'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200/60'
                                }`}
                              >
                                {msg.route}
                              </span>
                            )}

                            {!isUser && msg.confidence && (
                              <span
                                className={`px-1.5 py-0.5 rounded font-mono text-[9.5px] font-semibold ${
                                  isFallback
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {msg.confidence}
                              </span>
                            )}

                            {!isUser && typeof msg.latencyMs === 'number' && msg.latencyMs > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-slate-400 font-mono">
                                <Zap className="w-2.5 h-2.5 text-amber-500" />
                                {msg.latencyMs}ms
                              </span>
                            )}

                            {!isUser && hasCitations && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedCitations((prev) => ({ ...prev, [idx]: !prev[idx] }))
                                }
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold cursor-pointer"
                              >
                                <BookOpen className="w-2.5 h-2.5" />
                                <span>
                                  {msg.citations!.length} citation{msg.citations!.length > 1 ? 's' : ''}
                                </span>
                              </button>
                            )}
                          </div>

                          {/* Expandable Citations Drawer */}
                          {!isUser && hasCitations && citationsOpen && (
                            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-2.5 space-y-2">
                              {msg.citations!.map((cit, cIdx) => (
                                <div key={cIdx} className="text-[11px] bg-white p-2 rounded-lg border border-emerald-100">
                                  <div className="flex items-center justify-between gap-2 font-semibold text-emerald-900">
                                    <span>{cit.title}</span>
                                    {cit.tier && (
                                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                                        {cit.tier}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-slate-600 text-[10.5px] mt-1 line-clamp-3">
                                    {cit.snippet}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>

        {/* COLUMN 3: METADATA & MODERATION INSPECTOR */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-emerald-100/80 shadow-xs flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60 text-xs font-semibold text-slate-800">
            Session Inspector & Actions
          </div>

          {!selectedSession ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No session selected.
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[620px]">
              {/* Guest Identity */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Guest Identity
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-2 text-slate-900 font-semibold">
                    <UserIcon className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span className="truncate">
                      {selectedSession.guestName || selectedSession.guestId?.fullName || 'Anonymous Guest'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono truncate pl-5">
                    {selectedSession.guestEmail || selectedSession.guestId?.email || 'Not signed in'}
                  </div>
                  {selectedSession.guestId?.role && (
                    <div className="pl-5">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[9.5px] font-mono font-semibold">
                        ROLE: {selectedSession.guestId.role}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Property & Tenant Context */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Property & Tenant Scope
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2 text-slate-900 font-medium">
                    <Building2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span className="truncate">
                      {selectedSession.propertyId?.name || 'Platform-Wide Marketplace'}
                    </span>
                  </div>
                  {selectedSession.hotelAccountId?.name && (
                    <div className="text-[11px] text-slate-500 pl-5 truncate">
                      Tenant: <strong className="text-slate-700">{selectedSession.hotelAccountId.name}</strong>
                    </div>
                  )}
                </div>
              </div>

              {/* Client Telemetry */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Client & Telemetry
                </div>
                <div className="space-y-1.5 text-[11px] text-slate-600">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <Globe className="w-3 h-3" /> IP
                    </span>
                    <span className="font-mono text-slate-800 truncate">
                      {selectedSession.ipAddress || 'Unknown'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <Monitor className="w-3 h-3" /> Client
                    </span>
                    <span className="text-slate-800 truncate">
                      {parseUserAgentSummary(selectedSession.userAgent)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <Clock className="w-3 h-3" /> Started
                    </span>
                    <span className="text-slate-800">
                      {new Date(selectedSession.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {avgLatencyMs !== null && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <Zap className="w-3 h-3" /> Avg Latency
                      </span>
                      <span className="font-mono font-semibold text-emerald-800">
                        {avgLatencyMs} ms
                      </span>
                    </div>
                  )}
                  <div className="pt-1 border-t border-slate-200/60 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-slate-500 truncate">
                      {selectedSession.sessionId}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySessionId}
                      className="p-1 rounded hover:bg-slate-200 text-slate-500 cursor-pointer shrink-0"
                      title="Copy session ID"
                    >
                      {copiedSid ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Moderation Controls */}
              <div className="p-3 rounded-xl bg-white border border-emerald-200/80 space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  Audit Moderation
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10.5px] font-medium text-slate-600 block">
                    Flag Reason
                  </label>
                  <select
                    value={FLAG_REASON_PRESETS.includes(flagReason) ? flagReason : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') setFlagReason(e.target.value);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    {FLAG_REASON_PRESETS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                    <option value="__custom__">Custom Note...</option>
                  </select>
                  <input
                    type="text"
                    value={flagReason}
                    onChange={(e) => setFlagReason(e.target.value)}
                    placeholder="Flag reason or audit note..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => handleStatusChange('ACTIVE')}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      selectedSession.status === 'ACTIVE'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-sky-50'
                    }`}
                  >
                    Active
                  </button>
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => handleStatusChange('RESOLVED')}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
                      selectedSession.status === 'RESOLVED'
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    Resolve
                  </button>
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => handleStatusChange('FLAGGED')}
                    className={`py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
                      selectedSession.status === 'FLAGGED'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                    }`}
                  >
                    <Flag className="w-3 h-3" />
                    Flag
                  </button>
                </div>
              </div>

              {/* Export & Danger Zone */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleExport('json')}
                  className="w-full py-2 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Download Full Audit JSON</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteSession(selectedSession._id)}
                  className="w-full py-2 px-3 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-xs font-semibold text-rose-700 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Purge Chat Session</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
