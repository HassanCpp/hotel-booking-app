import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 text-slate-800">
      {/* Page Header */}
      <div className="mb-8">
        <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold mb-2">ACCOUNT CONFIGURATION</div>
        <h1 className="font-serif text-3xl text-slate-900 mb-2">Settings</h1>
        <p className="text-sm text-slate-500">Manage your hotel profile, account security, and preferences.</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-6 border-b border-emerald-100 mb-8">
        <button
          onClick={() => setActiveTab('profile')}
          className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 -mb-px ${
            activeTab === 'profile'
              ? 'text-emerald-800 border-emerald-700'
              : 'text-slate-500 hover:text-emerald-800 border-transparent'
          }`}
        >
          Hotel Profile
        </button>
        <button
          onClick={() => setActiveTab('security')}
          className={`pb-3 text-sm font-semibold transition-all cursor-pointer border-b-2 -mb-px ${
            activeTab === 'security'
              ? 'text-emerald-800 border-emerald-700'
              : 'text-slate-500 hover:text-emerald-800 border-transparent'
          }`}
        >
          Account Security
        </button>
      </div>

      {/* Tab Content */}
      <div className="space-y-8">
        {activeTab === 'profile' && <HotelProfileTab />}
        {activeTab === 'security' && <AccountSecurityTab userEmail={user?.email} />}
      </div>
    </div>
  );
};

const HotelProfileTab: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [originalData, setOriginalData] = useState({
    name: '',
    contactEmail: '',
    contactPhone: ''
  });
  
  const [formData, setFormData] = useState({
    name: '',
    contactEmail: '',
    contactPhone: ''
  });
  
  const [readOnlyInfo, setReadOnlyInfo] = useState({
    country: '',
    currency: '',
    timezone: ''
  });

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchHotelData = async () => {
    try {
      const response = await api.get('/portal/hotel/me');
      if (response.data.success) {
        const hotel = response.data.data.hotel;
        const formValues = {
          name: hotel.name || '',
          contactEmail: hotel.contactEmail || '',
          contactPhone: hotel.contactPhone || ''
        };
        setFormData(formValues);
        setOriginalData(formValues);
        
        setReadOnlyInfo({
          country: hotel.country || '',
          currency: hotel.currency || '',
          timezone: hotel.timezone || ''
        });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to load hotel profile.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHotelData();
  }, []);

  const isModified = JSON.stringify(formData) !== JSON.stringify(originalData);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await api.patch('/portal/hotel/me', formData);
      setMessage({ type: 'success', text: 'Hotel profile updated successfully.' });
      await fetchHotelData();
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update hotel profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  if (loading) {
    return <div className="text-sm text-slate-500">Loading profile...</div>;
  }

  return (
    <div className="bg-white border border-emerald-100/90 rounded-2xl p-6 sm:p-7 shadow-xs">
      <div className="mb-6">
        <h2 className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono mb-1">General Information</h2>
        <p className="text-xs text-slate-500">Update your hotel's contact details and public name.</p>
      </div>

      {message && (
        <div className={`mb-6 p-3.5 rounded-xl border text-xs ${
          message.type === 'success' 
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-[11px] font-semibold text-slate-700 mb-1">Hotel Name</label>
          <input
            id="name"
            name="name"
            type="text"
            required
            value={formData.name}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
          />
        </div>
        
        <div>
          <label htmlFor="contactEmail" className="block text-[11px] font-semibold text-slate-700 mb-1">Contact Email</label>
          <input
            id="contactEmail"
            name="contactEmail"
            type="email"
            required
            value={formData.contactEmail}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
          />
        </div>

        <div>
          <label htmlFor="contactPhone" className="block text-[11px] font-semibold text-slate-700 mb-1">Contact Phone</label>
          <input
            id="contactPhone"
            name="contactPhone"
            type="text"
            value={formData.contactPhone}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
          />
        </div>

        <div className="pt-4">
          <button
            type="submit"
            disabled={!isModified || saving}
            className="px-4 py-2.5 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer shadow-sm shadow-emerald-900/10 transition-all active:scale-95"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      <div className="mt-10 pt-8 border-t border-emerald-100/60">
        <div className="mb-4">
          <h2 className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono mb-1">Region Settings</h2>
          <p className="text-xs text-slate-500">Contact platform support to change region settings.</p>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-emerald-50/30 border border-emerald-100/70">
            <span className="block text-[10px] font-mono text-emerald-800 uppercase tracking-wider mb-1 font-semibold">Country</span>
            <div className="text-sm font-semibold text-slate-900">{readOnlyInfo.country || '-'}</div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50/30 border border-emerald-100/70">
            <span className="block text-[10px] font-mono text-emerald-800 uppercase tracking-wider mb-1 font-semibold">Currency</span>
            <div className="text-sm font-semibold text-slate-900">{readOnlyInfo.currency || '-'}</div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50/30 border border-emerald-100/70">
            <span className="block text-[10px] font-mono text-emerald-800 uppercase tracking-wider mb-1 font-semibold">Timezone</span>
            <div className="text-sm font-semibold text-slate-900">{readOnlyInfo.timezone || '-'}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AccountSecurityTab: React.FC<{ userEmail?: string }> = ({ userEmail }) => {
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [pwMessage, setPwMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  const [emailForm, setEmailForm] = useState({
    currentPassword: '',
    newEmail: ''
  });
  const [emailMessage, setEmailMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [emailSaving, setEmailSaving] = useState(false);
  const [displayEmail, setDisplayEmail] = useState(userEmail || '');

  const handlePwSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwMessage({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }

    setPwSaving(true);
    setPwMessage(null);
    try {
      await api.post('/portal/account/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword
      });
      setPwMessage({ type: 'success', text: 'Password updated successfully.' });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error: any) {
      setPwMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update password.' });
    } finally {
      setPwSaving(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailSaving(true);
    setEmailMessage(null);
    try {
      await api.post('/portal/account/email', {
        currentPassword: emailForm.currentPassword,
        newEmail: emailForm.newEmail
      });
      setEmailMessage({ type: 'success', text: 'Email updated successfully.' });
      setDisplayEmail(emailForm.newEmail);
      setEmailForm({ currentPassword: '', newEmail: '' });
    } catch (error: any) {
      setEmailMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update email.' });
    } finally {
      setEmailSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Change Password Card */}
      <div className="bg-white border border-emerald-100/90 rounded-2xl p-6 sm:p-7 shadow-xs">
        <div className="mb-6">
          <h2 className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono mb-1">Change Password</h2>
          <p className="text-xs text-slate-500">Ensure your account is using a long, random password to stay secure.</p>
        </div>

        {pwMessage && (
          <div className={`mb-6 p-3.5 rounded-xl border text-xs ${
            pwMessage.type === 'success' 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}>
            {pwMessage.text}
          </div>
        )}

        <form onSubmit={handlePwSubmit} className="space-y-4 max-w-sm">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm(p => ({ ...p, currentPassword: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={pwForm.newPassword}
              onChange={(e) => setPwForm(p => ({ ...p, newPassword: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm(p => ({ ...p, confirmPassword: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
            />
          </div>
          <div className="pt-4">
            <button
              type="submit"
              disabled={pwSaving}
              className="px-4 py-2.5 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer shadow-sm shadow-emerald-900/10 transition-all active:scale-95"
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Change Email Card */}
      <div className="bg-white border border-emerald-100/90 rounded-2xl p-6 sm:p-7 shadow-xs">
        <div className="mb-6">
          <h2 className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider font-mono mb-1">Update Email Address</h2>
          <p className="text-xs text-slate-500">Change the email address used for login and notifications.</p>
        </div>

        {emailMessage && (
          <div className={`mb-6 p-3.5 rounded-xl border text-xs ${
            emailMessage.type === 'success' 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}>
            {emailMessage.text}
          </div>
        )}

        <div className="mb-6">
          <span className="block text-[11px] font-semibold text-slate-700 mb-1">Current Email</span>
          <div className="text-sm font-mono text-emerald-800 font-semibold bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200/70 inline-block">{displayEmail}</div>
        </div>

        <form onSubmit={handleEmailSubmit} className="space-y-4 max-w-sm">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">New Email</label>
            <input
              type="email"
              required
              value={emailForm.newEmail}
              onChange={(e) => setEmailForm(p => ({ ...p, newEmail: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={emailForm.currentPassword}
              onChange={(e) => setEmailForm(p => ({ ...p, currentPassword: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white transition-all"
            />
          </div>
          <div className="pt-4">
            <button
              type="submit"
              disabled={emailSaving}
              className="px-4 py-2.5 bg-emerald-700 text-white rounded-xl text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer shadow-sm shadow-emerald-900/10 transition-all active:scale-95"
            >
              {emailSaving ? 'Updating...' : 'Update Email'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
