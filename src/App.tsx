import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { X } from 'lucide-react';
import { AboutPage } from './components/AboutPage';
import {
  AuthOnboardingModal,
  type RegistrationDraft,
} from './components/AuthOnboardingModal';
import { ComparePage } from './components/ComparePage';
import { ExplorePage } from './components/ExplorePage';
import { ListingDetailPage } from './components/ListingDetailPage';
import { WorkspacePage } from './components/WorkspacePage';
import { STARTER_HOUSES } from './data/starterBulanListings';
import { ADMIN_EMAIL, auth, googleProvider } from './firebase';
import {
  checkIsAdminRecord,
  fetchApprovedBoardingHouses,
  fetchMyAdminRequest,
  fetchStudentReservations,
  fetchUserAccount,
  saveUserAccount,
  submitAdminRequest,
} from './services/boardingHouseService';
import type {
  AccountSelection,
  AdminRequest,
  BoardingHouse,
  ReservationItem,
  UserPrivateInfo,
  UserProfile,
  UserRole,
} from './types';

type ViewName = 'explore' | 'details' | 'compare' | 'workspace' | 'about';

export default function App() {
  const [view, setView] = useState<ViewName>('explore');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [userPrivate, setUserPrivate] = useState<UserPrivateInfo | null>(null);
  const [isAdminRecord, setIsAdminRecord] = useState(false);
  const [myAdminRequest, setMyAdminRequest] = useState<AdminRequest | null>(null);

  const [authModalMode, setAuthModalMode] = useState<
    'signin' | 'create' | 'onboarding' | null
  >(null);
  const [pendingRole, setPendingRole] = useState<AccountSelection>('student');
  const [pendingDraft, setPendingDraft] = useState<RegistrationDraft | null>(
    null
  );
  const pendingDraftRef = useRef<RegistrationDraft | null>(null);

  const [firestoreListings, setFirestoreListings] = useState<BoardingHouse[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [selectedHouse, setSelectedHouse] = useState<BoardingHouse | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [myReservations, setMyReservations] = useState<ReservationItem[]>([]);

  const [banner, setBanner] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  const notify = useCallback((text: string, isError = false) => {
    setBanner({ text, isError });
  }, []);

  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(timer);
  }, [banner]);

  const loadDirectory = useCallback(async () => {
    setLoadingListings(true);
    try {
      const docs = await fetchApprovedBoardingHouses();
      setFirestoreListings(docs);
      setSelectedHouse((prev) => {
        if (!prev) return prev;
        const fresh = docs.find((d) => d.id === prev.id);
        return fresh ?? prev;
      });
    } catch (err) {
      notify(
        err instanceof Error
          ? err.message
          : 'Unable to load boarding house listings.',
        true
      );
    } finally {
      setLoadingListings(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setUserProfile(null);
        setUserPrivate(null);
        setIsAdminRecord(false);
        setMyAdminRequest(null);
        setMyReservations([]);
        setAuthReady(true);
        return;
      }

      try {
        const [{ profile, privateInfo }, reservations, adminExists, adminReq] =
          await Promise.all([
            fetchUserAccount(fbUser.uid),
            fetchStudentReservations(fbUser.uid),
            checkIsAdminRecord(fbUser.uid),
            fetchMyAdminRequest(fbUser.uid).catch(() => null),
          ]);
        setUserProfile(profile);
        setUserPrivate(privateInfo);
        setMyReservations(reservations);
        setIsAdminRecord(adminExists);
        setMyAdminRequest(adminReq);

        const isExistingProfileComplete = Boolean(
          profile &&
            profile.firstName.trim().length >= 2 &&
            profile.lastName.trim().length >= 2 &&
            (privateInfo?.contactNumber?.replace(/\D/g, '').length ?? 0) >= 10
        );

        if (!isExistingProfileComplete) {
          const draft = pendingDraftRef.current;
          if (!profile && draft) {
            try {
              await finalizeRegistration(fbUser, draft, adminExists, true);
              pendingDraftRef.current = null;
              setPendingDraft(null);
            } catch {
              setAuthModalMode('onboarding');
            }
          } else {
            if (profile && !draft) {
              setPendingDraft({
                firstName: profile.firstName || '',
                middleName: profile.middleName || '',
                lastName: profile.lastName || '',
                contactNumber: privateInfo?.contactNumber || '',
                role: profile.role,
                adminReason: adminReq?.reason || '',
              });
            }
            setAuthModalMode('onboarding');
          }
        } else {
          pendingDraftRef.current = null;
          setPendingDraft(null);
          setAuthModalMode(null);
        }
      } catch (err) {
        notify(
          err instanceof Error ? err.message : 'Unable to load account.',
          true
        );
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notify]);

  const displayListings = useMemo(() => {
    const existingIds = new Set(firestoreListings.map((h) => h.id));
    const missingStarters = STARTER_HOUSES.filter((h) => !existingIds.has(h.id));
    return [...firestoreListings, ...missingStarters];
  }, [firestoreListings]);

  const compareHouses = useMemo(
    () => displayListings.filter((h) => compareIds.includes(h.id)),
    [displayListings, compareIds]
  );

  const isPrimaryAdminEmail = Boolean(
    firebaseUser?.email &&
      firebaseUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
      firebaseUser.emailVerified
  );

  const isProfileComplete = Boolean(
    firebaseUser &&
      userProfile &&
      userProfile.firstName.trim().length >= 2 &&
      userProfile.lastName.trim().length >= 2 &&
      (userPrivate?.contactNumber?.replace(/\D/g, '').length ?? 0) >= 10
  );

  const isAdmin =
    isProfileComplete && (isPrimaryAdminEmail || isAdminRecord);

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 3) {
        notify('You can compare up to 3 boarding houses at once.', true);
        return prev;
      }
      return [...prev, id];
    });
  }

  function openCreateAccount(role: AccountSelection) {
    setPendingRole(role);
    setPendingDraft(null);
    pendingDraftRef.current = null;
    setAuthModalMode('create');
  }

  const finalizeRegistration = useCallback(
    async (
      fbUser: User,
      data: RegistrationDraft,
      existingAdminRecord: boolean,
      isNewAccount: boolean
    ) => {
      const digits = data.contactNumber.replace(/\D/g, '');
      const isPrimary = Boolean(
        fbUser.email &&
          fbUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
          fbUser.emailVerified
      );
      if (
        data.firstName.trim().length < 2 ||
        data.lastName.trim().length < 2 ||
        digits.length < 10 ||
        digits.length > 13 ||
        (data.role === 'admin' &&
          !isPrimary &&
          !existingAdminRecord &&
          data.adminReason.trim().length < 5)
      ) {
        throw new Error(
          'Incomplete information: please fill out all required fields before continuing.'
        );
      }

      const roleToSave: UserRole = data.role === 'admin' ? 'owner' : data.role;
      const saved = await saveUserAccount({
        uid: fbUser.uid,
        firstName: data.firstName.trim(),
        middleName: data.middleName.trim(),
        lastName: data.lastName.trim(),
        role: roleToSave,
        email: fbUser.email || '',
        contactNumber: data.contactNumber.trim(),
        isNew: isNewAccount,
      });
      setUserProfile(saved.profile);
      setUserPrivate(saved.privateInfo);

      if (
        data.role === 'admin' &&
        !isPrimary &&
        !existingAdminRecord &&
        !myAdminRequest
      ) {
        const req = await submitAdminRequest({
          uid: fbUser.uid,
          displayName: saved.profile.displayName,
          email: fbUser.email || '',
          contactNumber: data.contactNumber.trim(),
          reason: data.adminReason.trim(),
        });
        setMyAdminRequest(req);
        setAuthModalMode(null);
        setView('workspace');
        notify(
          `Welcome, ${saved.profile.displayName}! Your account is ready and your admin access request is pending approval.`
        );
        return;
      }

      setAuthModalMode(null);
      setView('workspace');
      notify(`Welcome, ${saved.profile.displayName}!`);
    },
    [myAdminRequest, notify]
  );

  async function handleGoogleSignIn(draft?: RegistrationDraft) {
    if (draft) {
      const digits = draft.contactNumber.replace(/\D/g, '');
      if (
        draft.firstName.trim().length < 2 ||
        draft.lastName.trim().length < 2 ||
        digits.length < 10 ||
        digits.length > 13 ||
        (draft.role === 'admin' && draft.adminReason.trim().length < 5)
      ) {
        throw new Error(
          'Please complete all required information before signing in.'
        );
      }
      setPendingRole(draft.role);
      setPendingDraft(draft);
      pendingDraftRef.current = draft;
    } else {
      setPendingDraft(null);
      pendingDraftRef.current = null;
    }
    await signInWithPopup(auth, googleProvider);
  }

  async function handleCompleteOnboarding(data: RegistrationDraft) {
    if (!firebaseUser) return;
    await finalizeRegistration(firebaseUser, data, isAdminRecord, !userProfile);
    pendingDraftRef.current = null;
    setPendingDraft(null);
  }

  async function handleCancelOnboarding() {
    pendingDraftRef.current = null;
    setPendingDraft(null);
    setAuthModalMode(null);
    await signOut(auth);
    setView('explore');
    notify('Sign-in cancelled. Complete all required information to enter.');
  }

  async function handleSignOut() {
    pendingDraftRef.current = null;
    setPendingDraft(null);
    await signOut(auth);
    setView('explore');
    notify('You have signed out.');
  }

  function openHouseDetails(house: BoardingHouse) {
    setSelectedHouse(house);
    setView('details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('explore')}
            className="text-lg font-extrabold tracking-tight text-slate-900 hover:text-indigo-800 transition-colors whitespace-nowrap shrink-0"
          >
            SorSu Bulan
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-5 sm:gap-7 text-sm font-medium text-slate-600 overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => setView('explore')}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                view === 'explore' || view === 'details'
                  ? 'text-indigo-800 border-indigo-800 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => setView('compare')}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors tabular-nums ${
                view === 'compare'
                  ? 'text-indigo-800 border-indigo-800 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              {compareIds.length > 0 ? `Compare (${compareIds.length})` : 'Compare'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (!firebaseUser) {
                  setAuthModalMode('signin');
                  return;
                }
                if (!isProfileComplete) {
                  setAuthModalMode('onboarding');
                  return;
                }
                setView('workspace');
              }}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                view === 'workspace'
                  ? 'text-indigo-800 border-indigo-800 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Workspace
            </button>
            <button
              type="button"
              onClick={() => setView('about')}
              className={`hidden sm:inline-block py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                view === 'about'
                  ? 'text-indigo-800 border-indigo-800 font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              About
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            {!authReady ? (
              <span className="text-xs text-slate-400 whitespace-nowrap">
                Loading...
              </span>
            ) : isProfileComplete ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="h-9 px-4 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalMode('signin')}
                className="h-9 px-4 text-xs font-semibold text-white bg-indigo-800 hover:bg-indigo-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Sign In / Register
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Feedback Banner */}
      {banner && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div
            role="status"
            className={`px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-4 ${
              banner.isError
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              aria-label="Dismiss notification"
              className="p-0.5 hover:opacity-75 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {view === 'explore' && (
          <ExplorePage
            listings={displayListings}
            loading={loadingListings}
            compareIds={compareIds}
            isSignedIn={isProfileComplete}
            onToggleCompare={toggleCompare}
            onOpenDetails={openHouseDetails}
            onOpenCompare={() => setView('compare')}
            onClearCompare={() => setCompareIds([])}
            onCreateAccount={openCreateAccount}
            onOpenWorkspace={() => setView('workspace')}
          />
        )}

        {view === 'details' && selectedHouse && (
          <ListingDetailPage
            house={selectedHouse}
            currentUser={isProfileComplete ? userProfile : null}
            currentPrivate={isProfileComplete ? userPrivate : null}
            isAdmin={isAdmin}
            isCompared={compareIds.includes(selectedHouse.id)}
            myReservations={myReservations}
            onToggleCompare={toggleCompare}
            onBack={() => setView('explore')}
            onRequireSignIn={() =>
              setAuthModalMode(firebaseUser ? 'onboarding' : 'signin')
            }
            onReservationCreated={(res) =>
              setMyReservations((prev) => [res, ...prev])
            }
            onReservationCancelled={(reservationId) =>
              setMyReservations((prev) =>
                prev.map((r) =>
                  r.id === reservationId ? { ...r, status: 'cancelled' } : r
                )
              )
            }
            onOpenReservations={() => {
              if (!isProfileComplete) {
                setAuthModalMode(firebaseUser ? 'onboarding' : 'signin');
                return;
              }
              setView('workspace');
            }}
            onDirectoryChanged={loadDirectory}
            onNotify={notify}
          />
        )}

        {view === 'compare' && (
          <ComparePage
            houses={compareHouses}
            onRemove={toggleCompare}
            onOpenDetails={openHouseDetails}
            onBack={() => setView('explore')}
          />
        )}

        {view === 'workspace' && isProfileComplete && userProfile && (
          <WorkspacePage
            userProfile={userProfile}
            userPrivate={userPrivate}
            isAdmin={isAdmin}
            myAdminRequest={myAdminRequest}
            onAdminRequestSubmitted={setMyAdminRequest}
            onProfileUpdated={(profile, priv) => {
              setUserProfile(profile);
              setUserPrivate(priv);
            }}
            onDirectoryChanged={loadDirectory}
            onOpenDetails={openHouseDetails}
            onNotify={notify}
          />
        )}

        {view === 'about' && (
          <AboutPage
            onExplore={() => setView('explore')}
            onCreateAccount={!isProfileComplete ? openCreateAccount : undefined}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <p className="font-semibold text-slate-800">
              SorSu Bulan Boarding House Finder
            </p>
            <p className="mt-1">
              Sorsogon State University – Bulan Campus · Verify final vacancy
              and deposit terms directly with the caretaker.
            </p>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setView('explore')}
              className="hover:text-slate-800"
            >
              Directory
            </button>
            <button
              type="button"
              onClick={() => setView('compare')}
              className="hover:text-slate-800"
            >
              Compare
            </button>
            <button
              type="button"
              onClick={() => setView('about')}
              className="hover:text-slate-800"
            >
              About
            </button>
          </div>
        </div>
      </footer>

      {/* Auth / Onboarding Modal */}
      {authModalMode && (
        <AuthOnboardingModal
          key={`${authModalMode}-${pendingRole}`}
          mode={authModalMode}
          preselectedRole={pendingRole}
          initialDraft={pendingDraft ?? undefined}
          initialEmail={firebaseUser?.email || ''}
          initialDisplayName={firebaseUser?.displayName || ''}
          onGoogleSignIn={handleGoogleSignIn}
          onCompleteOnboarding={handleCompleteOnboarding}
          onCancelOnboarding={handleCancelOnboarding}
          onClose={() => setAuthModalMode(null)}
        />
      )}
    </div>
  );
}
