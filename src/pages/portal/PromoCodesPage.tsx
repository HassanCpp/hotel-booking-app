import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  Plus,
  Trash2,
  AlertCircle,
  X,
  CheckCircle2,
  Copy,
  Ticket,
} from 'lucide-react';

interface PromoCodeItem {
  _id: string;
  code: string;
  description?: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  maxDiscountAmount?: number;
  minBookingAmount?: number;
  validFrom: string;
  validTo: string;
  maxUses?: number;
  currentUses: number;
  isActive: boolean;
  propertyId?: { _id: string; name: string } | string;
  createdAt: string;
}

interface PropertyOption {
  _id: string;
  name: string;
}

export const PromoCodesPage: React.FC = () => {
  const [promoCodes, setPromoCodes] = useState<PromoCodeItem[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Form State
  const [formCode, setFormCode] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formDiscountType, setFormDiscountType] = useState<'PERCENTAGE' | 'FIXED_AMOUNT'>('PERCENTAGE');
  const [formDiscountValue, setFormDiscountValue] = useState<number>(15);
  const [formMaxDiscount, setFormMaxDiscount] = useState<number | undefined>(undefined);
  const [formMinBooking, setFormMinBooking] = useState<number | undefined>(undefined);
  const [formValidFrom, setFormValidFrom] = useState<string>(new Date().toISOString().slice(0, 10));
  const [formValidTo, setFormValidTo] = useState<string>(
    new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10)
  );
  const [formMaxUses, setFormMaxUses] = useState<number | undefined>(undefined);
  const [formPropertyId, setFormPropertyId] = useState<string>('');

  const fetchPromoCodes = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/portal/promo-codes');
      setPromoCodes(res.data.data.promoCodes || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load promo codes');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProperties = async () => {
    try {
      const res = await api.get('/portal/properties');
      setProperties(res.data.data.properties || []);
    } catch (err: any) {
      console.error('Failed to load properties for promo filter', err);
    }
  };

  useEffect(() => {
    fetchPromoCodes();
    fetchProperties();
  }, []);

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setIsSubmitting(true);

    try {
      if (!formCode.trim()) throw new Error('Code is required');

      await api.post('/portal/promo-codes', {
        code: formCode.trim().toUpperCase(),
        description: formDescription.trim() || undefined,
        discountType: formDiscountType,
        discountValue: Number(formDiscountValue),
        maxDiscountAmount: formMaxDiscount ? Number(formMaxDiscount) : undefined,
        minBookingAmount: formMinBooking ? Number(formMinBooking) : undefined,
        validFrom: formValidFrom,
        validTo: formValidTo,
        maxUses: formMaxUses ? Number(formMaxUses) : undefined,
        propertyId: formPropertyId ? formPropertyId : undefined,
      });

      setSuccessMsg(`Promo code ${formCode.toUpperCase()} created successfully!`);
      setIsModalOpen(false);
      resetForm();
      fetchPromoCodes();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setModalError(err.response?.data?.message || err.message || 'Failed to create promo code');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePromo = async (id: string, code: string) => {
    if (!window.confirm(`Delete promo code "${code}"?`)) return;
    try {
      await api.delete(`/portal/promo-codes/${id}`);
      setPromoCodes((prev) => prev.filter((p) => p._id !== id));
      setSuccessMsg('Promo code deleted');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete promo code');
    }
  };

  const resetForm = () => {
    setFormCode('');
    setFormDescription('');
    setFormDiscountType('PERCENTAGE');
    setFormDiscountValue(15);
    setFormMaxDiscount(undefined);
    setFormMinBooking(undefined);
    setFormMaxUses(undefined);
    setFormPropertyId('');
    setModalError(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setSuccessMsg(`Copied ${text} to clipboard!`);
    setTimeout(() => setSuccessMsg(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-semibold">
            MARKETING & CAMPAIGNS
          </span>
          <h1 className="text-2xl font-serif text-slate-900 font-medium">Promo & Coupon Codes</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Issue discount vouchers, configure maximum usage caps, and boost direct bookings.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setIsModalOpen(true);
          }}
          className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-medium flex items-center gap-2 shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Promo Code</span>
        </button>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-2.5 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Promo Codes Table */}
      <div className="bg-white border border-emerald-100/80 rounded-2xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-xs text-slate-400">Loading coupons...</div>
        ) : promoCodes.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto mb-3">
              <Ticket className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-base text-slate-800 font-medium">No Promo Codes Created</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              Reward loyal guests and attract direct reservations by generating promotional discount codes.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-emerald-800 text-white rounded-xl text-xs font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
            >
              Create Promo Code
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-emerald-50/50 text-[10px] font-mono uppercase tracking-wider text-slate-500 border-b border-emerald-100">
                <tr>
                  <th className="py-3 px-4">Coupon Code</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Usage & Limit</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Scope</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {promoCodes.map((p) => {
                  const isExpired = new Date(p.validTo) < new Date();
                  const isExhausted = p.maxUses ? p.currentUses >= p.maxUses : false;
                  return (
                    <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm bg-slate-100 text-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 tracking-wider">
                            {p.code}
                          </span>
                          <button
                            onClick={() => copyToClipboard(p.code)}
                            title="Copy code"
                            className="p-1 text-slate-400 hover:text-emerald-800 rounded transition-colors cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {p.description && (
                          <span className="text-[11px] text-slate-500 block mt-1">
                            {p.description}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono font-semibold">
                        {p.discountType === 'PERCENTAGE' ? (
                          <div>
                            <span className="text-emerald-800 text-sm">{p.discountValue}% OFF</span>
                            {p.maxDiscountAmount && (
                              <span className="text-[10px] text-slate-400 block font-normal">
                                Cap: PKR {p.maxDiscountAmount.toLocaleString()}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-emerald-800 text-sm">
                            PKR {p.discountValue.toLocaleString()} OFF
                          </span>
                        )}
                        {p.minBookingAmount && (
                          <span className="text-[10px] text-slate-400 block font-normal">
                            Min: PKR {p.minBookingAmount.toLocaleString()}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-700">
                        <span className="font-medium">{p.currentUses}</span>
                        <span className="text-slate-400"> / {p.maxUses ? p.maxUses : '∞'} used</span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                        {new Date(p.validFrom).toLocaleDateString()} →{' '}
                        {new Date(p.validTo).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 text-slate-600">
                        {typeof p.propertyId === 'object' && p.propertyId ? (
                          <span className="font-medium text-slate-800">{p.propertyId.name}</span>
                        ) : (
                          <span className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded text-[10px] font-semibold border border-emerald-200">
                            All Properties
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {isExpired ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-slate-100 text-slate-500">
                            Expired
                          </span>
                        ) : isExhausted ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-amber-50 text-amber-800 border border-amber-200">
                            Exhausted
                          </span>
                        ) : p.isActive ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                            Active
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-slate-100 text-slate-600">
                            Paused
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleDeletePromo(p._id, p.code)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete promo code"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Promo Code Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-emerald-100 max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-semibold">
                  NEW CAMPAIGN
                </span>
                <h3 className="text-lg font-serif font-medium text-slate-900">Create Promo Code</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleCreatePromo} className="mt-4 space-y-4">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                  placeholder="e.g. AUTUMN25"
                  required
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold uppercase tracking-wider text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Description / Campaign Note
                </label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="e.g. 15% discount for direct marketplace bookings"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                />
              </div>

              {/* Discount Type & Value */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-emerald-50/40 p-3.5 rounded-xl border border-emerald-100">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Discount Type *
                  </label>
                  <select
                    value={formDiscountType}
                    onChange={(e) =>
                      setFormDiscountType(e.target.value as 'PERCENTAGE' | 'FIXED_AMOUNT')
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED_AMOUNT">Fixed Amount (PKR)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Discount Value *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      value={formDiscountValue}
                      onChange={(e) => setFormDiscountValue(Number(e.target.value))}
                      required
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700 font-mono"
                    />
                    <span className="absolute right-3 top-2 text-xs font-mono text-slate-400">
                      {formDiscountType === 'PERCENTAGE' ? '%' : 'PKR'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Thresholds */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Max Discount Cap (PKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formMaxDiscount || ''}
                    onChange={(e) =>
                      setFormMaxDiscount(e.target.value ? Number(e.target.value) : undefined)
                    }
                    placeholder="Unlimited"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Min Booking Value (PKR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formMinBooking || ''}
                    onChange={(e) =>
                      setFormMinBooking(e.target.value ? Number(e.target.value) : undefined)
                    }
                    placeholder="No minimum"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700 font-mono"
                  />
                </div>
              </div>

              {/* Validity Window */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Valid From *
                  </label>
                  <input
                    type="date"
                    value={formValidFrom}
                    onChange={(e) => setFormValidFrom(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Valid To *
                  </label>
                  <input
                    type="date"
                    value={formValidTo}
                    onChange={(e) => setFormValidTo(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              {/* Max Uses & Property Scope */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Max Redemptions Limit
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formMaxUses || ''}
                    onChange={(e) =>
                      setFormMaxUses(e.target.value ? Number(e.target.value) : undefined)
                    }
                    placeholder="Unlimited"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Property Scope
                  </label>
                  <select
                    value={formPropertyId}
                    onChange={(e) => setFormPropertyId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  >
                    <option value="">All Properties (Hotel-wide)</option>
                    {properties.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-emerald-800 text-white rounded-xl text-xs font-medium hover:bg-emerald-900 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Creating...' : 'Create Promo Code'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
