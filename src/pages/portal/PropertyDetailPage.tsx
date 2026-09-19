import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/client';
import {
  BedDouble,
  FileText,
  Settings,
  ArrowLeft,
  Plus,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  MapPin,
  X
} from 'lucide-react';

interface RoomType {
  _id: string;
  name: string;
  code: string;
  description: string;
  maxOccupancy: { adults: number; children: number };
  bedConfig: string;
  roomSizeSqm?: number;
  totalUnits: number;
  basePricePerNight: number;
  amenities: string[];
  images: string[];
  isActive: boolean;
}

interface PropertyPolicy {
  cancellationPolicy: string;
  cancellationDeadlineHours: number;
  petPolicy: { allowed: boolean; fee: number; notes?: string };
  smokingPolicy: { allowed: boolean; notes?: string };
  childPolicy?: string;
  customRules: Array<{ title: string; content: string }>;
}

interface PropertyDetails {
  _id: string;
  name: string;
  slug: string;
  description: string;
  propertyType: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  address: {
    street?: string;
    city: string;
    state?: string;
    country: string;
    postalCode?: string;
  };
  checkInTime: string;
  checkOutTime: string;
  coverImage?: string;
  gallery: string[];
  amenities: string[];
}

export const PropertyDetailPage: React.FC = () => {
  const { propertyId } = useParams<{ propertyId: string }>();

  const [property, setProperty] = useState<PropertyDetails | null>(null);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [policy, setPolicy] = useState<PropertyPolicy | null>(null);
  const [amenitiesCatalog, setAmenitiesCatalog] = useState<Array<{ category: string; items: string[] }>>([]);
  const [activeTab, setActiveTab] = useState<'rooms' | 'policies' | 'details'>('rooms');
  const [isLoading, setIsLoading] = useState(true);

  // Publish / Error feedback
  const [publishErrors, setPublishErrors] = useState<string[] | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Add Room Modal State
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [roomSubmitting, setRoomSubmitting] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [roomForm, setRoomForm] = useState({
    name: '',
    code: '',
    description: '',
    adults: 2,
    children: 1,
    bedConfig: '1 King Bed',
    roomSizeSqm: 45,
    totalUnits: 5,
    basePricePerNight: 20000,
    amenities: [] as string[],
    images: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b'],
  });

  // Policy Form State
  const [policyForm, setPolicyForm] = useState({
    cancellationPolicy: '',
    cancellationDeadlineHours: 48,
    petAllowed: false,
    petFee: 0,
    petNotes: '',
    smokingAllowed: false,
    smokingNotes: '',
    childPolicy: '',
  });

  async function loadData() {
    try {
      const [propRes, amenitiesRes] = await Promise.all([
        api.get(`/portal/properties/${propertyId}`),
        api.get('/portal/amenities'),
      ]);

      const propData = propRes.data.data;
      setProperty(propData.property);
      setRooms(propData.roomTypes || []);
      setPolicy(propData.policy);
      setAmenitiesCatalog(amenitiesRes.data.data.catalog || []);

      if (propData.policy) {
        setPolicyForm({
          cancellationPolicy: propData.policy.cancellationPolicy || '',
          cancellationDeadlineHours: propData.policy.cancellationDeadlineHours || 48,
          petAllowed: propData.policy.petPolicy?.allowed || false,
          petFee: propData.policy.petPolicy?.fee || 0,
          petNotes: propData.policy.petPolicy?.notes || '',
          smokingAllowed: propData.policy.smokingPolicy?.allowed || false,
          smokingNotes: propData.policy.smokingPolicy?.notes || '',
          childPolicy: propData.policy.childPolicy || '',
        });
      }
    } catch (err) {
      console.error('Failed to load property details:', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [propertyId]);

  const handlePublish = async () => {
    setPublishErrors(null);
    setSuccessBanner(null);
    try {
      const res = await api.post(`/portal/properties/${propertyId}/publish`);
      setProperty(res.data.data.property);
      setSuccessBanner('Property is now LIVE on the marketplace!');
      setTimeout(() => setSuccessBanner(null), 4000);
    } catch (err: any) {
      if (err.response?.data?.error?.details) {
        setPublishErrors(err.response.data.error.details);
      } else {
        setPublishErrors([err.response?.data?.error?.message || 'Failed to publish property']);
      }
    }
  };

  const handleUnpublish = async () => {
    try {
      const res = await api.post(`/portal/properties/${propertyId}/unpublish`);
      setProperty(res.data.data.property);
      setSuccessBanner('Property reverted to Draft mode.');
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to revert to draft');
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoomSubmitting(true);
    setRoomError(null);

    try {
      await api.post(`/portal/properties/${propertyId}/rooms`, {
        name: roomForm.name,
        code: roomForm.code,
        description: roomForm.description,
        maxOccupancy: { adults: Number(roomForm.adults), children: Number(roomForm.children) },
        bedConfig: roomForm.bedConfig,
        roomSizeSqm: Number(roomForm.roomSizeSqm),
        totalUnits: Number(roomForm.totalUnits),
        basePricePerNight: Number(roomForm.basePricePerNight),
        amenities: roomForm.amenities,
        images: roomForm.images,
      });

      await loadData();
      setIsRoomModalOpen(false);
      setRoomForm({
        name: '',
        code: '',
        description: '',
        adults: 2,
        children: 1,
        bedConfig: '1 King Bed',
        roomSizeSqm: 45,
        totalUnits: 5,
        basePricePerNight: 20000,
        amenities: [],
        images: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b'],
      });
    } catch (err: any) {
      setRoomError(err.response?.data?.error?.message || 'Failed to create room type');
    } finally {
      setRoomSubmitting(false);
    }
  };

  const handleSavePolicies = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.put(`/portal/properties/${propertyId}/policies`, {
        cancellationPolicy: policyForm.cancellationPolicy,
        cancellationDeadlineHours: Number(policyForm.cancellationDeadlineHours),
        petPolicy: {
          allowed: policyForm.petAllowed,
          fee: Number(policyForm.petFee),
          notes: policyForm.petNotes,
        },
        smokingPolicy: {
          allowed: policyForm.smokingAllowed,
          notes: policyForm.smokingNotes,
        },
        childPolicy: policyForm.childPolicy,
      });
      setPolicy(res.data.data.policy);
      setSuccessBanner('Policies saved successfully!');
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to save policies');
    }
  };

  const handleToggleRoomAmenity = (amenity: string) => {
    setRoomForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-6 h-6 border-2 border-stone-300 border-t-stone-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="text-center py-20">
        <h2 className="text-xl font-serif text-stone-800">Property Not Found</h2>
        <Link to="/portal" className="text-xs text-stone-500 underline mt-2 block">
          Return to Portal
        </Link>
      </div>
    );
  }

  // Publication checklist evaluation
  const hasAddress = Boolean(property.address?.city && property.address?.city.length > 1);
  const hasRooms = rooms.length > 0;
  const totalUnits = rooms.reduce((acc, r) => acc + (r.totalUnits || 0), 0);
  const hasUnits = totalUnits > 0;
  const hasPolicy = Boolean(policy?.cancellationPolicy && policy.cancellationPolicy.length > 5);
  const isReadyToPublish = hasAddress && hasRooms && hasUnits && hasPolicy;

  return (
    <div className="space-y-8 pb-12">
      {/* Back Button & Top Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          to="/portal"
          className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Properties</span>
        </Link>

        <div className="flex items-center gap-3">
          {property.status === 'PUBLISHED' ? (
            <button
              onClick={handleUnpublish}
              className="px-4 py-2 rounded-xl border border-stone-300 text-stone-700 text-xs font-medium hover:bg-stone-50 transition-colors"
            >
              Revert to Draft
            </button>
          ) : (
            <button
              onClick={handlePublish}
              className="px-5 py-2 rounded-xl bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Publish Property</span>
            </button>
          )}
        </div>
      </div>

      {/* Property Hero Card */}
      <div className="bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-8 shadow-[0_2px_12px_rgba(0,0,0,0.01)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-serif text-stone-900 font-normal">{property.name}</h1>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
                  property.status === 'PUBLISHED'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-stone-100 text-stone-700 border-stone-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    property.status === 'PUBLISHED' ? 'bg-emerald-500' : 'bg-stone-400'
                  }`}
                ></span>
                {property.status}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-stone-400 font-mono mt-2">
              <span>/{property.slug}</span>
              <span>•</span>
              <span className="flex items-center gap-1 text-stone-600">
                <MapPin className="w-3 h-3 text-stone-400" />
                {property.address.city}, {property.address.country}
              </span>
              <span>•</span>
              <span>{property.propertyType}</span>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs text-stone-500 border-t sm:border-t-0 sm:border-l border-stone-100 pt-3 sm:pt-0 sm:pl-6">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block">Check-in</span>
              <span className="text-stone-900 font-medium">{property.checkInTime}</span>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block">Check-out</span>
              <span className="text-stone-900 font-medium">{property.checkOutTime}</span>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 block">Total Units</span>
              <span className="text-stone-900 font-medium">{totalUnits} Rooms</span>
            </div>
          </div>
        </div>

        {/* Banners */}
        {successBanner && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successBanner}</span>
          </div>
        )}

        {publishErrors && (
          <div className="mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
            <div className="flex items-center gap-2 font-medium mb-1.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>Cannot publish property until requirements are fulfilled:</span>
            </div>
            <ul className="list-disc list-inside space-y-1 pl-1 text-[11px] text-rose-700">
              {publishErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Publication Readiness Checklist */}
      <div className="bg-stone-50 border border-stone-200/80 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-mono uppercase tracking-wider text-stone-500 font-semibold">
            Publication Checklist
          </span>
          <span className="text-[11px] font-mono text-stone-400">
            {isReadyToPublish ? '100% Complete — Ready to Publish' : 'Requirements Incomplete'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-white border border-stone-200/60 flex items-center gap-2.5">
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${hasAddress ? 'text-emerald-600' : 'text-stone-300'}`} />
            <span className={hasAddress ? 'text-stone-900 font-medium' : 'text-stone-400'}>Location / City</span>
          </div>

          <div className="p-3 rounded-xl bg-white border border-stone-200/60 flex items-center gap-2.5">
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${hasRooms ? 'text-emerald-600' : 'text-stone-300'}`} />
            <span className={hasRooms ? 'text-stone-900 font-medium' : 'text-stone-400'}>
              Room Catalog ({rooms.length})
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white border border-stone-200/60 flex items-center gap-2.5">
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${hasUnits ? 'text-emerald-600' : 'text-stone-300'}`} />
            <span className={hasUnits ? 'text-stone-900 font-medium' : 'text-stone-400'}>
              Units Assigned ({totalUnits})
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white border border-stone-200/60 flex items-center gap-2.5">
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${hasPolicy ? 'text-emerald-600' : 'text-stone-300'}`} />
            <span className={hasPolicy ? 'text-stone-900 font-medium' : 'text-stone-400'}>Policies Set</span>
          </div>
        </div>
      </div>

      {/* Tabs Header */}
      <div className="flex border-b border-stone-200 text-xs font-medium gap-6">
        <button
          onClick={() => setActiveTab('rooms')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'rooms'
              ? 'border-stone-900 text-stone-900'
              : 'border-transparent text-stone-400 hover:text-stone-700'
          }`}
        >
          <BedDouble className="w-4 h-4" />
          <span>Room Catalog & Rates ({rooms.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('policies')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'policies'
              ? 'border-stone-900 text-stone-900'
              : 'border-transparent text-stone-400 hover:text-stone-700'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Structured Policies</span>
        </button>

        <button
          onClick={() => setActiveTab('details')}
          className={`pb-3 border-b-2 flex items-center gap-2 transition-all ${
            activeTab === 'details'
              ? 'border-stone-900 text-stone-900'
              : 'border-transparent text-stone-400 hover:text-stone-700'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Property Amenities & Details</span>
        </button>
      </div>

      {/* Tab 1: Room Catalog (Milestone A4) */}
      {activeTab === 'rooms' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-serif font-medium text-stone-900">Sellable Room Types</h2>
              <p className="text-xs text-stone-500">Configure capacities, bed arrangements, and base night rates.</p>
            </div>
            <button
              onClick={() => setIsRoomModalOpen(true)}
              className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-medium hover:bg-stone-800 transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Room Type</span>
            </button>
          </div>

          {rooms.length === 0 ? (
            <div className="bg-white border border-stone-200/80 rounded-2xl p-12 text-center">
              <BedDouble className="w-8 h-8 text-stone-300 mx-auto mb-3" />
              <h3 className="text-sm font-medium text-stone-800">No Room Types Configured</h3>
              <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto">
                Add at least one sellable room type (e.g. Deluxe King, Executive Suite) to enable bookings and public publication.
              </p>
              <button
                onClick={() => setIsRoomModalOpen(true)}
                className="mt-4 px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-medium hover:bg-stone-800"
              >
                + Create First Room Type
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {rooms.map((room) => (
                <div
                  key={room._id}
                  className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-[0_2px_12px_rgba(0,0,0,0.01)] hover:border-stone-400 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-serif font-medium text-stone-900">{room.name}</h3>
                          <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-stone-100 text-stone-600 uppercase font-semibold">
                            {room.code}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 mt-1 line-clamp-2">{room.description}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-lg font-serif font-semibold text-stone-900">
                          {room.basePricePerNight.toLocaleString()} PKR
                        </span>
                        <span className="text-[10px] text-stone-400 block">/ night</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 py-3 border-y border-stone-100 text-xs my-4">
                      <div>
                        <span className="text-[10px] font-mono uppercase text-stone-400 block">Occupancy</span>
                        <span className="text-stone-800 font-medium">
                          {room.maxOccupancy.adults} Adults, {room.maxOccupancy.children} Child
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase text-stone-400 block">Beds</span>
                        <span className="text-stone-800 font-medium">{room.bedConfig}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-mono uppercase text-stone-400 block">Inventory</span>
                        <span className="text-stone-800 font-medium">{room.totalUnits} Units</span>
                      </div>
                    </div>

                    {room.amenities && room.amenities.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {room.amenities.map((am, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-full text-[10px] bg-stone-50 text-stone-600 border border-stone-200/60"
                          >
                            {am}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-stone-100 mt-4 flex items-center justify-between text-xs">
                    <span className="text-emerald-700 font-medium flex items-center gap-1 text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      Active in Catalog
                    </span>
                    <span className="text-[11px] font-mono text-stone-400">ID: {room._id.slice(-6)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Structured Policies (Milestone A3) */}
      {activeTab === 'policies' && (
        <form onSubmit={handleSavePolicies} className="bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-base font-serif font-medium text-stone-900">Guest Policies & Rules</h2>
            <p className="text-xs text-stone-500">
              Structured rules read by both the public hotel page and the natural-language AI concierge.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Cancellation Policy *</label>
              <textarea
                rows={3}
                required
                value={policyForm.cancellationPolicy}
                onChange={(e) => setPolicyForm({ ...policyForm, cancellationPolicy: e.target.value })}
                placeholder="e.g. Free cancellation up to 48 hours prior to arrival..."
                className="w-full p-3 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-stone-900/10 focus:border-stone-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Cancellation Deadline (Hours before Check-in)
                </label>
                <input
                  type="number"
                  min={0}
                  value={policyForm.cancellationDeadlineHours}
                  onChange={(e) =>
                    setPolicyForm({ ...policyForm, cancellationDeadlineHours: Number(e.target.value) })
                  }
                  className="w-full p-2.5 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Child & Family Policy</label>
                <input
                  type="text"
                  value={policyForm.childPolicy}
                  onChange={(e) => setPolicyForm({ ...policyForm, childPolicy: e.target.value })}
                  placeholder="e.g. Children under 6 stay complimentary"
                  className="w-full p-2.5 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Pet Policy */}
            <div className="p-4 rounded-xl border border-stone-200/80 bg-stone-50/40 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-stone-900 block">Pet Policy</span>
                  <span className="text-[11px] text-stone-400">Are domestic pets allowed at this property?</span>
                </div>
                <input
                  type="checkbox"
                  checked={policyForm.petAllowed}
                  onChange={(e) => setPolicyForm({ ...policyForm, petAllowed: e.target.checked })}
                  className="w-4 h-4 rounded border-stone-300 text-stone-900 focus:ring-stone-900"
                />
              </div>

              {policyForm.petAllowed && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-[11px] font-medium text-stone-600 mb-1">Pet Fee (PKR/night)</label>
                    <input
                      type="number"
                      min={0}
                      value={policyForm.petFee}
                      onChange={(e) => setPolicyForm({ ...policyForm, petFee: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-600 mb-1">Pet Restrictions / Notes</label>
                    <input
                      type="text"
                      value={policyForm.petNotes}
                      onChange={(e) => setPolicyForm({ ...policyForm, petNotes: e.target.value })}
                      placeholder="e.g. Max 15kg, dogs only"
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Smoking Policy */}
            <div className="p-4 rounded-xl border border-stone-200/80 bg-stone-50/40 flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-stone-900 block">Smoking Policy</span>
                <span className="text-[11px] text-stone-400">Is smoking permitted anywhere indoors?</span>
              </div>
              <input
                type="checkbox"
                checked={policyForm.smokingAllowed}
                onChange={(e) => setPolicyForm({ ...policyForm, smokingAllowed: e.target.checked })}
                className="w-4 h-4 rounded border-stone-300 text-stone-900 focus:ring-stone-900"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-stone-100 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 bg-stone-900 text-white rounded-xl text-xs font-medium hover:bg-stone-800 transition-colors shadow-sm"
            >
              Save Structured Policies
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Property Amenities & Details (Milestone A3) */}
      {activeTab === 'details' && (
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-base font-serif font-medium text-stone-900">Property Amenities Catalog</h2>
            <p className="text-xs text-stone-500">
              Select available amenities from our standard taxonomy. These are indexed for marketplace filters and AI discovery.
            </p>
          </div>

          <div className="space-y-6">
            {amenitiesCatalog.map((catGroup) => (
              <div key={catGroup.category} className="space-y-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-stone-400 font-semibold block">
                  {catGroup.category}
                </span>
                <div className="flex flex-wrap gap-2">
                  {catGroup.items.map((amenity) => {
                    const isSelected = property.amenities?.includes(amenity);
                    return (
                      <button
                        key={amenity}
                        type="button"
                        onClick={async () => {
                          const updated = isSelected
                            ? property.amenities.filter((a) => a !== amenity)
                            : [...(property.amenities || []), amenity];
                          try {
                            const res = await api.patch(`/portal/properties/${propertyId}`, {
                              amenities: updated,
                            });
                            setProperty(res.data.data.property);
                          } catch (e) {
                            console.error('Failed to toggle amenity', e);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                          isSelected
                            ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                            : 'bg-stone-50 text-stone-600 border-stone-200/80 hover:border-stone-400'
                        }`}
                      >
                        {amenity}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Room Modal (Milestone A4) */}
      {isRoomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs">
          <div className="bg-white border border-stone-200 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-stone-100 mb-6">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400">Milestone A4</span>
                <h3 className="text-xl font-serif text-stone-900 font-medium">Add Sellable Room Type</h3>
              </div>
              <button
                onClick={() => setIsRoomModalOpen(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-900 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {roomError && (
              <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{roomError}</span>
              </div>
            )}

            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-stone-700 mb-1">Room Name *</label>
                  <input
                    type="text"
                    required
                    value={roomForm.name}
                    onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
                    placeholder="e.g. Royal Executive Suite"
                    className="w-full p-2.5 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Internal Code *</label>
                  <input
                    type="text"
                    required
                    value={roomForm.code}
                    onChange={(e) => setRoomForm({ ...roomForm, code: e.target.value.toUpperCase() })}
                    placeholder="e.g. ROYAL-EXEC"
                    className="w-full p-2.5 rounded-xl border border-stone-200 text-xs font-mono uppercase text-stone-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={roomForm.description}
                  onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
                  placeholder="Describe room features, view, and layout..."
                  className="w-full p-2.5 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">Adults *</label>
                  <input
                    type="number"
                    min={1}
                    value={roomForm.adults}
                    onChange={(e) => setRoomForm({ ...roomForm, adults: Number(e.target.value) })}
                    className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">Children</label>
                  <input
                    type="number"
                    min={0}
                    value={roomForm.children}
                    onChange={(e) => setRoomForm({ ...roomForm, children: Number(e.target.value) })}
                    className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">Total Units *</label>
                  <input
                    type="number"
                    min={1}
                    value={roomForm.totalUnits}
                    onChange={(e) => setRoomForm({ ...roomForm, totalUnits: Number(e.target.value) })}
                    className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">Size (sqm)</label>
                  <input
                    type="number"
                    value={roomForm.roomSizeSqm}
                    onChange={(e) => setRoomForm({ ...roomForm, roomSizeSqm: Number(e.target.value) })}
                    className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Bed Configuration *</label>
                  <input
                    type="text"
                    required
                    value={roomForm.bedConfig}
                    onChange={(e) => setRoomForm({ ...roomForm, bedConfig: e.target.value })}
                    placeholder="e.g. 1 Super King Bed"
                    className="w-full p-2.5 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Base Price / Night (PKR) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={roomForm.basePricePerNight}
                    onChange={(e) => setRoomForm({ ...roomForm, basePricePerNight: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-stone-200 text-xs text-stone-900 focus:outline-none"
                  />
                </div>
              </div>

              {/* Room Amenities Checklist */}
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-2">Room Amenities</label>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2 rounded-xl border border-stone-100 bg-stone-50/50">
                  {[
                    'Private Balcony with City View',
                    'Luxury Bathtub',
                    'Walk-in Rain Shower',
                    'Smart TV with Streaming',
                    'Curated Mini Bar',
                    'Nespresso / Espresso Machine',
                    'In-Room Electronic Safe',
                    'Individual Climate Control',
                    'Executive Work Desk',
                    'Acoustic Soundproofing',
                    'Premium Egyptian Cotton Linens',
                  ].map((item) => {
                    const checked = roomForm.amenities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleToggleRoomAmenity(item)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all ${
                          checked
                            ? 'bg-stone-900 text-white border-stone-900'
                            : 'bg-white text-stone-600 border-stone-200'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsRoomModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-stone-600 text-xs font-medium hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={roomSubmitting}
                  className="px-5 py-2 rounded-xl bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 disabled:opacity-50"
                >
                  {roomSubmitting ? 'Saving...' : 'Add Room to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
