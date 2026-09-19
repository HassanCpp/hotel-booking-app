import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../api/client';
import {
  ArrowLeft,
  Plus,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  Coffee,
  Sparkles,
} from 'lucide-react';
import { ImageUploader } from '../../components/common/ImageUploader';

interface RoomBedding {
  primaryBed?: string;
  bedCount?: number;
  allowsRollaway?: boolean;
  rollawayFee?: number;
  allowsCrib?: boolean;
}

interface RoomBathroom {
  hasTub?: boolean;
  hasWalkInShower?: boolean;
  hasDoubleVanity?: boolean;
  bathroomCount?: number;
}

interface RoomPricing {
  basePricePerNight?: number;
  extraAdultRate?: number;
  extraChildRate?: number;
}

interface RoomType {
  _id: string;
  name: string;
  code: string;
  category?: 'STANDARD' | 'DELUXE' | 'EXECUTIVE' | 'SUITE' | 'VILLA' | 'PENTHOUSE';
  viewType?: 'CITY_VIEW' | 'SEA_VIEW' | 'GARDEN_VIEW' | 'POOL_VIEW' | 'COURTYARD_VIEW' | 'MOUNTAIN_VIEW' | 'INTERNAL';
  outdoorSpace?: 'NONE' | 'BALCONY' | 'TERRACE' | 'PATIO' | 'PRIVATE_POOL';
  description: string;
  maxOccupancy: { adults: number; children: number };
  bedConfig: string;
  bedding?: RoomBedding;
  bathroom?: RoomBathroom;
  roomSizeSqm?: number;
  roomSizeSqft?: number;
  totalUnits: number;
  basePricePerNight: number;
  pricing?: RoomPricing;
  mealPlan?: 'ROOM_ONLY' | 'BREAKFAST_INCLUDED' | 'HALF_BOARD' | 'ALL_INCLUSIVE';
  isSmokingAllowed?: boolean;
  isAccessible?: boolean;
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

const VIEW_LABELS: Record<string, string> = {
  CITY_VIEW: 'City View',
  SEA_VIEW: 'Sea View',
  GARDEN_VIEW: 'Garden View',
  POOL_VIEW: 'Pool View',
  COURTYARD_VIEW: 'Courtyard View',
  MOUNTAIN_VIEW: 'Mountain View',
  INTERNAL: 'Quiet Internal',
};

const OUTDOOR_LABELS: Record<string, string> = {
  NONE: 'No Outdoor Space',
  BALCONY: 'Private Balcony',
  TERRACE: 'Spacious Terrace',
  PATIO: 'Garden Patio',
  PRIVATE_POOL: 'Private Plunge Pool',
};

const MEAL_LABELS: Record<string, string> = {
  ROOM_ONLY: 'Room Only',
  BREAKFAST_INCLUDED: 'Breakfast Included',
  HALF_BOARD: 'Half Board (Breakfast + Dinner)',
  ALL_INCLUSIVE: 'All Inclusive',
};

export const PropertyDetailPage: React.FC = () => {
  const { propertyId } = useParams<{ propertyId: string }>();

  const [property, setProperty] = useState<PropertyDetails | null>(null);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [policy, setPolicy] = useState<PropertyPolicy | null>(null);
  const [amenitiesCatalog, setAmenitiesCatalog] = useState<Array<{ category: string; items: string[] }>>([]);
  const [activeTab, setActiveTab] = useState<'rooms' | 'policies' | 'details' | 'media'>('rooms');
  const [isLoading, setIsLoading] = useState(true);

  // Publish / Error feedback
  const [publishErrors, setPublishErrors] = useState<string[] | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Add Room Modal State
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [roomSubmitting, setRoomSubmitting] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);

