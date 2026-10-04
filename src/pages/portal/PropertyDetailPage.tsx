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
  Star,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Image as ImageIcon,
  Save,
  Check,
  MapPin,
} from 'lucide-react';
import { ImageUploader, formatImageUrl } from '../../components/common/ImageUploader';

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
  const [activeTab, setActiveTab] = useState<'rooms' | 'policies' | 'details' | 'media' | 'location'>('rooms');
  const [isLoading, setIsLoading] = useState(true);

  // Publish / Error feedback
  const [publishErrors, setPublishErrors] = useState<string[] | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // Address and Google Maps Location State
  const [addressForm, setAddressForm] = useState({
    street: '',
    city: '',
    state: '',
    country: '',
    postalCode: '',
    lat: 31.5204,
    lng: 74.3587,
  });
  const [isSavingAddress, setIsSavingAddress] = useState(false);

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

  // Property Media Gallery State
  const [mediaGallery, setMediaGallery] = useState<string[]>([]);
  const [isSavingGallery, setIsSavingGallery] = useState(false);

  // Room Inspection Lightbox State
  const [selectedRoomForInspection, setSelectedRoomForInspection] = useState<RoomType | null>(null);
  const [inspectionImageIndex, setInspectionImageIndex] = useState(0);

  // Room Edit Modal State
  const [selectedRoomForEdit, setSelectedRoomForEdit] = useState<RoomType | null>(null);
  const [editRoomSubmitting, setEditRoomSubmitting] = useState(false);
  const [editRoomError, setEditRoomError] = useState<string | null>(null);
  const [editRoomForm, setEditRoomForm] = useState({
    name: '',
    code: '',
    category: 'STANDARD' as RoomType['category'],
    viewType: 'CITY_VIEW' as RoomType['viewType'],
    outdoorSpace: 'NONE' as RoomType['outdoorSpace'],
    description: '',
    adults: 2,
    children: 0,
    bedConfig: '1 King Bed',
    primaryBed: 'King',
    bedCount: 1,
    allowsRollaway: false,
    rollawayFee: 0,
    allowsCrib: true,
    hasTub: false,
    hasWalkInShower: true,
    hasDoubleVanity: false,
    bathroomCount: 1,
    roomSizeSqm: 40,
    roomSizeSqft: 430,
    totalUnits: 5,
    basePricePerNight: 25000,
    extraAdultRate: 0,
    extraChildRate: 0,
    mealPlan: 'ROOM_ONLY' as RoomType['mealPlan'],
    isSmokingAllowed: false,
    isAccessible: false,
    amenities: [] as string[],
    images: [] as string[],
  });

  // Custom Amenities State
  const [customAmenityInput, setCustomAmenityInput] = useState('');
  const [customAmenityError, setCustomAmenityError] = useState<string | null>(null);

  async function loadData() {
    try {
      const [propRes, amenitiesRes] = await Promise.all([
        api.get(`/portal/properties/${propertyId}`),
        api.get('/portal/amenities'),
      ]);

      const propData = propRes.data.data;
      setProperty(propData.property);
      setMediaGallery(propData.property.gallery || []);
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

      if (propData.property?.address) {
        setAddressForm({
          street: propData.property.address.street || '',
          city: propData.property.address.city || '',
          state: propData.property.address.state || '',
          country: propData.property.address.country || '',
          postalCode: propData.property.address.postalCode || '',
          lat: propData.property.address.coordinates?.lat || 31.5204,
          lng: propData.property.address.coordinates?.lng || 74.3587,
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

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAddress(true);
    try {
      const formattedAddress = `${addressForm.street ? addressForm.street + ', ' : ''}${addressForm.city}, ${addressForm.country}`;
      const res = await api.patch(`/portal/properties/${propertyId}`, {
        address: {
          street: addressForm.street,
          city: addressForm.city,
          state: addressForm.state,
          country: addressForm.country,
          postalCode: addressForm.postalCode,
          formattedAddress,
          coordinates: {
            lat: Number(addressForm.lat) || 31.5204,
            lng: Number(addressForm.lng) || 74.3587,
          },
        },
      });
      setProperty(res.data.data.property);
      setSuccessBanner('Location & Google Maps coordinates saved successfully!');
      setTimeout(() => setSuccessBanner(null), 3500);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update property location');
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleSaveGallery = async (galleryToSave?: string[]) => {
    const list = galleryToSave !== undefined ? galleryToSave : mediaGallery;
    setIsSavingGallery(true);
    try {
      const res = await api.patch(`/portal/properties/${propertyId}`, {
        gallery: list,
        coverImage: list[0] || '',
      });
      setProperty(res.data.data.property);
      setMediaGallery(res.data.data.property.gallery || []);
      setSuccessBanner('Property media gallery updated successfully!');
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update property media gallery');
    } finally {
      setIsSavingGallery(false);
    }
  };

  const openEditRoomModal = (room: RoomType) => {
    setSelectedRoomForEdit(room);
    setEditRoomForm({
      name: room.name,
      code: room.code,
      category: room.category || 'STANDARD',
      viewType: room.viewType || 'CITY_VIEW',
      outdoorSpace: room.outdoorSpace || 'NONE',
      description: room.description || '',
      adults: room.maxOccupancy?.adults || 2,
      children: room.maxOccupancy?.children || 0,
      bedConfig: room.bedConfig || '1 King Bed',
      primaryBed: room.bedding?.primaryBed || 'King',
      bedCount: room.bedding?.bedCount || 1,
      allowsRollaway: room.bedding?.allowsRollaway || false,
      rollawayFee: room.bedding?.rollawayFee || 0,
      allowsCrib: room.bedding?.allowsCrib ?? true,
      hasTub: room.bathroom?.hasTub || false,
      hasWalkInShower: room.bathroom?.hasWalkInShower ?? true,
      hasDoubleVanity: room.bathroom?.hasDoubleVanity || false,
      bathroomCount: room.bathroom?.bathroomCount || 1,
      roomSizeSqm: room.roomSizeSqm || 40,
      roomSizeSqft: room.roomSizeSqft || 430,
      totalUnits: room.totalUnits || 5,
      basePricePerNight: room.basePricePerNight || 25000,
      extraAdultRate: room.pricing?.extraAdultRate || 0,
      extraChildRate: room.pricing?.extraChildRate || 0,
      mealPlan: room.mealPlan || 'ROOM_ONLY',
      isSmokingAllowed: room.isSmokingAllowed || false,
      isAccessible: room.isAccessible || false,
      amenities: room.amenities || [],
      images: room.images || [],
    });
    setEditRoomError(null);
  };

  const handleToggleEditRoomAmenity = (amenity: string) => {
    setEditRoomForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const handleUpdateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoomForEdit) return;
    setEditRoomSubmitting(true);
    setEditRoomError(null);

    try {
      await api.patch(`/portal/rooms/${selectedRoomForEdit._id}`, {
        name: editRoomForm.name,
        code: editRoomForm.code,
        category: editRoomForm.category,
        viewType: editRoomForm.viewType,
        outdoorSpace: editRoomForm.outdoorSpace,
        description: editRoomForm.description,
        maxOccupancy: { adults: Number(editRoomForm.adults), children: Number(editRoomForm.children) },
        bedConfig: editRoomForm.bedConfig,
        bedding: {
          primaryBed: editRoomForm.primaryBed,
          bedCount: Number(editRoomForm.bedCount),
          allowsRollaway: editRoomForm.allowsRollaway,
          rollawayFee: Number(editRoomForm.rollawayFee),
          allowsCrib: editRoomForm.allowsCrib,
        },
        bathroom: {
          hasTub: editRoomForm.hasTub,
          hasWalkInShower: editRoomForm.hasWalkInShower,
          hasDoubleVanity: editRoomForm.hasDoubleVanity,
          bathroomCount: Number(editRoomForm.bathroomCount),
        },
        roomSizeSqm: Number(editRoomForm.roomSizeSqm),
        roomSizeSqft: Number(editRoomForm.roomSizeSqft),
        totalUnits: Number(editRoomForm.totalUnits),
        basePricePerNight: Number(editRoomForm.basePricePerNight),
        pricing: {
          basePricePerNight: Number(editRoomForm.basePricePerNight),
          extraAdultRate: Number(editRoomForm.extraAdultRate),
          extraChildRate: Number(editRoomForm.extraChildRate),
        },
        mealPlan: editRoomForm.mealPlan,
        isSmokingAllowed: editRoomForm.isSmokingAllowed,
        isAccessible: editRoomForm.isAccessible,
        amenities: editRoomForm.amenities,
        images: editRoomForm.images,
      });

      await loadData();
      setSelectedRoomForEdit(null);
      if (selectedRoomForInspection && selectedRoomForInspection._id === selectedRoomForEdit._id) {
        setSelectedRoomForInspection(null);
      }
      setSuccessBanner('Room details and photos updated successfully!');
      setTimeout(() => setSuccessBanner(null), 3500);
    } catch (err: any) {
      setEditRoomError(err.response?.data?.error?.message || 'Failed to update room type');
    } finally {
      setEditRoomSubmitting(false);
    }
  };

  const handleAddCustomAmenity = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customAmenityInput.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) {
      setCustomAmenityError('Amenity name must be at least 2 characters.');
      return;
    }
    const currentAmenities = property?.amenities || [];
    if (currentAmenities.some((a) => a.toLowerCase() === trimmed.toLowerCase())) {
      setCustomAmenityError('This amenity is already enabled for this property.');
      return;
    }

    try {
      const updated = [...currentAmenities, trimmed];
      const res = await api.patch(`/portal/properties/${propertyId}`, {
        amenities: updated,
      });
      setProperty(res.data.data.property);
      setCustomAmenityInput('');
      setCustomAmenityError(null);
      setSuccessBanner(`Added bespoke amenity "${trimmed}"!`);
      setTimeout(() => setSuccessBanner(null), 3000);
    } catch (err: any) {
      setCustomAmenityError(err.response?.data?.error?.message || 'Failed to add custom amenity');
    }
  };

  const handleRemoveAmenity = async (amenityToRemove: string) => {
    const updated = (property?.amenities || []).filter((a) => a !== amenityToRemove);
    try {
      const res = await api.patch(`/portal/properties/${propertyId}`, {
        amenities: updated,
      });
      setProperty(res.data.data.property);
    } catch (err: any) {
      console.error('Failed to remove amenity', err);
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
        <div className="w-6 h-6 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="text-center py-20">
        <p className="text-xs text-slate-500">Property not found or access denied.</p>
        <Link to="/portal" className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold underline mt-2 inline-block">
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
            className="inline-flex items-center gap-1.5 text-xs text-emerald-600 hover:text-emerald-800 font-medium transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Properties</span>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-serif text-slate-900 font-normal">{property.name}</h1>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold border ${
                property.status === 'PUBLISHED'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200/60'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
              }`}
            >
              {property.status}
            </span>
          </div>
          <span className="text-[11px] text-emerald-700/80 font-mono font-medium">
            {property.address.city}, {property.address.country} · /{property.slug}
          </span>
        </div>

        {/* Publication Control Button */}
        <div>
          {property.status === 'DRAFT' ? (
            <button
              onClick={handlePublish}
              disabled={!isReadyToPublish}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                isReadyToPublish
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm shadow-emerald-600/25 active:scale-95'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
              }`}
            >
              Publish Property
            </button>
          ) : (
            <button
              onClick={handleUnpublish}
              className="px-3.5 py-1.5 border border-emerald-200 text-emerald-700 hover:bg-emerald-50 rounded-xl text-xs font-semibold transition-all cursor-pointer"
            >
              Revert to Draft
            </button>
          )}
        </div>
      </div>

      {/* Success Notification */}
      {successBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Publication Error Details */}
      {publishErrors && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1.5 shadow-xs">
          <div className="flex items-center gap-2 font-semibold">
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
        <div className="bg-white border border-emerald-100/90 rounded-2xl p-4.5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold">
              Publication Readiness Checklist
            </span>
            <span
              className={`text-[10px] font-mono ${
                isReadyToPublish ? 'text-emerald-700 font-bold' : 'text-slate-400 font-semibold'
              }`}
            >
              {isReadyToPublish ? 'ALL CRITERIA SATISFIED' : 'PENDING REQUIREMENTS'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isAddressComplete ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              ></span>
              <span className={isAddressComplete ? 'text-slate-800 font-semibold' : 'text-slate-400'}>
                Location Coordinates
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full ${hasRooms ? 'bg-emerald-600' : 'bg-slate-300'}`}
              ></span>
              <span className={hasRooms ? 'text-slate-800 font-semibold' : 'text-slate-400'}>
                Room Catalog ({rooms.length})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full ${hasUnits ? 'bg-emerald-600' : 'bg-slate-300'}`}
              ></span>
              <span className={hasUnits ? 'text-slate-800 font-semibold' : 'text-slate-400'}>
                Units Configured ({totalUnitsCount})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-1.5 h-1.5 rounded-full ${hasPolicy ? 'bg-emerald-600' : 'bg-slate-300'}`}
              ></span>
              <span className={hasPolicy ? 'text-slate-800 font-semibold' : 'text-slate-400'}>
                Cancellation Policy
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tabs Header */}
      <div className="flex border-b border-emerald-100 text-xs font-medium gap-2 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('rooms')}
          className={`px-4 py-2.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'rooms'
              ? 'border-emerald-600 text-emerald-700 font-bold bg-emerald-50/60 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-emerald-700 hover:bg-emerald-50/30 rounded-t-xl'
          }`}
        >
          <span>Room Catalog ({rooms.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('media')}
          className={`px-4 py-2.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'media'
              ? 'border-emerald-600 text-emerald-700 font-bold bg-emerald-50/60 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-emerald-700 hover:bg-emerald-50/30 rounded-t-xl'
          }`}
        >
          <span>Property Media ({property.gallery?.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveTab('policies')}
          className={`px-4 py-2.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'policies'
              ? 'border-emerald-600 text-emerald-700 font-bold bg-emerald-50/60 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-emerald-700 hover:bg-emerald-50/30 rounded-t-xl'
          }`}
        >
          <span>Structured Policies</span>
        </button>

        <button
          onClick={() => setActiveTab('details')}
          className={`px-4 py-2.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'details'
              ? 'border-emerald-600 text-emerald-700 font-bold bg-emerald-50/60 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-emerald-700 hover:bg-emerald-50/30 rounded-t-xl'
          }`}
        >
          <span>Amenities Taxonomy</span>
        </button>

        <button
          onClick={() => setActiveTab('location')}
          className={`px-4 py-2.5 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'location'
              ? 'border-emerald-600 text-emerald-700 font-bold bg-emerald-50/60 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-emerald-700 hover:bg-emerald-50/30 rounded-t-xl'
          }`}
        >
          <MapPin className="w-3.5 h-3.5 text-emerald-700" />
          <span>Location & Google Maps</span>
        </button>
      </div>

      {/* Tab 1: Room Catalog */}
      {activeTab === 'rooms' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Sellable Room Inventory</h2>
              <p className="text-xs text-slate-500">
                Luxury classifications, space dimensions, view types, bedding, and meal plans.
              </p>
            </div>
            <button
              onClick={() => setIsRoomModalOpen(true)}
              className="px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm shadow-emerald-500/25 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add Room Type</span>
            </button>
          </div>

          {rooms.length === 0 ? (
            <div className="bg-white border border-emerald-100/90 rounded-2xl p-10 text-center shadow-xs">
              <h3 className="text-xs font-semibold text-slate-800">No Room Types Configured</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Add at least one sellable room type to enable bookings and publication.
              </p>
              <button
                onClick={() => setIsRoomModalOpen(true)}
                className="mt-3 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 cursor-pointer shadow-sm shadow-emerald-500/25 transition-all"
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
                    className="bg-white border border-emerald-100/90 rounded-2xl overflow-hidden shadow-xs hover:border-emerald-300 transition-all flex flex-col justify-between"
                  >
                    <div>
                      {/* Interactive Room Photo Header */}
                      <div
                        onClick={() => {
                          setSelectedRoomForInspection(room);
                          setInspectionImageIndex(0);
                        }}
                        className="relative aspect-16/9 w-full bg-emerald-50/30 border-b border-emerald-100 overflow-hidden cursor-pointer group"
                      >
                        {coverPhoto ? (
                          <>
                            <img
                              src={formatImageUrl(coverPhoto)}
                              alt={room.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-semibold backdrop-blur-2xs">
                              <Eye className="w-4 h-4" />
                              <span>View Gallery ({room.images?.length || 0})</span>
                            </div>
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-emerald-400 bg-emerald-50/20 group-hover:bg-emerald-50/40 transition-colors">
                            <ImageIcon className="w-6 h-6 mb-1 text-emerald-300" />
                            <span className="text-[11px] font-medium">Click to view details & add photos</span>
                          </div>
                        )}

                        <div className="absolute top-2 left-2 flex gap-1.5 pointer-events-none">
                          {room.category && (
                            <span className="px-2 py-0.5 rounded-md text-[9px] font-mono tracking-wider uppercase bg-emerald-900/80 text-white backdrop-blur-xs font-semibold">
                              {room.category}
                            </span>
                          )}
                          {room.mealPlan && room.mealPlan !== 'ROOM_ONLY' && (
                            <span className="px-2 py-0.5 rounded-md text-[9px] font-semibold bg-emerald-700/90 text-white">
                              {MEAL_LABELS[room.mealPlan]}
                            </span>
                          )}
                        </div>
                        {room.images && room.images.length > 1 && (
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[9px] font-mono bg-slate-900/80 text-white backdrop-blur-xs flex items-center gap-1 font-semibold">
                            <ImageIcon className="w-3 h-3 text-emerald-300" />
                            +{room.images.length - 1} photos
                          </span>
                        )}
                      </div>

                      <div className="p-5">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-semibold text-slate-900">{room.name}</h3>
                              <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-emerald-50 text-emerald-700 uppercase font-semibold border border-emerald-200/60">
                                {room.code}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2">{room.description}</p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-base font-serif font-normal text-emerald-950">
                              {room.basePricePerNight.toLocaleString()} PKR
                            </span>
                            <span className="text-[10px] text-slate-400 block font-medium">/ night</span>
                          </div>
                        </div>

                        {/* Luxury Attribute Badges */}
                        <div className="flex flex-wrap gap-1.5 my-3">
                          {room.viewType && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] bg-emerald-50/50 text-emerald-800 border border-emerald-200/60 font-medium">
                              <Eye className="w-3 h-3 text-emerald-500" />
                              <span>{VIEW_LABELS[room.viewType] || room.viewType}</span>
                            </span>
                          )}
                          {room.outdoorSpace && room.outdoorSpace !== 'NONE' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] bg-emerald-50/50 text-emerald-800 border border-emerald-200/60 font-medium">
                              <Sparkles className="w-3 h-3 text-emerald-500" />
                              <span>{OUTDOOR_LABELS[room.outdoorSpace]}</span>
                            </span>
                          )}
                          {room.roomSizeSqm && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] bg-emerald-50/50 text-emerald-800 border border-emerald-200/60 font-mono font-medium">
                              {room.roomSizeSqm} m² {room.roomSizeSqft ? `/ ${room.roomSizeSqft} ft²` : ''}
                            </span>
                          )}
                          {room.mealPlan && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                              <Coffee className="w-3 h-3" />
                              <span>{MEAL_LABELS[room.mealPlan]}</span>
                            </span>
                          )}
                        </div>

                        {/* Specs Grid */}
                        <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-emerald-50 text-xs my-3">
                          <div>
                            <span className="text-[10px] font-mono uppercase text-emerald-700 font-bold block">Occupancy</span>
                            <span className="text-slate-800 font-medium">
                              {room.maxOccupancy.adults} Adults, {room.maxOccupancy.children} Children
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-mono uppercase text-emerald-700 font-bold block">Bed Setup</span>
                            <span className="text-slate-800 font-medium">{room.bedConfig}</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-mono uppercase text-emerald-700 font-bold block">Inventory</span>
                            <span className="text-slate-800 font-medium">{room.totalUnits} Sellable Rooms</span>
                          </div>
                        </div>

                        {/* Bathroom & Bedding Highlights */}
                        <div className="text-[11px] text-slate-500 space-y-1">
                          {room.bathroom && (
                            <div>
                              <span className="text-emerald-700 font-mono text-[10px] uppercase font-bold mr-1.5">Bath:</span>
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
                              <span className="text-emerald-700 font-mono text-[10px] uppercase font-bold mr-1.5">Extra Beds:</span>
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
                          <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-emerald-50">
                            {room.amenities.slice(0, 4).map((am, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded text-[10px] bg-emerald-50/40 text-emerald-800 border border-emerald-100 font-medium"
                              >
                                {am}
                              </span>
                            ))}
                            {room.amenities.length > 4 && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] text-emerald-500 font-medium">
                                +{room.amenities.length - 4} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Room Action Bar */}
                    <div className="flex items-center justify-between px-5 py-3 bg-emerald-50/30 border-t border-emerald-100">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRoomForInspection(room);
                          setInspectionImageIndex(0);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        <span>View Gallery & Specs ({room.images?.length || 0})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditRoomModal(room)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-emerald-200 hover:border-emerald-300 text-emerald-700 hover:bg-emerald-50 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Edit Room</span>
                      </button>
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
        <div className="bg-white border border-emerald-100/90 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-emerald-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Property Media Gallery</h2>
              <p className="text-xs text-slate-500">
                High-resolution imagery of property exterior, lobby, facilities, and surroundings.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {isSavingGallery && (
                <span className="text-xs text-emerald-600 flex items-center gap-1.5 font-medium">
                  <div className="w-3 h-3 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
                  <span>Saving changes...</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => handleSaveGallery()}
                disabled={isSavingGallery}
                className="px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 shadow-sm shadow-emerald-500/25 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Media Changes</span>
              </button>
            </div>
          </div>

          {/* Active Cover Preview Banner */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                Primary Cover Preview
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                {mediaGallery.length} / 16 photos stored
              </span>
            </div>
            {mediaGallery.length > 0 ? (
              <div className="relative aspect-21/9 sm:aspect-3/1 w-full rounded-2xl overflow-hidden border border-emerald-200 bg-slate-950 shadow-sm">
                <img
                  src={formatImageUrl(mediaGallery[0])}
                  alt={property.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/85 via-slate-950/30 to-transparent flex flex-col justify-end p-5 text-white">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[9px] font-mono tracking-wider uppercase bg-emerald-900/80 text-white backdrop-blur-xs w-max mb-1.5 border border-emerald-400/30 font-semibold">
                    <Star className="w-3 h-3 text-amber-300 fill-amber-300" />
                    Primary Cover Photo
                  </span>
                  <h3 className="text-base sm:text-lg font-serif font-normal">{property.name}</h3>
                  <p className="text-[11px] text-emerald-100">
                    This photo represents your property across marketplace search cards and booking listings.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-8 border border-dashed border-emerald-200 rounded-2xl bg-emerald-50/20 text-center space-y-1.5">
                <ImageIcon className="w-7 h-7 text-emerald-300 mx-auto" />
                <p className="text-xs text-slate-800 font-semibold">No Cover Photo Uploaded</p>
                <p className="text-[11px] text-slate-400">
                  Upload photos below. The first photo will automatically serve as your property cover.
                </p>
              </div>
            )}
          </div>

          {/* Interactive Image Uploader */}
          <div className="pt-2 border-t border-emerald-100">
            <ImageUploader
              label="Property Media Photos"
              helperText="Upload photos or enter direct URLs. Hover over any photo to set it as Primary Cover or remove it."
              images={mediaGallery}
              onChange={(newUrls) => {
                setMediaGallery(newUrls);
                handleSaveGallery(newUrls);
              }}
              maxImages={16}
              allowCoverSelection={true}
            />
          </div>
        </div>
      )}

      {/* Tab 3: Policies */}
      {activeTab === 'policies' && (
        <form onSubmit={handleSavePolicies} className="bg-white border border-emerald-100/90 rounded-2xl p-6 shadow-xs space-y-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Operating Policies</h2>
            <p className="text-xs text-slate-500">
              Mandatory terms presented to guests prior to booking confirmation.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cancellation Terms *</label>
              <textarea
                rows={3}
                required
                value={policyForm.cancellationPolicy}
                onChange={(e) => setPolicyForm({ ...policyForm, cancellationPolicy: e.target.value })}
                placeholder="e.g. Free cancellation up to 48 hours before check-in. Non-refundable thereafter."
                className="w-full p-3 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cancellation Deadline (Hours)</label>
                <input
                  type="number"
                  min={0}
                  value={policyForm.cancellationDeadlineHours}
                  onChange={(e) => setPolicyForm({ ...policyForm, cancellationDeadlineHours: Number(e.target.value) })}
                  className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Children & Family Policy</label>
                <input
                  type="text"
                  value={policyForm.childPolicy}
                  onChange={(e) => setPolicyForm({ ...policyForm, childPolicy: e.target.value })}
                  placeholder="e.g. Children under 6 stay free when using existing beds."
                  className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                />
              </div>
            </div>

            {/* Pet Policy */}
            <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/20 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">Pet Policy</span>
                  <span className="text-[11px] text-slate-500">Are pets allowed at this property?</span>
                </div>
                <input
                  type="checkbox"
                  checked={policyForm.petAllowed}
                  onChange={(e) => setPolicyForm({ ...policyForm, petAllowed: e.target.checked })}
                  className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
                />
              </div>

              {policyForm.petAllowed && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-100">
                  <div>
                    <label className="block text-[10px] font-semibold text-emerald-800 mb-1">Pet Fee (PKR / Night)</label>
                    <input
                      type="number"
                      min={0}
                      value={policyForm.petFee}
                      onChange={(e) => setPolicyForm({ ...policyForm, petFee: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-emerald-800 mb-1">Pet Restrictions & Notes</label>
                    <input
                      type="text"
                      value={policyForm.petNotes}
                      onChange={(e) => setPolicyForm({ ...policyForm, petNotes: e.target.value })}
                      placeholder="e.g. Max 15kg, dogs only"
                      className="w-full p-2 rounded-lg border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Smoking Policy */}
            <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/20 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-900 block">Smoking Policy</span>
                <span className="text-[11px] text-slate-500">Is smoking permitted indoors?</span>
              </div>
              <input
                type="checkbox"
                checked={policyForm.smokingAllowed}
                onChange={(e) => setPolicyForm({ ...policyForm, smokingAllowed: e.target.checked })}
                className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-emerald-100 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 shadow-sm shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer"
            >
              Save Policies
            </button>
          </div>
        </form>
      )}

      {/* Tab 4: Property Amenities & Details */}
      {activeTab === 'details' && (
        <div className="bg-white border border-emerald-100/90 rounded-2xl p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-emerald-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Amenities & Bespoke Features</h2>
              <p className="text-xs text-slate-500">
                Select from standard hospitality taxonomies or add unique custom amenities.
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-mono text-emerald-700 font-bold">
                {property.amenities?.length || 0} active amenities
              </span>
            </div>
          </div>

          {/* Section A: Currently Active Amenities Panel */}
          <div className="p-4.5 rounded-2xl border border-emerald-100 bg-emerald-50/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Currently Active Amenities ({property.amenities?.length || 0})</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium">
                Click × on any chip to remove
              </span>
            </div>

            {property.amenities && property.amenities.length > 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {property.amenities.map((amenity) => (
                  <span
                    key={amenity}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white shadow-sm shadow-emerald-500/20"
                  >
                    <Check className="w-3 h-3 text-emerald-200" />
                    <span>{amenity}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAmenity(amenity)}
                      title={`Remove ${amenity}`}
                      className="ml-1 p-0.5 rounded-full hover:bg-emerald-700 text-emerald-200 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic py-2">
                No amenities currently selected for this property. Select from the categories below or add your custom amenities.
              </p>
            )}
          </div>

          {/* Section B: Add Custom Amenity Form */}
          <form onSubmit={handleAddCustomAmenity} className="p-4.5 rounded-2xl border border-emerald-100 bg-white space-y-3 shadow-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-semibold text-slate-900">Add Bespoke or Custom Amenity</span>
            </div>
            <p className="text-[11px] text-slate-500">
              Provide unique property offerings not listed in the standard catalog (e.g. Private Helipad, Butler Service, Heated Plunge Pool, In-room Observatory).
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={customAmenityInput}
                onChange={(e) => {
                  setCustomAmenityInput(e.target.value);
                  setCustomAmenityError(null);
                }}
                placeholder="e.g. Private Helipad, Dedicated Butler Service, Rooftop Observatory..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
              />
              <button
                type="submit"
                disabled={!customAmenityInput.trim()}
                className="px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 shadow-sm shadow-emerald-500/25 active:scale-95 transition-all disabled:opacity-50 cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Amenity</span>
              </button>
            </div>
            {customAmenityError && (
              <p className="text-[11px] text-rose-600 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{customAmenityError}</span>
              </p>
            )}
          </form>

          {/* Section C: Catalog Categories */}
          <div className="space-y-6 pt-2">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                Standard Catalog Taxonomy
              </span>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any tag to toggle it on or off for this property.
              </p>
            </div>

            {amenitiesCatalog.map((catGroup) => (
              <div key={catGroup.category} className="space-y-2.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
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
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-500/20'
                            : 'bg-white text-slate-700 border-emerald-200/80 hover:border-emerald-400 hover:bg-emerald-50/40'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-emerald-200" />}
                        <span>{amenity}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Location & Google Maps */}
      {activeTab === 'location' && (
        <div className="bg-white border border-emerald-100/90 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-emerald-100">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                Geographic Location & Map Pin
              </span>
              <h2 className="text-sm font-semibold text-slate-900 mt-0.5">Google Maps Location & Coordinates</h2>
              <p className="text-xs text-slate-500">
                Accurate address and GPS coordinates ensure guests see the exact hotel pin and get directions on the marketplace.
              </p>
            </div>

              {/* City Presets */}
              <div className="hidden sm:flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-slate-400 uppercase">Presets:</span>
                {[
                  { name: 'Lahore (Gulberg)', lat: 31.5204, lng: 74.3587, city: 'Lahore', country: 'Pakistan' },
                  { name: 'Islamabad (F-7)', lat: 33.7294, lng: 73.0551, city: 'Islamabad', country: 'Pakistan' },
                  { name: 'Karachi (Clifton)', lat: 24.8138, lng: 67.0299, city: 'Karachi', country: 'Pakistan' },
                  { name: 'Dubai (Downtown)', lat: 25.1972, lng: 55.2744, city: 'Dubai', country: 'UAE' },
                ].map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      setAddressForm((prev) => ({
                        ...prev,
                        city: preset.city,
                        country: preset.country,
                        lat: preset.lat,
                        lng: preset.lng,
                      }))
                    }
                    className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 transition-colors cursor-pointer border border-slate-200"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Street Address
                  </label>
                  <input
                    type="text"
                    value={addressForm.street}
                    onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                    placeholder="e.g. 102-C, MM Alam Road, Gulberg III"
                    className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    placeholder="e.g. Lahore"
                    className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State / Province</label>
                  <input
                    type="text"
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                    placeholder="e.g. Punjab"
                    className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Country *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.country}
                    onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })}
                    placeholder="e.g. Pakistan"
                    className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Postal / Zip Code</label>
                  <input
                    type="text"
                    value={addressForm.postalCode}
                    onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
                    placeholder="e.g. 54000"
                    className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 bg-white font-mono"
                  />
                </div>
              </div>

              {/* Exact Lat / Lng Coordinates */}
              <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-700" />
                    <span className="text-xs font-semibold text-slate-900">Exact GPS Coordinates</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-800">
                    Marker: {Number(addressForm.lat).toFixed(4)}, {Number(addressForm.lng).toFixed(4)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Latitude (-90 to +90) *
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={addressForm.lat}
                      onChange={(e) => setAddressForm({ ...addressForm, lat: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Longitude (-180 to +180) *
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={addressForm.lng}
                      onChange={(e) => setAddressForm({ ...addressForm, lng: Number(e.target.value) })}
                      className="w-full p-2 rounded-lg border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 bg-white font-mono"
                    />
                  </div>
                </div>

                {/* Live Google Maps Iframe Preview */}
                <div className="rounded-xl overflow-hidden border border-emerald-200/80 shadow-xs mt-3">
                  <iframe
                    title="Google Maps Pin Preview"
                    src={`https://maps.google.com/maps?q=${addressForm.lat},${addressForm.lng}&z=15&output=embed`}
                    className="w-full h-52 border-0"
                    loading="lazy"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingAddress}
                  className="px-5 py-2.5 bg-emerald-800 text-white rounded-xl text-xs font-semibold hover:bg-emerald-900 shadow-sm shadow-emerald-900/25 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingAddress ? 'Saving Location...' : 'Save Location & Pin'}</span>
                </button>
              </div>
            </form>
          </div>
        )}

      {/* Room Gallery & Inspector Lightbox Modal */}
      {selectedRoomForInspection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="bg-white border border-emerald-100 rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-emerald-100">
              <div className="flex items-center gap-2.5">
                <h3 className="text-lg font-serif text-slate-900 font-normal">
                  {selectedRoomForInspection.name}
                </h3>
                <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-emerald-50 text-emerald-700 uppercase font-semibold border border-emerald-200/60">
                  {selectedRoomForInspection.code}
                </span>
                {selectedRoomForInspection.category && (
                  <span className="px-2 py-0.5 rounded text-[9px] font-mono tracking-wider uppercase bg-emerald-900 text-white font-semibold">
                    {selectedRoomForInspection.category}
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedRoomForInspection(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-emerald-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Photo Gallery Viewer */}
              {selectedRoomForInspection.images && selectedRoomForInspection.images.length > 0 ? (
                <div className="space-y-3">
                  <div className="relative aspect-16/9 sm:aspect-21/9 w-full rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center">
                    <img
                      src={formatImageUrl(selectedRoomForInspection.images[inspectionImageIndex])}
                      alt={`${selectedRoomForInspection.name} photo ${inspectionImageIndex + 1}`}
                      className="w-full h-full object-contain"
                    />

                    {/* Prev / Next Arrows */}
                    {selectedRoomForInspection.images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setInspectionImageIndex((prev) =>
                              prev === 0 ? selectedRoomForInspection.images.length - 1 : prev - 1
                            )
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900/70 hover:bg-emerald-900 text-white backdrop-blur-xs transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setInspectionImageIndex((prev) =>
                              prev === selectedRoomForInspection.images.length - 1 ? 0 : prev + 1
                            )
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-slate-900/70 hover:bg-emerald-900 text-white backdrop-blur-xs transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}

                    {/* Image Counter */}
                    <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md text-xs font-mono bg-slate-900/80 text-emerald-200 backdrop-blur-xs font-semibold">
                      {inspectionImageIndex + 1} / {selectedRoomForInspection.images.length}
                    </div>
                  </div>

                  {/* Thumbnail Strip */}
                  {selectedRoomForInspection.images.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {selectedRoomForInspection.images.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setInspectionImageIndex(idx)}
                          className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                            idx === inspectionImageIndex
                              ? 'border-emerald-600 ring-2 ring-emerald-500/30'
                              : 'border-transparent opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={formatImageUrl(img)}
                            alt={`Thumbnail ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 border border-dashed border-emerald-200 rounded-2xl bg-emerald-50/20 text-center space-y-2">
                  <ImageIcon className="w-8 h-8 text-emerald-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-800">No photos uploaded for this room type</p>
                  <button
                    type="button"
                    onClick={() => {
                      const room = selectedRoomForInspection;
                      setSelectedRoomForInspection(null);
                      openEditRoomModal(room);
                    }}
                    className="mt-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 shadow-sm shadow-emerald-500/25 transition-all cursor-pointer"
                  >
                    Upload Room Photos
                  </button>
                </div>
              )}

              {/* Specs & Attributes Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-emerald-100">
                <div className="p-4.5 rounded-2xl border border-emerald-100 bg-emerald-50/20 space-y-2.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                    Pricing & Sellable Inventory
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-slate-600 font-medium">Base Price:</span>
                    <span className="text-base font-serif font-normal text-emerald-950">
                      {selectedRoomForInspection.basePricePerNight?.toLocaleString()} PKR / night
                    </span>
                  </div>
                  {selectedRoomForInspection.pricing?.extraAdultRate ? (
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Extra Adult Rate:</span>
                      <span className="font-medium">+{selectedRoomForInspection.pricing.extraAdultRate.toLocaleString()} PKR / night</span>
                    </div>
                  ) : null}
                  {selectedRoomForInspection.pricing?.extraChildRate ? (
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Extra Child Rate:</span>
                      <span className="font-medium">+{selectedRoomForInspection.pricing.extraChildRate.toLocaleString()} PKR / night</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-xs text-slate-600 pt-1 border-t border-emerald-100">
                    <span>Sellable Units:</span>
                    <span className="font-semibold text-slate-900">{selectedRoomForInspection.totalUnits} rooms</span>
                  </div>
                </div>

                <div className="p-4.5 rounded-2xl border border-emerald-100 bg-emerald-50/20 space-y-2.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                    Room Dimensions & Layout
                  </span>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Floor Area:</span>
                    <span className="font-mono text-emerald-900 font-medium">
                      {selectedRoomForInspection.roomSizeSqm} m² / {selectedRoomForInspection.roomSizeSqft} ft²
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Outdoor Space:</span>
                    <span className="font-medium text-slate-800">{OUTDOOR_LABELS[selectedRoomForInspection.outdoorSpace || 'NONE']}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>View Classification:</span>
                    <span className="font-medium text-slate-800">{VIEW_LABELS[selectedRoomForInspection.viewType || 'CITY_VIEW']}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-600 pt-1 border-t border-emerald-100">
                    <span>Meal Arrangement:</span>
                    <span className="font-semibold text-emerald-800">
                      {MEAL_LABELS[selectedRoomForInspection.mealPlan || 'ROOM_ONLY']}
                    </span>
                  </div>
                </div>
              </div>

              {/* Occupancy, Bedding & Bath Specs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4.5 rounded-2xl border border-emerald-100 bg-emerald-50/20 space-y-2 text-xs">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                    Occupancy & Bed Setup
                  </span>
                  <p className="text-slate-800 font-medium">
                    Max Occupancy: {selectedRoomForInspection.maxOccupancy.adults} Adults, {selectedRoomForInspection.maxOccupancy.children} Children
                  </p>
                  <p className="text-slate-600">Bed: {selectedRoomForInspection.bedConfig}</p>
                  {selectedRoomForInspection.bedding && (
                    <p className="text-slate-500 text-[11px]">
                      {selectedRoomForInspection.bedding.allowsRollaway
                        ? `Rollaway bed permitted (+${selectedRoomForInspection.bedding.rollawayFee?.toLocaleString()} PKR)`
                        : 'No rollaway beds'}
                      {selectedRoomForInspection.bedding.allowsCrib ? ' · Baby crib available' : ''}
                    </p>
                  )}
                </div>

                <div className="p-4.5 rounded-2xl border border-emerald-100 bg-emerald-50/20 space-y-2 text-xs">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                    Bathroom Specifications
                  </span>
                  <p className="text-slate-800 font-semibold">
                    {selectedRoomForInspection.bathroom?.bathroomCount || 1} Full Bathroom
                  </p>
                  <p className="text-slate-600">
                    {selectedRoomForInspection.bathroom?.hasTub && 'Soaking Bathtub · '}
                    {selectedRoomForInspection.bathroom?.hasWalkInShower && 'Walk-in Rain Shower · '}
                    {selectedRoomForInspection.bathroom?.hasDoubleVanity ? 'Double Vanity' : 'Single Vanity'}
                  </p>
                </div>
              </div>

              {/* Included Room Amenities */}
              {selectedRoomForInspection.amenities && selectedRoomForInspection.amenities.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                    Room Features & Amenities
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedRoomForInspection.amenities.map((am, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50/70 text-emerald-800 border border-emerald-200/60"
                      >
                        {am}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="flex items-center justify-between p-5 border-t border-emerald-100 bg-emerald-50/30">
              <button
                type="button"
                onClick={() => setSelectedRoomForInspection(null)}
                className="px-4 py-2 border border-emerald-200 text-emerald-700 hover:text-emerald-900 hover:bg-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Close Viewer
              </button>

              <button
                type="button"
                onClick={() => {
                  const room = selectedRoomForInspection;
                  setSelectedRoomForInspection(null);
                  openEditRoomModal(room);
                }}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm shadow-emerald-500/25 active:scale-95"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Room Type & Photos</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Room Modal */}
      {selectedRoomForEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-2xs">
          <div className="bg-white border border-emerald-100 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-100 mb-5">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-700 font-bold">Inventory Management</span>
                <h3 className="text-lg font-serif text-slate-900 font-normal">Edit Room: {selectedRoomForEdit.name}</h3>
              </div>
              <button
                onClick={() => setSelectedRoomForEdit(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-emerald-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editRoomError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{editRoomError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateRoom} className="space-y-5">
              {/* Photo Management Section */}
              <div className="p-4.5 rounded-2xl border border-emerald-100 bg-emerald-50/20 space-y-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                  Room Photos & Visual Gallery
                </span>
                <ImageUploader
                  label="Room Photos"
                  helperText="Upload photos or add direct image URLs. First photo is used as cover for this room."
                  images={editRoomForm.images}
                  onChange={(imgs) => setEditRoomForm((prev) => ({ ...prev, images: imgs }))}
                  maxImages={12}
                  allowCoverSelection={true}
                />
              </div>

              {/* Classification & Identity */}
              <div className="space-y-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                  1. Classification & Identity
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Room Name *</label>
                    <input
                      type="text"
                      required
                      value={editRoomForm.name}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, name: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Code *</label>
                    <input
                      type="text"
                      required
                      value={editRoomForm.code}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, code: e.target.value.toUpperCase() })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tier / Category</label>
                    <select
                      value={editRoomForm.category}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, category: e.target.value as any })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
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
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">View Type</label>
                    <select
                      value={editRoomForm.viewType}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, viewType: e.target.value as any })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    >
                      <option value="CITY_VIEW">City View</option>
                      <option value="SEA_VIEW">Sea View</option>
                      <option value="GARDEN_VIEW">Garden View</option>
                      <option value="POOL_VIEW">Pool View</option>
                      <option value="COURTYARD_VIEW">Courtyard View</option>
                      <option value="MOUNTAIN_VIEW">Mountain View</option>
                      <option value="INTERNAL">Quiet Internal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Outdoor Space</label>
                    <select
                      value={editRoomForm.outdoorSpace}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, outdoorSpace: e.target.value as any })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    >
                      <option value="NONE">No Outdoor Space</option>
                      <option value="BALCONY">Private Balcony</option>
                      <option value="TERRACE">Spacious Terrace</option>
                      <option value="PATIO">Garden Patio</option>
                      <option value="PRIVATE_POOL">Private Plunge Pool</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Room Description</label>
                  <textarea
                    rows={2}
                    value={editRoomForm.description}
                    onChange={(e) => setEditRoomForm({ ...editRoomForm, description: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                  />
                </div>
              </div>

              {/* Pricing & Inventory */}
              <div className="space-y-3 pt-3 border-t border-emerald-100">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                  2. Pricing & Sellable Inventory
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Base Price (PKR) *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={editRoomForm.basePricePerNight}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, basePricePerNight: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Extra Adult (PKR)</label>
                    <input
                      type="number"
                      min={0}
                      value={editRoomForm.extraAdultRate}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, extraAdultRate: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Extra Child (PKR)</label>
                    <input
                      type="number"
                      min={0}
                      value={editRoomForm.extraChildRate}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, extraChildRate: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Sellable Units *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={editRoomForm.totalUnits}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, totalUnits: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Meal Plan</label>
                    <select
                      value={editRoomForm.mealPlan}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, mealPlan: e.target.value as any })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    >
                      <option value="ROOM_ONLY">Room Only</option>
                      <option value="BREAKFAST_INCLUDED">Breakfast Included</option>
                      <option value="HALF_BOARD">Half Board</option>
                      <option value="ALL_INCLUSIVE">All Inclusive</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Room Area (m²)</label>
                    <input
                      type="number"
                      value={editRoomForm.roomSizeSqm}
                      onChange={(e) => {
                        const sqm = Number(e.target.value);
                        setEditRoomForm({
                          ...editRoomForm,
                          roomSizeSqm: sqm,
                          roomSizeSqft: Math.round(sqm * 10.764),
                        });
                      }}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Room Area (sqft)</label>
                    <input
                      type="number"
                      value={editRoomForm.roomSizeSqft}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, roomSizeSqft: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Occupancy & Bedding */}
              <div className="space-y-3 pt-3 border-t border-emerald-100">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                  3. Occupancy, Bedding & Bath
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Adults *</label>
                    <input
                      type="number"
                      min={1}
                      value={editRoomForm.adults}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, adults: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Children</label>
                    <input
                      type="number"
                      min={0}
                      value={editRoomForm.children}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, children: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bed Configuration *</label>
                    <input
                      type="text"
                      required
                      value={editRoomForm.bedConfig}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, bedConfig: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="edit-tub"
                      checked={editRoomForm.hasTub}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, hasTub: e.target.checked })}
                      className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
                    />
                    <label htmlFor="edit-tub" className="text-xs text-slate-700 font-medium cursor-pointer">Soaking Bathtub</label>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="edit-shower"
                      checked={editRoomForm.hasWalkInShower}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, hasWalkInShower: e.target.checked })}
                      className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
                    />
                    <label htmlFor="edit-shower" className="text-xs text-slate-700 font-medium cursor-pointer">Walk-in Shower</label>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="edit-vanity"
                      checked={editRoomForm.hasDoubleVanity}
                      onChange={(e) => setEditRoomForm({ ...editRoomForm, hasDoubleVanity: e.target.checked })}
                      className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
                    />
                    <label htmlFor="edit-vanity" className="text-xs text-slate-700 font-medium cursor-pointer">Double Vanity</label>
                  </div>
                </div>
              </div>

              {/* Room Amenities */}
              <div className="space-y-3 pt-3 border-t border-emerald-100">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                  4. Room Features & Amenities
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Private Balcony with City View',
                    'Luxury Bathtub',
                    'Walk-in Rain Shower',
                    'Nespresso / Espresso Machine',
                    'Smart 4K TV with AirPlay',
                    'High-speed WiFi 6',
                    'Mini Bar & Wine Cooler',
                    'Dedicated Work Desk',
                    'Soundproof Floor-to-Ceiling Windows',
                    'Bathrobes & Plush Slippers',
                    'Pillow Menu Available',
                    'In-Room Safe (Laptop Size)',
                  ].map((am) => {
                    const isSelected = editRoomForm.amenities.includes(am);
                    return (
                      <button
                        key={am}
                        type="button"
                        onClick={() => handleToggleEditRoomAmenity(am)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-500/20'
                            : 'bg-white text-slate-700 border-emerald-200/80 hover:border-emerald-400 hover:bg-emerald-50/40'
                        }`}
                      >
                        {am}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-emerald-100">
                <button
                  type="button"
                  onClick={() => setSelectedRoomForEdit(null)}
                  className="px-4 py-2 border border-emerald-200 text-emerald-700 hover:bg-emerald-50 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editRoomSubmitting}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 transition-all disabled:opacity-50 cursor-pointer shadow-sm shadow-emerald-500/25 active:scale-95"
                >
                  {editRoomSubmitting ? 'Saving...' : 'Save Room Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Room Modal (Luxury Hospitality Grade) */}
      {isRoomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-2xs">
          <div className="bg-white border border-emerald-100 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-100 mb-5">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-700 font-bold">Inventory Setup</span>
                <h3 className="text-lg font-serif text-slate-900 font-normal">Add Room Type</h3>
              </div>
              <button
                onClick={() => setIsRoomModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-emerald-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {roomError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{roomError}</span>
              </div>
            )}

            <form onSubmit={handleCreateRoom} className="space-y-5">
              {/* Section 1: Identity & Category */}
              <div className="space-y-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                  1. Classification & Identity
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Room Name *</label>
                    <input
                      type="text"
                      required
                      value={roomForm.name}
                      onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
                      placeholder="e.g. Royal Executive Suite"
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Code *</label>
                    <input
                      type="text"
                      required
                      value={roomForm.code}
                      onChange={(e) => setRoomForm({ ...roomForm, code: e.target.value.toUpperCase() })}
                      placeholder="e.g. ROYAL-EXEC"
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tier / Category</label>
                    <select
                      value={roomForm.category}
                      onChange={(e) => setRoomForm({ ...roomForm, category: e.target.value as any })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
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
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">View / Outlook</label>
                    <select
                      value={roomForm.viewType}
                      onChange={(e) => setRoomForm({ ...roomForm, viewType: e.target.value as any })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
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
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Outdoor Space</label>
                    <select
                      value={roomForm.outdoorSpace}
                      onChange={(e) => setRoomForm({ ...roomForm, outdoorSpace: e.target.value as any })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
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
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Editorial Description</label>
                  <textarea
                    rows={2}
                    value={roomForm.description}
                    onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
                    placeholder="Describe sensory details, natural light, view, and unique furnishings..."
                    className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white resize-none"
                  />
                </div>
              </div>

              {/* Section 2: Space, Capacity & Bedding */}
              <div className="space-y-3 pt-3 border-t border-emerald-100">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                  2. Space, Bedding & Capacity
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-1">Size (m²)</label>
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
                      className="w-full p-2 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-1">Size (ft²)</label>
                    <input
                      type="number"
                      min={100}
                      value={roomForm.roomSizeSqft}
                      onChange={(e) => setRoomForm({ ...roomForm, roomSizeSqft: Number(e.target.value) })}
                      className="w-full p-2 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-1">Max Adults *</label>
                    <input
                      type="number"
                      min={1}
                      value={roomForm.adults}
                      onChange={(e) => setRoomForm({ ...roomForm, adults: Number(e.target.value) })}
                      className="w-full p-2 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-1">Max Children</label>
                    <input
                      type="number"
                      min={0}
                      value={roomForm.children}
                      onChange={(e) => setRoomForm({ ...roomForm, children: Number(e.target.value) })}
                      className="w-full p-2 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Primary Bed Type *</label>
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
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    >
                      <option value="Super King">Super King Bed</option>
                      <option value="King">King Bed</option>
                      <option value="Queen">Queen Bed</option>
                      <option value="Double">Double Bed</option>
                      <option value="Twin">Twin Beds</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bed Configuration</label>
                    <input
                      type="text"
                      required
                      value={roomForm.bedConfig}
                      onChange={(e) => setRoomForm({ ...roomForm, bedConfig: e.target.value })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Total Sellable Units *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={roomForm.totalUnits}
                      onChange={(e) => setRoomForm({ ...roomForm, totalUnits: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>
                </div>

                {/* Extra Bed Policies */}
                <div className="p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/20 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.allowsCrib}
                      onChange={(e) => setRoomForm({ ...roomForm, allowsCrib: e.target.checked })}
                      className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                    />
                    <span className="font-medium text-slate-700">Baby Crib Allowed</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.allowsRollaway}
                      onChange={(e) => setRoomForm({ ...roomForm, allowsRollaway: e.target.checked })}
                      className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                    />
                    <span className="font-medium text-slate-700">Rollaway Bed Allowed</span>
                  </label>

                  {roomForm.allowsRollaway && (
                    <div>
                      <label className="block text-[10px] font-semibold text-emerald-800 mb-0.5">Rollaway Fee (PKR)</label>
                      <input
                        type="number"
                        min={0}
                        value={roomForm.rollawayFee}
                        onChange={(e) => setRoomForm({ ...roomForm, rollawayFee: Number(e.target.value) })}
                        className="w-full p-1.5 rounded-lg border border-emerald-200 text-xs bg-white font-mono"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Section 3: Luxury Bathroom & Accessibility */}
              <div className="space-y-3 pt-3 border-t border-emerald-100">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                  3. Luxury Bathroom & Room Specifications
                </span>
                <div className="p-3.5 rounded-xl border border-emerald-100 bg-emerald-50/20 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.hasTub}
                      onChange={(e) => setRoomForm({ ...roomForm, hasTub: e.target.checked })}
                      className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                    />
                    <span className="font-medium text-slate-700">Deep Soaking Tub</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.hasWalkInShower}
                      onChange={(e) => setRoomForm({ ...roomForm, hasWalkInShower: e.target.checked })}
                      className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                    />
                    <span className="font-medium text-slate-700">Walk-in Rain Shower</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.hasDoubleVanity}
                      onChange={(e) => setRoomForm({ ...roomForm, hasDoubleVanity: e.target.checked })}
                      className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                    />
                    <span className="font-medium text-slate-700">Double Vanity</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={roomForm.isAccessible}
                      onChange={(e) => setRoomForm({ ...roomForm, isAccessible: e.target.checked })}
                      className="w-4 h-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600"
                    />
                    <span className="font-medium text-slate-700">Wheelchair (ADA)</span>
                  </label>
                </div>
              </div>

              {/* Section 4: Pricing & Meal Plan */}
              <div className="space-y-3 pt-3 border-t border-emerald-100">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                  4. Pricing & Meal Inclusions
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Base Price / Night (PKR) *</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={roomForm.basePricePerNight}
                      onChange={(e) => setRoomForm({ ...roomForm, basePricePerNight: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Extra Adult Fee (PKR)</label>
                    <input
                      type="number"
                      min={0}
                      value={roomForm.extraAdultRate}
                      onChange={(e) => setRoomForm({ ...roomForm, extraAdultRate: Number(e.target.value) })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none bg-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Meal Plan Inclusions</label>
                    <select
                      value={roomForm.mealPlan}
                      onChange={(e) => setRoomForm({ ...roomForm, mealPlan: e.target.value as any })}
                      className="w-full p-2.5 rounded-xl border border-emerald-200 text-xs text-slate-900 focus:outline-none bg-white"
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
              <div className="pt-3 border-t border-emerald-100">
                <ImageUploader
                  label="Room Photos"
                  helperText="Upload photos or add image URLs. The first image will be the primary card photo."
                  images={roomForm.images}
                  onChange={(urls) => setRoomForm({ ...roomForm, images: urls })}
                  maxImages={6}
                />
              </div>

              {/* Section 6: Room Amenities Checklist */}
              <div className="pt-3 border-t border-emerald-100">
                <label className="block text-[11px] font-semibold text-emerald-900 mb-1.5">Selected Amenities</label>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-2.5 rounded-xl border border-emerald-100 bg-emerald-50/20">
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
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer ${
                          checked
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-500/20'
                            : 'bg-white text-slate-700 border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/40'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="pt-3 border-t border-emerald-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsRoomModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-emerald-200 text-emerald-700 text-xs font-semibold hover:bg-emerald-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={roomSubmitting}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-all cursor-pointer shadow-sm shadow-emerald-500/25 active:scale-95"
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
