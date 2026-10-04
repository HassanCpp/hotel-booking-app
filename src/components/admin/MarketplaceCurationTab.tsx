import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  Sparkles,
  Plus,
  Trash2,
  X,
  Star,
  Globe,
  Building2,
} from 'lucide-react';

interface DestinationItem {
  _id: string;
  city: string;
  country: string;
  countryCode: string;
  subtitle: string;
  coverImage: string;
  displayOrder: number;
  targetCountries: string[];
  isActive: boolean;
  isPopular: boolean;
}

interface PropertyItem {
  _id: string;
  name: string;
  hotelAccountId: { _id: string; name: string } | string;
  address: {
    city: string;
    country: string;
  };
  propertyType: string;
  averageRating: number;
  reviewCount: number;
  coverImage?: string;
  isFeaturedOnHome?: boolean;
  featuredPriority?: number;
  status: string;
}

export const MarketplaceCurationTab: React.FC = () => {
  const [destinations, setDestinations] = useState<DestinationItem[]>([]);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // New Destination Form Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [formCity, setFormCity] = useState('');
  const [formCountry, setFormCountry] = useState('Pakistan');
  const [formCountryCode, setFormCountryCode] = useState('PK');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formCoverImage, setFormCoverImage] = useState('');
  const [formDisplayOrder, setFormDisplayOrder] = useState<number>(0);
  const [formTargetCountries, setFormTargetCountries] = useState('PK, ALL');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [destRes, propRes] = await Promise.all([
        api.get('/admin/destinations'),
        api.get('/marketplace/properties?limit=50'),
      ]);

      setDestinations(destRes.data.data.destinations || []);
      setProperties(propRes.data.data.properties || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load curation data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateDestination = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCity.trim() || !formCountry.trim() || !formCoverImage.trim()) {
      setError('Please fill in city, country, and cover image URL');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const targets = formTargetCountries
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      await api.post('/admin/destinations', {
        city: formCity.trim(),
        country: formCountry.trim(),
        countryCode: formCountryCode.trim().toUpperCase(),
        subtitle: formSubtitle.trim(),
        coverImage: formCoverImage.trim(),
        displayOrder: formDisplayOrder,
        targetCountries: targets.length > 0 ? targets : ['ALL'],
        isActive: true,
        isPopular: true,
      });

      setSuccessMsg(`Destination "${formCity}" added successfully.`);
      setIsAddModalOpen(false);
      // Reset form
      setFormCity('');
      setFormSubtitle('');
      setFormCoverImage('');
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create destination');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleDestinationActive = async (dest: DestinationItem) => {
    try {
      await api.patch(`/admin/destinations/${dest._id}`, {
        isActive: !dest.isActive,
      });
      setDestinations((prev) =>
        prev.map((d) => (d._id === dest._id ? { ...d, isActive: !d.isActive } : d))
      );
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update destination');
    }
  };

  const handleDeleteDestination = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete destination "${name}"?`)) return;

    try {
      await api.delete(`/admin/destinations/${id}`);
      setDestinations((prev) => prev.filter((d) => d._id !== id));
      setSuccessMsg(`Destination "${name}" removed.`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete destination');
    }
  };

  const handleTogglePropertyFeature = async (prop: PropertyItem) => {
    const newFeatured = !prop.isFeaturedOnHome;
    try {
      await api.patch(`/admin/properties/${prop._id}/feature`, {
        isFeaturedOnHome: newFeatured,
        featuredPriority: newFeatured ? 1 : 0,
      });

      setProperties((prev) =>
        prev.map((p) =>
          p._id === prop._id
            ? { ...p, isFeaturedOnHome: newFeatured, featuredPriority: newFeatured ? 1 : 0 }
            : p
        )
      );

      setSuccessMsg(
        newFeatured
          ? `Property "${prop.name}" is now featured on the homepage.`
          : `Property "${prop.name}" removed from featured homepage slots.`
      );
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update property feature status');
    }
  };

  return (
    <div className="space-y-10">
      {/* Top Header & Overview */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-emerald-800 font-semibold mb-1">
            <Globe className="w-3.5 h-3.5" />
            <span>HOMEPAGE & GEO-CURATION CMS</span>
          </div>
          <h2 className="text-2xl font-serif font-medium text-stone-900">
            Marketplace Curation & Discovery
          </h2>
          <p className="text-xs text-stone-500 mt-1 max-w-2xl">
            Control which destinations and hotels are spotlighted on the home page. Configure
            geo-targeted cities to personalize visitor landing feeds.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Featured Destination</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-rose-500 font-bold ml-4">
            ×
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center justify-between">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-500 font-bold ml-4">
            ×
          </button>
        </div>
      )}

      {/* SECTION 1: Featured Destinations Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-serif font-medium text-stone-900">
              Curated Destination Cities ({destinations.length})
            </h3>
            <p className="text-xs text-stone-500">
              Visitors see these destination cards on the homepage. Filtered automatically by visitor's country.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-stone-400">Loading destinations...</div>
        ) : destinations.length === 0 ? (
          <div className="p-8 text-center bg-white border border-stone-200 rounded-2xl text-xs text-stone-500">
            No curated destinations yet. Click "Add Featured Destination" to create one.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {destinations.map((dest) => (
              <div
                key={dest._id}
                className={`relative rounded-2xl overflow-hidden border bg-white shadow-xs transition-all ${
                  dest.isActive ? 'border-stone-200' : 'border-stone-200 opacity-60'
                }`}
              >
                <div className="relative aspect-16/10 overflow-hidden bg-stone-100">
                  <img
                    src={dest.coverImage}
                    alt={dest.city}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-transparent to-transparent" />
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleDestinationActive(dest)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider backdrop-blur-md cursor-pointer border ${
                        dest.isActive
                          ? 'bg-emerald-600/90 text-white border-emerald-400'
                          : 'bg-stone-800/80 text-stone-300 border-stone-600'
                      }`}
                    >
                      {dest.isActive ? 'Active' : 'Hidden'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteDestination(dest._id, dest.city)}
                      className="w-6 h-6 rounded-full bg-stone-900/70 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition-colors"
                      title="Delete destination"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="absolute bottom-2.5 left-3 text-white">
                    <span className="text-[10px] font-mono text-emerald-300 uppercase tracking-widest block">
                      {dest.country} ({dest.countryCode})
                    </span>
                    <h4 className="font-serif text-lg font-bold leading-tight">{dest.city}</h4>
                  </div>
                </div>

                <div className="p-3 text-xs space-y-2">
                  <p className="text-stone-600 text-[11px] truncate">{dest.subtitle || 'No subtitle'}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-[10px] font-mono text-stone-500">
                    <span>Target: {dest.targetCountries?.join(', ') || 'ALL'}</span>
                    <span>Order: #{dest.displayOrder}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: Featured Properties on Home Feed */}
      <div className="space-y-4 pt-6 border-t border-stone-200">
        <div>
          <h3 className="text-base font-serif font-medium text-stone-900">
            Featured Spotlight Properties ({properties.filter((p) => p.isFeaturedOnHome).length} Featured)
          </h3>
          <p className="text-xs text-stone-500">
            Properties marked as "Featured" appear in the exclusive Editor's Spotlight carousel at the top of the homepage.
          </p>
        </div>

        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-50 border-b border-stone-200 text-[10px] font-mono uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3 text-center">Homepage Spotlight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-700">
                {properties.map((prop) => (
                  <tr key={prop._id} className="hover:bg-stone-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {prop.coverImage ? (
                          <img
                            src={prop.coverImage}
                            alt=""
                            className="w-10 h-10 rounded-xl object-cover border border-stone-200 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-stone-100 flex items-center justify-center shrink-0">
                            <Building2 className="w-5 h-5 text-stone-400" />
                          </div>
                        )}
                        <div>
                          <span className="font-semibold text-stone-900 block">{prop.name}</span>
                          <span className="text-[10px] font-mono text-stone-400">
                            {typeof prop.hotelAccountId === 'object' ? prop.hotelAccountId.name : 'Hotel'}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {prop.address.city}, {prop.address.country}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-stone-500">
                      {prop.propertyType}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 font-semibold text-stone-900">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        <span>{prop.averageRating?.toFixed(1) || '0.0'}</span>
                        <span className="text-[10px] text-stone-400 font-normal">
                          ({prop.reviewCount || 0})
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleTogglePropertyFeature(prop)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer border transition-colors ${
                          prop.isFeaturedOnHome
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                            : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                        }`}
                      >
                        <Sparkles
                          className={`w-3.5 h-3.5 ${
                            prop.isFeaturedOnHome ? 'text-amber-500 fill-amber-400' : 'text-stone-400'
                          }`}
                        />
                        <span>{prop.isFeaturedOnHome ? 'Featured' : 'Make Featured'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* MODAL: Add New Curated Destination */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h3 className="font-serif text-lg font-medium text-stone-900">
                  Add Curated Destination
                </h3>
                <p className="text-xs text-stone-500">
                  This card will be featured on the marketplace homepage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDestination} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-stone-600 mb-1">
                    City Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    placeholder="e.g. Lahore"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-stone-600 mb-1">
                    Country *
                  </label>
                  <input
                    type="text"
                    required
                    value={formCountry}
                    onChange={(e) => setFormCountry(e.target.value)}
                    placeholder="e.g. Pakistan"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-stone-600 mb-1">
                    Country Code (2 Letters) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={2}
                    value={formCountryCode}
                    onChange={(e) => setFormCountryCode(e.target.value.toUpperCase())}
                    placeholder="e.g. PK"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono uppercase focus:outline-none focus:border-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-stone-600 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={formDisplayOrder}
                    onChange={(e) => setFormDisplayOrder(parseInt(e.target.value, 10) || 0)}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-stone-600 mb-1">
                  Tagline / Subtitle
                </label>
                <input
                  type="text"
                  value={formSubtitle}
                  onChange={(e) => setFormSubtitle(e.target.value)}
                  placeholder="e.g. Cultural Capital & MM Alam Road"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-stone-600 mb-1">
                  Cover Photo Image URL *
                </label>
                <input
                  type="url"
                  required
                  value={formCoverImage}
                  onChange={(e) => setFormCoverImage(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-emerald-700"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-stone-600 mb-1">
                  Target Visitor Countries (Comma-separated)
                </label>
                <input
                  type="text"
                  value={formTargetCountries}
                  onChange={(e) => setFormTargetCountries(e.target.value)}
                  placeholder="PK, ALL"
                  className="w-full px-3 py-2 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono uppercase focus:outline-none focus:border-emerald-700"
                />
                <span className="text-[10px] text-stone-400 mt-1 block">
                  Example: "PK, ALL" (shows for Pakistani visitors and global fallback).
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-stone-200 rounded-xl text-xs text-stone-600 hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? 'Saving...' : 'Save Destination'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
