import React, { useState } from 'react';
import { Building2, GraduationCap, ShieldCheck, X } from 'lucide-react';
import { ADMIN_EMAIL } from '../firebase';
import type { AccountSelection } from '../types';

interface AuthOnboardingModalProps {
  mode: 'signin' | 'create' | 'onboarding';
  initialEmail?: string;
  initialDisplayName?: string;
  preselectedRole?: AccountSelection;
  onGoogleSignIn: (selectedRole?: AccountSelection) => Promise<void>;
  onCompleteOnboarding: (data: {
    firstName: string;
    middleName: string;
    lastName: string;
    contactNumber: string;
    role: AccountSelection;
    adminReason?: string;
  }) => Promise<void>;
  onClose: () => void;
}

const ROLE_CARDS: {
  key: AccountSelection;
  title: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    key: 'student',
    title: 'Student',
    desc: 'Browse, compare houses, reserve rooms, and leave reviews.',
    icon: <GraduationCap className="w-4 h-4 shrink-0" />,
  },
  {
    key: 'owner',
    title: 'Boarding House Owner',
    desc: 'Submit listings, upload photos, update room slots, and manage requests.',
    icon: <Building2 className="w-4 h-4 shrink-0" />,
  },
  {
    key: 'admin',
    title: 'Administrator',
    desc: 'Review pending listings, manage users, and oversee Bulan housing data.',
    icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
  },
];

