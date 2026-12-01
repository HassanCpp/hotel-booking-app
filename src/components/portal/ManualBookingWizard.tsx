import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Building,
  BedDouble,
} from 'lucide-react';

interface ManualBookingWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface PropertyOption {
  _id: string;
  name: string;
  address: { city: string };
}

interface RoomTypeOption {
  _id: string;
  name: string;
  category: string;
  basePricePerNight: number;
  totalUnits: number;
}

export const ManualBookingWizard: React.FC<ManualBookingWizardProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data sources
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomTypeOption[]>([]);
  const [fetchingRooms, setFetchingRooms] = useState(false);
  const [currency, setCurrency] = useState('PKR');

  // Form State
  const [propertyId, setPropertyId] = useState('');
  const [roomTypeId, setRoomTypeId] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [rooms, setRooms] = useState(1);
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);

  // Step 2: Guest Details
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nationality, setNationality] = useState('Pakistani');
  const [identityDocument, setIdentityDocument] = useState('');

  // Step 3: Pricing & Overrides
  const [customRate, setCustomRate] = useState<number | ''>('');
  const [discount, setDiscount] = useState<number | ''>('');
  const [addOns, setAddOns] = useState<Array<{ name: string; price: number }>>([]);
  const [newAddOnName, setNewAddOnName] = useState('');
  const [newAddOnPrice, setNewAddOnPrice] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD_ON_ARRIVAL' | 'ONLINE' | 'BANK_TRANSFER' | 'COMPLIMENTARY'>('CASH');
  const [paymentStatus, setPaymentStatus] = useState<'PAID' | 'UNPAID' | 'PARTIALLY_PAID'>('PAID');

  // Step 4: Source & Notes
  const [source, setSource] = useState<'WALK_IN' | 'PHONE' | 'AGENT' | 'CORPORATE' | 'MANUAL'>('WALK_IN');
  const [internalNotes, setInternalNotes] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [sendConfirmationEmail, setSendConfirmationEmail] = useState(false);

  // Load properties
  useEffect(() => {
    if (!isOpen) return;

    // Reset default dates (Today to Tomorrow)
    const today = new Date();
    const tomorrow = new Date(Date.now() + 86400000);
    setCheckIn(today.toISOString().split('T')[0]);
    setCheckOut(tomorrow.toISOString().split('T')[0]);

    const fetchProperties = async () => {
      try {
        const [res, hotelRes] = await Promise.all([
          api.get('/portal/properties'),
          api.get('/portal/hotel/me').catch(() => null),
        ]);
        const list = res.data.data.properties || [];
        setProperties(list);
        if (hotelRes?.data?.data?.hotel?.currency) {
          setCurrency(hotelRes.data.data.hotel.currency);
        }
        if (list.length > 0) {
          setPropertyId(list[0]._id);
        }
      } catch (err: any) {
        console.error('Failed to fetch properties:', err);
      }
    };

    fetchProperties();
  }, [isOpen]);

  // Load rooms when property changes
  useEffect(() => {
    if (!propertyId) return;

    const fetchRooms = async () => {
      setFetchingRooms(true);
      try {
        const res = await api.get(`/portal/properties/${propertyId}/rooms`);
        const list = res.data.data.roomTypes || [];
        setRoomTypes(list);
        if (list.length > 0) {
          setRoomTypeId(list[0]._id);
          setCustomRate(list[0].basePricePerNight);
        }
      } catch (err: any) {
        console.error('Failed to load room types:', err);
      } finally {
        setFetchingRooms(false);
      }
    };

    fetchRooms();
  }, [propertyId]);

  // Update custom rate when room type changes
  const handleRoomTypeChange = (id: string) => {
    setRoomTypeId(id);
    const selected = roomTypes.find((r) => r._id === id);
    if (selected) {
      setCustomRate(selected.basePricePerNight);
    }
  };

  // Add-on helpers
  const handleAddAddOn = () => {
    if (!newAddOnName.trim() || !newAddOnPrice || Number(newAddOnPrice) <= 0) return;
    setAddOns([...addOns, { name: newAddOnName.trim(), price: Number(newAddOnPrice) }]);
    setNewAddOnName('');
    setNewAddOnPrice('');
  };

  const handleRemoveAddOn = (index: number) => {
    setAddOns(addOns.filter((_, i) => i !== index));
  };

  // Pricing calculations
  const calculateDuration = () => {
    if (!checkIn || !checkOut) return 1;
    const diff = new Date(checkOut).getTime() - new Date(checkIn).getTime();
    return Math.max(1, Math.round(diff / 86400000));
  };

  const nights = calculateDuration();
  const selectedRoom = roomTypes.find((r) => r._id === roomTypeId);
  const activeRate = typeof customRate === 'number' && customRate >= 0 ? customRate : selectedRoom?.basePricePerNight || 0;
  const subtotal = activeRate * nights * rooms;
  const addOnsTotal = addOns.reduce((acc, curr) => acc + curr.price, 0);
  const discountVal = typeof discount === 'number' ? discount : 0;
  const taxable = Math.max(0, subtotal - discountVal + addOnsTotal);
  const tax = Math.round(taxable * 0.16);
  const grandTotal = taxable + tax;

  // Validation
  const validateStep = (step: number) => {
    setError(null);
    if (step === 1) {
      if (!propertyId) return 'Please select a property';
      if (!roomTypeId) return 'Please select a room type';
      if (!checkIn || !checkOut) return 'Please select check-in and check-out dates';
      if (new Date(checkOut) <= new Date(checkIn)) return 'Check-out date must be after check-in';
      if (rooms < 1) return 'Number of rooms must be at least 1';
    }
    if (step === 2) {
      if (!fullName.trim()) return 'Guest full name is required';
      if (!phone.trim()) return 'Guest phone number is required';
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(currentStep);
    if (err) {
      setError(err);
      return;
    }
    setCurrentStep((prev) => prev + 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      await api.post('/portal/bookings', {
        propertyId,
        roomTypeId,
        checkIn,
        checkOut,
        rooms,
        adults,
        children,
        guest: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          nationality: nationality.trim(),
          identityDocument: identityDocument.trim(),
        },
        rateOverridePerNight: activeRate,
        source,
        paymentMethod,
        paymentStatus,
        addOns,
        discount: discountVal,
        specialRequests,
        internalNotes,
        sendConfirmationEmail,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to create reservation');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <span className="p-2 rounded-lg bg-emerald-50 text-emerald-800">
              <Building className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-900">New Reservation (Front Desk)</h2>
              <p className="text-xs text-slate-500">Record a walk-in, phone, or manual travel agent booking</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-4 border-b border-slate-100 text-xs font-medium text-center">
          {[
            { num: 1, label: 'Room & Dates' },
            { num: 2, label: 'Guest Info' },
            { num: 3, label: 'Pricing & Pay' },
            { num: 4, label: 'Confirm' },
          ].map((s) => (
            <div
              key={s.num}
              className={`py-3 px-2 border-b-2 transition ${
                currentStep === s.num
                  ? 'border-emerald-800 text-emerald-800 font-semibold bg-emerald-50/30'
                  : currentStep > s.num
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-slate-400'
              }`}
            >
              Step {s.num}: {s.label}
            </div>
          ))}
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center space-x-2 text-rose-800 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6">
          {/* STEP 1: Property & Room */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Property
                </label>
                <select
                  value={propertyId}
                  onChange={(e) => setPropertyId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 outline-none"
                >
                  {properties.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} ({p.address.city})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Check-in Date
                  </label>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:border-emerald-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Check-out Date
                  </label>
                  <input
                    type="date"
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:border-emerald-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Rooms</label>
                  <input
                    type="number"
                    min="1"
                    value={rooms}
                    onChange={(e) => setRooms(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Adults</label>
                  <input
                    type="number"
                    min="1"
                    value={adults}
                    onChange={(e) => setAdults(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Children</label>
                  <input
                    type="number"
                    min="0"
                    value={children}
                    onChange={(e) => setChildren(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Select Room Type
                </label>
                {fetchingRooms ? (
                  <div className="py-8 text-center text-xs text-slate-400">Loading available room types...</div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {roomTypes.map((rt) => (
                      <div
                        key={rt._id}
                        onClick={() => handleRoomTypeChange(rt._id)}
                        className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between ${
                          roomTypeId === rt._id
                            ? 'border-emerald-800 bg-emerald-50/40 ring-1 ring-emerald-800'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <BedDouble className={`w-5 h-5 ${roomTypeId === rt._id ? 'text-emerald-800' : 'text-slate-400'}`} />
                          <div>
                            <div className="text-sm font-semibold text-slate-900">{rt.name}</div>
                            <div className="text-xs text-slate-500">
                              {rt.category} · {rt.totalUnits} total units
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-emerald-800">
                            {currency} {rt.basePricePerNight.toLocaleString()}
                          </div>
                          <span className="text-[10px] text-slate-400">per night</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: Guest Details */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Tariq Mehmood"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:border-emerald-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="+92 300 1234567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:border-emerald-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="guest@example.com (optional)"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:border-emerald-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Nationality
                  </label>
                  <input
                    type="text"
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:border-emerald-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    CNIC / Passport Number
                  </label>
                  <input
                    type="text"
                    placeholder="35202-xxxxxxx-x"
                    value={identityDocument}
                    onChange={(e) => setIdentityDocument(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:border-emerald-600 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Pricing & Payment */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Nightly Rate Override ({currency})
                  </label>
                  <input
                    type="number"
                    value={customRate}
                    onChange={(e) => setCustomRate(e.target.value === '' ? '' : parseFloat(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl font-mono outline-none"
                  />
                  <span className="text-[10px] text-slate-400">Base rate: {currency} {selectedRoom?.basePricePerNight}</span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Direct Discount ({currency})
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value === '' ? '' : parseFloat(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl font-mono outline-none"
                  />
                </div>
              </div>

              {/* Add-ons */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Stay Add-ons (Airport pickup, Extra Bed, Breakfast)
                </label>
                <div className="flex items-center space-x-2 mb-2">
                  <input
                    type="text"
                    placeholder="Item name (e.g. Airport Transfer)"
                    value={newAddOnName}
                    onChange={(e) => setNewAddOnName(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-lg outline-none"
                  />
                  <input
                    type="number"
                    placeholder="Price"
                    value={newAddOnPrice}
                    onChange={(e) => setNewAddOnPrice(e.target.value === '' ? '' : parseFloat(e.target.value))}
                    className="w-28 px-3 py-1.5 text-xs border border-slate-200 rounded-lg font-mono outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddAddOn}
                    className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-medium hover:bg-slate-800 transition flex items-center space-x-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                {addOns.length > 0 && (
                  <div className="space-y-1 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {addOns.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs py-1 px-2 bg-white rounded-lg border border-slate-100">
                        <span className="text-slate-700">{item.name}</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono text-slate-900 font-medium">{currency} {item.price.toLocaleString()}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveAddOn(idx)}
                            className="text-rose-500 hover:text-rose-700 p-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Payment Info */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl outline-none"
                  >
                    <option value="CASH">Cash at Front Desk</option>
                    <option value="CARD_ON_ARRIVAL">Card on Arrival</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="COMPLIMENTARY">Complimentary / VIP</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Payment Status
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl outline-none"
                  >
                    <option value="PAID">Paid in Full</option>
                    <option value="PARTIALLY_PAID">Partially Paid</option>
                    <option value="UNPAID">Unpaid / Collect on Departure</option>
                  </select>
                </div>
              </div>

              {/* Price Calculation Box */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Room Stay ({nights} night(s) × {rooms} room(s))</span>
                  <span className="font-mono">{currency} {subtotal.toLocaleString()}</span>
                </div>
                {discountVal > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Discount Applied</span>
                    <span className="font-mono">- {currency} {discountVal.toLocaleString()}</span>
                  </div>
                )}
                {addOnsTotal > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Add-ons Total</span>
                    <span className="font-mono">+ {currency} {addOnsTotal.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Taxes (16% GST)</span>
                  <span className="font-mono">+ {currency} {tax.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total Amount</span>
                  <span className="font-mono text-emerald-800">{currency} {grandTotal.toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Review & Source */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Booking Source
                  </label>
                  <select
                    value={source}
                    onChange={(e) => setSource(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl outline-none font-medium"
                  >
                    <option value="WALK_IN">Walk-in (Immediate Check-in)</option>
                    <option value="PHONE">Phone Reservation</option>
                    <option value="AGENT">Travel Agent</option>
                    <option value="CORPORATE">Corporate Partner</option>
                    <option value="MANUAL">Manual Other</option>
                  </select>
                </div>
                <div className="flex items-center pt-6">
                  <label className="flex items-center space-x-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={sendConfirmationEmail}
                      onChange={(e) => setSendConfirmationEmail(e.target.checked)}
                      className="rounded text-emerald-800 focus:ring-emerald-600"
                    />
                    <span>Send confirmation voucher to guest email</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Special Requests (Guest Facing)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Quiet room, extra towels, ground floor..."
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Internal Staff Notes (Staff Only)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. VIP client of CEO, promised 2pm late check-out..."
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl outline-none resize-none bg-amber-50/30"
                />
              </div>

              {/* Summary Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                  <span className="font-semibold text-slate-900">{fullName}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                    {source}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>
                    <span className="text-slate-400">Stay:</span> {checkIn} to {checkOut} ({nights} night(s))
                  </div>
                  <div>
                    <span className="text-slate-400">Room:</span> {selectedRoom?.name} ({rooms} room)
                  </div>
                  <div>
                    <span className="text-slate-400">Phone:</span> {phone}
                  </div>
                  <div>
                    <span className="text-slate-400">Payment:</span> {paymentMethod} ({paymentStatus})
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm text-slate-900">
                  <span>Grand Total</span>
                  <span className="text-emerald-800 font-mono">{currency} {grandTotal.toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => prev - 1)}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              Back
            </button>
          ) : (
            <div />
          )}

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-xs"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              disabled={loading}
              onClick={handleSubmit}
              className="px-6 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold transition cursor-pointer shadow-xs disabled:opacity-50 flex items-center space-x-2"
            >
              {loading ? (
                <span>Creating Reservation...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm & Create Booking</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
