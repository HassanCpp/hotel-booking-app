import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Layers,
  Database,
  Sparkles,
  Search,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  FileText,
  Upload,
  RefreshCw,
  Building2,
  X,
  MessageSquare,
  Radio,
  User,
  Globe,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import {
  KnowledgeApi,
  type KnowledgeDocumentItem,
  type KnowledgeChunkItem,
  type PineconeHealthResponse,
  type ChatSessionItem,
} from '../../api/knowledge';

export const AiGovernancePage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'knowledge' | 'surveillance'>('knowledge');

  // Vector & Documents State
  const [health, setHealth] = useState<PineconeHealthResponse | null>(null);
  const [documents, setDocuments] = useState<KnowledgeDocumentItem[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Upload Global Doc Modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Chunk Inspect Modal
  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<KnowledgeDocumentItem | null>(null);
  const [inspectChunks, setInspectChunks] = useState<KnowledgeChunkItem[]>([]);
  const [loadingChunks, setLoadingChunks] = useState(false);

  // Chat Surveillance State
  const [sessions, setSessions] = useState<ChatSessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionSearch, setSessionSearch] = useState('');
  const [sessionStatusFilter, setSessionStatusFilter] = useState('');
  const [selectedSession, setSelectedSession] = useState<ChatSessionItem | null>(null);
  const [transcriptModalOpen, setTranscriptModalOpen] = useState(false);
  const [loadingTranscript, setLoadingTranscript] = useState(false);
  const [flagReasonInput, setFlagReasonInput] = useState('');

  useEffect(() => {
    loadKnowledgeData();
  }, [statusFilter]);

  useEffect(() => {
    if (activeTab === 'surveillance') {
      loadSurveillanceData();
    }
  }, [activeTab, sessionStatusFilter]);

  const loadKnowledgeData = async () => {
    setLoadingDocs(true);
    try {
      const [healthRes, docsRes] = await Promise.all([
        KnowledgeApi.getAdminHealth(),
        KnowledgeApi.getAdminDocuments({ status: statusFilter || undefined }),
      ]);
      setHealth(healthRes);
      setDocuments(docsRes.documents || []);
    } catch (err) {
      console.error('Failed to load AI governance data:', err);
    } finally {
      setLoadingDocs(false);
    }
  };

  const loadSurveillanceData = async () => {
    setLoadingSessions(true);
    try {
      const res = await KnowledgeApi.getAdminChatSessions({
        status: sessionStatusFilter || undefined,
        search: sessionSearch || undefined,
      });
      setSessions(res.sessions || []);
    } catch (err) {
      console.error('Failed to load chat sessions:', err);
    } finally {
      setLoadingSessions(false);
    }
  };

  const handleGlobalUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setUploading(true);
    setUploadError('');
    try {
      await KnowledgeApi.uploadAdminGlobalDocument(selectedFile, customTitle);
      setUploadModalOpen(false);
      setSelectedFile(null);
      setCustomTitle('');
      await loadKnowledgeData();
    } catch (err: any) {
      setUploadError(err.response?.data?.message || err.message || 'Failed to upload global document');
    } finally {
      setUploading(false);
    }
  };

  const handleInspectDoc = async (doc: KnowledgeDocumentItem) => {
    setSelectedDoc(doc);
    setInspectModalOpen(true);
    setLoadingChunks(true);
    try {
      const res = await KnowledgeApi.getPortalDocumentChunks(doc._id);
      setInspectChunks(res.chunks || []);
    } catch (err) {
      console.error('Failed to load chunks:', err);
    } finally {
      setLoadingChunks(false);
    }
  };

  const handleDeleteDoc = async (docId: string, title: string) => {
    if (!window.confirm(`[SUPER ADMIN ACTION] Delete document "${title}" and purge all associated Pinecone vectors?`)) {
      return;
    }
    try {
      await KnowledgeApi.deleteAdminDocument(docId);
      await loadKnowledgeData();
    } catch (err) {
      alert('Failed to delete document');
    }
  };

  // Inspect Session Transcript
  const handleInspectSession = async (sessionItem: ChatSessionItem) => {
    setTranscriptModalOpen(true);
    setLoadingTranscript(true);
    try {
      const full = await KnowledgeApi.getAdminChatSessionById(sessionItem._id);
      setSelectedSession(full);
      setFlagReasonInput(full.flagReason || '');
    } catch (err) {
      console.error('Failed to load transcript:', err);
      setSelectedSession(sessionItem);
    } finally {
      setLoadingTranscript(false);
    }
  };

  const handleUpdateSessionStatus = async (
    sessionId: string,
    newStatus: 'ACTIVE' | 'RESOLVED' | 'FLAGGED',
    reason?: string
  ) => {
    try {
      const updated = await KnowledgeApi.updateAdminChatSessionStatus(sessionId, newStatus, reason);
      setSessions((prev) => prev.map((s) => (s._id === updated._id || s.sessionId === updated.sessionId ? { ...s, status: updated.status, flagReason: updated.flagReason } : s)));
      if (selectedSession && (selectedSession._id === updated._id || selectedSession.sessionId === updated.sessionId)) {
        setSelectedSession(updated);
      }
    } catch (err) {
      alert('Failed to update session status');
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!window.confirm('Permanently purge this guest chat session from surveillance logs?')) {
      return;
    }
    try {
      await KnowledgeApi.deleteAdminChatSession(sessionId);
      setSessions((prev) => prev.filter((s) => s._id !== sessionId && s.sessionId !== sessionId));
      if (selectedSession && (selectedSession._id === sessionId || selectedSession.sessionId === sessionId)) {
        setTranscriptModalOpen(false);
        setSelectedSession(null);
      }
    } catch (err) {
      alert('Failed to delete chat session');
    }
  };

  // Filtered Documents
  const filteredDocs = (Array.isArray(documents) ? documents : []).filter((d) => {
    const hotelName = d.hotelAccountId ? d.hotelAccountId.name.toLowerCase() : 'global';
    const term = searchFilter.toLowerCase();
    return (
      (d.title || '').toLowerCase().includes(term) ||
      (d.filename || '').toLowerCase().includes(term) ||
      hotelName.includes(term)
    );
  });

  // Surveillance Counters
  const totalSessionsCount = sessions.length;
  const activeSessionsCount = sessions.filter((s) => s.status === 'ACTIVE').length;
  const flaggedSessionsCount = sessions.filter((s) => s.status === 'FLAGGED').length;
  const resolvedSessionsCount = sessions.filter((s) => s.status === 'RESOLVED').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-emerald-100/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
              <ShieldCheck className="w-5 h-5 text-emerald-700" />
            </span>
            <h1 className="text-xl font-serif font-semibold text-slate-900">
              AI Knowledge Base & Vector Governance
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Super Admin control console for Pinecone vector index health, cross-tenant document management,
            and real-time guest chat session surveillance & observability.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'knowledge' ? (
            <button
              onClick={() => setUploadModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 hover:from-emerald-900 hover:to-emerald-800 text-white text-xs font-semibold shadow-sm shadow-emerald-900/20 transition-all cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Global Master Document</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/admin/chats"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 hover:from-emerald-900 hover:to-emerald-800 text-white text-xs font-semibold shadow-sm shadow-emerald-900/20 transition-all"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Open Full Chats Viewer</span>
              </Link>
              <button
                onClick={loadSurveillanceData}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition-all cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 text-emerald-700 ${loadingSessions ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-emerald-100 pb-2">
        <button
          onClick={() => setActiveTab('knowledge')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
            activeTab === 'knowledge'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/60'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Vector Index & Knowledge Documents</span>
        </button>

        <button
          onClick={() => setActiveTab('surveillance')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer relative ${
            activeTab === 'surveillance'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:text-emerald-800 hover:bg-emerald-50/60'
          }`}
        >
          <Radio className="w-4 h-4" />
          <span>Client Chat Surveillance & Audit</span>
          {flaggedSessionsCount > 0 && (
            <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-rose-500 text-white animate-pulse">
              {flaggedSessionsCount}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: KNOWLEDGE BASE & VECTOR DB */}
      {activeTab === 'knowledge' && (
        <div className="space-y-6">
          {/* System Health Overview */}
          {health && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium text-slate-600">Pinecone Index</span>
                  <Database className="w-4 h-4 text-emerald-700" />
                </div>
                <div className="text-base font-bold font-mono text-slate-900 mt-2 truncate">
                  {health.pinecone.indexName}
                </div>
                <div className="text-[10px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>{health.pinecone.status} ({health.pinecone.dimension}D {health.pinecone.metric})</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium text-slate-600">Pinecone Vectors</span>
                  <Layers className="w-4 h-4 text-emerald-700" />
                </div>
                <div className="text-2xl font-bold font-serif text-slate-900 mt-2">
                  {health.pinecone.totalRecordCount.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 font-medium mt-1">
                  {health.pinecone.hasDocumentSchema ? 'Document Schema Enabled' : 'Raw Vector Index'}
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium text-slate-600">MongoDB Documents</span>
                  <FileText className="w-4 h-4 text-emerald-700" />
                </div>
                <div className="text-2xl font-bold font-serif text-slate-900 mt-2">
                  {health.mongodb.totalDocuments}
                </div>
                <div className="text-[10px] text-emerald-700 font-medium mt-1">Platform-Wide Records</div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-medium text-slate-600">Multi-Tier Chunks</span>
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                </div>
                <div className="text-2xl font-bold font-serif text-emerald-800 mt-2">
                  {health.mongodb.totalChunks}
                </div>
                <div className="text-[10px] text-slate-500 font-medium mt-1">Large / Medium / Small</div>
              </div>
            </div>
          )}

          {/* Global Documents Audit Table */}
          <div className="bg-white p-5 rounded-2xl border border-emerald-100/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-sm font-semibold text-slate-900 font-serif flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-700" />
                <span>Cross-Tenant Knowledge Documents Audit</span>
              </h2>

              <div className="flex items-center gap-3">
                <div className="relative w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search tenant or document..."
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700 bg-white"
                >
                  <option value="">All Statuses</option>
                  <option value="INDEXED">Indexed</option>
                  <option value="PROCESSING">Processing</option>
                  <option value="FAILED">Failed</option>
                </select>
              </div>
            </div>

            {loadingDocs ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading documents...</div>
            ) : filteredDocs.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">No documents found matching filters.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3">Tenant / Hotel</th>
                      <th className="py-2.5 px-3">Document Title</th>
                      <th className="py-2.5 px-3">Scope</th>
                      <th className="py-2.5 px-3">Chunks & Vectors</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Uploaded By</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDocs.map((doc) => (
                      <tr key={doc._id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-3">
                          {doc.hotelAccountId ? (
                            <div>
                              <div className="font-semibold text-slate-900">{doc.hotelAccountId.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono">TENANT: {doc.hotelAccountId.slug}</div>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Global Platform Master
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{doc.title}</div>
                          <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                            <span className="uppercase px-1.5 py-0.2 bg-slate-100 rounded text-slate-600 font-bold">
                              {doc.fileType}
                            </span>
                            <span>{doc.filename}</span>
                            <span>•</span>
                            <span>{(doc.fileSize / 1024).toFixed(1)} KB</span>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          {doc.propertyId ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <Building2 className="w-3 h-3 text-emerald-700" />
                              {doc.propertyId.name}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-700">
                              Hotel-Wide / Global
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-mono text-[11px] flex items-center gap-1">
                            <span title="Tier 1 Large">{doc.stats?.largeChunkCount || 0}L</span>
                            <span className="text-slate-300">/</span>
                            <span title="Tier 2 Medium">{doc.stats?.mediumChunkCount || 0}M</span>
                            <span className="text-slate-300">/</span>
                            <span title="Tier 3 Small Vectors" className="font-bold text-emerald-700">
                              {doc.stats?.smallChunkCount || 0}S
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                            ~{doc.stats?.totalTokens.toLocaleString() || 0} tokens
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          {doc.status === 'INDEXED' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              Indexed
                            </span>
                          )}
                          {doc.status === 'PROCESSING' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                              <Clock className="w-3 h-3 text-amber-600 animate-spin" />
                              Processing
                            </span>
                          )}
                          {doc.status === 'FAILED' && (
                            <span
                              title={doc.errorMessage || 'Ingestion failed'}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-800 border border-rose-200"
                            >
                              <AlertCircle className="w-3 h-3 text-rose-600" />
                              Failed
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          <div className="text-slate-700 text-xs">{doc.uploadedBy?.userEmail}</div>
                          <div className="text-[10px] font-mono text-slate-400">{doc.uploadedBy?.userRole}</div>
                        </td>

                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => handleInspectDoc(doc)}
                              title="Inspect 3-Tier Chunks"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteDoc(doc._id, doc.title)}
                              title="Purge Document Platform-Wide"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CLIENT CHAT SURVEILLANCE & OBSERVABILITY */}
      {activeTab === 'surveillance' && (
        <div className="space-y-6">
          {/* Surveillance Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium text-slate-600">Total Monitored Sessions</span>
                <MessageSquare className="w-4 h-4 text-emerald-700" />
              </div>
              <div className="text-2xl font-bold font-serif text-slate-900 mt-2">{totalSessionsCount}</div>
              <div className="text-[10px] text-slate-500 font-medium mt-1">Cross-Property Audit</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium text-slate-600">Active Live Sessions</span>
                <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
              </div>
              <div className="text-2xl font-bold font-serif text-emerald-800 mt-2">{activeSessionsCount}</div>
              <div className="text-[10px] text-emerald-700 font-medium mt-1">Inquiries In Progress</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium text-slate-600">Flagged Sessions</span>
                <ShieldAlert className="w-4 h-4 text-rose-600" />
              </div>
              <div className="text-2xl font-bold font-serif text-rose-700 mt-2">{flaggedSessionsCount}</div>
              <div className="text-[10px] text-rose-600 font-medium mt-1">Fallback / Refusal / Anomaly</div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-medium text-slate-600">Resolved Sessions</span>
                <CheckCircle2 className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-bold font-serif text-slate-800 mt-2">{resolvedSessionsCount}</div>
              <div className="text-[10px] text-slate-400 font-medium mt-1">Audited & Closed</div>
            </div>
          </div>

          {/* Sessions Surveillance Table */}
          <div className="bg-white p-5 rounded-2xl border border-emerald-100/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 font-serif flex items-center gap-2">
                  <Radio className="w-4 h-4 text-emerald-700" />
                  <span>Real-Time Guest Chat Surveillance Feed</span>
                </h2>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Super Admin surveillance view: client IP addresses, browser agents, question routes, and verified citation fidelity.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search session ID, email, IP..."
                    value={sessionSearch}
                    onChange={(e) => setSessionSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadSurveillanceData()}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                  />
                </div>

                <select
                  value={sessionStatusFilter}
                  onChange={(e) => setSessionStatusFilter(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700 bg-white"
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="FLAGGED">Flagged</option>
                  <option value="RESOLVED">Resolved</option>
                </select>

                <button
                  onClick={loadSurveillanceData}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                  title="Refresh"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingSessions ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {loadingSessions ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading surveillance feed...</div>
            ) : sessions.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No chat sessions found in surveillance history. Open the floating AI concierge or property concierge to start a conversation!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3">Session & Network IP</th>
                      <th className="py-2.5 px-3">Hotel / Property</th>
                      <th className="py-2.5 px-3">Guest Identity</th>
                      <th className="py-2.5 px-3">Turns</th>
                      <th className="py-2.5 px-3">Status & Anomaly</th>
                      <th className="py-2.5 px-3">Last Active</th>
                      <th className="py-2.5 px-3 text-right">Surveillance Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sessions.map((sess) => (
                      <tr key={sess._id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-mono text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span>{sess.sessionId.slice(0, 16)}...</span>
                            {sess.channel === 'VOICE' && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                VOICE
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1 mt-0.5">
                            <Globe className="w-3 h-3 text-slate-400" />
                            <span>{sess.ipAddress || '127.0.0.1'}</span>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">
                            {sess.propertyId?.name || 'Platform Wide'}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {sess.hotelAccountId?.name || sess.propertyId?.city || 'Direct Inquiry'}
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5">
                            <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-[10px] font-bold">
                              <User className="w-3 h-3" />
                            </div>
                            <div>
                              <div className="font-medium text-slate-800 text-xs">
                                {sess.guestName || (sess.guestId ? sess.guestId.fullName : 'Anonymous Guest')}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {sess.guestEmail || (sess.guestId ? sess.guestId.email : 'Public Session')}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span className="font-mono font-semibold text-xs text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                            {sess.messageCount} msgs
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          {sess.status === 'ACTIVE' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Active
                            </span>
                          )}
                          {sess.status === 'FLAGGED' && (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-800 border border-rose-200">
                                <ShieldAlert className="w-3 h-3 text-rose-600" />
                                FLAGGED
                              </span>
                              {sess.flagReason && (
                                <div className="text-[9px] font-mono text-rose-600 truncate max-w-[160px]" title={sess.flagReason}>
                                  {sess.flagReason}
                                </div>
                              )}
                            </div>
                          )}
                          {sess.status === 'RESOLVED' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                              <CheckCircle2 className="w-3 h-3 text-slate-500" />
                              Resolved
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-[10px] font-mono text-slate-400">
                          {new Date(sess.lastActivityAt || sess.updatedAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>

                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleInspectSession(sess)}
                              title="Inspect Surveillance Transcript"
                              className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-medium border border-slate-200"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Transcript</span>
                            </button>

                            <button
                              onClick={() => handleDeleteSession(sess._id || sess.sessionId)}
                              title="Delete Session"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FULL TRANSCRIPT INSPECTION DRAWER / MODAL */}
      {transcriptModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl rounded-2xl p-6 border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <ShieldCheck className="w-5 h-5 text-emerald-700" />
                </span>
                <div>
                  <h3 className="font-serif font-semibold text-base text-slate-900 flex items-center gap-2">
                    <span>Client Chat Session Surveillance</span>
                    {selectedSession && (
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase font-bold ${
                          selectedSession.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : selectedSession.status === 'FLAGGED'
                            ? 'bg-rose-50 text-rose-800 border border-rose-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {selectedSession.status}
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400">
                    SESSION ID: {selectedSession?.sessionId}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setTranscriptModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingTranscript ? (
              <div className="py-20 text-center text-xs text-slate-400">Loading complete surveillance transcript...</div>
            ) : selectedSession ? (
              <div className="flex flex-col flex-1 overflow-hidden space-y-4">
                {/* Session Surveillance Metadata Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 block uppercase">Client IP</span>
                    <span className="font-mono text-slate-800 font-semibold">{selectedSession.ipAddress || '127.0.0.1'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 block uppercase">Property Context</span>
                    <span className="font-medium text-slate-800 truncate block">
                      {selectedSession.propertyId?.name || 'General Platform'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 block uppercase">Guest Identity</span>
                    <span className="text-slate-800 font-medium truncate block">
                      {selectedSession.guestName || selectedSession.guestEmail || 'Anonymous Guest'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 block uppercase">Client Device</span>
                    <span className="font-mono text-[10px] text-slate-600 truncate block" title={selectedSession.userAgent}>
                      {selectedSession.userAgent?.slice(0, 30) || 'Web Browser'}...
                    </span>
                  </div>
                </div>

                {/* Audit Controls & Flagging */}
                <div className="flex items-center justify-between p-2.5 bg-emerald-50/40 rounded-xl border border-emerald-100 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 font-semibold">Surveillance Classification:</span>
                    <button
                      onClick={() => handleUpdateSessionStatus(selectedSession._id, 'ACTIVE')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        selectedSession.status === 'ACTIVE'
                          ? 'bg-emerald-800 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-emerald-50'
                      }`}
                    >
                      Active
                    </button>
                    <button
                      onClick={() => handleUpdateSessionStatus(selectedSession._id, 'RESOLVED')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        selectedSession.status === 'RESOLVED'
                          ? 'bg-slate-700 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Resolved
                    </button>
                    <button
                      onClick={() =>
                        handleUpdateSessionStatus(
                          selectedSession._id,
                          'FLAGGED',
                          flagReasonInput || 'SUPER_ADMIN_MANUAL_FLAG'
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        selectedSession.status === 'FLAGGED'
                          ? 'bg-rose-700 text-white'
                          : 'bg-white border border-rose-200 text-rose-700 hover:bg-rose-50'
                      }`}
                    >
                      Flag for Anomaly
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Flag reason (e.g. Hallucination probe)..."
                      value={flagReasonInput}
                      onChange={(e) => setFlagReasonInput(e.target.value)}
                      className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg w-56 focus:outline-none focus:ring-1 focus:ring-emerald-700 bg-white"
                    />
                  </div>
                </div>

                {/* Transcript Chronological Messages */}
                <div className="flex-1 overflow-y-auto space-y-3.5 pr-2 border rounded-xl p-4 bg-[#FAFBF9]">
                  {(!selectedSession.messages || selectedSession.messages.length === 0) ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                      No message turns recorded in this session.
                    </div>
                  ) : (
                    selectedSession.messages.map((m, idx) => (
                      <div
                        key={idx}
                        className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed ${
                            m.role === 'user'
                              ? 'bg-emerald-800 text-white rounded-br-xs shadow-xs'
                              : 'bg-white text-slate-800 border border-slate-200 rounded-bl-xs shadow-xs'
                          }`}
                        >
                          {/* Role Header */}
                          <div className="flex items-center justify-between text-[10px] mb-1 font-mono">
                            <span className="font-semibold uppercase tracking-wider opacity-80">
                              {m.role === 'user' ? 'Guest Inquirer' : 'AI Concierge Bot'}
                            </span>
                            <span className="opacity-75">
                              {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </span>
                          </div>

                          <div className="whitespace-pre-wrap">{m.content}</div>

                          {/* Assistant Meta: Confidence, Route, Latency */}
                          {m.role === 'assistant' && (
                            <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[9.5px] font-mono text-slate-500">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-1.5 py-0.2 rounded font-bold ${
                                    m.confidence === 'HIGH'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : m.confidence === 'MEDIUM'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {m.confidence} CONFIDENCE
                                </span>
                                <span>ROUTE: {m.route}</span>
                              </div>
                              <span>LATENCY: {m.latencyMs}ms</span>
                            </div>
                          )}

                          {/* Attached Citations */}
                          {m.citations && m.citations.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1.5">
                              <span className="text-[9px] font-semibold text-emerald-800 uppercase tracking-wider block">
                                Grounded Policy Citations ({m.citations.length}):
                              </span>
                              {m.citations.map((c, cIdx) => (
                                <div
                                  key={cIdx}
                                  className="text-[10px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100"
                                >
                                  <div className="font-semibold text-slate-800 flex items-center justify-between">
                                    <span>{c.title}</span>
                                    {c.tier && (
                                      <span className="text-[9px] font-mono text-emerald-700 uppercase">
                                        {c.tier}
                                      </span>
                                    )}
                                  </div>
                                  <p className="italic text-[9.5px] text-slate-600 mt-0.5">
                                    "{c.snippet}"
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Global Master Document Upload Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl p-6 border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif font-semibold text-base text-slate-900">
                Upload Global Master Document (Super Admin)
              </h3>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleGlobalUpload} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Document File (.txt or searchable .pdf) *
                </label>
                <input
                  type="file"
                  accept=".txt,.pdf"
                  required
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setSelectedFile(e.target.files[0]);
                      if (!customTitle) {
                        setCustomTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ''));
                      }
                    }
                  }}
                  className="w-full text-xs border border-slate-200 rounded-xl p-2 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-800 hover:file:bg-emerald-100 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Platform Master Terms & Guest Cancellation Standards"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                Global platform documents apply as baseline knowledge across all hotel properties on the platform.
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {uploading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Ingesting Master Document...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Ingest Global Policy</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Chunk Inspector Modal */}
      {inspectModalOpen && selectedDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded-2xl p-6 border border-slate-200 shadow-xl max-h-[85vh] flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-serif font-semibold text-base text-slate-900">
                  Agentic 3-Tier Chunks Inspector (Super Admin)
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {selectedDoc.title} • {selectedDoc.hotelAccountId?.name || 'Global Platform'}
                </p>
              </div>
              <button
                onClick={() => setInspectModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingChunks ? (
              <div className="py-16 text-center text-xs text-slate-400">Loading chunk hierarchy...</div>
            ) : (
              <div className="overflow-y-auto space-y-3 flex-1 pr-1">
                {inspectChunks.map((chunk) => (
                  <div
                    key={chunk._id}
                    className={`p-3 rounded-xl border text-xs ${
                      chunk.tier === 'LARGE'
                        ? 'bg-slate-50 border-slate-200'
                        : chunk.tier === 'MEDIUM'
                        ? 'bg-emerald-50/40 border-emerald-100 ml-4'
                        : 'bg-white border-emerald-200/80 ml-8 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                            chunk.tier === 'LARGE'
                              ? 'bg-slate-200 text-slate-800'
                              : chunk.tier === 'MEDIUM'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-emerald-800 text-white'
                          }`}
                        >
                          {chunk.tier} #{chunk.chunkIndex}
                        </span>
                        <span className="font-semibold text-slate-800">{chunk.title}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        ~{chunk.tokenCount} tokens
                      </span>
                    </div>

                    <p className="text-slate-600 text-[11px] leading-relaxed whitespace-pre-wrap">
                      {chunk.text}
                    </p>

                    {chunk.pineconeVectorId && (
                      <div className="text-[9px] font-mono text-emerald-700 mt-1">
                        PINECONE VECTOR ID: {chunk.pineconeVectorId}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