export const AuthOnboardingModal: React.FC<AuthOnboardingModalProps> = ({
  mode,
  initialEmail = '',
  initialDisplayName = '',
  preselectedRole = 'student',
  onGoogleSignIn,
  onCompleteOnboarding,
  onClose,
}) => {
  const [authTab, setAuthTab] = useState<'signin' | 'create'>(
    mode === 'create' ? 'create' : 'signin'
  );
  const parts = initialDisplayName.trim().split(/\s+/);
  const [firstName, setFirstName] = useState(parts[0] || '');
  const [middleName, setMiddleName] = useState('');
  const [lastName, setLastName] = useState(
    parts.length > 1 ? parts.slice(1).join(' ') : ''
  );
  const [contactNumber, setContactNumber] = useState('');
  const [role, setRole] = useState<AccountSelection>(preselectedRole);
  const [adminReason, setAdminReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isPrimaryAdminEmail =
    initialEmail.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  async function handleGoogle() {
    setError('');
    setBusy(true);
    try {
      await onGoogleSignIn(authTab === 'create' ? role : undefined);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const message =
        err instanceof Error ? err.message : 'Unable to sign in with Google.';

      if (code === 'auth/unauthorized-domain' || message.includes('auth/unauthorized-domain')) {
        const host =
          typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setError(
          `Sign-in is blocked because "${host}" is not authorized in Firebase Authentication. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains, then refresh and try again.`
        );
      } else if (code === 'auth/popup-blocked') {
        setError(
          'Your browser blocked the Google Sign-In popup. Please allow popups for this site and try again.'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setError('Sign-in was cancelled before finishing.');
      } else {
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleOnboarding(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!firstName.trim() || !lastName.trim()) {
      setError('First name and last name are required.');
      return;
    }
    if (role === 'admin' && !isPrimaryAdminEmail && adminReason.trim().length < 5) {
      setError(
        'Please briefly describe your campus role or reason for requesting admin access (at least 5 characters).'
      );
      return;
    }
    setBusy(true);
    try {
      await onCompleteOnboarding({
        firstName: firstName.trim(),
        middleName: middleName.trim(),
        lastName: lastName.trim(),
        contactNumber: contactNumber.trim(),
        role,
        adminReason: adminReason.trim(),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save profile.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      onClick={mode !== 'onboarding' ? onClose : undefined}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl space-y-5 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-800">
              SorSu Bulan Account
            </p>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              {mode === 'onboarding'
                ? 'Complete your account setup'
                : authTab === 'create'
                  ? 'Create your account'
                  : 'Sign in to continue'}
            </h2>
          </div>
          {mode !== 'onboarding' && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-700"
              aria-label="Close sign in dialog"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {error && (
          <div className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
            {error}
          </div>
        )}

        {mode !== 'onboarding' ? (
          <div className="space-y-4">
            {/* Segmented Mode Switch */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signin');
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                  authTab === 'signin'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('create');
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                  authTab === 'create'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
            </div>

            {authTab === 'signin' ? (
              <p className="text-sm text-slate-600 leading-relaxed">
                Sign in with your verified Google account to access your
                Student, Owner, or Administrator workspace.
              </p>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-slate-700">
                  Choose the account type you want to create:
                </p>
                <div className="space-y-2">
                  {ROLE_CARDS.map((card) => {
                    const selected = role === card.key;
                    return (
                      <button
                        key={card.key}
                        type="button"
                        onClick={() => setRole(card.key)}
                        className={`w-full text-left p-3 rounded-lg border transition-colors flex items-start gap-3 ${
                          selected
                            ? 'bg-indigo-50 border-indigo-700 text-indigo-950'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className={`mt-0.5 ${
                            selected ? 'text-indigo-800' : 'text-slate-400'
                          }`}
                        >
                          {card.icon}
                        </span>
                        <span>
                          <span className="block text-sm font-bold leading-tight">
                            {card.title}
                          </span>
                          <span className="block text-xs text-slate-600 mt-0.5 leading-snug">
                            {card.desc}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {role === 'admin' && (
                  <p className="text-xs text-slate-500 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    New Administrator accounts require approval from an existing
                    verified admin for platform security.
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full h-11 px-4 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 disabled:opacity-60 transition-colors"
            >
              {busy
                ? 'Opening Google Sign-In...'
                : authTab === 'create'
                  ? `Create ${
                      role === 'owner'
                        ? 'Owner'
                        : role === 'admin'
                          ? 'Admin'
                          : 'Student'
                    } Account with Google`
                  : 'Continue with Google'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleOnboarding} className="space-y-4">
            <p className="text-xs text-slate-500">
              Signed in as{' '}
              <strong className="text-slate-800">{initialEmail}</strong>. Confirm
              your account type and personal details below.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Account Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {ROLE_CARDS.map((card) => (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => setRole(card.key)}
                    className={`h-10 px-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                      role === card.key
                        ? 'bg-indigo-800 text-white border-indigo-800'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {card.key === 'owner'
                      ? 'Owner'
                      : card.key === 'admin'
                        ? 'Admin'
                        : 'Student'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  First Name *
                </label>
                <input
                  required
                  maxLength={40}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Last Name *
                </label>
                <input
                  required
                  maxLength={40}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Middle Name (optional)
                </label>
                <input
                  maxLength={40}
                  value={middleName}
                  onChange={(e) => setMiddleName(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Number
                </label>
                <input
                  type="tel"
                  maxLength={15}
                  placeholder="09XXXXXXXXX"
                  value={contactNumber}
                  onChange={(e) =>
                    setContactNumber(e.target.value.replace(/[^\d+\- ]/g, ''))
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                />
              </div>
            </div>

            {role === 'admin' && !isPrimaryAdminEmail && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Campus Role / Reason for Admin Access *
                </label>
                <textarea
                  required
                  rows={2}
                  minLength={5}
                  maxLength={300}
                  value={adminReason}
                  onChange={(e) => setAdminReason(e.target.value)}
                  placeholder="e.g. SorSu Bulan Housing Coordinator, Student Affairs staff..."
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Your account will be created right away and your admin request
                  will appear in the Approvals queue for an existing admin.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full h-11 px-4 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 disabled:opacity-60 transition-colors"
            >
              {busy
                ? 'Saving Account...'
                : role === 'admin' && !isPrimaryAdminEmail
                  ? 'Create Account & Request Admin Access'
                  : 'Finish Setup'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
