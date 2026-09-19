import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { ArrowLeft } from 'lucide-react';

interface HotelDetail {
  _id: string;
  name: string;
  slug: string;
  status: 'ONBOARDING' | 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
  contactEmail: string;
  contactPhone?: string;
  country: string;
  currency: string;
  timezone: string;
  createdAt: string;
  primaryAdminUserId?: {
    _id: string;
    fullName: string;
    email: string;
    status: string;
    createdAt?: string;
  };
}

interface ActivityItem {
  _id: string;
  actorId?: { fullName: string; email: string };
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

type TabKey = 'overview' | 'properties' | 'activity' | 'credentials';

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
  SUSPENDED: 'bg-rose-50 text-rose-800 border-rose-200/60',
  ONBOARDING: 'bg-amber-50 text-amber-800 border-amber-200/60',
  ARCHIVED: 'bg-stone-100 text-stone-600 border-stone-200/60',
  PUBLISHED: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
  DRAFT: 'bg-amber-50 text-amber-800 border-amber-200/60',
};

const ACTION_LABELS: Record<string, string> = {
  HOTEL_CREATED: 'Hotel Created',
  HOTEL_UPDATED: 'Hotel Updated',
  STATUS_CHANGED: 'Status Changed',
  PASSWORD_RESET: 'Password Reset',
  ADMIN_EMAIL_CHANGED: 'Admin Email Changed',
  PROPERTY_CREATED: 'Property Created',
  PROPERTY_UPDATED: 'Property Updated',
  PROPERTY_ARCHIVED: 'Property Archived',
  PROPERTY_PUBLISHED: 'Property Published',
  PROPERTY_UNPUBLISHED: 'Property Unpublished',
  POLICY_UPDATED: 'Policy Updated',
  ROOM_TYPE_CREATED: 'Room Type Created',
  ROOM_TYPE_UPDATED: 'Room Type Updated',
  ROOM_TYPE_DEACTIVATED: 'Room Type Deactivated',
  PASSWORD_CHANGED: 'Password Changed',
  EMAIL_CHANGED: 'Email Changed',
};

