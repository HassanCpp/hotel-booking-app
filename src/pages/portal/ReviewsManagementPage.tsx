import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../api/client';
import {
  Star,
  MessageSquare,
  Send,
  CheckCircle2,
  AlertCircle,
  ThumbsUp,
} from 'lucide-react';

interface ReviewCategoryRatings {
  cleanliness: number;
  accuracy: number;
  checkIn: number;
  communication: number;
  location: number;
  value: number;
}

interface ReviewHotelReply {
  comment: string;
  repliedAt: string;
  repliedByName: string;
}

interface ReviewItem {
  _id: string;
  propertyId: { _id: string; name: string; slug: string; coverImage?: string };
  roomTypeId?: { _id: string; name: string };
  roomTypeName?: string;
  guestName: string;
  guestCountry?: string;
  guestAvatar?: string;
  stayDate: string;
  overallRating: number;
  categories: ReviewCategoryRatings;
  title?: string;
  comment: string;
  hotelReply?: ReviewHotelReply;
  status: string;
  createdAt: string;
}

interface PropertyOption {
  _id: string;
  name: string;
}

export const ReviewsManagementPage: React.FC = () => {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [properties, setProperties] = useState<PropertyOption[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('ALL');
  const [ratingFilter, setRatingFilter] = useState<string>('ALL');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Reply drawer/input state
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>('');
  const [isSubmittingReply, setIsSubmittingReply] = useState<boolean>(false);

  const fetchProperties = async () => {
    try {
      const res = await api.get('/portal/properties');
      setProperties(res.data.data.properties || []);
    } catch (err: any) {
      console.error('Failed to load properties', err);
    }
  };

  const fetchReviews = useCallback(async () => {
    setIsLoading(true);
    try {
      const url =
        selectedPropertyId !== 'ALL'
          ? `/portal/reviews?propertyId=${selectedPropertyId}`
          : '/portal/reviews';
      const res = await api.get(url);
      setReviews(res.data.data.reviews || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load guest reviews');
    } finally {
      setIsLoading(false);
    }
  }, [selectedPropertyId]);

  useEffect(() => {
    fetchProperties();
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handlePostReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    setIsSubmittingReply(true);

    try {
      const res = await api.post(`/portal/reviews/${reviewId}/reply`, {
        comment: replyText.trim(),
      });

      setSuccessMsg('Your reply has been posted publicly to the marketplace.');
      setReplyingReviewId(null);
      setReplyText('');

      // Update in state
      setReviews((prev) =>
        prev.map((r) => (r._id === reviewId ? res.data.data.review : r))
      );

      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to submit response');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const filteredReviews = reviews.filter((r) => {
    if (ratingFilter === '5') return r.overallRating >= 4.9;
    if (ratingFilter === '4') return r.overallRating >= 3.9 && r.overallRating < 4.9;
    if (ratingFilter === 'BELOW_4') return r.overallRating < 3.9;
    return true;
  });

  // Calculate quick summary metrics
  const totalReviews = reviews.length;
  const averageRating = totalReviews
    ? (reviews.reduce((acc, r) => acc + r.overallRating, 0) / totalReviews).toFixed(1)
    : '0.0';
  const repliedCount = reviews.filter((r) => Boolean(r.hotelReply?.comment)).length;
  const responseRate = totalReviews ? Math.round((repliedCount / totalReviews) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-800 font-semibold">
            GUEST SATISFACTION & REPUTATION
          </span>
          <h1 className="text-2xl font-serif text-slate-900 font-medium">Guest Reviews & Ratings</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            100% verified stay feedback across the 6 Airbnb hospitality categories. Reply publicly to build trust.
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <select
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="px-3 py-2 bg-white border border-emerald-200/80 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-700"
          >
            <option value="ALL">All Properties</option>
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-emerald-200/80 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-emerald-700"
          >
            <option value="ALL">All Ratings</option>
            <option value="5">★ 5 Stars (Exceptional)</option>
            <option value="4">★ 4 Stars (Good)</option>
            <option value="BELOW_4">★ &lt; 4 Stars (Needs Attention)</option>
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-emerald-100/80 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-medium">
              Average Rating
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-2xl font-serif font-bold text-slate-900">{averageRating}</span>
              <span className="text-xs text-slate-400 font-sans">/ 5.0</span>
            </div>
            <span className="text-[10px] text-slate-500 block">From {totalReviews} verified stays</span>
          </div>
        </div>

        <div className="bg-white border border-emerald-100/80 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
            <ThumbsUp className="w-6 h-6 text-emerald-700" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-medium">
              Response Rate
            </span>
            <span className="text-2xl font-serif font-bold text-slate-900 mt-0.5 block">
              {responseRate}%
            </span>
            <span className="text-[10px] text-slate-500 block">
              {repliedCount} of {totalReviews} replied
            </span>
          </div>
        </div>

        <div className="bg-white border border-emerald-100/80 rounded-2xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-slate-50 text-slate-700 flex items-center justify-center shrink-0">
            <MessageSquare className="w-6 h-6 text-slate-600" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-medium">
              Pending Replies
            </span>
            <span className="text-2xl font-serif font-bold text-slate-900 mt-0.5 block">
              {totalReviews - repliedCount}
            </span>
            <span className="text-[10px] text-slate-500 block">Awaiting management acknowledgement</span>
          </div>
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

      {/* Reviews List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="py-16 text-center text-xs text-slate-400 bg-white rounded-2xl border border-emerald-100/80">
            Loading verified reviews...
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-emerald-100/80">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center justify-center mx-auto mb-3">
              <Star className="w-6 h-6" />
            </div>
            <h3 className="font-serif text-base text-slate-800 font-medium">No Reviews Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Guest reviews will appear here once guests complete their checked-out stays and leave feedback.
            </p>
          </div>
        ) : (
          filteredReviews.map((rev) => (
            <div
              key={rev._id}
              className="bg-white border border-emerald-100/80 rounded-2xl p-6 shadow-xs hover:border-emerald-200 transition-all"
            >
              {/* Review Card Header */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 font-serif font-bold text-sm flex items-center justify-center shrink-0 border border-emerald-200">
                    {rev.guestName ? rev.guestName[0].toUpperCase() : 'G'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-slate-900 text-sm">{rev.guestName}</h4>
                      {rev.guestCountry && (
                        <span className="text-[11px] text-slate-400">· {rev.guestCountry}</span>
                      )}
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-mono uppercase bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
                        Verified Stay
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                      <span>{rev.propertyId?.name}</span>
                      {rev.roomTypeName && <span>· {rev.roomTypeName}</span>}
                      <span>· Stayed {new Date(rev.stayDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</span>
                    </div>
                  </div>
                </div>

                {/* Score Pill */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-xl">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                    <span className="font-serif font-bold text-slate-900 text-sm">
                      {rev.overallRating.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 6 Category Progress Pills (Airbnb Style) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 py-4 border-b border-slate-100 bg-slate-50/50 -mx-6 px-6">
                {[
                  { label: 'Cleanliness', val: rev.categories.cleanliness },
                  { label: 'Accuracy', val: rev.categories.accuracy },
                  { label: 'Check-in', val: rev.categories.checkIn },
                  { label: 'Communication', val: rev.categories.communication },
                  { label: 'Location', val: rev.categories.location },
                  { label: 'Value', val: rev.categories.value },
                ].map((cat) => (
                  <div key={cat.label} className="bg-white p-2 rounded-xl border border-slate-200/70">
                    <span className="text-[10px] text-slate-500 block truncate">{cat.label}</span>
                    <div className="flex items-center justify-between mt-1">
                      <div className="h-1.5 flex-1 bg-slate-100 rounded-full overflow-hidden mr-2">
                        <div
                          className="h-full bg-emerald-700 rounded-full"
                          style={{ width: `${(cat.val / 5) * 100}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-slate-800">
                        {cat.val}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Review Comment */}
              <div className="py-4">
                {rev.title && (
                  <h5 className="font-serif font-medium text-slate-900 text-sm mb-1.5">
                    "{rev.title}"
                  </h5>
                )}
                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {rev.comment}
                </p>
              </div>

              {/* Existing Hotel Reply */}
              {rev.hotelReply?.comment ? (
                <div className="mt-3 bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-emerald-900">
                        Response from Property Host
                      </span>
                      <span className="text-[10px] text-slate-400">
                        · {new Date(rev.hotelReply.repliedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-emerald-900 leading-relaxed">
                    {rev.hotelReply.comment}
                  </p>
                </div>
              ) : replyingReviewId === rev._id ? (
                /* Inline Reply Form */
                <div className="mt-3 bg-slate-50 border border-emerald-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-800">
                      Write Public Host Response
                    </span>
                    <button
                      onClick={() => {
                        setReplyingReviewId(null);
                        setReplyText('');
                      }}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Thank the guest for their feedback and address any specific details mentioned..."
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-700"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      disabled={isSubmittingReply || !replyText.trim()}
                      onClick={() => handlePostReply(rev._id)}
                      className="px-4 py-1.5 bg-emerald-800 text-white rounded-xl text-xs font-medium hover:bg-emerald-900 transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmittingReply ? 'Posting...' : 'Post Public Response'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Reply Button */
                <div className="mt-2 pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={() => {
                      setReplyingReviewId(rev._id);
                      setReplyText('');
                    }}
                    className="text-xs font-medium text-emerald-800 hover:text-emerald-900 hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Reply to Guest</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
