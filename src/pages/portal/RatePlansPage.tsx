import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../api/client';
import {
  Plus,
  Trash2,
  AlertCircle,
  X,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

interface PropertyItem {
  _id: string;
  name: string;
}

interface RoomTypeItem {
  _id: string;
  name: string;
  category: string;
  basePricePerNight: number;
}

interface RatePlanItem {
  _id: string;
  propertyId: { _id: string; name: string } | string;
  roomTypeId: { _id: string; name: string; category: string; basePricePerNight: number } | string;
  name: string;
  type: 'SEASONAL' | 'WEEKEND' | 'PROMOTIONAL' | 'LENGTH_OF_STAY' | 'EARLY_BIRD';
  adjustmentType: 'FIXED_PRICE' | 'PERCENTAGE_INCREASE' | 'PERCENTAGE_DISCOUNT';
  adjustmentValue: number;
  validFrom: string;
  validTo: string;
  daysOfWeek?: number[];
  minNights?: number;
  maxNights?: number;
  advanceBookingDays?: number;
  isActive: boolean;
  priority: number;
  createdAt: string;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const RatePlansPage: React.FC = () => {
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [roomTypes, setRoomTypes] = useState<RoomTypeItem[]>([]);
  const [ratePlans, setRatePlans] = useState<RatePlanItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Form State
  const [formPropertyId, setFormPropertyId] = useState<string>('');
  const [formRoomTypeId, setFormRoomTypeId] = useState<string>('');
  const [formName, setFormName] = useState<string>('');
  const [formType, setFormType] = useState<string>('SEASONAL');
  const [formAdjustmentType, setFormAdjustmentType] = useState<string>('PERCENTAGE_DISCOUNT');
  const [formAdjustmentValue, setFormAdjustmentValue] = useState<number>(10);
  const [formValidFrom, setFormValidFrom] = useState<string>(new Date().toISOString().slice(0, 10));
  const [formValidTo, setFormValidTo] = useState<string>(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );
  const [formDaysOfWeek, setFormDaysOfWeek] = useState<number[]>([]);
  const [formMinNights, setFormMinNights] = useState<number | undefined>(undefined);
  const [formPriority, setFormPriority] = useState<number>(10);

  // Load properties on mount
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const res = await api.get('/portal/properties');
        const list = res.data.data.properties || [];
        setProperties(list);
        if (list.length > 0) {
          setSelectedPropertyId(list[0]._id);
          setFormPropertyId(list[0]._id);
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load properties');
      }
    };
    fetchProperties();
  }, []);

  // Load room types when property changes
  const fetchRoomTypes = useCallback(async (propId: string) => {
    if (!propId) return;
    try {
      const res = await api.get(`/portal/properties/${propId}/rooms`);
      setRoomTypes(res.data.data.roomTypes || []);
      if (res.data.data.roomTypes?.length > 0) {
        setFormRoomTypeId(res.data.data.roomTypes[0]._id);
      }
    } catch (err: any) {
      console.error('Failed to load room types:', err);
    }
  }, []);

  useEffect(() => {
    if (selectedPropertyId) {
      fetchRoomTypes(selectedPropertyId);
    }
  }, [selectedPropertyId, fetchRoomTypes]);

  // Load rate plans
  const fetchRatePlans = useCallback(async () => {
    setIsLoading(true);
    try {
      const url = selectedPropertyId
        ? `/portal/rate-plans?propertyId=${selectedPropertyId}`
        : '/portal/rate-plans';
      const res = await api.get(url);
      setRatePlans(res.data.data.ratePlans || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load rate plans');
    } finally {
      setIsLoading(false);
    }
  }, [selectedPropertyId]);

  useEffect(() => {
    fetchRatePlans();
  }, [fetchRatePlans]);

  const handleCreateRatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setIsSubmitting(true);

    try {
      if (!formPropertyId || !formRoomTypeId || !formName.trim()) {
        throw new Error('Please fill in all required fields');
      }

      await api.post('/portal/rate-plans', {
        propertyId: formPropertyId,
        roomTypeId: formRoomTypeId,
        name: formName.trim(),
        type: formType,
        adjustmentType: formAdjustmentType,
        adjustmentValue: Number(formAdjustmentValue),
        validFrom: formValidFrom,
        validTo: formValidTo,
        daysOfWeek: formDaysOfWeek.length > 0 ? formDaysOfWeek : undefined,
        minNights: formMinNights ? Number(formMinNights) : undefined,
        priority: Number(formPriority),
      });

      setSuccessMsg('Rate plan created successfully');
      setIsModalOpen(false);
      resetForm();
      fetchRatePlans();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setModalError(err.response?.data?.message || err.message || 'Failed to create rate plan');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRatePlan = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete rate plan "${name}"?`)) return;
    try {
      await api.delete(`/portal/rate-plans/${id}`);
      setRatePlans((prev) => prev.filter((p) => p._id !== id));
      setSuccessMsg('Rate plan deleted');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to delete rate plan');
    }
  };

  const resetForm = () => {
    setFormName('');
    setFormType('SEASONAL');
    setFormAdjustmentType('PERCENTAGE_DISCOUNT');
    setFormAdjustmentValue(10);
    setFormDaysOfWeek([]);
    setFormMinNights(undefined);
    setFormPriority(10);
    setModalError(null);
  };

  const toggleDayOfWeek = (dayIdx: number) => {
    setFormDaysOfWeek((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort()
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-semibold">
            DYNAMIC PRICING ENGINE
          </span>
          <h1 className="text-2xl font-serif text-slate-900 font-medium">Rate Plans & Modifiers</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure seasonal rates, weekend premiums, early bird offers, and length of stay rules.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Property Filter */}
          <select
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="px-3 py-2 bg-white border border-emerald-200/80 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-700"
          >
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setFormPropertyId(selectedPropertyId);
              fetchRoomTypes(selectedPropertyId);
              setIsModalOpen(true);
            }}
            className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-medium flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Rate Plan</span>
          </button>
        </div>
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

      {/* Plans List Table */}
      <div className="bg-white border border-emerald-100/80 rounded-2xl shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="py-16 text-center text-xs text-slate-400">Loading rate plans...</div>
        ) : ratePlans.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto mb-3">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-base text-slate-800 font-medium">No Rate Plans Defined</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              All bookings currently use each room type's base price. Create your first dynamic rate plan to optimize RevPAR.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-emerald-800 text-white rounded-xl text-xs font-medium hover:bg-emerald-900 transition-colors"
            >
              Add Seasonal or Weekend Plan
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-emerald-50/50 text-[10px] font-mono uppercase tracking-wider text-slate-500 border-b border-emerald-100">
                <tr>
                  <th className="py-3 px-4">Plan Name & Type</th>
                  <th className="py-3 px-4">Target Room</th>
                  <th className="py-3 px-4">Adjustment</th>
                  <th className="py-3 px-4">Validity Window</th>
                  <th className="py-3 px-4">Days / Min Nights</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ratePlans.map((plan) => {
                  const room = typeof plan.roomTypeId === 'object' ? plan.roomTypeId : null;
                  return (
                    <tr key={plan._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-medium text-slate-900">
                        <div className="flex items-center gap-2">
                          <span>{plan.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[9px] font-mono tracking-wider font-semibold ${
                              plan.type === 'WEEKEND'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : plan.type === 'SEASONAL'
                                ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {plan.type}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {room ? (
                          <div>
                            <span className="font-medium text-slate-800 block">{room.name}</span>
                            <span className="text-[10px] text-slate-400">
                              Base: PKR {room.basePricePerNight?.toLocaleString()}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">All Rooms</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono font-medium">
                        {plan.adjustmentType === 'PERCENTAGE_DISCOUNT' && (
                          <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            -{plan.adjustmentValue}%
                          </span>
                        )}
                        {plan.adjustmentType === 'PERCENTAGE_INCREASE' && (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            +{plan.adjustmentValue}%
                          </span>
                        )}
                        {plan.adjustmentType === 'FIXED_PRICE' && (
                          <span className="text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            Fixed PKR {plan.adjustmentValue?.toLocaleString()}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                        {new Date(plan.validFrom).toLocaleDateString()} →{' '}
                        {new Date(plan.validTo).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 text-slate-600">
                        {plan.daysOfWeek && plan.daysOfWeek.length > 0 ? (
                          <div className="flex gap-1">
                            {plan.daysOfWeek.map((d) => (
                              <span
                                key={d}
                                className="px-1.5 py-0.5 bg-slate-100 text-[10px] font-mono rounded"
                              >
                                {DAY_NAMES[d]}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">All days</span>
                        )}
                        {plan.minNights && (
                          <span className="text-[10px] text-slate-500 block mt-0.5 font-mono">
                            Min {plan.minNights} night(s)
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-500">
                        Level {plan.priority}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleDeleteRatePlan(plan._id, plan.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete rate plan"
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

      {/* Create Rate Plan Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-emerald-100 max-w-xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-800 font-semibold">
                  NEW DYNAMIC RULE
                </span>
                <h3 className="text-lg font-serif font-medium text-slate-900">Create Rate Plan</h3>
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

            <form onSubmit={handleCreateRatePlan} className="mt-4 space-y-4">
              {/* Property & Room Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Property *
                  </label>
                  <select
                    value={formPropertyId}
                    onChange={(e) => {
                      setFormPropertyId(e.target.value);
                      fetchRoomTypes(e.target.value);
                    }}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  >
                    {properties.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Room Type *
                  </label>
                  <select
                    value={formRoomTypeId}
                    onChange={(e) => setFormRoomTypeId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  >
                    {roomTypes.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name} (PKR {r.basePricePerNight?.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Plan Name & Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Plan Name *
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Summer Weekend Getaway"
                    required
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">Type *</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  >
                    <option value="SEASONAL">Seasonal (Peak/Off-Peak)</option>
                    <option value="WEEKEND">Weekend Special</option>
                    <option value="PROMOTIONAL">Promotional / Flash Sale</option>
                    <option value="LENGTH_OF_STAY">Length of Stay</option>
                    <option value="EARLY_BIRD">Early Bird Booking</option>
                  </select>
                </div>
              </div>

              {/* Adjustment Type & Value */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-emerald-50/40 p-3.5 rounded-xl border border-emerald-100">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Price Adjustment *
                  </label>
                  <select
                    value={formAdjustmentType}
                    onChange={(e) => setFormAdjustmentType(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  >
                    <option value="PERCENTAGE_DISCOUNT">Percentage Discount (-%)</option>
                    <option value="PERCENTAGE_INCREASE">Percentage Surcharge (+%)</option>
                    <option value="FIXED_PRICE">Fixed Nightly Rate (PKR)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Adjustment Value *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step={formAdjustmentType === 'FIXED_PRICE' ? '100' : '1'}
                      value={formAdjustmentValue}
                      onChange={(e) => setFormAdjustmentValue(Number(e.target.value))}
                      required
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                    />
                    <span className="absolute right-3 top-2 text-xs font-mono text-slate-400">
                      {formAdjustmentType === 'FIXED_PRICE' ? 'PKR' : '%'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Validity Dates */}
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

              {/* Days of Week Filter */}
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1.5">
                  Applies on specific days (Optional — leave empty for every day)
                </label>
                <div className="flex gap-1.5">
                  {DAY_NAMES.map((day, idx) => {
                    const isSelected = formDaysOfWeek.includes(idx);
                    return (
                      <button
                        type="button"
                        key={day}
                        onClick={() => toggleDayOfWeek(idx)}
                        className={`flex-1 py-1.5 text-xs font-mono rounded-lg border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-800 text-white border-emerald-900 font-semibold'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Min Nights & Priority */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Minimum Nights Stay
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formMinNights || ''}
                    onChange={(e) =>
                      setFormMinNights(e.target.value ? Number(e.target.value) : undefined)
                    }
                    placeholder="None (1 night)"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Rule Priority (Higher wins)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formPriority}
                    onChange={(e) => setFormPriority(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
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
                  {isSubmitting ? 'Creating...' : 'Save Rate Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