export const HotelDetailPage: React.FC = () => {
  const { hotelId } = useParams<{ hotelId: string }>();
  const navigate = useNavigate();

  const [hotel, setHotel] = useState<HotelDetail | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [propertyCount, setPropertyCount] = useState(0);
  const [publishedPropertyCount, setPublishedPropertyCount] = useState(0);
  const [totalRoomTypes, setTotalRoomTypes] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');

  // Edit hotel form
  const [editForm, setEditForm] = useState({
    name: '',
    contactEmail: '',
    contactPhone: '',
    country: '',
    currency: '',
    timezone: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [hasEdits, setHasEdits] = useState(false);

  // Credential forms
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });
  const [emailForm, setEmailForm] = useState({ newEmail: '' });
  const [isResettingPw, setIsResettingPw] = useState(false);
  const [isChangingEmail, setIsChangingEmail] = useState(false);
  const [credMsg, setCredMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [emailMsg, setEmailMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Primary Admin Profile Form
  const [adminFullName, setAdminFullName] = useState('');
  const [adminStatus, setAdminStatus] = useState('ACTIVE');
  const [isAdminSaving, setIsAdminSaving] = useState(false);
  const [adminMsg, setAdminMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [hasAdminEdits, setHasAdminEdits] = useState(false);

  async function loadHotel() {
    try {
      const res = await api.get(`/admin/hotels/${hotelId}`);
      const data = res.data.data;
      setHotel(data.hotel);
      setPropertyCount(data.propertyCount ?? 0);
      setPublishedPropertyCount(data.publishedPropertyCount ?? 0);
      setTotalRoomTypes(data.totalRoomTypes ?? 0);

      const h = data.hotel;
      setEditForm({
        name: h.name || '',
        contactEmail: h.contactEmail || '',
        contactPhone: h.contactPhone || '',
        country: h.country || '',
        currency: h.currency || '',
        timezone: h.timezone || '',
      });

      if (h.primaryAdminUserId) {
        setAdminFullName(h.primaryAdminUserId.fullName || '');
        setAdminStatus(h.primaryAdminUserId.status || 'ACTIVE');
      }

      if (data.recentActivity) {
        setActivity(data.recentActivity);
      }
    } catch (err) {
      console.error('Failed to load hotel:', err);
    } finally {
      setIsLoading(false);
    }
  }

  const handleSaveAdminProfile = async () => {
    setIsAdminSaving(true);
    setAdminMsg(null);
    try {
      await api.patch(`/admin/hotels/${hotelId}/admin-profile`, {
        fullName: adminFullName,
        status: adminStatus,
      });
      setAdminMsg({ type: 'success', text: 'Administrator profile updated successfully.' });
      setHasAdminEdits(false);
      await loadHotel();
    } catch (err: any) {
      setAdminMsg({ type: 'error', text: err.response?.data?.error?.message || 'Failed to update administrator profile.' });
    } finally {
      setIsAdminSaving(false);
    }
  };

  async function loadActivity() {
    try {
      const res = await api.get(`/admin/hotels/${hotelId}/activity`);
      setActivity(res.data.data.activities || res.data.data.activity || []);
    } catch (err) {
      console.error('Failed to load activity:', err);
    }
  }

  useEffect(() => {
    loadHotel();
  }, [hotelId]);

  useEffect(() => {
    if (activeTab === 'activity') {
      loadActivity();
    }
  }, [activeTab]);

  const handleEditChange = (field: string, value: string) => {
    setEditForm((prev) => ({ ...prev, [field]: value }));
    setHasEdits(true);
    setSaveMsg(null);
  };

  const handleSaveHotel = async () => {
    setIsSaving(true);
    setSaveMsg(null);
    try {
      await api.patch(`/admin/hotels/${hotelId}`, editForm);
      setSaveMsg({ type: 'success', text: 'Hotel details updated successfully.' });
      setHasEdits(false);
      await loadHotel();
    } catch (err: any) {
      setSaveMsg({ type: 'error', text: err.response?.data?.error?.message || 'Failed to update hotel.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setCredMsg({ type: 'error', text: 'Passwords do not match.' });
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setCredMsg({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    setIsResettingPw(true);
    setCredMsg(null);
    try {
      await api.patch(`/admin/hotels/${hotelId}/admin-password`, {
        newPassword: passwordForm.newPassword,
      });
      setCredMsg({ type: 'success', text: 'Admin password has been reset successfully.' });
      setPasswordForm({ newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      setCredMsg({ type: 'error', text: err.response?.data?.error?.message || 'Failed to reset password.' });
    } finally {
      setIsResettingPw(false);
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailForm.newEmail) {
      setEmailMsg({ type: 'error', text: 'New email is required.' });
      return;
    }
    setIsChangingEmail(true);
    setEmailMsg(null);
    try {
      await api.patch(`/admin/hotels/${hotelId}/admin-email`, {
        newEmail: emailForm.newEmail,
      });
      setEmailMsg({ type: 'success', text: 'Admin email updated successfully.' });
      setEmailForm({ newEmail: '' });
      await loadHotel();
    } catch (err: any) {
      setEmailMsg({ type: 'error', text: err.response?.data?.error?.message || 'Failed to change email.' });
    } finally {
      setIsChangingEmail(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      await api.patch(`/admin/hotels/${hotelId}/status`, { status: newStatus });
      await loadHotel();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update status');
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'properties', label: 'Properties' },
    { key: 'activity', label: 'Activity' },
    { key: 'credentials', label: 'Credentials' },
  ];

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-6 h-6 border-2 border-stone-300 border-t-stone-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="py-20 text-center">
        <p className="text-stone-500 text-sm">Hotel not found.</p>
        <button onClick={() => navigate('/admin')} className="mt-3 text-xs text-stone-900 font-medium underline cursor-pointer">
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <button
            onClick={() => navigate('/admin')}
            className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-900 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-stone-100 text-stone-800 font-serif flex items-center justify-center font-medium text-lg border border-stone-200/60">
              {hotel.name[0]}
            </div>
            <div>
              <h1 className="text-2xl font-serif font-normal text-stone-900">{hotel.name}</h1>
              <span className="text-[11px] font-mono text-stone-400">/{hotel.slug}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={hotel.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border focus:outline-none cursor-pointer ${STATUS_STYLES[hotel.status] || ''}`}
          >
            <option value="ACTIVE">ACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
            <option value="ONBOARDING">ONBOARDING</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>
        </div>
      </div>

      {/* Quick Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Properties</span>
          <span className="text-xl font-serif text-stone-900">{propertyCount}</span>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Published</span>
          <span className="text-xl font-serif text-stone-900">{publishedPropertyCount}</span>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Room Types</span>
          <span className="text-xl font-serif text-stone-900">{totalRoomTypes}</span>
        </div>
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 block mb-1">Created</span>
          <span className="text-xs font-medium text-stone-900">{formatDate(hotel.createdAt)}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-stone-200">
        <nav className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer border-b-2 -mb-px ${
                activeTab === tab.key
                  ? 'border-stone-900 text-stone-900'
                  : 'border-transparent text-stone-500 hover:text-stone-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {/* ─── OVERVIEW TAB ─── */}
        {activeTab === 'overview' && (
          <div className="space-y-5">
            {saveMsg && (
              <div
                className={`p-3 rounded-lg text-xs border ${
                  saveMsg.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {saveMsg.text}
              </div>
            )}

            <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium text-stone-900 uppercase tracking-wider font-mono">
                  Hotel Information
                </span>
                {hasEdits && (
                  <button
                    onClick={handleSaveHotel}
                    disabled={isSaving}
                    className="px-3.5 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Hotel Name</label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => handleEditChange('name', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={editForm.contactEmail}
                    onChange={(e) => handleEditChange('contactEmail', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={editForm.contactPhone}
                    onChange={(e) => handleEditChange('contactPhone', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Country</label>
                  <input
                    type="text"
                    value={editForm.country}
                    onChange={(e) => handleEditChange('country', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Currency</label>
                  <input
                    type="text"
                    value={editForm.currency}
                    onChange={(e) => handleEditChange('currency', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Timezone</label>
                  <input
                    type="text"
                    value={editForm.timezone}
                    onChange={(e) => handleEditChange('timezone', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Primary Admin Info */}
            <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium text-stone-900 uppercase tracking-wider font-mono">
                  Primary Administrator Profile
                </span>
                {hasAdminEdits && (
                  <button
                    onClick={handleSaveAdminProfile}
                    disabled={isAdminSaving}
                    className="px-3.5 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                  >
                    {isAdminSaving ? 'Saving...' : 'Save Admin Profile'}
                  </button>
                )}
              </div>

              {adminMsg && (
                <div
                  className={`p-3 rounded-lg text-xs border ${
                    adminMsg.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {adminMsg.text}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={adminFullName}
                    onChange={(e) => {
                      setAdminFullName(e.target.value);
                      setHasAdminEdits(true);
                      setAdminMsg(null);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Account Status</label>
                  <select
                    value={adminStatus}
                    onChange={(e) => {
                      setAdminStatus(e.target.value);
                      setHasAdminEdits(true);
                      setAdminMsg(null);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-stone-100 flex flex-col sm:flex-row justify-between text-xs text-stone-500 gap-2">
                <div>
                  <span className="text-stone-400">Login Email: </span>
                  <span className="font-mono text-stone-800">{hotel.primaryAdminUserId?.email || 'N/A'}</span>
                  <button
                    onClick={() => setActiveTab('credentials')}
                    className="ml-2 text-stone-600 hover:text-stone-900 underline text-[11px] cursor-pointer"
                  >
                    Change in Credentials tab →
                  </button>
                </div>
                {hotel.primaryAdminUserId?.createdAt && (
                  <div>
                    <span className="text-stone-400">Joined: </span>
                    <span className="text-stone-800">{formatDate(hotel.primaryAdminUserId.createdAt)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ─── PROPERTIES TAB ─── */}
        {activeTab === 'properties' && (
          <div className="bg-white border border-stone-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200">
              <h3 className="text-sm font-medium text-stone-900">Properties under {hotel.name}</h3>
              <p className="text-[11px] text-stone-500 mt-0.5">
                {propertyCount} total properties · {publishedPropertyCount} published · {totalRoomTypes} room types
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-stone-500">
                Property management is handled through the Hotel Portal. This view shows aggregate metrics.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-4">
                <div className="p-4 rounded-lg border border-stone-200 text-center">
                  <span className="text-2xl font-serif text-stone-900 block">{propertyCount}</span>
                  <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 mt-1 block">Total</span>
                </div>
                <div className="p-4 rounded-lg border border-stone-200 text-center">
                  <span className="text-2xl font-serif text-emerald-700 block">{publishedPropertyCount}</span>
                  <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 mt-1 block">Published</span>
                </div>
                <div className="p-4 rounded-lg border border-stone-200 text-center">
                  <span className="text-2xl font-serif text-amber-700 block">{propertyCount - publishedPropertyCount}</span>
                  <span className="text-[10px] uppercase tracking-wider font-mono text-stone-400 mt-1 block">Draft</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── ACTIVITY TAB ─── */}
        {activeTab === 'activity' && (
          <div className="bg-white border border-stone-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-stone-900">Activity Log</h3>
                <p className="text-[11px] text-stone-500 mt-0.5">All actions performed on this hotel account.</p>
              </div>
              <button
                onClick={loadActivity}
                className="text-xs text-stone-500 hover:text-stone-900 font-medium cursor-pointer"
              >
                Refresh
              </button>
            </div>

            {activity.length === 0 ? (
              <div className="p-10 text-center text-stone-400 text-xs">No activity recorded yet.</div>
            ) : (
              <div className="divide-y divide-stone-100">
                {activity.map((entry) => (
                  <div key={entry._id} className="px-5 py-3 flex items-start gap-3 hover:bg-stone-50/50 transition-colors">
                    <div className="w-7 h-7 rounded-full bg-stone-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-[9px] font-mono font-bold text-stone-500">
                        {entry.action.charAt(0)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-stone-900">
                          {ACTION_LABELS[entry.action] || entry.action}
                        </span>
                        <span className="text-[10px] font-mono text-stone-400">{entry.targetType}</span>
                      </div>
                      <div className="text-[11px] text-stone-500 mt-0.5">
                        by {entry.actorId?.fullName || 'System'}{' '}
                        <span className="text-stone-400">({entry.actorRole})</span>
                      </div>
                      {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                        <div className="mt-1 text-[10px] font-mono text-stone-400">
                          {Object.entries(entry.metadata).map(([k, v]) => (
                            <span key={k} className="mr-3">
                              {k}: {typeof v === 'string' ? v : JSON.stringify(v)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-stone-400 whitespace-nowrap flex-shrink-0">
                      <div>{formatDate(entry.createdAt)}</div>
                      <div className="text-right">{formatTime(entry.createdAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── CREDENTIALS TAB ─── */}
        {activeTab === 'credentials' && (
          <div className="space-y-5">
            {/* Reset Password */}
            <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 shadow-xs">
              <span className="text-[10px] font-medium text-stone-900 uppercase tracking-wider font-mono block mb-1">
                Reset Admin Password
              </span>
              <p className="text-[11px] text-stone-500 mb-4">
                Set a new password for {hotel.primaryAdminUserId?.fullName || 'the hotel admin'} ({hotel.primaryAdminUserId?.email}).
              </p>

              {credMsg && (
                <div
                  className={`mb-4 p-3 rounded-lg text-xs border ${
                    credMsg.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {credMsg.text}
                </div>
              )}

              <form onSubmit={handleResetPassword} className="space-y-3 max-w-sm">
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                    placeholder="Min 6 characters"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">Confirm Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                    placeholder="Re-enter password"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  />
                  {passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword && (
                    <span className="text-[10px] text-rose-600 mt-1 block">Passwords do not match</span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isResettingPw || !passwordForm.newPassword || passwordForm.newPassword !== passwordForm.confirmPassword}
                  className="px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                >
                  {isResettingPw ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            </div>

            {/* Change Admin Email */}
            <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 shadow-xs">
              <span className="text-[10px] font-medium text-stone-900 uppercase tracking-wider font-mono block mb-1">
                Change Admin Email
              </span>
              <p className="text-[11px] text-stone-500 mb-4">
                Update the login email for the primary administrator. Current: <span className="font-mono">{hotel.primaryAdminUserId?.email}</span>
              </p>

              {emailMsg && (
                <div
                  className={`mb-4 p-3 rounded-lg text-xs border ${
                    emailMsg.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {emailMsg.text}
                </div>
              )}

              <form onSubmit={handleChangeEmail} className="space-y-3 max-w-sm">
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 mb-1">New Email Address</label>
                  <input
                    type="email"
                    required
                    value={emailForm.newEmail}
                    onChange={(e) => setEmailForm({ newEmail: e.target.value })}
                    placeholder="newemail@hotel.com"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isChangingEmail || !emailForm.newEmail}
                  className="px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                >
                  {isChangingEmail ? 'Updating...' : 'Update Email'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
