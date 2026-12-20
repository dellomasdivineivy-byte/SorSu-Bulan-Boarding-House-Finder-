import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  GitCompare,
  MapPin,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { HERO_BOARDING_HOUSE_IMAGE } from '../data/starterBulanListings';
import type { AccountSelection, BoardingHouse } from '../types';
import { ResilientImage } from './ResilientImage';

export type FilterKey =
  | 'all'
  | 'wifi'
  | 'budget'
  | 'submeter'
  | 'available';

export type SortKey = 'recommended' | 'rent_asc' | 'distance' | 'slots';

interface ExplorePageProps {
  listings: BoardingHouse[];
  loading: boolean;
  compareIds: string[];
  isSignedIn: boolean;
  onToggleCompare: (id: string) => void;
  onOpenDetails: (house: BoardingHouse) => void;
  onOpenCompare: () => void;
  onClearCompare: () => void;
  onCreateAccount: (role: AccountSelection) => void;
  onOpenWorkspace: () => void;
}

export const formatPhp = (amount: number | undefined): string =>
  `₱${Number(amount || 0).toLocaleString('en-PH', {
    maximumFractionDigits: 0,
  })}`;

export const ExplorePage: React.FC<ExplorePageProps> = ({
  listings,
  loading,
  compareIds,
  isSignedIn,
  onToggleCompare,
  onOpenDetails,
  onOpenCompare,
  onClearCompare,
  onCreateAccount,
  onOpenWorkspace,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [sortBy, setSortBy] = useState<SortKey>('recommended');

  const compareSet = useMemo(() => new Set(compareIds), [compareIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = listings.filter((item) => {
      if (q) {
        const haystack = [
          item.name,
          item.address,
          item.barangay,
          item.inclusions,
          item.signalNotes,
          item.description,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (filter === 'wifi' && !item.wifiAvailable) return false;
      if (filter === 'budget' && Number(item.monthlyRent) > 1500) return false;
      if (filter === 'submeter' && !item.subMeteredElectricity) return false;
      if (filter === 'available' && Number(item.availableSlots) <= 0) return false;
      return true;
    });

    const sorted = [...result];
    if (sortBy === 'rent_asc') {
      sorted.sort((a, b) => Number(a.monthlyRent) - Number(b.monthlyRent));
    } else if (sortBy === 'distance') {
      sorted.sort(
        (a, b) =>
          (a.distanceMinutes ?? 99) - (b.distanceMinutes ?? 99)
      );
    } else if (sortBy === 'slots') {
      sorted.sort(
        (a, b) => Number(b.availableSlots) - Number(a.availableSlots)
      );
    }
    return sorted;
  }, [listings, query, filter, sortBy]);

  const filterOptions: { key: FilterKey; label: string }[] = [
    { key: 'all', label: 'All Houses' },
    { key: 'available', label: 'Slots Open' },
    { key: 'wifi', label: 'Wi-Fi Ready' },
    { key: 'budget', label: 'Up to ₱1,500' },
    { key: 'submeter', label: 'Sub-Metered' },
  ];

  return (
    <div className="space-y-12 pb-20">
      {/* Split Hero Showcase */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wider uppercase text-indigo-800 mb-3">
                Sorsogon State University · Bulan Campus
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold text-slate-900 tracking-tight leading-[1.12] text-balance mb-4">
                Check rent, inclusions, and vacancy before you walk Bulan.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-2xl mb-7">
                Skip knocking on full houses in the afternoon heat. Compare
                verified monthly rates, Wi-Fi and mobile signal, electricity
                sub-meters, and caretaker contact numbers in one place.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={(e) => e.preventDefault()}
                className="flex flex-col sm:flex-row gap-2.5 max-w-2xl"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by barangay, zone (e.g. Zone 5), or house name..."
                    className="w-full h-11 pl-10 pr-4 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-700 focus:bg-white transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 px-5 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 transition-colors whitespace-nowrap shrink-0"
                >
                  Find Houses
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>Verified caretaker numbers</span>
                <span aria-hidden="true">·</span>
                <span>Live room slot counts</span>
                <span aria-hidden="true">·</span>
                <span>Side-by-side comparison</span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="h-64 sm:h-80 lg:h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <ResilientImage
                  src={HERO_BOARDING_HOUSE_IMAGE}
                  alt="Student boarding house near Sorsogon State University Bulan Campus"
                  className="w-full h-full object-cover"
                  fallbackTitle="SorSu Bulan Campus Housing"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Directory & Filters */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Approved Boarding Houses in Bulan
            </h2>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              Showing {filtered.length} of {listings.length} listings around
              campus
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
              role="group"
              aria-label="Filter boarding houses"
            >
              {filterOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFilter(opt.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === opt.key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sort boarding houses"
                className="h-9 px-2.5 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-700"
              >
                <option value="recommended">Recommended</option>
                <option value="rent_asc">Lowest Rent</option>
                <option value="distance">Closest to Campus</option>
                <option value="slots">Most Slots Open</option>
              </select>
            </label>
          </div>
        </div>

        {/* Listings Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-8">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/2 bg-slate-200 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-100 rounded" />
                  <div className="h-9 w-full bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 bg-white border border-slate-200 rounded-xl p-12 text-center">
            <h3 className="text-base font-bold text-slate-900">
              No matching boarding houses found
            </h3>
            <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
              Try clearing your search keyword or switching filters to inspect
              all approved listings in Bulan.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="mt-4 px-4 py-2 text-sm font-semibold text-indigo-800 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-8">
            {filtered.map((house) => {
              const isSelected = compareSet.has(house.id);
              const slotsOpen = Number(house.availableSlots || 0);
              return (
                <article
                  key={house.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 hover:shadow-sm transition-all"
                >
                  <button
                    type="button"
                    onClick={() => onOpenDetails(house)}
                    className="aspect-[4/3] w-full overflow-hidden bg-slate-100 block text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700"
                  >
                    <ResilientImage
                      src={house.coverPhoto}
                      alt={`${house.name} in ${house.barangay}`}
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                      fallbackTitle={house.name}
                    />
                  </button>

                  <div className="p-5 flex-1 flex flex-col">
                    {/* Clean unboxed metadata with dot separators */}
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{house.barangay || house.address}</span>
                      {house.distanceMinutes && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums shrink-0">
                            {house.distanceMinutes} min walk
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 mt-1.5 leading-snug">
                      {house.name}
                    </h3>

                    <p className="text-sm text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {house.description ||
                        house.inclusions ||
                        'View complete room inclusions, utilities, and caretaker contact details.'}
                    </p>

                    <div className="mt-4 pt-4 border-t border-slate-100 flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-xl font-extrabold text-slate-900 tabular-nums">
                          {formatPhp(house.monthlyRent)}
                        </span>
                        <span className="text-xs text-slate-500"> / month</span>
                      </div>
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          slotsOpen > 0 ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {slotsOpen > 0
                          ? `${slotsOpen} slot${slotsOpen === 1 ? '' : 's'} available`
                          : 'Full occupancy'}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      <span>{house.wifiAvailable ? 'Wi-Fi available' : 'No Wi-Fi listed'}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {house.subMeteredElectricity
                          ? 'Sub-metered power'
                          : 'Shared/included power'}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenDetails(house)}
                        className="flex-1 h-10 px-4 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <span>
                          {slotsOpen > 0 ? 'View & Reserve' : 'View Details'}
                        </span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleCompare(house.id)}
                        className={`h-10 px-3.5 text-xs font-semibold rounded-lg border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                          isSelected
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Selected</span>
                          </>
                        ) : (
                          <>
                            <GitCompare className="w-3.5 h-3.5" />
                            <span>Compare</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Owner & Admin Account Entry Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-800">
              For Landlords & Campus Staff
            </p>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Manage a boarding house or review Bulan listings
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Owners can create an account immediately to post rooms, upload
              kitchen and bathroom photos, and update vacancy slots. Campus
              administrators can request verified reviewer access.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isSignedIn ? (
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="h-10 px-5 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 transition-colors whitespace-nowrap"
              >
                Open Workspace
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onCreateAccount('owner')}
                  className="h-10 px-5 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 transition-colors whitespace-nowrap"
                >
                  Create Owner Account
                </button>
                <button
                  type="button"
                  onClick={() => onCreateAccount('admin')}
                  className="h-10 px-5 text-sm font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  Request Admin Account
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Comparison Dock */}
      {compareIds.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl bg-slate-900 text-white rounded-xl px-4 py-3 shadow-lg flex items-center justify-between gap-4">
          <div className="text-sm font-medium tabular-nums">
            {compareIds.length} of 3 houses selected to compare
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClearCompare}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={onOpenCompare}
              className="px-4 py-1.5 text-xs font-semibold bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg transition-colors whitespace-nowrap"
            >
              Compare Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
