import React, { useState, useRef } from 'react';
import { api } from '../../api/client';
import { Upload, X, Star, Link as LinkIcon, AlertCircle, Loader2 } from 'lucide-react';

interface ImageUploaderProps {
  label?: string;
  helperText?: string;
  images: string[];
  onChange: (urls: string[]) => void;
  maxImages?: number;
  allowCoverSelection?: boolean;
}

export const formatImageUrl = (url?: string): string => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return url.startsWith('/') ? url : `/${url}`;
};

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  label = 'Photos & Media',
  helperText = 'Upload JPEG, PNG, or WebP images (max 5MB each) or add image URLs.',
  images,
  onChange,
  maxImages = 10,
  allowCoverSelection = true,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError(null);

    const availableSlots = maxImages - images.length;
    if (availableSlots <= 0) {
      setUploadError(`Maximum of ${maxImages} images reached.`);
      return;
    }

    const filesToUpload = Array.from(files).slice(0, availableSlots);
    setIsUploading(true);

    try {
      const uploadedUrls: string[] = [];
      for (const file of filesToUpload) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`File "${file.name}" exceeds the 5MB size limit.`);
        }

        const formData = new FormData();
        formData.append('file', file);

        const res = await api.post('/portal/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        const fileUrl = res.data.data.url;
        uploadedUrls.push(fileUrl);
      }

      onChange([...images, ...uploadedUrls]);
    } catch (err: any) {
      setUploadError(err.response?.data?.error?.message || err.message || 'Failed to upload image.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      setUploadError('Please enter a valid image URL starting with http:// or https://');
      return;
    }
    if (images.length >= maxImages) {
      setUploadError(`Maximum of ${maxImages} images reached.`);
      return;
    }
    onChange([...images, trimmed]);
    setUrlInput('');
    setShowUrlInput(false);
    setUploadError(null);
  };

  const handleRemoveImage = (indexToRemove: number) => {
    onChange(images.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSetCover = (indexToCover: number) => {
    if (indexToCover === 0) return;
    const coverImage = images[indexToCover];
    const remaining = images.filter((_, idx) => idx !== indexToCover);
    onChange([coverImage, ...remaining]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <label className="block text-[11px] font-medium text-stone-700">{label}</label>
          {helperText && <p className="text-[10px] text-stone-400 mt-0.5">{helperText}</p>}
        </div>
        <span className="text-[10px] font-mono text-stone-400">
          {images.length} / {maxImages} photos
        </span>
      </div>

      {uploadError && (
        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Image Preview Grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {images.map((imgUrl, index) => {
            const isCover = index === 0;
            return (
              <div
                key={`${imgUrl}-${index}`}
                className="group relative aspect-4/3 rounded-lg overflow-hidden border border-stone-200 bg-stone-100 shadow-xs"
              >
                <img
                  src={formatImageUrl(imgUrl)}
                  alt={`Upload ${index + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Fallback on broken image
                    (e.target as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400';
                  }}
                />

                {/* Badges / Overlays */}
                <div className="absolute inset-0 bg-stone-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-2">
                  {allowCoverSelection && !isCover && (
                    <button
                      type="button"
                      onClick={() => handleSetCover(index)}
                      title="Set as Primary Cover"
                      className="p-1.5 rounded-md bg-white/90 text-stone-700 hover:text-stone-900 hover:bg-white text-[10px] font-medium transition-colors cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index)}
                    title="Remove Photo"
                    className="p-1.5 rounded-md bg-rose-600 text-white hover:bg-rose-700 text-[10px] font-medium transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {isCover && (
                  <div className="absolute top-2 left-2 bg-emerald-800/90 text-white px-2 py-0.5 rounded-md text-[9px] font-mono tracking-wider uppercase font-semibold shadow-xs">
                    Primary Cover
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Dropzone / Action Bar */}
      {images.length < maxImages && (
        <div className="space-y-2">
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileUpload(e.dataTransfer.files);
            }}
            className="border-2 border-dashed border-emerald-200 hover:border-emerald-400 rounded-2xl p-5 text-center cursor-pointer bg-emerald-50/20 hover:bg-emerald-50/50 transition-all"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              multiple
              onChange={(e) => handleFileUpload(e.target.files)}
              className="hidden"
            />
            <div className="flex flex-col items-center justify-center gap-1.5">
              {isUploading ? (
                <div className="flex items-center gap-2 text-xs text-emerald-800 font-semibold">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
                  <span>Uploading photos...</span>
                </div>
              ) : (
                <>
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 border border-emerald-200">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="text-xs text-slate-700">
                    <span className="font-semibold text-emerald-700 underline">Click to upload</span> or drag and drop
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    JPEG, PNG, WebP up to 5MB
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Alternative: Add by URL */}
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <button
              type="button"
              onClick={() => setShowUrlInput(!showUrlInput)}
              className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-800 font-medium underline cursor-pointer"
            >
              <LinkIcon className="w-3 h-3" />
              <span>{showUrlInput ? 'Hide URL input' : 'Or add via image URL'}</span>
            </button>
          </div>

          {showUrlInput && (
            <form onSubmit={handleAddUrl} className="flex gap-2 pt-1">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://images.unsplash.com/photo-..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 bg-white"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold shadow-xs shadow-emerald-900/10 cursor-pointer active:scale-95 transition-all"
              >
                Add URL
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};
