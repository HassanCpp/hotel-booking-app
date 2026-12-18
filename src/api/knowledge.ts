import { api } from './client';

export interface KnowledgeDocumentStats {
  totalTokens: number;
  largeChunkCount: number;
  mediumChunkCount: number;
  smallChunkCount: number;
  vectorCount: number;
}

export interface KnowledgeDocumentItem {
  _id: string;
  hotelAccountId?: {
    _id: string;
    name: string;
    slug: string;
    email?: string;
  } | null;
  propertyId?: {
    _id: string;
    name: string;
    city: string;
  } | null;
  title: string;
  filename: string;
  fileType: 'txt' | 'pdf';
  fileSize: number;
  status: 'UPLOADING' | 'PROCESSING' | 'INDEXED' | 'FAILED';
  errorMessage?: string;
  stats: KnowledgeDocumentStats;
  uploadedBy: {
    userId: string;
    userRole: string;
    userEmail: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeChunkItem {
  _id: string;
  documentId: string;
  tier: 'LARGE' | 'MEDIUM' | 'SMALL';
  chunkIndex: number;
  parentId?: string | null;
  grandParentId?: string | null;
  title: string;
  text: string;
  tokenCount: number;
  pineconeVectorId?: string | null;
  createdAt: string;
}

export interface RagCitation {
  documentId: string;
  title: string;
  snippet: string;
  tier: string;
}

export interface RagQueryResponse {
  answer: string;
  citations: RagCitation[];
  confidence: 'HIGH' | 'MEDIUM' | 'FALLBACK';
  route: string;
  rewrittenQuery?: string;
  latencyMs: number;
}

export interface PineconeHealthResponse {
  pinecone: {
    connected: boolean;
    indexName: string;
    dimension: number;
    metric: string;
    totalRecordCount: number;
    status: string;
    hasDocumentSchema: boolean;
    error?: string;
  };
  mongodb: {
    totalDocuments: number;
    totalChunks: number;
  };
}

export interface ChatSessionMessageItem {
  role: 'user' | 'assistant';
  content: string;
  route?: string;
  confidence?: 'HIGH' | 'MEDIUM' | 'FALLBACK';
  citations?: Array<{
    documentId?: string;
    title: string;
    snippet: string;
    tier?: string;
  }>;
  latencyMs?: number;
  timestamp: string;
}

export interface ChatSessionItem {
  _id: string;
  sessionId: string;
  channel?: 'TEXT' | 'VOICE';
  guestId?: {
    _id: string;
    fullName: string;
    email: string;
    role?: string;
  } | null;
  guestEmail?: string | null;
  guestName?: string | null;
  propertyId?: {
    _id: string;
    name: string;
    slug?: string;
    city?: string;
    address?: { street?: string; city?: string; country?: string };
  } | null;
  hotelAccountId?: {
    _id: string;
    name: string;
    slug?: string;
    email?: string;
  } | null;
  ipAddress?: string;
  userAgent?: string;
  status: 'ACTIVE' | 'RESOLVED' | 'FLAGGED';
  flagReason?: string;
  messages?: ChatSessionMessageItem[];
  lastMessagePreview?: string;
  lastMessageRole?: 'user' | 'assistant' | null;
  messageCount: number;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminChatStats {
  total: number;
  active: number;
  flagged: number;
  resolved: number;
  voiceCount: number;
  textCount: number;
  totalMessages: number;
}

export interface GuestChatSummary {
  _id: string;
  sessionId: string;
  channel: 'TEXT' | 'VOICE';
  property?: {
    _id: string;
    name: string;
    slug?: string;
    city?: string;
  } | null;
  title: string;
  lastMessagePreview: string;
  lastMessageRole: 'user' | 'assistant';
  messageCount: number;
  lastActivityAt: string;
  createdAt: string;
}

export interface GuestChatDetail {
  _id: string;
  sessionId: string;
  channel: 'TEXT' | 'VOICE';
  property?: {
    _id: string;
    name: string;
    slug?: string;
    city?: string;
  } | null;
  title: string;
  messageCount: number;
  lastActivityAt: string;
  createdAt: string;
  messages: ChatSessionMessageItem[];
}

export const KnowledgeApi = {
  // Portal / Hotel Admin Endpoints
  async uploadPortalDocument(file: File, title?: string, propertyId?: string): Promise<KnowledgeDocumentItem> {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);
    if (propertyId) formData.append('propertyId', propertyId);

    const res = await api.post('/portal/knowledge/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  async getPortalDocuments(): Promise<KnowledgeDocumentItem[]> {
    const res = await api.get('/portal/knowledge/documents');
    return res.data.data;
  },

  async getPortalDocumentChunks(docId: string): Promise<{ document: KnowledgeDocumentItem; chunks: KnowledgeChunkItem[] }> {
    const res = await api.get(`/portal/knowledge/documents/${docId}/chunks`);
    return res.data.data;
  },

  async deletePortalDocument(docId: string): Promise<void> {
    await api.delete(`/portal/knowledge/documents/${docId}`);
  },

  async testPortalQuery(query: string, propertyId?: string): Promise<RagQueryResponse> {
    const res = await api.post('/portal/knowledge/test-query', { query, propertyId });
    return res.data.data;
  },

  // Super Admin Endpoints
  async uploadAdminGlobalDocument(file: File, title?: string): Promise<KnowledgeDocumentItem> {
    const formData = new FormData();
    formData.append('file', file);
    if (title) formData.append('title', title);

    const res = await api.post('/admin/knowledge/global', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  async getAdminDocuments(params?: { hotelAccountId?: string; status?: string; page?: number; limit?: number }) {
    const res = await api.get('/admin/knowledge/documents', { params });
    return res.data.data;
  },

  async getAdminHealth(): Promise<PineconeHealthResponse> {
    const res = await api.get('/admin/knowledge/health');
    return res.data.data;
  },

  async deleteAdminDocument(docId: string): Promise<void> {
    await api.delete(`/admin/knowledge/documents/${docId}`);
  },

  // Super Admin Surveillance Endpoints
  async getAdminChatSessions(params?: {
    propertyId?: string;
    hotelAccountId?: string;
    status?: string;
    channel?: 'TEXT' | 'VOICE';
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    sessions: ChatSessionItem[];
    stats?: AdminChatStats;
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const res = await api.get('/admin/knowledge/chat-sessions', { params });
    return res.data.data;
  },

  // Guest Personal Past Chats Endpoints
  async getGuestChats(params?: {
    channel?: 'TEXT' | 'VOICE';
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    chats: GuestChatSummary[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const res = await api.get('/guest/chats', { params });
    return res.data.data;
  },

  async getGuestChatById(sessionId: string): Promise<GuestChatDetail> {
    const res = await api.get(`/guest/chats/${encodeURIComponent(sessionId)}`);
    return res.data.data;
  },

  async deleteGuestChat(sessionId: string): Promise<void> {
    await api.delete(`/guest/chats/${encodeURIComponent(sessionId)}`);
  },

  async getAdminChatSessionById(id: string): Promise<ChatSessionItem> {
    const res = await api.get(`/admin/knowledge/chat-sessions/${id}`);
    return res.data.data;
  },

  async updateAdminChatSessionStatus(
    id: string,
    status: 'ACTIVE' | 'RESOLVED' | 'FLAGGED',
    flagReason?: string
  ): Promise<ChatSessionItem> {
    const res = await api.patch(`/admin/knowledge/chat-sessions/${id}/status`, { status, flagReason });
    return res.data.data;
  },

  async deleteAdminChatSession(id: string): Promise<void> {
    await api.delete(`/admin/knowledge/chat-sessions/${id}`);
  },

  // Public Marketplace Guest Concierge
  async askPropertyConcierge(
    propertyId: string,
    query: string,
    history?: Array<{ role: 'user' | 'assistant'; content: string }>,
    sessionId?: string
  ): Promise<RagQueryResponse & { sessionId?: string }> {
    const res = await api.post(`/marketplace/properties/${propertyId}/ask`, { query, history, sessionId });
    return res.data.data;
  },

  // Unified Platform-Wide Marketplace AI Concierge & Booking Agent
  async chatWithMarketplace(
    message: string,
    history?: Array<{ role: 'user' | 'assistant'; content: string }>,
    sessionId?: string,
    propertyId?: string
  ): Promise<{
    answer: string;
    sessionId: string;
    bookingAction?: {
      type:
        | 'ROOMS_AVAILABLE'
        | 'QUOTE_GENERATED'
        | 'BOOKING_DETAILS_REQUIRED'
        | 'BOOKING_CONFIRMED'
        | 'BOOKING_CANCELLED'
        | 'GENERAL';
      data?: any;
    };
    toolCallsMade: string[];
    latencyMs: number;
  }> {
    const res = await api.post('/marketplace/chat', {
      message,
      history,
      sessionId,
      propertyId,
    });
    return res.data.data;
  },

  // Autonomous LangGraph AI Booking Concierge
  async bookWithAgent(
    propertyId: string,
    message: string,
    history?: Array<{ role: 'user' | 'assistant'; content: string }>,
    sessionId?: string
  ): Promise<{
    answer: string;
    sessionId: string;
    bookingAction?: {
      type:
        | 'ROOMS_AVAILABLE'
        | 'QUOTE_GENERATED'
        | 'BOOKING_DETAILS_REQUIRED'
        | 'BOOKING_CONFIRMED'
        | 'BOOKING_CANCELLED'
        | 'GENERAL';
      data?: any;
    };
    toolCallsMade: string[];
    latencyMs: number;
  }> {
    const res = await api.post(`/marketplace/properties/${propertyId}/book-agent`, {
      message,
      history,
      sessionId,
    });
    return res.data.data;
  },

  // Phase 10: OpenAI Realtime WebRTC Voice AI Concierge
  async createVoiceSession(
    propertyId?: string,
    sessionId?: string,
    options?: {
      turnMode?: 'HANDS_FREE' | 'PUSH_TO_TALK';
      noiseReduction?: 'near_field' | 'far_field' | 'none';
      interruptResponse?: boolean;
    }
  ): Promise<{
    ephemeralKey: string;
    expiresAt?: number;
    sessionId: string;
    model: string;
    voice: string;
    propertyId?: string;
    propertyName: string;
  }> {
    const res = await api.post('/marketplace/voice/session', {
      propertyId,
      sessionId,
      turnMode: options?.turnMode,
      noiseReduction: options?.noiseReduction,
      interruptResponse: options?.interruptResponse,
    });
    return res.data.data;
  },

  async getVoiceContextUpdate(propertyId?: string): Promise<{
    propertyId?: string;
    propertyName: string;
    instructions: string;
  }> {
    const res = await api.post('/marketplace/voice/context', { propertyId });
    return res.data.data;
  },

  async executeVoiceTool(
    toolName: string,
    argumentsJson: string | Record<string, any>,
    sessionId?: string
  ): Promise<{
    toolName: string;
    output: string;
    bookingAction?: {
      type:
        | 'ROOMS_AVAILABLE'
        | 'QUOTE_GENERATED'
        | 'BOOKING_DETAILS_REQUIRED'
        | 'BOOKING_CONFIRMED'
        | 'BOOKING_CANCELLED'
        | 'GENERAL';
      data?: any;
    };
    latencyMs: number;
  }> {
    const res = await api.post('/marketplace/voice/tool', {
      toolName,
      arguments: argumentsJson,
      sessionId,
    });
    return res.data.data;
  },

  async logVoiceTurn(params: {
    sessionId: string;
    role: 'user' | 'assistant';
    content: string;
    propertyId?: string;
  }): Promise<void> {
    await api.post('/marketplace/voice/log', params);
  },

  async gateVoiceTurn(params: {
    transcript: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    propertyId?: string;
    propertyName?: string;
    sessionId?: string;
  }): Promise<{
    allowed: boolean;
    route: string;
    refusalText?: string;
  }> {
    const res = await api.post('/marketplace/voice/gate', params);
    return res.data.data;
  },
};
