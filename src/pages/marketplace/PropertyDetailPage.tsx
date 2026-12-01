import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { AuthModal } from '../../components/marketplace/AuthModal';
import { PhotoGalleryModal } from '../../components/marketplace/PhotoGalleryModal';
import { AvailabilityCalendarWidget } from '../../components/marketplace/AvailabilityCalendarWidget';
import { PropertyConciergeWidget } from '../../components/marketplace/PropertyConciergeWidget';
import { formatImageUrl } from '../../components/common/ImageUploader';
import {
  Star,
  Heart,
  Share2,
  Grid,
  MapPin,
  Sparkles,
  Coffee,
  CheckCircle2,
  Eye,
  Maximize2,
  Bed,
  Minus,
  Plus,
  AlertCircle,
} from 'lucide-react';

interface RoomTypeOption {
  _id: string;
  name: string;
  category: string;
  viewType?: string;
  outdoorSpace?: string;
  roomSizeSqm?: number;
  roomSizeSqft?: number;
  bedConfig: string;
  mealPlan?: string;
  basePricePerNight: number;
  effectivePrice?: number;
  totalUnits?: number;
  availableUnits: number;
  pricing?: {
    ratePerNight: number;
    totalAmount: number;
    currency: string;
  };
  availability?: {
    isAvailable: boolean;
    availableUnits: number;
    dates: any[];
  };
  amenities?: string[];
  images?: string[];
}

interface ReviewCategoryRatings {
  cleanliness: number;
  accuracy: number;
  checkIn: number;
  communication: number;
  location: number;
  value: number;
}

interface ReviewItem {
  _id: string;
  guestName: string;
  guestCountry?: string;
  stayDate: string;
  roomTypeName?: string;
  overallRating: number;
  categories: ReviewCategoryRatings;
  title?: string;
  comment: string;
  hotelReply?: {
    comment: string;
    repliedAt: string;
    repliedByName: string;
  };
}

