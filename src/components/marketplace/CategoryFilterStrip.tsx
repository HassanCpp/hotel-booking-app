import React from 'react';
import {
  Compass,
  Crown,
  Building,
  Mountain,
  Palmtree,
  Waves,
  Sparkles,
  Users,
  Home,
  Tent,
} from 'lucide-react';

interface CategoryFilterStripProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

const CATEGORIES = [
  { id: 'ALL', name: 'All Stays', icon: Compass },
  { id: 'BOUTIQUE', name: 'Boutique', icon: Sparkles },
  { id: 'LUXURY', name: 'Luxury Suite', icon: Crown },
  { id: 'VILLA', name: 'Villas & Penthouses', icon: Home },
  { id: 'RESORT', name: 'Resort & Spa', icon: Palmtree },
  { id: 'MOUNTAIN', name: 'Mountain & Valley', icon: Mountain },
  { id: 'GLAMPING', name: 'Domes & Lodges', icon: Tent },
  { id: 'CITY_CENTER', name: 'Metropolitan', icon: Building },
  { id: 'POOL', name: 'Poolside', icon: Waves },
  { id: 'FAMILY', name: 'Family Friendly', icon: Users },
];

export const CategoryFilterStrip: React.FC<CategoryFilterStripProps> = ({
  selectedCategory,
  onSelectCategory,
}) => {
  return (
    <div className="w-full border-b border-emerald-100/70 bg-white sticky top-16 z-20 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-start md:justify-center gap-6 overflow-x-auto py-3 no-scrollbar scroll-smooth">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-all cursor-pointer shrink-0 ${
                  isSelected
                    ? 'border-emerald-800 text-emerald-900 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-transform ${
                    isSelected ? 'text-emerald-800 scale-110' : 'text-slate-400'
                  }`}
                />
                <span className="text-[11px] whitespace-nowrap">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
