import React from 'react';
import { ArrowLeft } from 'lucide-react';
import type { AccountSelection } from '../types';

interface AboutPageProps {
  onExplore: () => void;
  onCreateAccount?: (role: AccountSelection) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  onExplore,
  onCreateAccount,
}) => {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-20 space-y-10">
      <button
        type="button"
        onClick={onExplore}
        className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-800 hover:text-indigo-900"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Explore</span>
      </button>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-800">
          Sorsogon State University – Bulan Campus
        </p>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
          Why we built the SorSu Bulan Boarding House Finder
        </h1>
        <p className="text-base text-slate-600 leading-relaxed max-w-3xl">
          First-year college students moving to Bulan often spend an entire day
          walking from zone to zone in the heat, paying tricycle fares only to
          discover that rooms are full, overpriced, or lack reliable signal and
          Wi-Fi. This platform brings verified housing details online before you
          visit.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <p className="text-xs font-semibold text-indigo-800">
            01. Verified Availability
          </p>
          <h2 className="text-lg font-bold text-slate-900">
            Know open slots upfront
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Owners update room capacities and slot counts so students avoid
            repeatedly knocking on full boarding houses.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <p className="text-xs font-semibold text-indigo-800">
            02. Complete Information
          </p>
          <h2 className="text-lg font-bold text-slate-900">
            Direct caretaker contacts
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every approved listing surfaces monthly rent, caretaker phone
            numbers, room photos, and shared kitchen or bathroom views.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <p className="text-xs font-semibold text-indigo-800">
            03. Budget & Needs Match
          </p>
          <h2 className="text-lg font-bold text-slate-900">
            Compare before choosing
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Compare up to three boarding houses side by side across rent,
            Wi-Fi and mobile signal, electricity sub-meters, and student
            feedback.
          </p>
        </div>
      </div>

      <div className="bg-slate-100 border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Ready to compare options near campus?
          </h3>
          <p className="text-sm text-slate-600 mt-0.5">
            Information is maintained by owners and reviewed by campus admins;
            confirm final deposit terms directly with the caretaker.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onCreateAccount && (
            <>
              <button
                type="button"
                onClick={() => onCreateAccount('owner')}
                className="h-10 px-4 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                Create Owner Account
              </button>
              <button
                type="button"
                onClick={() => onCreateAccount('admin')}
                className="h-10 px-4 text-sm font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 whitespace-nowrap"
              >
                Request Admin Account
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onExplore}
            className="h-10 px-5 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 whitespace-nowrap"
          >
            Browse Boarding Houses
          </button>
        </div>
      </div>
    </div>
  );
};
