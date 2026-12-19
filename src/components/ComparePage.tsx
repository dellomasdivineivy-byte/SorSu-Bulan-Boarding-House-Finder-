import React from 'react';
import { ArrowLeft, X } from 'lucide-react';
import type { BoardingHouse } from '../types';
import { formatPhp } from './ExplorePage';
import { ResilientImage } from './ResilientImage';

interface ComparePageProps {
  houses: BoardingHouse[];
  onRemove: (id: string) => void;
  onOpenDetails: (house: BoardingHouse) => void;
  onBack: () => void;
}

export const ComparePage: React.FC<ComparePageProps> = ({
  houses,
  onRemove,
  onOpenDetails,
  onBack,
}) => {
  const rows: { label: string; render: (h: BoardingHouse) => React.ReactNode }[] = [
    {
      label: 'Monthly Rent',
      render: (h) => (
        <span className="font-bold text-slate-900 tabular-nums">
          {formatPhp(h.monthlyRent)} / month
        </span>
      ),
    },
    {
      label: 'Barangay / Zone',
      render: (h) => h.barangay || 'Not listed',
    },
    {
      label: 'Address',
      render: (h) => h.address,
    },
    {
      label: 'Distance to Campus',
      render: (h) =>
        h.distanceMinutes ? (
          <span className="tabular-nums">{h.distanceMinutes} min walk</span>
        ) : (
          'Not specified'
        ),
    },
    {
      label: 'Available Slots',
      render: (h) => (
        <span
          className={`font-semibold tabular-nums ${
            Number(h.availableSlots) > 0 ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          {h.availableSlots} slot{Number(h.availableSlots) === 1 ? '' : 's'}
        </span>
      ),
    },
    {
      label: 'Wi-Fi Availability',
      render: (h) => (h.wifiAvailable ? 'Available' : 'Not listed'),
    },
    {
      label: 'Mobile Signal Notes',
      render: (h) => h.signalNotes || 'Not specified',
    },
    {
      label: 'Electricity Meter',
      render: (h) =>
        h.subMeteredElectricity
          ? 'Individual sub-meter'
          : 'Shared / included',
    },
    {
      label: 'Inclusions',
      render: (h) => h.inclusions || 'Not listed',
    },
    {
      label: 'Room Condition',
      render: (h) => h.roomCondition || 'Not listed',
    },
    {
      label: 'Curfew / Gate Policy',
      render: (h) => h.curfewNotes || 'Ask caretaker',
    },
    {
      label: 'Caretaker Contact',
      render: (h) => (
        <span className="font-semibold tabular-nums">
          {h.contactNumber || 'Contact via reservation'}
        </span>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-800 hover:text-indigo-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to listings</span>
      </button>

      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Compare Boarding Houses
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Side-by-side comparison of rent, inclusions, signal, and availability
          before visiting.
        </p>
      </div>

      {houses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm text-slate-600">
            Select up to 3 boarding houses from the Explore directory to compare
            them side by side.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-4 h-10 px-4 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900"
          >
            Browse Listings
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-slate-500 w-48 align-top">
                  Criteria
                </th>
                {houses.map((house) => (
                  <th key={house.id} className="p-4 align-top min-w-[210px]">
                    <div className="space-y-3">
                      <div className="aspect-[4/3] w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                        <ResilientImage
                          src={house.coverPhoto}
                          alt={house.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenDetails(house)}
                          className="text-sm font-bold text-slate-900 hover:text-indigo-800 text-left"
                        >
                          {house.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(house.id)}
                          aria-label={`Remove ${house.name} from comparison`}
                          className="p-1 text-slate-400 hover:text-slate-700 shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-slate-50/70">
                  <td className="p-4 font-semibold text-slate-900 align-top">
                    {row.label}
                  </td>
                  {houses.map((house) => (
                    <td key={house.id} className="p-4 align-top leading-relaxed">
                      {row.render(house)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
