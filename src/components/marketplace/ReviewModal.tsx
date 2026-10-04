import React, { useState } from 'react';
import { Star, X, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { api } from '../../api/client';

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: string;
  propertyName: string;
  roomTypeName?: string;
  onSuccess: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  isOpen,
  onClose,
  bookingId,
  propertyName,
  roomTypeName,
  onSuccess,
}) => {
  const [categories, setCategories] = useState({
    cleanliness: 5,
    accuracy: 5,
    checkIn: 5,
    communication: 5,
    location: 5,
    value: 5,
  });

  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const setCategoryScore = (catKey: keyof typeof categories, score: number) => {
    setCategories((prev) => ({ ...prev, [catKey]: score }));
  };

  const overallRating = (
    Object.values(categories).reduce((a, b) => a + b, 0) / 6
  ).toFixed(1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setError('Please provide feedback about your stay experience.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await api.post(`/guest/bookings/${bookingId}/review`, {
        categories,
        overallRating: Number(overallRating),
        title: title.trim() || undefined,
        comment: comment.trim(),
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  const CATEGORY_LABELS = [
    { key: 'cleanliness', label: 'Cleanliness', desc: 'Did the room and bathroom meet high hygiene standards?' },
    { key: 'accuracy', label: 'Accuracy', desc: 'Did photos and room amenities match reality?' },
    { key: 'checkIn', label: 'Check-in', desc: 'How smooth and welcoming was the front desk check-in process?' },
    { key: 'communication', label: 'Communication', desc: 'Was hotel management responsive and helpful?' },
    { key: 'location', label: 'Location', desc: 'Accessibility, safety, and neighborhood atmosphere' },
    { key: 'value', label: 'Value for Money', desc: 'Was the overall stay worth the price paid?' },
  ] as const;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-emerald-100 max-w-xl w-full p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-1.5 text-emerald-800 text-[10px] font-mono uppercase font-bold tracking-widest">
            <Sparkles className="w-3.5 h-3.5" />
            <span>VERIFIED GUEST REVIEW</span>
          </div>
          <h2 className="text-xl font-serif font-medium text-slate-900 mt-1">
            Rate Your Stay at {propertyName}
          </h2>
          {roomTypeName && (
            <span className="text-xs text-slate-500 block mt-0.5">
              Room stayed: {roomTypeName}
            </span>
          )}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Overall Rating Score Chip */}
          <div className="p-4 bg-emerald-50/60 rounded-2xl border border-emerald-200/80 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-800 block">Overall Stay Score</span>
              <span className="text-[10px] text-slate-500">
                Calculated automatically from your category scores
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-white px-3.5 py-1.5 rounded-xl border border-emerald-200 shadow-xs">
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
              <span className="font-serif font-bold text-base text-slate-900">{overallRating}</span>
              <span className="text-xs text-slate-400">/ 5.0</span>
            </div>
          </div>

          {/* 6 Categories Airbnb Rating Steppers */}
          <div className="space-y-3 pt-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-semibold block">
              Airbnb 6-Category Evaluation
            </span>

            {CATEGORY_LABELS.map(({ key, label, desc }) => {
              const currentScore = categories[key];
              return (
                <div
                  key={key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-slate-100 hover:border-emerald-200 transition-colors bg-slate-50/40"
                >
                  <div>
                    <span className="text-xs font-semibold text-slate-800 block">{label}</span>
                    <span className="text-[10px] text-slate-400 block max-w-xs">{desc}</span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setCategoryScore(key, star)}
                        className="p-1 hover:scale-120 transition-transform cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= currentScore
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-mono font-bold text-slate-800 ml-1.5 w-3">
                      {currentScore}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Review Title & Written Feedback */}
          <div className="space-y-3 pt-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                Headline / Title (Optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Unforgettable weekend in the heart of the city!"
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-700 mb-1">
                Your Review *
              </label>
              <textarea
                rows={4}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Describe what you loved, room cleanliness, hotel staff, location highlights, or tips for future guests..."
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700 resize-none"
              />
            </div>
          </div>

          {/* Submit */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-medium shadow-xs transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Publishing...' : 'Publish Verified Review'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