  // Expanded Room Form State
  const [roomForm, setRoomForm] = useState({
    name: '',
    code: '',
    category: 'DELUXE' as RoomType['category'],
    viewType: 'CITY_VIEW' as RoomType['viewType'],
    outdoorSpace: 'BALCONY' as RoomType['outdoorSpace'],
    description: '',
    adults: 2,
    children: 1,
    bedConfig: '1 King Bed',
    primaryBed: 'King',
    bedCount: 1,
    allowsRollaway: false,
    rollawayFee: 3000,
    allowsCrib: true,
    hasTub: true,
    hasWalkInShower: true,
    hasDoubleVanity: false,
    bathroomCount: 1,
    roomSizeSqm: 48,
    roomSizeSqft: 516,
    totalUnits: 5,
    basePricePerNight: 28000,
    extraAdultRate: 5000,
    extraChildRate: 2500,
    mealPlan: 'BREAKFAST_INCLUDED' as RoomType['mealPlan'],
    isSmokingAllowed: false,
    isAccessible: false,
    amenities: [
      'Private Balcony with City View',
      'Luxury Bathtub',
      'Walk-in Rain Shower',
      'Nespresso / Espresso Machine',
    ] as string[],
    images: [] as string[],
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

  // Property Gallery saving state
  const [isSavingGallery, setIsSavingGallery] = useState(false);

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
        category: roomForm.category,
        viewType: roomForm.viewType,
        outdoorSpace: roomForm.outdoorSpace,
        description: roomForm.description,
        maxOccupancy: { adults: Number(roomForm.adults), children: Number(roomForm.children) },
        bedConfig: roomForm.bedConfig,
        bedding: {
          primaryBed: roomForm.primaryBed,
          bedCount: Number(roomForm.bedCount),
          allowsRollaway: roomForm.allowsRollaway,
          rollawayFee: Number(roomForm.rollawayFee),
          allowsCrib: roomForm.allowsCrib,
        },
        bathroom: {
          hasTub: roomForm.hasTub,
          hasWalkInShower: roomForm.hasWalkInShower,
          hasDoubleVanity: roomForm.hasDoubleVanity,
          bathroomCount: Number(roomForm.bathroomCount),
        },
        roomSizeSqm: Number(roomForm.roomSizeSqm),
        roomSizeSqft: Number(roomForm.roomSizeSqft),
        totalUnits: Number(roomForm.totalUnits),
        basePricePerNight: Number(roomForm.basePricePerNight),
        pricing: {
          basePricePerNight: Number(roomForm.basePricePerNight),
          extraAdultRate: Number(roomForm.extraAdultRate),
          extraChildRate: Number(roomForm.extraChildRate),
        },
        mealPlan: roomForm.mealPlan,
        isSmokingAllowed: roomForm.isSmokingAllowed,
        isAccessible: roomForm.isAccessible,
        amenities: roomForm.amenities,
        images: roomForm.images,
      });

