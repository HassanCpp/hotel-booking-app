import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import {
  ArrowLeft,
  Building2,
  Trash2,
  AlertTriangle,
  Layers,
  BedDouble,
  MapPin,
  ShieldAlert,
  X,
} from 'lucide-react';

interface PropertyItem {
  _id: string;
  name: string;
  slug: string;
  propertyType: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
  };
  coverImage?: string;
  roomCount: number;
  totalUnits: number;
  createdAt: string;
}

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

  // Properties Tab State
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [isLoadingProperties, setIsLoadingProperties] = useState(false);
  const [propertyToDelete, setPropertyToDelete] = useState<PropertyItem | null>(null);
  const [isDeletingProperty, setIsDeletingProperty] = useState(false);
  const [propertyActionMsg, setPropertyActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Hotel Deletion State (Danger Zone)
  const [isDeleteHotelOpen, setIsDeleteHotelOpen] = useState(false);
  const [hotelNameToConfirm, setHotelNameToConfirm] = useState('');
  const [isDeletingHotel, setIsDeletingHotel] = useState(false);
  const [hotelDeleteError, setHotelDeleteError] = useState<string | null>(null);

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

  async function loadProperties() {
    setIsLoadingProperties(true);
    try {
      const res = await api.get(`/admin/hotels/${hotelId}/properties`);
      setProperties(res.data.data.properties || []);
    } catch (err) {
      console.error('Failed to load properties:', err);
    } finally {
      setIsLoadingProperties(false);
    }
  }

  const confirmDeleteProperty = async () => {
    if (!propertyToDelete) return;
    setIsDeletingProperty(true);
    setPropertyActionMsg(null);
    try {
      const res = await api.delete(`/admin/properties/${propertyToDelete._id}`);
      setPropertyActionMsg({
        type: 'success',
        text: res.data.message || `Property "${propertyToDelete.name}" deleted successfully.`,
      });
      setPropertyToDelete(null);
      await Promise.all([loadProperties(), loadHotel()]);
    } catch (err: any) {
      setPropertyActionMsg({
        type: 'error',
        text: err.response?.data?.error?.message || 'Failed to delete property.',
      });
    } finally {
      setIsDeletingProperty(false);
    }
  };

  const confirmDeleteHotel = async () => {
    if (!hotel || hotelNameToConfirm.trim() !== hotel.name.trim()) return;
    setIsDeletingHotel(true);
    setHotelDeleteError(null);
    try {
      await api.delete(`/admin/hotels/${hotelId}`);
      navigate('/admin');
    } catch (err: any) {
      setHotelDeleteError(err.response?.data?.error?.message || 'Failed to delete hotel account.');
      setIsDeletingHotel(false);
    }
  };

  useEffect(() => {
    loadHotel();
  }, [hotelId]);

  useEffect(() => {
    if (activeTab === 'properties') {
      loadProperties();
    } else if (activeTab === 'activity') {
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
    <div className="space-y-6 text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <button
            onClick={() => navigate('/admin')}
            className="inline-flex items-center gap-1.5 text-xs text-emerald-700 hover:text-emerald-900 font-semibold mb-2 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 font-serif flex items-center justify-center font-bold text-lg border border-emerald-200 shadow-xs">
              {hotel.name[0]}
            </div>
            <div>
              <h1 className="text-2xl font-serif font-normal text-slate-900">{hotel.name}</h1>
              <span className="text-[11px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/80 font-medium">/{hotel.slug}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={hotel.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className={`text-[11px] font-semibold px-3 py-1.5 rounded-xl border focus:outline-none cursor-pointer shadow-xs ${STATUS_STYLES[hotel.status] || ''}`}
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
        <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs hover:border-emerald-200 transition-all">
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Properties</span>
          <span className="text-xl font-serif text-slate-900">{propertyCount}</span>
        </div>
        <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs hover:border-emerald-200 transition-all">
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Published</span>
          <span className="text-xl font-serif text-emerald-700 font-medium">{publishedPropertyCount}</span>
        </div>
        <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs hover:border-emerald-200 transition-all">
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Room Types</span>
          <span className="text-xl font-serif text-slate-900">{totalRoomTypes}</span>
        </div>
        <div className="bg-white border border-emerald-100/80 rounded-2xl p-4 shadow-xs hover:border-emerald-200 transition-all">
          <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-1">Created</span>
          <span className="text-xs font-semibold text-slate-900">{formatDate(hotel.createdAt)}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-emerald-100">
        <nav className="flex gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer border-b-2 -mb-px ${
                activeTab === tab.key
                  ? 'border-emerald-800 text-emerald-900 bg-emerald-50/70 rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-emerald-800 hover:border-emerald-200'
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
                className={`p-3.5 rounded-xl text-xs border ${
                  saveMsg.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {saveMsg.text}
              </div>
            )}

            <div className="bg-white border border-emerald-100/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono">
                  Hotel Information
                </span>
                {hasEdits && (
                  <button
                    onClick={handleSaveHotel}
                    disabled={isSaving}
                    className="px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer shadow-sm shadow-emerald-800/20 active:scale-95 transition-all"
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Hotel Name</label>
                  <input
                    type="text"
                    value={editForm.name}
                    onChange={(e) => handleEditChange('name', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={editForm.contactEmail}
                    onChange={(e) => handleEditChange('contactEmail', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={editForm.contactPhone}
                    onChange={(e) => handleEditChange('contactPhone', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Country</label>
                  <input
                    type="text"
                    value={editForm.country}
                    onChange={(e) => handleEditChange('country', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Currency</label>
                  <input
                    type="text"
                    value={editForm.currency}
                    onChange={(e) => handleEditChange('currency', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Timezone</label>
                  <input
                    type="text"
                    value={editForm.timezone}
                    onChange={(e) => handleEditChange('timezone', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Primary Admin Info */}
            <div className="bg-white border border-emerald-100/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono">
                  Primary Administrator Profile
                </span>
                {hasAdminEdits && (
                  <button
                    onClick={handleSaveAdminProfile}
                    disabled={isAdminSaving}
                    className="px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer shadow-sm shadow-emerald-800/20 active:scale-95 transition-all"
                  >
                    {isAdminSaving ? 'Saving...' : 'Save Admin Profile'}
                  </button>
                )}
              </div>

              {adminMsg && (
                <div
                  className={`p-3.5 rounded-xl text-xs border ${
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
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={adminFullName}
                    onChange={(e) => {
                      setAdminFullName(e.target.value);
                      setHasAdminEdits(true);
                      setAdminMsg(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Account Status</label>
                  <select
                    value={adminStatus}
                    onChange={(e) => {
                      setAdminStatus(e.target.value);
                      setHasAdminEdits(true);
                      setAdminMsg(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-emerald-50 flex flex-col sm:flex-row justify-between text-xs text-slate-500 gap-2">
                <div>
                  <span className="text-slate-400">Login Email: </span>
                  <span className="font-mono text-emerald-800 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/80">{hotel.primaryAdminUserId?.email || 'N/A'}</span>
                  <button
                    onClick={() => setActiveTab('credentials')}
                    className="ml-2.5 text-emerald-700 hover:text-emerald-900 font-semibold underline text-[11px] cursor-pointer"
                  >
                    Change in Credentials tab →
                  </button>
                </div>
                {hotel.primaryAdminUserId?.createdAt && (
                  <div>
                    <span className="text-slate-400">Joined: </span>
                    <span className="text-slate-700 font-medium">{formatDate(hotel.primaryAdminUserId.createdAt)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Danger Zone: Hotel Account Deletion */}
            <div className="bg-rose-50/40 border border-rose-200/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-rose-800 font-bold text-xs uppercase tracking-wider font-mono">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                    <span>Danger Zone</span>
                  </div>
                  <h4 className="text-sm font-semibold text-rose-950 mt-1">Delete Hotel Tenant Account</h4>
                  <p className="text-xs text-rose-800/80 mt-0.5 max-w-xl">
                    Permanently delete this hotel account and cascade-purge all registered properties, room inventories, policies, staff memberships, and primary administrator user from the database.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHotelNameToConfirm('');
                    setHotelDeleteError(null);
                    setIsDeleteHotelOpen(true);
                  }}
                  className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Hotel Account</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── PROPERTIES TAB ─── */}
        {activeTab === 'properties' && (
          <div className="space-y-5">
            {propertyActionMsg && (
              <div
                className={`p-3.5 rounded-xl text-xs border ${
                  propertyActionMsg.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {propertyActionMsg.text}
              </div>
            )}

            {/* Properties Summary Header */}
            <div className="bg-white border border-emerald-100/90 rounded-2xl p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Properties under {hotel.name}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Platform-level oversight and management of all registered property branches and accommodations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadProperties}
                  className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer px-3 py-1.5 rounded-lg hover:bg-emerald-50 border border-emerald-200/60 transition-colors self-start sm:self-auto"
                >
                  Refresh Properties
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/20">
                  <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-0.5">Total Properties</span>
                  <span className="text-xl font-serif text-slate-900">{propertyCount}</span>
                </div>
                <div className="p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/20">
                  <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-700 font-bold block mb-0.5">Published</span>
                  <span className="text-xl font-serif text-emerald-700">{publishedPropertyCount}</span>
                </div>
                <div className="p-3.5 rounded-xl border border-amber-100 bg-amber-50/20">
                  <span className="text-[10px] uppercase tracking-wider font-mono text-amber-700 font-bold block mb-0.5">Draft</span>
                  <span className="text-xl font-serif text-amber-700">{propertyCount - publishedPropertyCount}</span>
                </div>
                <div className="p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/20">
                  <span className="text-[10px] uppercase tracking-wider font-mono text-emerald-800 font-bold block mb-0.5">Room Types</span>
                  <span className="text-xl font-serif text-slate-900">{totalRoomTypes}</span>
                </div>
              </div>
            </div>

            {/* Properties List / Grid */}
            {isLoadingProperties ? (
              <div className="bg-white border border-emerald-100/90 rounded-2xl p-12 text-center shadow-xs">
                <div className="w-6 h-6 border-2 border-emerald-300 border-t-emerald-700 rounded-full animate-spin mx-auto mb-2"></div>
                <p className="text-xs text-slate-500">Loading registered properties...</p>
              </div>
            ) : properties.length === 0 ? (
              <div className="bg-white border border-emerald-100/90 rounded-2xl p-12 text-center shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-3 border border-emerald-100">
                  <Building2 className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold text-slate-900">No properties registered yet</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  The hotel administrator has not yet created any property branches or accommodations for this account.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {properties.map((property) => (
                  <div
                    key={property._id}
                    className="bg-white border border-emerald-100/90 rounded-2xl p-5 shadow-xs hover:border-emerald-200 transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Top bar: Image/Icon, Title, Status */}
                      <div className="flex items-start gap-3.5">
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-emerald-50 border border-emerald-100 flex-shrink-0 flex items-center justify-center">
                          {property.coverImage ? (
                            <img
                              src={property.coverImage}
                              alt={property.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Building2 className="w-6 h-6 text-emerald-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-sm font-semibold text-slate-900 truncate">{property.name}</h4>
                            <span
                              className={`text-[9px] font-semibold px-2 py-0.5 rounded-full border ${
                                STATUS_STYLES[property.status] || STATUS_STYLES.DRAFT
                              }`}
                            >
                              {property.status}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/80 font-medium">
                              /{property.slug}
                            </span>
                            <span className="text-[10px] uppercase font-mono text-slate-500 font-semibold">
                              {property.propertyType}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Location & Metrics */}
                      <div className="mt-4 pt-3 border-t border-emerald-50 space-y-2">
                        {(property.address?.city || property.address?.country) && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-600">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                            <span className="truncate">
                              {[property.address.street, property.address.city, property.address.country]
                                .filter(Boolean)
                                .join(', ')}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center gap-3 text-xs">
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-900 px-2 py-0.5 rounded-lg border border-emerald-100 font-medium text-[11px]">
                            <BedDouble className="w-3 h-3 text-emerald-700" />
                            {property.roomCount} Room {property.roomCount === 1 ? 'Type' : 'Types'}
                          </span>
                          <span className="inline-flex items-center gap-1 bg-slate-50 text-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 font-medium text-[11px]">
                            <Layers className="w-3 h-3 text-slate-500" />
                            {property.totalUnits} Sellable Units
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-400">
                        Added {formatDate(property.createdAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPropertyToDelete(property)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-white hover:bg-rose-600 rounded-lg border border-rose-200 transition-all cursor-pointer active:scale-95"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Property</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── ACTIVITY TAB ─── */}
        {activeTab === 'activity' && (
          <div className="bg-white border border-emerald-100/90 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-emerald-100 bg-emerald-50/30 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Activity Log</h3>
                <p className="text-[11px] text-emerald-800/80 mt-0.5 font-medium">All actions performed on this hotel account.</p>
              </div>
              <button
                onClick={loadActivity}
                className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold cursor-pointer px-3 py-1.5 rounded-lg hover:bg-emerald-50 border border-emerald-200/60 transition-colors"
              >
                Refresh
              </button>
            </div>

            {activity.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs">No activity recorded yet.</div>
            ) : (
              <div className="divide-y divide-emerald-50/60">
                {activity.map((entry) => (
                  <div key={entry._id} className="px-5 py-3.5 flex items-start gap-3 hover:bg-emerald-50/30 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5 border border-emerald-200">
                      <span className="text-[10px] font-mono font-bold">
                        {entry.action.charAt(0)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {ACTION_LABELS[entry.action] || entry.action}
                        </span>
                        <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/50 font-medium">{entry.targetType}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        by <strong className="text-slate-700 font-medium">{entry.actorId?.fullName || 'System'}</strong>{' '}
                        <span className="text-emerald-700 font-mono text-[10px]">({entry.actorRole})</span>
                      </div>
                      {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                        <div className="mt-1 text-[10px] font-mono text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100 inline-block">
                          {Object.entries(entry.metadata).map(([k, v]) => (
                            <span key={k} className="mr-3">
                              <strong className="text-emerald-800">{k}:</strong> {typeof v === 'string' ? v : JSON.stringify(v)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 whitespace-nowrap flex-shrink-0">
                      <div>{formatDate(entry.createdAt)}</div>
                      <div className="text-right text-emerald-700 font-medium">{formatTime(entry.createdAt)}</div>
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
            <div className="bg-white border border-emerald-100/90 rounded-2xl p-5 sm:p-6 shadow-xs">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono block mb-1">
                Reset Admin Password
              </span>
              <p className="text-[11px] text-slate-500 mb-4">
                Set a new password for <strong className="text-slate-800">{hotel.primaryAdminUserId?.fullName || 'the hotel admin'}</strong> (<span className="font-mono text-emerald-800 font-semibold">{hotel.primaryAdminUserId?.email}</span>).
              </p>

              {credMsg && (
                <div
                  className={`mb-4 p-3.5 rounded-xl text-xs border ${
                    credMsg.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {credMsg.text}
                </div>
              )}

              <form onSubmit={handleResetPassword} className="space-y-3.5 max-w-sm">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                    placeholder="Min 6 characters"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Confirm Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                    placeholder="Re-enter password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                  {passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword && (
                    <span className="text-[10px] text-rose-600 mt-1 block">Passwords do not match</span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={isResettingPw || !passwordForm.newPassword || passwordForm.newPassword !== passwordForm.confirmPassword}
                  className="px-4 py-2.5 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer shadow-sm shadow-emerald-800/20 active:scale-95 transition-all"
                >
                  {isResettingPw ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            </div>

            {/* Change Admin Email */}
            <div className="bg-white border border-emerald-100/90 rounded-2xl p-5 sm:p-6 shadow-xs">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono block mb-1">
                Change Admin Email
              </span>
              <p className="text-[11px] text-slate-500 mb-4">
                Update the login email for the primary administrator. Current: <span className="font-mono text-emerald-800 font-semibold">{hotel.primaryAdminUserId?.email}</span>
              </p>

              {emailMsg && (
                <div
                  className={`mb-4 p-3.5 rounded-xl text-xs border ${
                    emailMsg.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {emailMsg.text}
                </div>
              )}

              <form onSubmit={handleChangeEmail} className="space-y-3.5 max-w-sm">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">New Email Address</label>
                  <input
                    type="email"
                    required
                    value={emailForm.newEmail}
                    onChange={(e) => setEmailForm({ newEmail: e.target.value })}
                    placeholder="newemail@hotel.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isChangingEmail || !emailForm.newEmail}
                  className="px-4 py-2.5 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer shadow-sm shadow-emerald-800/20 active:scale-95 transition-all"
                >
                  {isChangingEmail ? 'Updating...' : 'Update Email'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* ─── DELETE PROPERTY CONFIRMATION MODAL ─── */}
      {propertyToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-rose-100 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0 border border-rose-200">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-serif font-medium text-slate-900">Delete Property Permanently?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  You are about to delete <strong className="text-slate-900 font-semibold">{propertyToDelete.name}</strong>.
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-rose-50/70 border border-rose-200/80 rounded-xl text-xs text-rose-800 space-y-1">
              <p className="font-semibold">This action cannot be undone:</p>
              <ul className="list-disc list-inside space-y-0.5 text-rose-700">
                <li>Permanently removes this property and its slug (/{propertyToDelete.slug})</li>
                <li>Cascade-purges all {propertyToDelete.roomCount} room types and {propertyToDelete.totalUnits} sellable units</li>
                <li>Removes all associated cancellation & check-in policies</li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPropertyToDelete(null)}
                disabled={isDeletingProperty}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteProperty}
                disabled={isDeletingProperty}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {isDeletingProperty ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Permanently Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── DANGER ZONE: DELETE HOTEL ACCOUNT MODAL ─── */}
      {isDeleteHotelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-rose-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center border border-rose-200">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-serif font-medium text-slate-900">Delete Hotel Tenant Account</h3>
                  <span className="text-[11px] font-mono text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    /{hotel.slug}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsDeleteHotelOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 space-y-2">
              <p className="font-semibold text-rose-950">Absolute Irreversible Warning:</p>
              <p>
                This will permanently purge the hotel tenant <strong className="text-rose-950 font-bold">{hotel.name}</strong>, all its properties ({propertyCount}), room types ({totalRoomTypes}), policies, staff memberships, and primary administrator user account (<span className="font-mono">{hotel.primaryAdminUserId?.email}</span>) from the database.
              </p>
            </div>

            {hotelDeleteError && (
              <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-xs text-rose-900 font-medium">
                {hotelDeleteError}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Type the hotel name <span className="font-bold text-rose-700">"{hotel.name}"</span> to confirm:
              </label>
              <input
                type="text"
                value={hotelNameToConfirm}
                onChange={(e) => setHotelNameToConfirm(e.target.value)}
                placeholder={hotel.name}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-100 bg-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteHotelOpen(false)}
                disabled={isDeletingHotel}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteHotel}
                disabled={isDeletingHotel || hotelNameToConfirm.trim() !== hotel.name.trim()}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              >
                {isDeletingHotel ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Deleting Tenant...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Permanently Delete Tenant</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
