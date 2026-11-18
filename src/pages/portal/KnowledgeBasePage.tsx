import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  BookOpen,
  Upload,
  Search,
  Trash2,
  Eye,
  Sparkles,
  Bot,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  FileText,
  Send,
  Building2,
  X,
  RefreshCw,
  Radio,
} from 'lucide-react';
import {
  KnowledgeApi,
  type KnowledgeDocumentItem,
  type KnowledgeChunkItem,
  type RagQueryResponse,
} from '../../api/knowledge';
import { api } from '../../api/client';

export const KnowledgeBasePage: React.FC = () => {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<KnowledgeDocumentItem[]>([]);
  const [properties, setProperties] = useState<Array<{ _id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<KnowledgeDocumentItem | null>(null);
  const [inspectChunks, setInspectChunks] = useState<KnowledgeChunkItem[]>([]);
  const [loadingChunks, setLoadingChunks] = useState(false);

  // Upload Form State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [selectedPropertyId, setSelectedPropertyId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Simulator State
  const [simQuery, setSimQuery] = useState('');
  const [simPropId, setSimPropId] = useState('');
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<RagQueryResponse | null>(null);

  // Filter state
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [docs, propsRes] = await Promise.all([
        KnowledgeApi.getPortalDocuments(),
        api.get('/portal/properties').catch(() => ({ data: { data: { properties: [] } } })),
      ]);
      setDocuments(docs || []);
      const rawProps = propsRes.data?.data?.properties || propsRes.data?.data;
      setProperties(Array.isArray(rawProps) ? rawProps : []);
    } catch (err) {
      console.error('Failed to load portal knowledge base:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      if (!customTitle) {
        setCustomTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please select a .txt or .pdf document');
      return;
    }

    setUploading(true);
    setUploadError('');
    try {
      await KnowledgeApi.uploadPortalDocument(
        selectedFile,
        customTitle,
        selectedPropertyId || undefined
      );
      setUploadModalOpen(false);
      setSelectedFile(null);
      setCustomTitle('');
      setSelectedPropertyId('');
      await loadData();
    } catch (err: any) {
      setUploadError(
        err.response?.data?.message || err.message || 'Failed to ingest knowledge document'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleInspect = async (doc: KnowledgeDocumentItem) => {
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

  const handleDelete = async (docId: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"? All associated Pinecone vectors and chunks will be permanently purged.`)) {
      return;
    }
    try {
      await KnowledgeApi.deletePortalDocument(docId);
      await loadData();
    } catch (err) {
      alert('Failed to delete document');
    }
  };

  const handleSimulateQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simQuery.trim()) return;

    setSimLoading(true);
    try {
      const res = await KnowledgeApi.testPortalQuery(simQuery, simPropId || undefined);
      setSimResult(res);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Simulator query failed');
    } finally {
      setSimLoading(false);
    }
  };

  // Aggregated Stats
  const totalDocs = Array.isArray(documents) ? documents.length : 0;
  const totalVectors = (Array.isArray(documents) ? documents : []).reduce((acc, d) => acc + (d.stats?.vectorCount || 0), 0);
  const totalTokens = (Array.isArray(documents) ? documents : []).reduce((acc, d) => acc + (d.stats?.totalTokens || 0), 0);

  const filteredDocs = (Array.isArray(documents) ? documents : []).filter((d) =>
    (d.title || '').toLowerCase().includes(searchFilter.toLowerCase()) ||
    (d.filename || '').toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-emerald-100/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
              <Bot className="w-5 h-5 text-emerald-700" />
            </span>
            <h1 className="text-xl font-serif font-semibold text-slate-900">
              AI Knowledge Base & RAG Index
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Upload verified house rules, cancellation policies, dining guides, and room amenity documents (.txt or searchable .pdf).
            Content is processed via Agentic 3-Tier Chunking and indexed in Pinecone for grounded guest responses.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {user?.role === 'SUPER_ADMIN' && (
            <Link
              to="/admin/ai-governance"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-emerald-700 animate-pulse" />
              <span>Surveillance & Audit Console</span>
            </Link>
          )}

          <button
            onClick={() => setUploadModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 hover:from-emerald-900 hover:to-emerald-800 text-white text-xs font-semibold shadow-sm shadow-emerald-900/20 transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Document</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium text-slate-600">Active Documents</span>
            <BookOpen className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-bold font-serif text-slate-900 mt-2">{totalDocs}</div>
          <div className="text-[10px] text-emerald-700 font-medium mt-1">Tenant Scoped</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium text-slate-600">Pinecone Vectors</span>
            <Layers className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-bold font-serif text-slate-900 mt-2">{totalVectors}</div>
          <div className="text-[10px] text-emerald-700 font-medium mt-1">Tier-3 Indexed Chunks</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium text-slate-600">Total Indexed Tokens</span>
            <Sparkles className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-bold font-serif text-slate-900 mt-2">{totalTokens.toLocaleString()}</div>
          <div className="text-[10px] text-emerald-700 font-medium mt-1">Normalized Context</div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-emerald-100/80 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium text-slate-600">Vector Index Engine</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-serif text-emerald-800 mt-2">Active</div>
          <div className="text-[10px] text-slate-500 font-medium mt-1">Document Schema Synced</div>
        </div>
      </div>

      {/* Main Content Layout: Table on Left, Simulator on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Documents Table (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-emerald-100/80 shadow-xs">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-sm font-semibold text-slate-900 font-serif flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-700" />
                <span>Knowledge Documents</span>
              </h2>

              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter documents..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                />
              </div>
            </div>

            {loading ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading documents...</div>
            ) : filteredDocs.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No knowledge documents found. Click "Upload Document" above to ingest hotel rules.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3">Title & File</th>
                      <th className="py-2.5 px-3">Scope</th>
                      <th className="py-2.5 px-3">Chunks</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDocs.map((doc) => (
                      <tr key={doc._id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{doc.title}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex items-center gap-1.5">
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
                              Hotel-Wide (All)
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1 font-mono text-[11px]">
                            <span title="Tier 1 Large">{doc.stats?.largeChunkCount || 0}L</span>
                            <span className="text-slate-300">/</span>
                            <span title="Tier 2 Medium">{doc.stats?.mediumChunkCount || 0}M</span>
                            <span className="text-slate-300">/</span>
                            <span title="Tier 3 Small (Vectorized)" className="font-bold text-emerald-700">
                              {doc.stats?.smallChunkCount || 0}S
                            </span>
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

                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => handleInspect(doc)}
                              title="Inspect 3-Tier Chunks"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(doc._id, doc.title)}
                              title="Purge Document & Vectors"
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

        {/* AI Simulator Playground (1 Col) */}
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-emerald-100/80 shadow-xs flex flex-col h-full">
            <div className="flex items-center gap-2 mb-3">
              <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                <Sparkles className="w-4 h-4 text-emerald-700" />
              </span>
              <div>
                <h3 className="text-sm font-serif font-semibold text-slate-900">
                  Knowledge Simulator
                </h3>
                <p className="text-[10px] text-slate-400">
                  Test questions against your uploaded policies before guests ask.
                </p>
              </div>
            </div>

            <form onSubmit={handleSimulateQuery} className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Target Property Scope
                </label>
                <select
                  value={simPropId}
                  onChange={(e) => setSimPropId(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700 bg-white"
                >
                  <option value="">Hotel-Wide (All Policies)</option>
                  {(Array.isArray(properties) ? properties : []).map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Guest Question
                </label>
                <textarea
                  rows={3}
                  placeholder="e.g. What time is breakfast, and what is the pet policy fee?"
                  value={simQuery}
                  onChange={(e) => setSimQuery(e.target.value)}
                  className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={simLoading || !simQuery.trim()}
                className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-800 to-emerald-700 hover:from-emerald-900 hover:to-emerald-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
              >
                {simLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Running RAG Pipeline...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Run Query Simulation</span>
                  </>
                )}
              </button>
            </form>

            {/* Simulation Results Display */}
            {simResult && (
              <div className="mt-4 pt-4 border-t border-slate-100 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-2">
                    <span className="font-semibold text-slate-600">Concierge Response:</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        simResult.confidence === 'HIGH'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : simResult.confidence === 'MEDIUM'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {simResult.confidence} CONFIDENCE
                    </span>
                  </div>

                  <div className="p-3 bg-emerald-50/40 rounded-xl border border-emerald-100/70 text-xs text-slate-800 leading-relaxed font-sans">
                    {simResult.answer}
                  </div>

                  {/* Attached Citations */}
                  {simResult.citations.length > 0 && (
                    <div className="mt-3">
                      <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                        Verified Policy Citations ({simResult.citations.length}):
                      </div>
                      <div className="space-y-1.5">
                        {simResult.citations.map((c, i) => (
                          <div
                            key={i}
                            className="p-2 rounded-lg bg-slate-50 border border-slate-200/60 text-[11px]"
                          >
                            <div className="font-semibold text-slate-900 flex items-center justify-between">
                              <span>{c.title}</span>
                              <span className="text-[9px] font-mono text-emerald-700 uppercase">
                                {c.tier}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5 italic">
                              "{c.snippet}"
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-2 border-t border-slate-100 text-[10px] font-mono text-slate-400 flex items-center justify-between">
                  <span>Route: {simResult.route}</span>
                  <span>Latency: {simResult.latencyMs}ms</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Upload Document Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl p-6 border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-serif font-semibold text-base text-slate-900">
                Upload Knowledge Document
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

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Document File (.txt or searchable .pdf) *
                </label>
                <input
                  type="file"
                  accept=".txt,.pdf"
                  required
                  onChange={handleFileChange}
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
                  placeholder="e.g. Serena Islamabad House Rules & Amenities 2026"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Scope Policy to Property
                </label>
                <select
                  value={selectedPropertyId}
                  onChange={(e) => setSelectedPropertyId(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-700 bg-white"
                >
                  <option value="">Hotel-Wide (Applies across all properties)</option>
                  {(Array.isArray(properties) ? properties : []).map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  Select a specific property or leave as Hotel-Wide to apply to all properties under your hotel brand.
                </p>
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
                      <span>Processing & Chunking...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Ingest & Vectorize</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Chunk Inspector Drawer / Modal */}
      {inspectModalOpen && selectedDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-3xl rounded-2xl p-6 border border-slate-200 shadow-xl max-h-[85vh] flex flex-col space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-serif font-semibold text-base text-slate-900">
                  Agentic 3-Tier Chunks Inspector
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  Document: {selectedDoc.title} ({inspectChunks.length} Total Chunks)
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
              <div className="py-16 text-center text-xs text-slate-400">Loading chunk tree...</div>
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
                          {chunk.tier} CHUNK #{chunk.chunkIndex}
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
