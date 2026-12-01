import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Heart, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { formatImageUrl } from '../common/ImageUploader';
import { useWishlist } from '../../context/WishlistContext';

export interface MarketplacePropertyCardItem {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  propertyType?: string;
  starRating?: number;
  coverImage?: string;
  gallery?: string[];
  amenities?: string[];
  address: {
    city: string;
    country: string;
    street?: string;
  };
  startingPrice?: number;
  currency?: string;
  hotelAccountId?: { currency?: string } | string;
  averageRating?: number;
  reviewCount?: number;
  isGuestFavorite?: boolean;
}

interface PropertyCardProps {
  property: MarketplacePropertyCardItem;
  isSaved?: boolean;
  onToggleSave?: (propertyId: string) => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  isSaved: propIsSaved,
  onToggleSave,
}) => {
  const { isSaved: checkIsSaved, toggleWishlist } = useWishlist();
  const [photoIndex, setPhotoIndex] = useState<number>(0);
  const isHearted = propIsSaved !== undefined ? propIsSaved : checkIsSaved(property._id);

  // Aggregate photos: cover + gallery (fallback if empty)
  const photos =
    property.gallery && property.gallery.length > 0
      ? property.gallery
      : property.coverImage
      ? [property.coverImage]
      : [
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
        ];

  const handleNextPhoto = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPhotoIndex((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
  };

  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setPhotoIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const handleHeartClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleSave) {
      onToggleSave(property._id);
    } else {
      await toggleWishlist(property._id);
    }
  };

  const isFavorite =
    property.isGuestFavorite ||
    (property.averageRating && property.averageRating >= 4.8 && (property.reviewCount || 0) >= 3);

  return (
    <Link
      to={`/properties/${property.slug || property._id}`}
      className="group flex flex-col cursor-pointer block"
    >
      {/* Photo Carousel Container */}
      <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/60 shadow-xs mb-3">
        <img
          src={formatImageUrl(photos[photoIndex])}
          alt={property.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
          loading="lazy"
        />

        {/* Guest Favorite Badge */}
        {isFavorite && (
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs text-emerald-900 border border-emerald-200/80 shadow-xs flex items-center gap-1.5 text-[10px] font-semibold">
            <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" />
            <span>Guest favorite</span>
          </div>
        )}

        {/* Heart Wishlist Button */}
        <button
          type="button"
          onClick={handleHeartClick}
          aria-label="Save to wishlist"
          className="absolute top-3 right-3 p-2 rounded-full transition-transform active:scale-80 hover:scale-110 cursor-pointer"
        >
          <Heart
            className={`w-5 h-5 drop-shadow-sm transition-colors ${
              isHearted
                ? 'fill-rose-500 text-rose-500'
                : 'text-white/90 fill-slate-900/25 stroke-white stroke-[2]'
            }`}
          />
        </button>

        {/* Carousel Navigation Arrows (Visible on Group Hover) */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevPhoto}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextPhoto}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Dot Indicators */}
        {photos.length > 1 && (
          <div className="absolute bottom-2.5 left-0 right-0 flex justify-center gap-1.5">
            {photos.slice(0, 5).map((_, idx) => (
              <span
                key={idx}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  idx === photoIndex ? 'bg-white scale-125' : 'bg-white/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Property Details */}
      <div className="flex flex-col gap-0.5 text-xs">
        {/* Line 1: City & Rating */}
        <div className="flex items-center justify-between font-semibold text-slate-900">
          <span className="truncate max-w-[70%] font-medium">
            {property.address.city}, {property.address.country}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            <span>
              {property.averageRating ? property.averageRating.toFixed(1) : 'New'}
            </span>
            {property.reviewCount && property.reviewCount > 0 ? (
              <span className="text-slate-400 font-normal">({property.reviewCount})</span>
            ) : null}
          </div>
        </div>

        {/* Line 2: Name */}
        <span className="text-slate-600 font-medium truncate text-xs">
          {property.name}
        </span>

        {/* Line 3: Style / Star category */}
        <span className="text-slate-400 text-[11px] truncate">
          {property.propertyType || 'Luxury Boutique'} · {property.starRating ? `${property.starRating} Star Hotel` : 'Premium Stay'}
        </span>

        {/* Line 4: Pricing */}
        <div className="mt-1 flex items-baseline gap-1 text-slate-900">
          {property.startingPrice && property.startingPrice > 0 ? (
            <>
              <span className="font-semibold text-sm">
                {property.currency ||
                  (typeof property.hotelAccountId === 'object' ? property.hotelAccountId?.currency : undefined) ||
                  'PKR'}{' '}
                {property.startingPrice.toLocaleString()}
              </span>
              <span className="text-slate-500 font-normal text-xs">night</span>
            </>
          ) : (
            <span className="font-medium text-xs text-slate-500">Rates on request</span>
          )}
        </div>
      </div>
    </Link>
  );
};