      await loadData();
      setIsRoomModalOpen(false);
      setRoomForm({
        name: '',
        code: '',
        category: 'DELUXE',
        viewType: 'CITY_VIEW',
        outdoorSpace: 'BALCONY',
        description: '',
        adults: 2,
        children: 1,
        bedConfig: '1 King Bed',
        primaryBed: 'King',
        bedCount: 1,
        allowsRollaway: false,
        rollawayFee: 3000,
        allowsCrib: true,
        hasTub: true,
        hasWalkInShower: true,
        hasDoubleVanity: false,
        bathroomCount: 1,
        roomSizeSqm: 48,
        roomSizeSqft: 516,
        totalUnits: 5,
        basePricePerNight: 28000,
        extraAdultRate: 5000,
        extraChildRate: 2500,
        mealPlan: 'BREAKFAST_INCLUDED',
        isSmokingAllowed: false,
        isAccessible: false,
        amenities: [
          'Private Balcony with City View',
          'Luxury Bathtub',
          'Walk-in Rain Shower',
          'Nespresso / Espresso Machine',
        ],
        images: [],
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

  const handleSaveGallery = async (newGallery: string[]) => {
    setIsSavingGallery(true);
    try {
      const res = await api.patch(`/portal/properties/${propertyId}`, {
        gallery: newGallery,
        coverImage: newGallery[0] || '',
      });
      setProperty(res.data.data.property);
      setSuccessBanner('Property media gallery updated successfully!');
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update property media gallery');
    } finally {
      setIsSavingGallery(false);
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
        <p className="text-xs text-stone-500">Property not found or access denied.</p>
        <Link to="/portal" className="text-xs text-stone-900 font-medium underline mt-2 inline-block">
          Return to Portal
        </Link>
      </div>
    );
  }

  // Publication readiness checks
  const totalUnitsCount = rooms.reduce((acc, r) => acc + (r.totalUnits || 0), 0);
  const isAddressComplete = Boolean(property.address?.city);
  const hasRooms = rooms.length > 0;
  const hasUnits = totalUnitsCount > 0;
  const hasPolicy = Boolean(policy?.cancellationPolicy);
  const isReadyToPublish = isAddressComplete && hasRooms && hasUnits && hasPolicy;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Status Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/portal"
            className="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-700 transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Properties</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-serif text-stone-900 font-normal">{property.name}</h1>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${
                property.status === 'PUBLISHED'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200/60'
                  : 'bg-amber-50 text-amber-800 border-amber-200/60'
              }`}
            >
              {property.status}
            </span>
          </div>
          <span className="text-[11px] text-stone-400 font-mono">
            {property.address.city}, {property.address.country} · /{property.slug}
          </span>
        </div>

        {/* Publication Control Button */}
        <div>
          {property.status === 'DRAFT' ? (
            <button
              onClick={handlePublish}
              disabled={!isReadyToPublish}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                isReadyToPublish
                  ? 'bg-emerald-800 text-white hover:bg-emerald-900 shadow-xs'
                  : 'bg-stone-100 text-stone-400 cursor-not-allowed border border-stone-200'
              }`}
            >
              Publish Property
            </button>
          ) : (
            <button
              onClick={handleUnpublish}
              className="px-3.5 py-1.5 border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-50 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            >
              Revert to Draft
            </button>
          )}
        </div>
      </div>

      {/* Success Notification */}
      {successBanner && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Publication Error Details */}
      {publishErrors && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1.5 shadow-xs">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>Cannot publish property:</span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-rose-800">
            {publishErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Publication Readiness Flat Strip */}
      {property.status === 'DRAFT' && (
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400">
              Publication Readiness Checklist
            </span>
            <span
              className={`text-[10px] font-mono ${
                isReadyToPublish ? 'text-emerald-700 font-semibold' : 'text-stone-400'
              }`}
            >
              {isReadyToPublish ? 'ALL CRITERIA SATISFIED' : 'PENDING REQUIREMENTS'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isAddressComplete ? 'bg-emerald-600' : 'bg-stone-300'
                }`}
              ></span>
              <span className={isAddressComplete ? 'text-stone-900 font-medium' : 'text-stone-400'}>
                Location Coordinates
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full ${hasRooms ? 'bg-emerald-600' : 'bg-stone-300'}`}
              ></span>
              <span className={hasRooms ? 'text-stone-900 font-medium' : 'text-stone-400'}>
                Room Catalog ({rooms.length})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full ${hasUnits ? 'bg-emerald-600' : 'bg-stone-300'}`}
              ></span>
              <span className={hasUnits ? 'text-stone-900 font-medium' : 'text-stone-400'}>
                Units Configured ({totalUnitsCount})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full ${hasPolicy ? 'bg-emerald-600' : 'bg-stone-300'}`}
              ></span>
              <span className={hasPolicy ? 'text-stone-900 font-medium' : 'text-stone-400'}>
                Cancellation Policy
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tabs Header */}
      <div className="flex border-b border-stone-200 text-xs font-medium gap-6">
        <button
          onClick={() => setActiveTab('rooms')}
          className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'rooms'
              ? 'border-stone-900 text-stone-900 font-semibold'
              : 'border-transparent text-stone-400 hover:text-stone-700'
          }`}
        >
          <span>Room Catalog ({rooms.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('media')}
          className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'media'
              ? 'border-stone-900 text-stone-900 font-semibold'
              : 'border-transparent text-stone-400 hover:text-stone-700'
          }`}
        >
          <span>Property Media ({property.gallery?.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveTab('policies')}
          className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'policies'
              ? 'border-stone-900 text-stone-900 font-semibold'
              : 'border-transparent text-stone-400 hover:text-stone-700'
          }`}
        >
          <span>Structured Policies</span>
        </button>

        <button
          onClick={() => setActiveTab('details')}
          className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
            activeTab === 'details'
              ? 'border-stone-900 text-stone-900 font-semibold'
              : 'border-transparent text-stone-400 hover:text-stone-700'
          }`}
        >
          <span>Amenities Taxonomy</span>
        </button>
      </div>

      {/* Tab 1: Room Catalog */}
      {activeTab === 'rooms' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-medium text-stone-900">Sellable Room Inventory</h2>
              <p className="text-xs text-stone-500">
                Luxury classifications, space dimensions, view types, bedding, and meal plans.
              </p>
            </div>
            <button
              onClick={() => setIsRoomModalOpen(true)}
              className="px-3.5 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Room Type</span>
            </button>
          </div>

          {rooms.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
              <h3 className="text-xs font-medium text-stone-800">No Room Types Configured</h3>
              <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto">
                Add at least one sellable room type to enable bookings and publication.
              </p>
              <button
                onClick={() => setIsRoomModalOpen(true)}
                className="mt-3 px-3.5 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 cursor-pointer"
              >
                Create Room Type
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rooms.map((room) => {
                const coverPhoto = room.images && room.images.length > 0 ? room.images[0] : null;

                return (
                  <div
                    key={room._id}
                    className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-xs hover:border-stone-400 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      {/* Optional Room Photo Header */}
                      {coverPhoto && (
                        <div className="relative aspect-16/9 w-full bg-stone-100 border-b border-stone-100 overflow-hidden">
                          <img
                            src={coverPhoto}
                            alt={room.name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 left-2 flex gap-1.5">
                            {room.category && (
                              <span className="px-2 py-0.5 rounded text-[9px] font-mono tracking-wider uppercase bg-stone-900/80 text-white backdrop-blur-xs">
                                {room.category}
                              </span>
                            )}
                            {room.mealPlan && room.mealPlan !== 'ROOM_ONLY' && (
                              <span className="px-2 py-0.5 rounded text-[9px] font-medium bg-emerald-800/90 text-white">
                                {MEAL_LABELS[room.mealPlan]}
                              </span>
                            )}
                          </div>
                          {room.images.length > 1 && (
                            <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-mono bg-stone-900/70 text-white">
                              +{room.images.length - 1} photos
                            </span>
                          )}
                        </div>
                      )}

                      <div className="p-5">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-medium text-stone-900">{room.name}</h3>
                              <span className="px-1.5 py-0.5 rounded font-mono text-[10px] bg-stone-100 text-stone-600 uppercase">
                                {room.code}
                              </span>
                            </div>
                            <p className="text-xs text-stone-500 mt-0.5 line-clamp-2">{room.description}</p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-base font-serif font-normal text-stone-900">
                              {room.basePricePerNight.toLocaleString()} PKR
                            </span>
                            <span className="text-[10px] text-stone-400 block">/ night</span>
                          </div>
                        </div>

                        {/* Luxury Attribute Badges */}
                        <div className="flex flex-wrap gap-1.5 my-3">
                          {room.viewType && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-stone-50 text-stone-700 border border-stone-200">
                              <Eye className="w-3 h-3 text-stone-400" />
                              <span>{VIEW_LABELS[room.viewType] || room.viewType}</span>
                            </span>
                          )}
                          {room.outdoorSpace && room.outdoorSpace !== 'NONE' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-stone-50 text-stone-700 border border-stone-200">
                              <Sparkles className="w-3 h-3 text-stone-400" />
                              <span>{OUTDOOR_LABELS[room.outdoorSpace]}</span>
                            </span>
                          )}
                          {room.roomSizeSqm && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] bg-stone-50 text-stone-700 border border-stone-200 font-mono">
                              {room.roomSizeSqm} m² {room.roomSizeSqft ? `/ ${room.roomSizeSqft} ft²` : ''}
                            </span>
                          )}
                          {room.mealPlan && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                              <Coffee className="w-3 h-3" />
                              <span>{MEAL_LABELS[room.mealPlan]}</span>
                            </span>
                          )}
                        </div>

                        {/* Specs Grid */}
                        <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-stone-100 text-xs my-3">
                          <div>
                            <span className="text-[10px] font-mono uppercase text-stone-400 block">Occupancy</span>
                            <span className="text-stone-800 font-medium">
                              {room.maxOccupancy.adults} Adults, {room.maxOccupancy.children} Children
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-mono uppercase text-stone-400 block">Bed Setup</span>
                            <span className="text-stone-800 font-medium">{room.bedConfig}</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-mono uppercase text-stone-400 block">Inventory</span>
                            <span className="text-stone-800 font-medium">{room.totalUnits} Sellable Rooms</span>
                          </div>
                        </div>

                        {/* Bathroom & Bedding Highlights */}
                        <div className="text-[11px] text-stone-500 space-y-1">
                          {room.bathroom && (
                            <div>
                              <span className="text-stone-400 font-mono text-[10px] uppercase mr-1.5">Bath:</span>
                              <span>
                                {room.bathroom.bathroomCount} Bath{room.bathroom.bathroomCount === 1 ? '' : 's'}
                                {room.bathroom.hasTub && ' · Soaking Tub'}
                                {room.bathroom.hasWalkInShower && ' · Rain Shower'}
                                {room.bathroom.hasDoubleVanity && ' · Double Vanity'}
                              </span>
                            </div>
                          )}
                          {room.bedding && (
                            <div>
                              <span className="text-stone-400 font-mono text-[10px] uppercase mr-1.5">Extra Beds:</span>
                              <span>
                                {room.bedding.allowsRollaway
                                  ? `Rollaway available (+${room.bedding.rollawayFee?.toLocaleString()} PKR)`
                                  : 'No rollaway bed'}
                                {room.bedding.allowsCrib ? ' · Baby Crib allowed' : ''}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Amenities Chips */}
                        {room.amenities && room.amenities.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-stone-100">
                            {room.amenities.slice(0, 4).map((am, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded text-[10px] bg-stone-50 text-stone-600 border border-stone-200/70"
                              >
                                {am}
                              </span>
                            ))}
                            {room.amenities.length > 4 && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] text-stone-400">
                                +{room.amenities.length - 4} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Property Media Gallery */}
      {activeTab === 'media' && (
        <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-sm font-medium text-stone-900">Property Media Gallery</h2>
            <p className="text-xs text-stone-500">
              High-resolution imagery of property exterior, lobby, facilities, and surroundings.
            </p>
          </div>

          <ImageUploader
            label="Property Photos"
            helperText="Drag and drop photos or enter image URLs. The first image will be used as the primary cover photo."
            images={property.gallery || []}
            onChange={handleSaveGallery}
            maxImages={16}
          />
          {isSavingGallery && (
            <span className="text-xs text-stone-500 block">Saving gallery changes...</span>
          )}
        </div>
      )}

      {/* Tab 3: Policies */}
      {activeTab === 'policies' && (
        <form onSubmit={handleSavePolicies} className="bg-white border border-stone-200 rounded-xl p-6 shadow-xs space-y-6">
          <div>
            <h2 className="text-sm font-medium text-stone-900">Operating Policies</h2>
            <p className="text-xs text-stone-500">
              Mandatory terms presented to guests prior to booking confirmation.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">Cancellation Terms *</label>
              <textarea
                rows={3}
                required
                value={policyForm.cancellationPolicy}
                onChange={(e) => setPolicyForm({ ...policyForm, cancellationPolicy: e.target.value })}
                placeholder="e.g. Free cancellation up to 48 hours before check-in. Non-refundable thereafter."
                className="w-full p-2.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Cancellation Deadline (Hours)</label>
                <input
                  type="number"
                  min={0}
                  value={policyForm.cancellationDeadlineHours}
                  onChange={(e) => setPolicyForm({ ...policyForm, cancellationDeadlineHours: Number(e.target.value) })}
                  className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Children & Family Policy</label>
                <input
                  type="text"
                  value={policyForm.childPolicy}
                  onChange={(e) => setPolicyForm({ ...policyForm, childPolicy: e.target.value })}
                  placeholder="e.g. Children under 6 stay free when using existing beds."
                  className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                />
              </div>
            </div>

            {/* Pet Policy */}
            <div className="p-4 rounded-lg border border-stone-200 bg-stone-50/40 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-stone-900 block">Pet Policy</span>
                  <span className="text-[11px] text-stone-400">Are pets allowed at this property?</span>
                </div>
                <input
                  type="checkbox"
                  checked={policyForm.petAllowed}
                  onChange={(e) => setPolicyForm({ ...policyForm, petAllowed: e.target.checked })}
                  className="w-4 h-4 rounded border-stone-300 text-stone-900 focus:ring-stone-900 cursor-pointer"
                />
              </div>

              {policyForm.petAllowed && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-stone-200">
                  <div>
                    <label className="block text-[10px] font-medium text-stone-600 mb-1">Pet Fee (PKR / Night)</label>
                    <input
                      type="number"
                      min={0}
                      value={policyForm.petFee}
                      onChange={(e) => setPolicyForm({ ...policyForm, petFee: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-stone-600 mb-1">Pet Restrictions & Notes</label>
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
            <div className="p-4 rounded-lg border border-stone-200 bg-stone-50/40 flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-stone-900 block">Smoking Policy</span>
                <span className="text-[11px] text-stone-400">Is smoking permitted indoors?</span>
              </div>
              <input
                type="checkbox"
                checked={policyForm.smokingAllowed}
                onChange={(e) => setPolicyForm({ ...policyForm, smokingAllowed: e.target.checked })}
                className="w-4 h-4 rounded border-stone-300 text-stone-900 focus:ring-stone-900 cursor-pointer"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-stone-200 flex justify-end">
            <button
              type="submit"
              className="px-4 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 transition-colors cursor-pointer"
            >
              Save Policies
            </button>
          </div>
        </form>
      )}

      {/* Tab 4: Property Amenities & Details */}
      {activeTab === 'details' && (
        <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-xs space-y-6">
          <div>
            <h2 className="text-sm font-medium text-stone-900">Amenities Taxonomy</h2>
            <p className="text-xs text-stone-500">
              Standard hotel amenities indexed for discovery and filtering.
            </p>
          </div>

          <div className="space-y-5">
            {amenitiesCatalog.map((catGroup) => (
              <div key={catGroup.category} className="space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-medium block">
                  {catGroup.category}
                </span>
                <div className="flex flex-wrap gap-1.5">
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
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-stone-900 text-white border-stone-900'
                            : 'bg-white text-stone-700 border-stone-200 hover:border-stone-400'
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

      {/* Add Room Modal (Luxury Hospitality Grade) */}
      {isRoomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/30">
          <div className="bg-white border border-stone-200 rounded-xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-lg p-6">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 mb-5">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-stone-400">Inventory Setup</span>
                <h3 className="text-lg font-serif text-stone-900 font-normal">Add Room Type</h3>
              </div>
              <button
                onClick={() => setIsRoomModalOpen(false)}
                className="p-1 rounded-md text-stone-400 hover:text-stone-900 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {roomError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{roomError}</span>
              </div>
            )}

            <form onSubmit={handleCreateRoom} className="space-y-5">
              {/* Section 1: Identity & Category */}
              <div className="space-y-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-medium block">
                  1. Classification & Identity
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">Room Name *</label>
                    <input
                      type="text"
                      required
                      value={roomForm.name}
                      onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
                      placeholder="e.g. Royal Executive Suite"
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">Code *</label>
                    <input
                      type="text"
                      required
                      value={roomForm.code}
                      onChange={(e) => setRoomForm({ ...roomForm, code: e.target.value.toUpperCase() })}
                      placeholder="e.g. ROYAL-EXEC"
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs font-mono uppercase text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">Tier / Category</label>
                    <select
                      value={roomForm.category}
                      onChange={(e) => setRoomForm({ ...roomForm, category: e.target.value as any })}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    >
                      <option value="STANDARD">Standard Room</option>
                      <option value="DELUXE">Deluxe Room</option>
                      <option value="EXECUTIVE">Executive Room</option>
                      <option value="SUITE">Suite</option>
                      <option value="VILLA">Private Villa</option>
                      <option value="PENTHOUSE">Penthouse</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">View / Outlook</label>
                    <select
                      value={roomForm.viewType}
                      onChange={(e) => setRoomForm({ ...roomForm, viewType: e.target.value as any })}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    >
                      <option value="CITY_VIEW">City Skyline View</option>
                      <option value="SEA_VIEW">Sea / Ocean View</option>
                      <option value="GARDEN_VIEW">Garden View</option>
                      <option value="POOL_VIEW">Pool View</option>
                      <option value="COURTYARD_VIEW">Courtyard View</option>
                      <option value="MOUNTAIN_VIEW">Mountain View</option>
                      <option value="INTERNAL">Quiet Internal View</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">Outdoor Space</label>
                    <select
                      value={roomForm.outdoorSpace}
                      onChange={(e) => setRoomForm({ ...roomForm, outdoorSpace: e.target.value as any })}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    >
                      <option value="NONE">None</option>
                      <option value="BALCONY">Private Balcony</option>
                      <option value="TERRACE">Spacious Terrace</option>
                      <option value="PATIO">Garden Patio</option>
                      <option value="PRIVATE_POOL">Private Plunge Pool</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">Editorial Description</label>
                  <textarea
                    rows={2}
                    value={roomForm.description}
                    onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
                    placeholder="Describe sensory details, natural light, view, and unique furnishings..."
                    className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white resize-none"
                  />
                </div>
              </div>

              {/* Section 2: Space, Capacity & Bedding */}
              <div className="space-y-3 pt-3 border-t border-stone-200">
                <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-medium block">
                  2. Space, Bedding & Capacity
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium text-stone-700 mb-1">Size (m²)</label>
                    <input
                      type="number"
                      min={10}
                      value={roomForm.roomSizeSqm}
                      onChange={(e) => {
                        const sqm = Number(e.target.value);
                        setRoomForm({
                          ...roomForm,
                          roomSizeSqm: sqm,
                          roomSizeSqft: Math.round(sqm * 10.764),
                        });
                      }}
                      className="w-full p-1.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-stone-700 mb-1">Size (ft²)</label>
                    <input
                      type="number"
                      min={100}
                      value={roomForm.roomSizeSqft}
                      onChange={(e) => setRoomForm({ ...roomForm, roomSizeSqft: Number(e.target.value) })}
                      className="w-full p-1.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-stone-700 mb-1">Max Adults *</label>
                    <input
                      type="number"
                      min={1}
                      value={roomForm.adults}
                      onChange={(e) => setRoomForm({ ...roomForm, adults: Number(e.target.value) })}
                      className="w-full p-1.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-stone-700 mb-1">Max Children</label>
                    <input
                      type="number"
                      min={0}
                      value={roomForm.children}
                      onChange={(e) => setRoomForm({ ...roomForm, children: Number(e.target.value) })}
                      className="w-full p-1.5 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">Primary Bed Type *</label>
                    <select
                      value={roomForm.primaryBed}
                      onChange={(e) => {
                        const bed = e.target.value;
                        setRoomForm({
                          ...roomForm,
                          primaryBed: bed,
                          bedConfig: `${roomForm.bedCount} ${bed} Bed${roomForm.bedCount > 1 ? 's' : ''}`,
                        });
                      }}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    >
                      <option value="Super King">Super King Bed</option>
                      <option value="King">King Bed</option>
                      <option value="Queen">Queen Bed</option>
                      <option value="Double">Double Bed</option>
                      <option value="Twin">Twin Beds</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">Bed Configuration</label>
                    <input
                      type="text"
                      required
                      value={roomForm.bedConfig}
                      onChange={(e) => setRoomForm({ ...roomForm, bedConfig: e.target.value })}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">Total Sellable Units *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={roomForm.totalUnits}
                      onChange={(e) => setRoomForm({ ...roomForm, totalUnits: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    />
                  </div>
                </div>

                {/* Extra Bed Policies */}
                <div className="p-3 rounded-lg border border-stone-200 bg-stone-50/40 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.allowsCrib}
                      onChange={(e) => setRoomForm({ ...roomForm, allowsCrib: e.target.checked })}
                      className="w-4 h-4 rounded border-stone-300 text-stone-900"
                    />
                    <span>Baby Crib Allowed</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.allowsRollaway}
                      onChange={(e) => setRoomForm({ ...roomForm, allowsRollaway: e.target.checked })}
                      className="w-4 h-4 rounded border-stone-300 text-stone-900"
                    />
                    <span>Rollaway Bed Allowed</span>
                  </label>

                  {roomForm.allowsRollaway && (
                    <div>
                      <label className="block text-[10px] font-medium text-stone-600 mb-0.5">Rollaway Fee (PKR)</label>
                      <input
                        type="number"
                        min={0}
                        value={roomForm.rollawayFee}
                        onChange={(e) => setRoomForm({ ...roomForm, rollawayFee: Number(e.target.value) })}
                        className="w-full p-1 rounded border border-stone-200 text-xs bg-white"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Section 3: Luxury Bathroom & Accessibility */}
              <div className="space-y-3 pt-3 border-t border-stone-200">
                <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-medium block">
                  3. Luxury Bathroom & Room Specifications
                </span>
                <div className="p-3 rounded-lg border border-stone-200 bg-stone-50/40 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.hasTub}
                      onChange={(e) => setRoomForm({ ...roomForm, hasTub: e.target.checked })}
                      className="w-4 h-4 rounded border-stone-300 text-stone-900"
                    />
                    <span>Deep Soaking Tub</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.hasWalkInShower}
                      onChange={(e) => setRoomForm({ ...roomForm, hasWalkInShower: e.target.checked })}
                      className="w-4 h-4 rounded border-stone-300 text-stone-900"
                    />
                    <span>Walk-in Rain Shower</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.hasDoubleVanity}
                      onChange={(e) => setRoomForm({ ...roomForm, hasDoubleVanity: e.target.checked })}
                      className="w-4 h-4 rounded border-stone-300 text-stone-900"
                    />
                    <span>Double Vanity</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.isAccessible}
                      onChange={(e) => setRoomForm({ ...roomForm, isAccessible: e.target.checked })}
                      className="w-4 h-4 rounded border-stone-300 text-stone-900"
                    />
                    <span>Wheelchair (ADA)</span>
                  </label>
                </div>
              </div>

              {/* Section 4: Pricing & Meal Plan */}
              <div className="space-y-3 pt-3 border-t border-stone-200">
                <span className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-medium block">
                  4. Pricing & Meal Inclusions
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">Base Price / Night (PKR) *</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={roomForm.basePricePerNight}
                      onChange={(e) => setRoomForm({ ...roomForm, basePricePerNight: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none focus:border-stone-900 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">Extra Adult Fee (PKR)</label>
                    <input
                      type="number"
                      min={0}
                      value={roomForm.extraAdultRate}
                      onChange={(e) => setRoomForm({ ...roomForm, extraAdultRate: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-stone-700 mb-1">Meal Plan Inclusions</label>
                    <select
                      value={roomForm.mealPlan}
                      onChange={(e) => setRoomForm({ ...roomForm, mealPlan: e.target.value as any })}
                      className="w-full p-2 rounded-lg border border-stone-200 text-xs text-stone-900 focus:outline-none bg-white"
                    >
                      <option value="ROOM_ONLY">Room Only (European Plan)</option>
                      <option value="BREAKFAST_INCLUDED">Breakfast Included (Continental)</option>
                      <option value="HALF_BOARD">Half Board (Breakfast + Dinner)</option>
                      <option value="ALL_INCLUSIVE">All Inclusive</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 5: Photos & Media Gallery */}
              <div className="pt-3 border-t border-stone-200">
                <ImageUploader
                  label="Room Photos"
                  helperText="Upload photos or add image URLs. The first image will be the primary card photo."
                  images={roomForm.images}
                  onChange={(urls) => setRoomForm({ ...roomForm, images: urls })}
                  maxImages={6}
                />
              </div>

              {/* Section 6: Room Amenities Checklist */}
              <div className="pt-3 border-t border-stone-200">
                <label className="block text-[11px] font-medium text-stone-700 mb-1.5">Selected Amenities</label>
                <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto p-2 rounded-lg border border-stone-200 bg-stone-50/50">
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
                    'Pillow Menu',
                    'Signature Bathrobes & Slippers',
                  ].map((item) => {
                    const checked = roomForm.amenities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleToggleRoomAmenity(item)}
                        className={`px-2 py-0.5 rounded text-[10px] font-medium border transition-colors cursor-pointer ${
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

              {/* Modal Buttons */}
              <div className="pt-3 border-t border-stone-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRoomModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-stone-200 text-stone-600 text-xs font-medium hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={roomSubmitting}
                  className="px-4 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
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
