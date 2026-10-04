import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Share2 } from 'lucide-react';
import { formatImageUrl } from '../common/ImageUploader';

interface PhotoGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  propertyName: string;
  photos: string[];
  initialIndex?: number;
}

export const PhotoGalleryModal: React.FC<PhotoGalleryModalProps> = ({
  isOpen,
  onClose,
  propertyName,
  photos,
  initialIndex = 0,
}) => {
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  if (!isOpen) return null;

  const validPhotos =
    photos && photos.length > 0
      ? photos
      : [
          'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
        ];

  return (
    <div className="fixed inset-0 z-50 bg-black/95 text-white flex flex-col animate-in fade-in duration-200">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer text-white/80 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
          <span className="font-serif text-sm sm:text-base font-medium truncate max-w-xs sm:max-w-md">
            {propertyName} — Photo Gallery
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs font-mono text-white/60">
            {activeIndex + 1} / {validPhotos.length}
          </span>
          <button
            type="button"
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title: propertyName, url: window.location.href });
              } else {
                navigator.clipboard.writeText(window.location.href);
                alert('Link copied to clipboard');
              }
            }}
            className="p-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer text-white/80 hover:text-white"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Photo Viewport */}
      <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden">
        <img
          src={formatImageUrl(validPhotos[activeIndex])}
          alt={`${propertyName} photo ${activeIndex + 1}`}
          className="max-h-[82vh] max-w-full object-contain rounded-xl select-none"
        />

        {/* Prev / Next Arrows */}
        {validPhotos.length > 1 && (
          <>
            <button
              onClick={() =>
                setActiveIndex((prev) => (prev === 0 ? validPhotos.length - 1 : prev - 1))
              }
              className="absolute left-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-all cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={() =>
                setActiveIndex((prev) => (prev === validPhotos.length - 1 ? 0 : prev + 1))
              }
              className="absolute right-6 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-all cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {validPhotos.length > 1 && (
        <div className="px-6 py-4 border-t border-white/10 overflow-x-auto shrink-0 flex items-center justify-center gap-2">
          {validPhotos.map((photo, idx) => (
            <button
              key={idx}
              onClick={() => setActiveIndex(idx)}
              className={`relative w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                idx === activeIndex
                  ? 'border-emerald-500 scale-105'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={formatImageUrl(photo)}
                alt="thumbnail"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