export const PropertyDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isSaved: checkIsSaved, toggleWishlist } = useWishlist();

  const [property, setProperty] = useState<any>(null);
  const [policies, setPolicies] = useState<any>(null);
  const [rooms, setRooms] = useState<RoomTypeOption[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Gallery Modal
  const [isGalleryOpen, setIsGalleryOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const isSaved = property?._id ? checkIsSaved(property._id) : false;

  // Reservation Form State (retains searched dates & occupancy from marketplace)
  const [checkIn, setCheckIn] = useState<string>(
    () => searchParams.get('checkIn') || new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [checkOut, setCheckOut] = useState<string>(
    () => searchParams.get('checkOut') || new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    () => searchParams.get('roomTypeId') || ''
  );
  const [adults, setAdults] = useState<number>(
    () => Number(searchParams.get('adults')) || 2
  );
  const [children, setChildren] = useState<number>(
    () => Number(searchParams.get('children')) || 0
  );
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [appliedPromo, setAppliedPromo] = useState<any>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Calculate nights
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const nights = Math.max(1, Math.round((checkOutDate.getTime() - checkInDate.getTime()) / 86400000));

  // 1. Initial property and reviews load
  useEffect(() => {
    const fetchPropertyData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const [propRes, revRes] = await Promise.all([
          api.get(`/marketplace/properties/${slug}`),
          api.get(`/marketplace/properties/${slug}/reviews`),
        ]);

        const propData = propRes.data.data.property;
        setProperty(propData);
        setPolicies(propRes.data.data.policies || null);
        setReviews(revRes.data.data.reviews || []);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load property details');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPropertyData();
  }, [slug]);

  // 2. Dynamic Room Availability & Rates Fetch on date/occupancy change
  useEffect(() => {
    if (!slug) return;
    const fetchRoomsWithDates = async () => {
      try {
        const roomsRes = await api.get(`/marketplace/properties/${slug}/rooms`, {
          params: { checkIn, checkOut, adults, children },
        });
        const roomList = roomsRes.data.data.rooms || [];
        setRooms(roomList);
        if (roomList.length > 0 && !selectedRoomId) {
          setSelectedRoomId(roomList[0]._id);
        }
      } catch (err) {
        console.warn('Failed to fetch rooms with dates:', err);
      }
    };

    fetchRoomsWithDates();
  }, [slug, checkIn, checkOut, adults, children]);

  const selectedRoom = rooms.find((r) => r._id === selectedRoomId) || rooms[0];
  const isSelectedRoomAvailable = selectedRoom
    ? selectedRoom.availability?.isAvailable !== false &&
      (selectedRoom.availability?.availableUnits === undefined || selectedRoom.availability?.availableUnits > 0)
    : true;

  // Currency & Pricing math
  const currency =
    selectedRoom?.pricing?.currency ||
    (typeof property?.hotelAccountId === 'object' ? property?.hotelAccountId?.currency : undefined) ||
    'PKR';
  const ratePerNight = selectedRoom?.pricing?.ratePerNight || selectedRoom?.effectivePrice || selectedRoom?.basePricePerNight || 0;
  const roomTotal = ratePerNight * nights;
  const discount = appliedPromo?.discountAmount || 0;
  const taxableAmount = Math.max(0, roomTotal - discount);
  const taxes = Math.round(taxableAmount * 0.16); // 16% GST
  const grandTotal = taxableAmount + taxes;

  const handleApplyPromo = async () => {
    if (!promoCodeInput.trim() || !property) return;
    setPromoError(null);
    try {
      const hotelAccountId =
        typeof property.hotelAccountId === 'object' ? property.hotelAccountId._id : property.hotelAccountId;
      const res = await api.post('/marketplace/validate-promo', {
        hotelAccountId,
        propertyId: property._id,
        code: promoCodeInput.trim().toUpperCase(),
        bookingAmount: roomTotal,
        nights,
      });
      setAppliedPromo(res.data.data);
    } catch (err: any) {
      setPromoError(err.response?.data?.message || 'Invalid or expired promo code');
      setAppliedPromo(null);
    }
  };

  const handleReserveClick = () => {
    if (!isSelectedRoomAvailable) {
      return;
    }

    // 1. Google Auth Gate check: If user not authenticated, open Google sign-in modal
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }

    // 2. Authenticated: Navigate directly to checkout
    const params = new URLSearchParams({
      propertyId: property._id,
      roomTypeId: selectedRoomId,
      checkIn,
      checkOut,
      adults: String(adults),
      children: String(children),
      nights: String(nights),
    });
    if (appliedPromo?.code) params.set('promoCode', appliedPromo.code);

    navigate(`/checkout?${params.toString()}`);
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-xs text-slate-400">
        <div className="w-8 h-8 border-2 border-emerald-200 border-t-emerald-800 rounded-full animate-spin mx-auto mb-3" />
        Loading exceptional stay...
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-serif text-slate-800">Property not found</h2>
        <p className="text-xs text-slate-500 mt-1">{error || 'This listing may have been unlisted.'}</p>
      </div>
    );
  }

  // Bento photos: Need 5 photos (1 large + 4 small)
  const defaultPhotos = [
    property.coverImage,
    ...(property.gallery || []),
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=800&q=80',
  ].filter(Boolean);

  const bentoPhotos = defaultPhotos.slice(0, 5);

  const isFavorite =
    property.isGuestFavorite ||
    (property.averageRating >= 4.8 && (property.reviewCount || 0) >= 3);

  // Category rating averages
  const catRatings = property.categoryRatings || {
    cleanliness: 0,
    accuracy: 0,
    checkIn: 0,
    communication: 0,
    location: 0,
    value: 0,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* 1. Header Bar: Title, Rating, Location, Share & Save */}
      <div className="space-y-1.5">
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-slate-900 tracking-tight">
          {property.name}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 font-semibold text-slate-900">
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
              <span>{property.averageRating ? property.averageRating.toFixed(2) : 'New'}</span>
            </div>
            <span>·</span>
            <button
              onClick={() => {
                document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="underline font-semibold hover:text-emerald-800 cursor-pointer"
            >
              {property.reviewCount || reviews.length} verified review{(property.reviewCount || reviews.length) === 1 ? '' : 's'}
            </button>
            {isFavorite && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" />
                  <span>Guest favorite</span>
                </span>
              </>
            )}
            <span>·</span>
            <span className="text-slate-500">
              {property.address.street ? `${property.address.street}, ` : ''}
              {property.address.city}, {property.address.country}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(window.location.href);
                alert('Property link copied to clipboard!');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700 font-medium transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="underline">Share</span>
            </button>
            <button
              type="button"
              onClick={() => property?._id && toggleWishlist(property._id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700 font-medium transition-colors cursor-pointer"
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  isSaved ? 'fill-rose-500 text-rose-500' : 'text-slate-700'
                }`}
              />
              <span className="underline">{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. The 5-Photo Bento Box Grid (Airbnb Benchmark) */}
      <div className="relative rounded-3xl overflow-hidden shadow-sm border border-slate-200/80 bg-slate-900">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 aspect-16/10 sm:aspect-21/9 max-h-[460px]">
          {/* Main Hero Photo (Left 50% / 2 columns) */}
          <div
            onClick={() => setIsGalleryOpen(true)}
            className="md:col-span-2 relative overflow-hidden group cursor-pointer h-full"
          >
            <img
              src={formatImageUrl(bentoPhotos[0])}
              alt={property.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
            />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
          </div>

          {/* Right 2x2 Grid (4 Small Photos) */}
          <div className="hidden md:grid col-span-2 grid-cols-2 gap-2 h-full">
            {bentoPhotos.slice(1, 5).map((photo, idx) => (
              <div
                key={idx}
                onClick={() => setIsGalleryOpen(true)}
                className="relative overflow-hidden group cursor-pointer h-full"
              >
                <img
                  src={formatImageUrl(photo)}
                  alt={`${property.name} photo ${idx + 2}`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
                />
                <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
              </div>
            ))}
          </div>
        </div>

        {/* Floating "Show All Photos" Button */}
        <button
          type="button"
          onClick={() => setIsGalleryOpen(true)}
          className="absolute bottom-4 right-4 bg-white/95 hover:bg-white text-slate-900 px-4 py-2 rounded-xl text-xs font-semibold shadow-md flex items-center gap-2 backdrop-blur-xs transition-transform active:scale-95 cursor-pointer border border-slate-200"
        >
          <Grid className="w-3.5 h-3.5" />
          <span>Show all {defaultPhotos.length} photos</span>
        </button>
      </div>

      {/* 3. Split Layout (66% Content / 34% Sticky Booking Card) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 pt-4">
        {/* Left Column (66% - Content & Specs) */}
        <div className="lg:col-span-2 space-y-10">
          {/* Hotel Identity Strip */}
          <div className="flex items-center justify-between pb-6 border-b border-slate-200">
            <div>
              <h2 className="font-serif text-xl font-medium text-slate-900">
                Direct Boutique Hotel Experience
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {rooms.length} room categor{rooms.length === 1 ? 'y' : 'ies'} · {property.propertyType || 'Boutique Stay'} · Managed directly
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-800 text-white font-serif font-bold text-base flex items-center justify-center shadow-md shadow-emerald-900/20">
              {property.name[0]}
            </div>
          </div>

          {/* Highlights */}
          <div className="space-y-4 pb-6 border-b border-slate-200">
            {isFavorite && (
              <div className="flex items-start gap-4">
                <Sparkles className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-semibold text-slate-900">Guest favorite</h4>
                  <p className="text-xs text-slate-500">
                    One of the most loved hotels on Hotel AI according to verified reviews.
                  </p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-4">
              <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-semibold text-slate-900">100% Verified Reviews</h4>
                <p className="text-xs text-slate-500">
                  Every rating is audited and verified via front-desk check-out logs.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <MapPin className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-semibold text-slate-900">Prime Location</h4>
                <p className="text-xs text-slate-500">
                  Rated {catRatings.location.toFixed(1)} / 5.0 for neighborhood walkability and convenience.
                </p>
              </div>
            </div>
          </div>

          {/* Editorial Description */}
          {property.description && (
            <div className="space-y-3 pb-6 border-b border-slate-200">
              <h3 className="font-serif text-lg font-medium text-slate-900">About this property</h3>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>
          )}

          {/* Room Types Showcase & Selection */}
          <div className="space-y-4 pb-6 border-b border-slate-200">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-semibold">
                ACCOMMODATION OPTIONS
              </span>
              <h3 className="font-serif text-lg font-medium text-slate-900 mt-0.5">
                Select Your Room Type
              </h3>
            </div>

            <div className="space-y-3">
              {rooms.map((room) => {
                const isSelected = selectedRoomId === room._id;
                const isAvailable = room.availability?.isAvailable !== false &&
                  (room.availability?.availableUnits === undefined || room.availability?.availableUnits > 0);
                const availableUnits = room.availability?.availableUnits ?? room.totalUnits ?? 1;
                const price = room.pricing?.ratePerNight || room.effectivePrice || room.basePricePerNight;
                return (
                  <div
                    key={room._id}
                    onClick={() => setSelectedRoomId(room._id)}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      !isAvailable
                        ? 'border-rose-200 bg-rose-50/20 opacity-80'
                        : isSelected
                        ? 'border-emerald-800 bg-emerald-50/40 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-emerald-200'
                    }`}
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-slate-900">{room.name}</span>
                        <span className="px-2 py-0.5 rounded text-[9px] font-mono uppercase bg-slate-100 text-slate-700">
                          {room.category}
                        </span>
                        {!isAvailable ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-100 text-rose-700 border border-rose-200">
                            ● Sold Out for Selected Dates
                          </span>
                        ) : availableUnits <= 2 ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                            Only {availableUnits} unit{availableUnits > 1 ? 's' : ''} left!
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-800">
                            ● Available ({availableUnits} units)
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <Bed className="w-3.5 h-3.5 text-slate-400" />
                          <span>{room.bedConfig}</span>
                        </span>
                        {room.roomSizeSqm && (
                          <span className="flex items-center gap-1">
                            <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>{room.roomSizeSqm} m²</span>
                          </span>
                        )}
                        {room.viewType && (
                          <span className="flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5 text-slate-400" />
                            <span>{room.viewType}</span>
                          </span>
                        )}
                        {room.mealPlan && (
                          <span className="flex items-center gap-1 text-emerald-800 font-medium">
                            <Coffee className="w-3.5 h-3.5" />
                            <span>Breakfast Included</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="text-right">
                        <span className="font-semibold text-base text-slate-900 font-mono">
                          {room.pricing?.currency || currency} {price.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-sans">/ night</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedRoomId(room._id);
                        }}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          !isAvailable
                            ? 'bg-rose-100 text-rose-700'
                            : isSelected
                            ? 'bg-emerald-800 text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
                        }`}
                      >
                        {!isAvailable ? (isSelected ? 'Sold Out' : 'Sold Out') : isSelected ? 'Selected' : 'Select'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Room Availability & Booked Dates Calendar Widget */}
          <div className="pb-6 border-b border-slate-200">
            <AvailabilityCalendarWidget
              slug={slug!}
              roomTypeId={selectedRoomId}
              roomName={selectedRoom?.name}
              checkIn={checkIn}
              checkOut={checkOut}
              onSelectDates={(newIn, newOut) => {
                setCheckIn(newIn);
                setCheckOut(newOut);
              }}
            />
          </div>

          {/* Amenities Grid */}
          <div className="space-y-4 pb-6 border-b border-slate-200">
            <h3 className="font-serif text-lg font-medium text-slate-900">What this place offers</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(property.amenities && property.amenities.length > 0 ? property.amenities : [
                'High-Speed Wi-Fi',
                'Air Conditioning',
                'Room Service',
              ]).map((am: string) => (
                <div key={am} className="flex items-center gap-2.5 text-xs text-slate-700 py-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{am}</span>
                </div>
              ))}
            </div>
          </div>

          {/* House Rules & Stay Policies */}
          {(policies || property.checkInTime || property.checkOutTime) && (
            <div className="space-y-4 pb-6 border-b border-slate-200">
              <h3 className="font-serif text-lg font-medium text-slate-900">House Rules & Policies</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 block font-medium">Check-In / Check-Out</span>
                  <span className="text-slate-800 font-medium mt-0.5 block">
                    Check-in: {property.checkInTime || '14:00'} · Check-out: {property.checkOutTime || '12:00'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 block font-medium">Cancellation Policy</span>
                  <span className="text-slate-800 font-medium mt-0.5 block">
                    {policies?.cancellationPolicy ||
                      `Free cancellation up to ${policies?.cancellationDeadlineHours ?? 48} hours prior to check-in.`}
                  </span>
                </div>
                {policies && (
                  <>
                    <div>
                      <span className="text-[10px] font-mono uppercase text-slate-400 block font-medium">Pets & Smoking</span>
                      <span className="text-slate-800 mt-0.5 block">
                        {policies.petPolicy?.allowed ? 'Pets permitted' : 'No pets allowed'} ·{' '}
                        {policies.smokingPolicy?.allowed ? 'Smoking areas available' : 'Non-smoking property'}
                      </span>
                    </div>
                    {policies.childPolicy && (
                      <div>
                        <span className="text-[10px] font-mono uppercase text-slate-400 block font-medium">Child & Guest Policy</span>
                        <span className="text-slate-800 mt-0.5 block">
                          {policies.childPolicy}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* 3.5 AI Property Concierge */}
          <div id="concierge-section" className="space-y-4 pb-6 border-b border-slate-200">
            <PropertyConciergeWidget propertyId={property._id} propertyName={property.name} />
          </div>

          {/* 4. Airbnb 6-Category Reviews Section */}
          <div id="reviews-section" className="space-y-6 pb-6 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
                <h3 className="font-serif text-2xl font-bold text-slate-900">
                  {property.averageRating ? property.averageRating.toFixed(2) : 'New'}
                </h3>
                <span className="text-base text-slate-400 font-sans">·</span>
                <span className="font-serif text-xl font-medium text-slate-800">
                  {reviews.length} Verified Review{reviews.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            {/* 6 Category Progress Bars (Cleanliness, Accuracy, Check-in, Communication, Location, Value) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3.5 p-6 bg-white rounded-2xl border border-emerald-100/90 shadow-xs">
              {[
                { label: 'Cleanliness', score: catRatings.cleanliness },
                { label: 'Accuracy', score: catRatings.accuracy },
                { label: 'Check-in', score: catRatings.checkIn },
                { label: 'Communication', score: catRatings.communication },
                { label: 'Location', score: catRatings.location },
                { label: 'Value', score: catRatings.value },
              ].map(({ label, score }) => (
                <div key={label} className="flex items-center justify-between gap-4">
                  <span className="text-xs text-slate-700 font-medium w-28 truncate">{label}</span>
                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-800 rounded-full"
                      style={{ width: `${(score / 5) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono font-semibold text-slate-900 w-6 text-right">
                    {score.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>

            {/* Verified Reviews Cards */}
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No reviews yet for this listing. Be the first verified guest to review after your stay!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    className="p-5 rounded-2xl border border-slate-200/80 bg-white space-y-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-serif font-bold text-xs flex items-center justify-center">
                          {rev.guestName ? rev.guestName[0].toUpperCase() : 'G'}
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-slate-900 block">
                            {rev.guestName}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(rev.stayDate).toLocaleDateString(undefined, {
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 font-semibold text-xs text-slate-900">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        <span>{rev.overallRating.toFixed(1)}</span>
                      </div>
                    </div>

                    {rev.title && (
                      <h5 className="font-serif font-semibold text-xs text-slate-900">
                        "{rev.title}"
                      </h5>
                    )}

                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line line-clamp-4">
                      {rev.comment}
                    </p>

                    {/* Host reply */}
                    {rev.hotelReply?.comment && (
                      <div className="mt-2 p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl text-[11px] text-emerald-950">
                        <span className="font-bold block text-[10px] uppercase font-mono text-emerald-800 mb-0.5">
                          Response from Management
                        </span>
                        <p className="leading-relaxed">{rev.hotelReply.comment}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 5. Google Maps Location Section */}
          <div className="space-y-4 pb-6">
            <h3 className="font-serif text-lg font-medium text-slate-900">Where you'll be</h3>
            <p className="text-xs text-slate-600">
              {property.address.street ? `${property.address.street}, ` : ''}
              {property.address.city}, {property.address.country}
            </p>

            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-xs h-72">
              <iframe
                title="Property Location on Google Maps"
                src={`https://maps.google.com/maps?q=${
                  property.address.coordinates?.lat || 31.5204
                },${property.address.coordinates?.lng || 74.3587}&z=15&output=embed`}
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        {/* Right Column (34% - Sticky Reservation Card) */}
        <div>
          <div className="sticky top-24 bg-white rounded-3xl border border-slate-200 p-6 shadow-xl space-y-5">
            {/* Price Header */}
            <div className="flex items-baseline justify-between">
              <div>
                <span className="font-mono text-2xl font-bold text-slate-900">
                  {currency} {ratePerNight.toLocaleString()}
                </span>
                <span className="text-xs text-slate-500 font-normal ml-1">/ night</span>
              </div>
              <div className="flex items-center gap-1 text-xs font-semibold text-slate-800">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                <span>{property.averageRating ? property.averageRating.toFixed(2) : 'New'}</span>
              </div>
            </div>

            {/* Date & Guest Input Box (Airbnb Style) */}
            <div className="border border-slate-300 rounded-2xl overflow-hidden divide-y divide-slate-200">
              <div className="grid grid-cols-2 divide-x divide-slate-200 bg-slate-50/50">
                <div className="p-2.5">
                  <label className="block text-[9px] font-mono font-bold uppercase tracking-wider text-slate-600">
                    CHECK-IN
                  </label>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full bg-transparent text-xs font-medium text-slate-900 focus:outline-none"
                  />
                </div>
                <div className="p-2.5">
                  <label className="block text-[9px] font-mono font-bold uppercase tracking-wider text-slate-600">
                    CHECKOUT
                  </label>
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full bg-transparent text-xs font-medium text-slate-900 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-600">
                    ADULTS (13+)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={adults <= 1}
                      onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                      className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center text-xs text-slate-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Minus className="w-2.5 h-2.5" />
                    </button>
                    <span className="font-mono text-xs font-semibold w-4 text-center">{adults}</span>
                    <button
                      type="button"
                      onClick={() => setAdults((prev) => prev + 1)}
                      className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center text-xs text-slate-600 cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-600">
                    CHILDREN (0-12)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={children <= 0}
                      onClick={() => setChildren((prev) => Math.max(0, prev - 1))}
                      className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center text-xs text-slate-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Minus className="w-2.5 h-2.5" />
                    </button>
                    <span className="font-mono text-xs font-semibold w-4 text-center">{children}</span>
                    <button
                      type="button"
                      onClick={() => setChildren((prev) => prev + 1)}
                      className="w-5 h-5 rounded-full border border-slate-300 flex items-center justify-center text-xs text-slate-600 cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Promo Code Input */}
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                  placeholder="Promo / Voucher code"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono uppercase focus:outline-none focus:border-emerald-700"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold cursor-pointer shrink-0 transition-colors"
                >
                  Apply
                </button>
              </div>
              {appliedPromo && (
                <div className="text-[11px] text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg flex items-center justify-between">
                  <span>✓ {appliedPromo.code} applied (-{appliedPromo.discountAmount} {currency})</span>
                  <button
                    onClick={() => setAppliedPromo(null)}
                    className="text-slate-400 hover:text-slate-700 text-xs"
                  >
                    ×
                  </button>
                </div>
              )}
              {promoError && (
                <span className="text-[10px] text-rose-600 block">{promoError}</span>
              )}
            </div>

            {/* Sold Out Alert Banner */}
            {!isSelectedRoomAvailable && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Room Unavailable for Selected Dates</span>
                </div>
                <p className="text-[11px] text-rose-700 leading-relaxed">
                  This room is already reserved between <span className="font-semibold">{checkIn}</span> and <span className="font-semibold">{checkOut}</span>. Please choose open dates on the calendar or select another room.
                </p>
              </div>
            )}

            {/* Primary Action Button: "Reserve" */}
            <button
              type="button"
              disabled={!isSelectedRoomAvailable}
              onClick={handleReserveClick}
              className={`w-full py-3.5 rounded-2xl text-sm font-semibold tracking-wide transition-all ${
                !isSelectedRoomAvailable
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                  : 'bg-emerald-800 hover:bg-emerald-900 text-white shadow-md shadow-emerald-900/25 cursor-pointer active:scale-98'
              }`}
            >
              {!isSelectedRoomAvailable ? 'Sold Out for Selected Dates' : 'Reserve'}
            </button>

            <p className="text-center text-[11px] text-slate-400">
              You won't be charged yet · Requires hotel confirmation
            </p>

            {/* Price Breakdown Calculation */}
            <div className="space-y-2.5 pt-3 border-t border-slate-200 text-xs text-slate-600">
              <div className="flex justify-between">
                <span className="underline">
                  {currency} {ratePerNight.toLocaleString()} × {nights} night{nights > 1 ? 's' : ''}
                </span>
                <span className="font-mono">{currency} {roomTotal.toLocaleString()}</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-emerald-800 font-medium">
                  <span>Discount Promo ({appliedPromo?.code})</span>
                  <span className="font-mono">-{currency} {discount.toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span className="underline">Taxes & fees (16% GST)</span>
                <span className="font-mono">{currency} {taxes.toLocaleString()}</span>
              </div>

              <div className="flex justify-between pt-3 border-t border-slate-200 text-slate-900 font-bold text-sm">
                <span>Total Amount</span>
                <span className="font-mono">{currency} {grandTotal.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Photo Gallery Modal */}
      <PhotoGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        propertyName={property.name}
        photos={defaultPhotos}
      />

      {/* Google Auth Gate Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSuccess={() => {
          setIsAuthModalOpen(false);
          handleReserveClick();
        }}
        title="Sign in to continue reservation"
        subtitle="Sign in with Google to reserve your room, get hotel approval, and manage your voucher."
      />
    </div>
  );
};
