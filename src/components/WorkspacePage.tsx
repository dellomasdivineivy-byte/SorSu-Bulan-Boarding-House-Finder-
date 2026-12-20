import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Building2,
  CalendarCheck,
  CheckCircle2,
  PlusCircle,
  ShieldCheck,
  Trash2,
  UserCircle,
  Users,
  XCircle,
} from 'lucide-react';
import {
  addHousePhoto,
  createBoardingHouse,
  createRoomListing,
  deleteBoardingHouseCascade,
  fetchAllAdminRequests,
  fetchAllBoardingHousesAdmin,
  fetchAllReservationsAdmin,
  fetchAllRoomsAdmin,
  fetchAllUsersAdmin,
  fetchOwnerBoardingHouses,
  fetchOwnerReservations,
  fetchOwnerRooms,
  fetchStudentReservations,
  reviewAdminRequest,
  reviewListingAdmin,
  reviewReservationOwner,
  saveUserAccount,
  seedStarterCatalogAdmin,
  submitAdminRequest,
  updateReservationStatusStudent,
  updateRoomSlots,
} from '../services/boardingHouseService';
import type {
  AdminRequest,
  BoardingHouse,
  PhotoCategory,
  ReservationItem,
  RoomListing,
  RoomType,
  UserPrivateInfo,
  UserProfile,
  UserRole,
} from '../types';
import { compressImageFile } from '../utils/imageCompression';
import { formatPhp } from './ExplorePage';
import { ResilientImage } from './ResilientImage';

type WorkspaceTab =
  | 'reservations'
  | 'my-listings'
  | 'add-house'
  | 'rooms'
  | 'requests'
  | 'admin-approvals'
  | 'admin-requests'
  | 'admin-listings'
  | 'admin-users'
  | 'admin-analytics'
  | 'profile';

interface WorkspacePageProps {
  userProfile: UserProfile;
  userPrivate: UserPrivateInfo | null;
  isAdmin: boolean;
  myAdminRequest: AdminRequest | null;
  onAdminRequestSubmitted: (req: AdminRequest) => void;
  onProfileUpdated: (profile: UserProfile, priv: UserPrivateInfo) => void;
  onDirectoryChanged: () => Promise<void>;
  onOpenDetails: (house: BoardingHouse) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const WorkspacePage: React.FC<WorkspacePageProps> = ({
  userProfile,
  userPrivate,
  isAdmin,
  myAdminRequest,
  onAdminRequestSubmitted,
  onProfileUpdated,
  onDirectoryChanged,
  onOpenDetails,
  onNotify,
}) => {
  const defaultTab: WorkspaceTab = isAdmin
    ? 'admin-analytics'
    : userProfile.role === 'owner'
      ? 'my-listings'
      : 'reservations';

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(defaultTab);
  const [loading, setLoading] = useState(false);

  // Student data
  const [myReservations, setMyReservations] = useState<ReservationItem[]>([]);

  // Owner data
  const [ownerHouses, setOwnerHouses] = useState<BoardingHouse[]>([]);
  const [ownerRooms, setOwnerRooms] = useState<RoomListing[]>([]);
  const [ownerRequests, setOwnerRequests] = useState<ReservationItem[]>([]);

  // Admin data
  const [adminListings, setAdminListings] = useState<BoardingHouse[]>([]);
  const [adminRooms, setAdminRooms] = useState<RoomListing[]>([]);
  const [adminReservations, setAdminReservations] = useState<ReservationItem[]>([]);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminRequests, setAdminRequests] = useState<AdminRequest[]>([]);

  // Add House Form
  const [houseForm, setHouseForm] = useState({
    name: '',
    address: '',
    barangay: 'Zone 5',
    monthlyRent: '1500',
    contactNumber: userPrivate?.contactNumber || '',
    distanceMinutes: '5',
    signalNotes: '',
    curfewNotes: '',
    description: '',
    inclusions: '',
    roomCondition: '',
    availableSlots: '2',
    wifiAvailable: true,
    subMeteredElectricity: true,
  });
  const [coverPhotoData, setCoverPhotoData] = useState<string>('');
  const [facilityFiles, setFacilityFiles] = useState<
    { category: PhotoCategory; url: string; caption: string }[]
  >([]);
  const [submittingHouse, setSubmittingHouse] = useState(false);

  // Add Room Form
  const [roomForm, setRoomForm] = useState({
    boardingHouseId: '',
    roomType: 'Single' as RoomType,
    capacity: '1',
    availableSlots: '1',
    monthlyRent: '1500',
    roomCondition: '',
  });
  const [roomPhotoData, setRoomPhotoData] = useState<string>('');
  const [submittingRoom, setSubmittingRoom] = useState(false);

  // Upload Facility Photo for Existing House
  const [photoHouseId, setPhotoHouseId] = useState('');
  const [photoCategory, setPhotoCategory] = useState<PhotoCategory>('cr');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoUploadData, setPhotoUploadData] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Profile Form
  const [profileForm, setProfileForm] = useState({
    firstName: userProfile.firstName,
    middleName: userProfile.middleName || '',
    lastName: userProfile.lastName,
    contactNumber: userPrivate?.contactNumber || '',
    role: userProfile.role,
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [adminRequestReason, setAdminRequestReason] = useState('');
  const [submittingAdminReq, setSubmittingAdminReq] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BoardingHouse | null>(null);
  const [deletingHouse, setDeletingHouse] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    setProfileForm({
      firstName: userProfile.firstName,
      middleName: userProfile.middleName || '',
      lastName: userProfile.lastName,
      contactNumber: userPrivate?.contactNumber || '',
      role: userProfile.role,
    });
  }, [userProfile, userPrivate]);

  async function refreshWorkspace() {
    setLoading(true);
    try {
      const promises: Promise<void>[] = [];

      promises.push(
        fetchStudentReservations(userProfile.uid).then(setMyReservations)
      );

      if (userProfile.role === 'owner' || isAdmin) {
        promises.push(
          fetchOwnerBoardingHouses(userProfile.uid).then(setOwnerHouses),
          fetchOwnerRooms(userProfile.uid).then(setOwnerRooms),
          fetchOwnerReservations(userProfile.uid).then(setOwnerRequests)
        );
      }

      if (isAdmin) {
        promises.push(
          fetchAllBoardingHousesAdmin().then(setAdminListings),
          fetchAllRoomsAdmin().then(setAdminRooms),
          fetchAllReservationsAdmin().then(setAdminReservations),
          fetchAllUsersAdmin().then(setAdminUsers),
          fetchAllAdminRequests().then(setAdminRequests)
        );
      }

      await Promise.all(promises);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to load workspace data.',
        true
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userProfile.uid, userProfile.role, isAdmin]);

  const unseenCount = myReservations.filter(
    (r) => r.status !== 'pending' && !r.seenByStudent
  ).length;
  const pendingRequestsCount = ownerRequests.filter(
    (r) => r.status === 'pending'
  ).length;
  const pendingApprovals = adminListings.filter((h) => h.status === 'pending');
  const pendingAdminRequests = adminRequests.filter(
    (r) => r.status === 'pending'
  );

  const navItems: {
    key: WorkspaceTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    show: boolean;
  }[] = [
    {
      key: 'reservations',
      label: 'My Reservations',
      icon: <CalendarCheck className="w-4 h-4" />,
      badge: unseenCount,
      show: true,
    },
    {
      key: 'my-listings',
      label: 'My Boarding Houses',
      icon: <Building2 className="w-4 h-4" />,
      show: userProfile.role === 'owner' || isAdmin,
    },
    {
      key: 'add-house',
      label: 'Add Boarding House',
      icon: <PlusCircle className="w-4 h-4" />,
      show: userProfile.role === 'owner' || isAdmin,
    },
    {
      key: 'rooms',
      label: 'Rooms & Vacancy',
      icon: <BedDouble className="w-4 h-4" />,
      show: userProfile.role === 'owner' || isAdmin,
    },
    {
      key: 'requests',
      label: 'Reservation Requests',
      icon: <CalendarCheck className="w-4 h-4" />,
      badge: pendingRequestsCount,
      show: userProfile.role === 'owner' || isAdmin,
    },
    {
      key: 'admin-analytics',
      label: 'Admin Analytics',
      icon: <BarChart3 className="w-4 h-4" />,
      show: isAdmin,
    },
    {
      key: 'admin-approvals',
      label: 'Approvals Queue',
      icon: <ShieldCheck className="w-4 h-4" />,
      badge: pendingApprovals.length,
      show: isAdmin,
    },
    {
      key: 'admin-requests',
      label: 'Admin Requests',
      icon: <Users className="w-4 h-4" />,
      badge: pendingAdminRequests.length,
      show: isAdmin,
    },
    {
      key: 'admin-listings',
      label: 'All Listings',
      icon: <Building2 className="w-4 h-4" />,
      show: isAdmin,
    },
    {
      key: 'admin-users',
      label: 'Registered Users',
      icon: <Users className="w-4 h-4" />,
      show: isAdmin,
    },
    {
      key: 'profile',
      label: 'Profile & Role',
      icon: <UserCircle className="w-4 h-4" />,
      show: true,
    },
  ];

  async function handleCoverSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setCoverPhotoData(dataUrl);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Photo too large.', true);
    }
  }

  async function handleFacilitySelect(
    category: PhotoCategory,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(e.target.files || []).slice(0, 2);
    if (!files.length) return;
    try {
      const compressed = await Promise.all(
        files.map(async (f) => ({
          category,
          url: await compressImageFile(f),
          caption:
            category === 'cr'
              ? 'Shared CR / Bathroom'
              : category === 'kitchen'
                ? 'Shared Kitchen'
                : 'Shared Facility',
        }))
      );
      setFacilityFiles((prev) => [
        ...prev.filter((p) => p.category !== category),
        ...compressed,
      ]);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Photo compression failed.', true);
    }
  }

  async function handleAddHouse(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingHouse(true);
    try {
      const created = await createBoardingHouse({
        ownerId: userProfile.uid,
        ownerName: userProfile.displayName,
        name: houseForm.name,
        address: houseForm.address,
        barangay: houseForm.barangay,
        monthlyRent: Number(houseForm.monthlyRent),
        description: houseForm.description,
        inclusions: houseForm.inclusions,
        wifiAvailable: houseForm.wifiAvailable,
        subMeteredElectricity: houseForm.subMeteredElectricity,
        signalNotes: houseForm.signalNotes,
        roomCondition: houseForm.roomCondition,
        contactNumber: houseForm.contactNumber,
        distanceMinutes: Number(houseForm.distanceMinutes) || undefined,
        curfewNotes: houseForm.curfewNotes,
        coverPhoto: coverPhotoData || undefined,
        availableSlots: Number(houseForm.availableSlots) || 0,
        isAdminCreated: isAdmin,
      });

      if (facilityFiles.length > 0) {
        await Promise.all(
          facilityFiles.map((f) =>
            addHousePhoto({
              boardingHouseId: created.id,
              ownerId: userProfile.uid,
              category: f.category,
              url: f.url,
              caption: f.caption,
            })
          )
        );
      }

      setHouseForm({
        name: '',
        address: '',
        barangay: 'Zone 5',
        monthlyRent: '1500',
        contactNumber: userPrivate?.contactNumber || '',
        distanceMinutes: '5',
        signalNotes: '',
        curfewNotes: '',
        description: '',
        inclusions: '',
        roomCondition: '',
        availableSlots: '2',
        wifiAvailable: true,
        subMeteredElectricity: true,
      });
      setCoverPhotoData('');
      setFacilityFiles([]);
      await refreshWorkspace();
      await onDirectoryChanged();
      onNotify(
        isAdmin
          ? 'Boarding house published to directory.'
          : 'Boarding house submitted and awaiting admin approval.'
      );
      setActiveTab('my-listings');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to submit boarding house.',
        true
      );
    } finally {
      setSubmittingHouse(false);
    }
  }

  async function handleAddRoom(e: React.FormEvent) {
    e.preventDefault();
    const targetHouse = ownerHouses.find(
      (h) => h.id === roomForm.boardingHouseId
    );
    if (!targetHouse) {
      onNotify('Select a boarding house first.', true);
      return;
    }

    setSubmittingRoom(true);
    try {
      await createRoomListing({
        house: targetHouse,
        ownerId: userProfile.uid,
        roomType: roomForm.roomType,
        capacity: Number(roomForm.capacity),
        availableSlots: Number(roomForm.availableSlots),
        monthlyRent: Number(roomForm.monthlyRent),
        roomCondition: roomForm.roomCondition,
        photoUrl: roomPhotoData || undefined,
      });
      setRoomForm({
        boardingHouseId: '',
        roomType: 'Single',
        capacity: '1',
        availableSlots: '1',
        monthlyRent: '1500',
        roomCondition: '',
      });
      setRoomPhotoData('');
      await refreshWorkspace();
      await onDirectoryChanged();
      onNotify('Room added successfully.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to add room.',
        true
      );
    } finally {
      setSubmittingRoom(false);
    }
  }

  async function handleUploadFacilityPhoto(e: React.FormEvent) {
    e.preventDefault();
    if (!photoHouseId || !photoUploadData) {
      onNotify('Choose a boarding house and photo first.', true);
      return;
    }
    setUploadingPhoto(true);
    try {
      await addHousePhoto({
        boardingHouseId: photoHouseId,
        ownerId: userProfile.uid,
        category: photoCategory,
        url: photoUploadData,
        caption: photoCaption || undefined,
      });
      setPhotoCaption('');
      setPhotoUploadData('');
      onNotify('Facility photo uploaded.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to upload photo.',
        true
      );
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await saveUserAccount({
        uid: userProfile.uid,
        firstName: profileForm.firstName,
        middleName: profileForm.middleName,
        lastName: profileForm.lastName,
        role: profileForm.role,
        email: userPrivate?.email || '',
        contactNumber: profileForm.contactNumber,
        isNew: false,
      });
      onProfileUpdated(updated.profile, updated.privateInfo);
      onNotify('Profile saved.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to update profile.',
        true
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSeedStarter() {
    setSeeding(true);
    try {
      await seedStarterCatalogAdmin(userProfile.uid);
      await refreshWorkspace();
      await onDirectoryChanged();
      onNotify('All 10 starter SorSu Bulan listings published to Firestore.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to seed listings.',
        true
      );
    } finally {
      setSeeding(false);
    }
  }

  async function handleSubmitAdminRequest(e: React.FormEvent) {
    e.preventDefault();
    if (adminRequestReason.trim().length < 5) {
      onNotify('Please provide a brief reason (at least 5 characters).', true);
      return;
    }
    setSubmittingAdminReq(true);
    try {
      const req = await submitAdminRequest({
        uid: userProfile.uid,
        displayName: userProfile.displayName,
        email: userPrivate?.email || '',
        contactNumber: userPrivate?.contactNumber || '',
        reason: adminRequestReason.trim(),
      });
      onAdminRequestSubmitted(req);
      setAdminRequestReason('');
      onNotify('Admin access request submitted for review.');
    } catch (err) {
      onNotify(
        err instanceof Error
          ? err.message
          : 'Unable to submit admin request.',
        true
      );
    } finally {
      setSubmittingAdminReq(false);
    }
  }

  const analyticsBars = [
    { label: 'Users', value: adminUsers.length, color: 'bg-indigo-700' },
    {
      label: 'Houses',
      value: adminListings.length,
      color: 'bg-sky-600',
    },
    { label: 'Rooms', value: adminRooms.length, color: 'bg-emerald-600' },
    {
      label: 'Reservations',
      value: adminReservations.length,
      color: 'bg-amber-600',
    },
    {
      label: 'Pending',
      value: pendingApprovals.length,
      color: 'bg-rose-600',
    },
  ];
  const maxBar = Math.max(1, ...analyticsBars.map((b) => b.value));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Workspace Sidebar */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <p className="text-sm font-bold text-slate-900 truncate">
              {userProfile.displayName}
            </p>
            <p className="text-xs text-slate-500 capitalize">
              {isAdmin ? 'Administrator' : `${userProfile.role} account`}
            </p>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems
              .filter((item) => item.show)
              .map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === item.key
                      ? 'bg-indigo-800 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded ${
                        activeTab === item.key
                          ? 'bg-white/20 text-white'
                          : 'bg-indigo-100 text-indigo-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
          </nav>
        </aside>

        {/* Main Workspace Panel */}
        <div className="lg:col-span-9 space-y-6">
          {loading && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-500">
              Syncing workspace records...
            </div>
          )}

          {/* STUDENT RESERVATIONS */}
          {activeTab === 'reservations' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  My Reservations
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Track status updates from boarding house caretakers.
                </p>
              </div>

              {myReservations.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
                  <p className="text-sm text-slate-600">
                    You have not requested a room reservation yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myReservations.map((res) => (
                    <div
                      key={res.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {res.boardingHouseName}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                          {res.roomType} Room · {formatPhp(res.monthlyRent)} / month
                        </p>
                        {res.message && (
                          <p className="text-xs text-slate-500 mt-1">
                            Note: {res.message}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`text-xs font-bold capitalize ${
                            res.status === 'approved'
                              ? 'text-emerald-700'
                              : res.status === 'rejected'
                                ? 'text-rose-700'
                                : res.status === 'cancelled'
                                  ? 'text-slate-500'
                                  : 'text-amber-700'
                          }`}
                        >
                          Status: {res.status}
                        </span>

                        {res.status === 'pending' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await updateReservationStatusStudent(res.id, {
                                status: 'cancelled',
                              });
                              await refreshWorkspace();
                              onNotify('Reservation cancelled.');
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
                          >
                            Cancel
                          </button>
                        )}

                        {res.status !== 'pending' && !res.seenByStudent && (
                          <button
                            type="button"
                            onClick={async () => {
                              await updateReservationStatusStudent(res.id, {
                                seenByStudent: true,
                              });
                              await refreshWorkspace();
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 rounded-lg hover:bg-indigo-100"
                          >
                            Mark as seen
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* OWNER: MY LISTINGS */}
          {activeTab === 'my-listings' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      My Boarding Houses
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      New listings remain pending until approved by an admin.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('add-house')}
                    className="h-9 px-4 text-xs font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900"
                  >
                    + Add Boarding House
                  </button>
                </div>

                {ownerHouses.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
                    <p className="text-sm text-slate-600">
                      You have not submitted a boarding house listing yet.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {ownerHouses.map((h) => (
                      <div
                        key={h.id}
                        className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="w-16 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            <ResilientImage
                              src={h.coverPhoto}
                              alt={h.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => onOpenDetails(h)}
                              className="text-sm font-bold text-slate-900 hover:text-indigo-800 text-left"
                            >
                              {h.name}
                            </button>
                            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                              {h.barangay} · {formatPhp(h.monthlyRent)} / month ·{' '}
                              {h.availableSlots} slots
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`text-xs font-bold capitalize ${
                              h.status === 'approved'
                                ? 'text-emerald-700'
                                : h.status === 'rejected'
                                  ? 'text-rose-700'
                                  : 'text-amber-700'
                            }`}
                          >
                            {h.status}
                          </span>
                          {(isAdmin || h.ownerId === userProfile.uid) && (
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget(h);
                              }}
                              className="h-8 px-3 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Upload Additional Shared Facility Photo */}
              {ownerHouses.length > 0 && (
                <form
                  onSubmit={handleUploadFacilityPhoto}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Upload Shared Facility or Exterior Photo
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Add CR, kitchen, or exterior photos to help students
                      inspect before visiting.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      required
                      value={photoHouseId}
                      onChange={(e) => setPhotoHouseId(e.target.value)}
                      className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Choose boarding house</option>
                      {ownerHouses.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={photoCategory}
                      onChange={(e) =>
                        setPhotoCategory(e.target.value as PhotoCategory)
                      }
                      className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="cr">CR / Bathroom</option>
                      <option value="kitchen">Shared Kitchen</option>
                      <option value="exterior">Exterior</option>
                      <option value="other">Other Facility</option>
                    </select>

                    <input
                      type="text"
                      maxLength={100}
                      placeholder="Caption (optional)"
                      value={photoCaption}
                      onChange={(e) => setPhotoCaption(e.target.value)}
                      className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          setPhotoUploadData(await compressImageFile(file));
                        } catch (err) {
                          onNotify(
                            err instanceof Error
                              ? err.message
                              : 'Photo compression failed.',
                            true
                          );
                        }
                      }}
                      className="text-xs text-slate-600"
                    />
                    <button
                      type="submit"
                      disabled={uploadingPhoto || !photoUploadData}
                      className="h-9 px-4 text-xs font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 disabled:opacity-50"
                    >
                      {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* OWNER: ADD BOARDING HOUSE */}
          {activeTab === 'add-house' && (
            <form
              onSubmit={handleAddHouse}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
            >
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Submit a Boarding House Listing
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Provide complete rent, inclusions, signal, and contact details
                  for SorSu Bulan students.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Boarding House Name *
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={houseForm.name}
                    onChange={(e) =>
                      setHouseForm({ ...houseForm, name: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Barangay / Zone *
                  </label>
                  <input
                    required
                    maxLength={60}
                    value={houseForm.barangay}
                    onChange={(e) =>
                      setHouseForm({ ...houseForm, barangay: e.target.value })
                    }
                    placeholder="e.g. Zone 5, Zone 8, Poblacion"
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Complete Address *
                  </label>
                  <input
                    required
                    minLength={3}
                    maxLength={160}
                    value={houseForm.address}
                    onChange={(e) =>
                      setHouseForm({ ...houseForm, address: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Monthly Rent (₱) *
                  </label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={100000}
                    value={houseForm.monthlyRent}
                    onChange={(e) =>
                      setHouseForm({ ...houseForm, monthlyRent: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Total Available Slots *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    max={500}
                    value={houseForm.availableSlots}
                    onChange={(e) =>
                      setHouseForm({
                        ...houseForm,
                        availableSlots: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Caretaker Contact Number
                  </label>
                  <input
                    maxLength={20}
                    placeholder="09XXXXXXXXX"
                    value={houseForm.contactNumber}
                    onChange={(e) =>
                      setHouseForm({
                        ...houseForm,
                        contactNumber: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Walk Distance to Campus (minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={houseForm.distanceMinutes}
                    onChange={(e) =>
                      setHouseForm({
                        ...houseForm,
                        distanceMinutes: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Signal & Wi-Fi Details
                  </label>
                  <input
                    maxLength={140}
                    placeholder="e.g. Strong Smart/Globe LTE, 50 Mbps fiber"
                    value={houseForm.signalNotes}
                    onChange={(e) =>
                      setHouseForm({ ...houseForm, signalNotes: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Curfew / Gate Notes
                  </label>
                  <input
                    maxLength={120}
                    placeholder="e.g. 10:00 PM curfew"
                    value={houseForm.curfewNotes}
                    onChange={(e) =>
                      setHouseForm({ ...houseForm, curfewNotes: e.target.value })
                    }
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={houseForm.wifiAvailable}
                    onChange={(e) =>
                      setHouseForm({
                        ...houseForm,
                        wifiAvailable: e.target.checked,
                      })
                    }
                    className="rounded border-slate-300 text-indigo-800"
                  />
                  <span>Wi-Fi available</span>
                </label>

                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={houseForm.subMeteredElectricity}
                    onChange={(e) =>
                      setHouseForm({
                        ...houseForm,
                        subMeteredElectricity: e.target.checked,
                      })
                    }
                    className="rounded border-slate-300 text-indigo-800"
                  />
                  <span>Individual electricity sub-meter</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={houseForm.description}
                  onChange={(e) =>
                    setHouseForm({ ...houseForm, description: e.target.value })
                  }
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Inclusions (bed, cabinet, water, kitchen)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={houseForm.inclusions}
                    onChange={(e) =>
                      setHouseForm({ ...houseForm, inclusions: e.target.value })
                    }
                    className="w-full p-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Room Condition
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={houseForm.roomCondition}
                    onChange={(e) =>
                      setHouseForm({
                        ...houseForm,
                        roomCondition: e.target.value,
                      })
                    }
                    className="w-full p-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cover Photo (optional)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleCoverSelect}
                    className="text-xs text-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    CR / Bathroom Photos
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => handleFacilitySelect('cr', e)}
                    className="text-xs text-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kitchen Photos
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => handleFacilitySelect('kitchen', e)}
                    className="text-xs text-slate-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingHouse}
                className="h-10 px-5 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 disabled:opacity-60"
              >
                {submittingHouse
                  ? 'Submitting...'
                  : isAdmin
                    ? 'Publish Boarding House'
                    : 'Submit Listing for Approval'}
              </button>
            </form>
          )}

          {/* OWNER: ROOMS & VACANCY */}
          {activeTab === 'rooms' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddRoom}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Add a Room
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Add Single, Shared, or Bedspace rooms to your boarding
                    houses.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    required
                    value={roomForm.boardingHouseId}
                    onChange={(e) =>
                      setRoomForm({
                        ...roomForm,
                        boardingHouseId: e.target.value,
                      })
                    }
                    className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Select boarding house</option>
                    {ownerHouses.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name} ({h.status})
                      </option>
                    ))}
                  </select>

                  <select
                    value={roomForm.roomType}
                    onChange={(e) =>
                      setRoomForm({
                        ...roomForm,
                        roomType: e.target.value as RoomType,
                      })
                    }
                    className="h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Single">Single</option>
                    <option value="Shared">Shared</option>
                    <option value="Bedspace">Bedspace</option>
                  </select>

                  <input
                    required
                    type="number"
                    min={1}
                    max={100000}
                    placeholder="Monthly Rent (₱)"
                    value={roomForm.monthlyRent}
                    onChange={(e) =>
                      setRoomForm({ ...roomForm, monthlyRent: e.target.value })
                    }
                    className="h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Capacity
                    </label>
                    <input
                      required
                      type="number"
                      min={1}
                      max={50}
                      value={roomForm.capacity}
                      onChange={(e) =>
                        setRoomForm({ ...roomForm, capacity: e.target.value })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Available Slots
                    </label>
                    <input
                      required
                      type="number"
                      min={0}
                      max={50}
                      value={roomForm.availableSlots}
                      onChange={(e) =>
                        setRoomForm({
                          ...roomForm,
                          availableSlots: e.target.value,
                        })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Room Photo (optional)
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          setRoomPhotoData(await compressImageFile(file));
                        } catch (err) {
                          onNotify(
                            err instanceof Error
                              ? err.message
                              : 'Photo compression failed.',
                            true
                          );
                        }
                      }}
                      className="text-xs text-slate-600 pt-2"
                    />
                  </div>
                </div>

                <input
                  maxLength={300}
                  placeholder="Room condition notes (optional)"
                  value={roomForm.roomCondition}
                  onChange={(e) =>
                    setRoomForm({ ...roomForm, roomCondition: e.target.value })
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />

                <button
                  type="submit"
                  disabled={submittingRoom || ownerHouses.length === 0}
                  className="h-10 px-5 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 disabled:opacity-50"
                >
                  {submittingRoom ? 'Adding...' : 'Add Room'}
                </button>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900">
                  Manage Room Vacancy ({ownerRooms.length})
                </h3>
                {ownerRooms.length === 0 ? (
                  <p className="text-sm text-slate-500">No rooms added yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {ownerRooms.map((room) => (
                      <div
                        key={room.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {room.boardingHouseName} · {room.roomType}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {formatPhp(room.monthlyRent)} / month ·{' '}
                            {room.availableSlots}/{room.capacity} slots (
                            {room.availabilityStatus})
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={room.availableSlots <= 0}
                            onClick={async () => {
                              await updateRoomSlots(
                                room,
                                room.availableSlots - 1
                              );
                              await refreshWorkspace();
                            }}
                            className="h-8 px-2.5 text-xs font-semibold border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40"
                          >
                            -1 Slot
                          </button>
                          <button
                            type="button"
                            disabled={room.availableSlots >= room.capacity}
                            onClick={async () => {
                              await updateRoomSlots(
                                room,
                                room.availableSlots + 1
                              );
                              await refreshWorkspace();
                            }}
                            className="h-8 px-2.5 text-xs font-semibold border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-40"
                          >
                            +1 Slot
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* OWNER: RESERVATION REQUESTS */}
          {activeTab === 'requests' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Student Reservation Requests
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Approving a request automatically reduces available slots by 1.
                </p>
              </div>

              {ownerRequests.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No incoming reservation requests yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {ownerRequests.map((req) => (
                    <div
                      key={req.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {req.studentName}{' '}
                          {req.studentContact && (
                            <span className="text-xs font-normal text-slate-500 tabular-nums">
                              · {req.studentContact}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                          {req.boardingHouseName} · {req.roomType} (
                          {formatPhp(req.monthlyRent)}/mo)
                        </p>
                        {req.message && (
                          <p className="text-xs text-slate-500 mt-1">
                            “{req.message}”
                          </p>
                        )}
                      </div>

                      {req.status === 'pending' ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              await reviewReservationOwner({
                                reservation: req,
                                nextStatus: 'approved',
                              });
                              await refreshWorkspace();
                              onNotify('Reservation approved and slot updated.');
                            }}
                            className="h-9 px-3.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await reviewReservationOwner({
                                reservation: req,
                                nextStatus: 'rejected',
                              });
                              await refreshWorkspace();
                              onNotify('Reservation rejected.');
                            }}
                            className="h-9 px-3.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`text-xs font-bold capitalize ${
                            req.status === 'approved'
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {req.status}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADMIN: ANALYTICS */}
          {activeTab === 'admin-analytics' && isAdmin && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Platform Overview
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Live database metrics across SorSu Bulan Campus listings.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedStarter}
                  className="h-10 px-4 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {seeding
                    ? 'Publishing...'
                    : 'Publish All 10 Starter Listings'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {analyticsBars.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white border border-slate-200 rounded-xl p-4"
                  >
                    <p className="text-xs font-medium text-slate-500">
                      {kpi.label}
                    </p>
                    <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <h3 className="text-base font-bold text-slate-900">
                  System Record Distribution
                </h3>
                <div className="h-56 flex items-end gap-4 pt-6 border-b border-slate-200">
                  {analyticsBars.map((bar) => (
                    <div
                      key={bar.label}
                      className="flex-1 flex flex-col items-center justify-end h-full gap-2"
                    >
                      <span className="text-xs font-bold text-slate-700 tabular-nums">
                        {bar.value}
                      </span>
                      <div
                        className={`w-full max-w-[56px] rounded-t-md ${bar.color} transition-all`}
                        style={{
                          height: `${Math.max(4, (bar.value / maxBar) * 100)}%`,
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex gap-4 text-center">
                  {analyticsBars.map((bar) => (
                    <span
                      key={bar.label}
                      className="flex-1 text-xs font-medium text-slate-600"
                    >
                      {bar.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ADMIN: APPROVALS */}
          {activeTab === 'admin-approvals' && isAdmin && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Pending Listing Approvals ({pendingApprovals.length})
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Review submitted boarding houses before publishing them to
                  students.
                </p>
              </div>

              {pendingApprovals.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No pending listings in the queue.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingApprovals.map((item) => (
                    <div
                      key={item.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenDetails(item)}
                          className="text-sm font-bold text-slate-900 hover:text-indigo-800 text-left"
                        >
                          {item.name}
                        </button>
                        <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                          {item.address} · {formatPhp(item.monthlyRent)} / month ·
                          Owner: {item.ownerName}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await reviewListingAdmin(item.id, 'approved');
                            await refreshWorkspace();
                            await onDirectoryChanged();
                            onNotify(`${item.name} approved.`);
                          }}
                          className="h-9 px-3.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await reviewListingAdmin(item.id, 'rejected');
                            await refreshWorkspace();
                            await onDirectoryChanged();
                            onNotify(`${item.name} rejected.`);
                          }}
                          className="h-9 px-3.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADMIN: ADMIN REQUESTS */}
          {activeTab === 'admin-requests' && isAdmin && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Admin Access Requests ({pendingAdminRequests.length} pending)
                </h2>
                <p className="text-sm text-slate-600 mt-0.5">
                  Approving grants full Administrator privileges to review
                  listings, users, and boarding house data.
                </p>
              </div>

              {adminRequests.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No administrator account requests submitted yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {adminRequests.map((req) => (
                    <div
                      key={req.uid}
                      className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-900">
                          {req.displayName}{' '}
                          <span className="text-xs font-normal text-slate-500">
                            · {req.email}
                          </span>
                        </p>
                        {req.contactNumber && (
                          <p className="text-xs text-slate-500 tabular-nums">
                            Contact: {req.contactNumber}
                          </p>
                        )}
                        <p className="text-xs text-slate-700 leading-relaxed">
                          Reason: {req.reason}
                        </p>
                      </div>

                      {req.status === 'pending' ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await reviewAdminRequest({
                                  request: req,
                                  nextStatus: 'approved',
                                });
                                await refreshWorkspace();
                                onNotify(
                                  `${req.displayName} is now an Administrator.`
                                );
                              } catch (err) {
                                onNotify(
                                  err instanceof Error
                                    ? err.message
                                    : 'Unable to approve request.',
                                  true
                                );
                              }
                            }}
                            className="h-9 px-3.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await reviewAdminRequest({
                                  request: req,
                                  nextStatus: 'rejected',
                                });
                                await refreshWorkspace();
                                onNotify(
                                  `Rejected admin request from ${req.displayName}.`
                                );
                              } catch (err) {
                                onNotify(
                                  err instanceof Error
                                    ? err.message
                                    : 'Unable to reject request.',
                                  true
                                );
                              }
                            }}
                            className="h-9 px-3.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`text-xs font-bold capitalize shrink-0 ${
                            req.status === 'approved'
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {req.status}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ADMIN: ALL LISTINGS */}
          {activeTab === 'admin-listings' && isAdmin && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 overflow-x-auto">
              <h2 className="text-xl font-bold text-slate-900">
                All Boarding Houses ({adminListings.length})
              </h2>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Barangay</th>
                    <th className="py-2.5 pr-4 text-right">Rent</th>
                    <th className="py-2.5 pr-4">Owner</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {adminListings.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-semibold text-slate-900">
                        <button
                          type="button"
                          onClick={() => onOpenDetails(item)}
                          className="hover:text-indigo-800 text-left"
                        >
                          {item.name}
                        </button>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{item.barangay}</td>
                      <td className="py-3 pr-4 text-right tabular-nums text-slate-900">
                        {formatPhp(item.monthlyRent)}
                      </td>
                      <td className="py-3 pr-4 text-slate-600">
                        {item.ownerName}
                      </td>
                      <td className="py-3 pr-4 capitalize font-semibold text-xs">
                        {item.status}
                      </td>
                      <td className="py-3 text-right">
                        {(isAdmin || item.ownerId === userProfile.uid) && (
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('');
                              setDeleteTarget(item);
                            }}
                            className="h-8 px-3 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ADMIN: USERS */}
          {activeTab === 'admin-users' && isAdmin && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 overflow-x-auto">
              <h2 className="text-xl font-bold text-slate-900">
                Registered Users ({adminUsers.length})
              </h2>
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5">User ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {adminUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-semibold text-slate-900">
                        {u.displayName}
                      </td>
                      <td className="py-3 pr-4 capitalize text-slate-700">
                        {u.role}
                      </td>
                      <td className="py-3 text-xs font-mono text-slate-500">
                        {u.uid}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* PROFILE & ROLE */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveProfile}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
              >
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Profile & Account Role
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Update your name, contact number, or switch between Student
                    and Boarding House Owner workspaces.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      First Name
                    </label>
                    <input
                      required
                      maxLength={40}
                      value={profileForm.firstName}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          firstName: e.target.value,
                        })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Middle Name
                    </label>
                    <input
                      maxLength={40}
                      value={profileForm.middleName}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          middleName: e.target.value,
                        })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Last Name
                    </label>
                    <input
                      required
                      maxLength={40}
                      value={profileForm.lastName}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          lastName: e.target.value,
                        })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contact Number
                    </label>
                    <input
                      maxLength={20}
                      value={profileForm.contactNumber}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          contactNumber: e.target.value,
                        })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Workspace Role
                    </label>
                    <select
                      value={profileForm.role}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          role: e.target.value as UserRole,
                        })
                      }
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="student">Student</option>
                      <option value="owner">Boarding House Owner</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="h-10 px-5 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>

              {!isAdmin && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Administrator Access
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Campus administrators can review pending boarding house
                      listings, manage users, and oversee directory records.
                    </p>
                  </div>

                  {myAdminRequest ? (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                      <p className="text-sm font-semibold text-slate-900 capitalize">
                        Request Status:{' '}
                        <span
                          className={
                            myAdminRequest.status === 'approved'
                              ? 'text-emerald-700'
                              : myAdminRequest.status === 'rejected'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                          }
                        >
                          {myAdminRequest.status}
                        </span>
                      </p>
                      <p className="text-xs text-slate-600">
                        Submitted reason: {myAdminRequest.reason}
                      </p>
                      {myAdminRequest.status === 'pending' && (
                        <p className="text-xs text-slate-500">
                          An existing verified admin will review your request in
                          the Admin Requests queue.
                        </p>
                      )}
                      {myAdminRequest.status === 'rejected' && (
                        <p className="text-xs text-slate-500">
                          Contact the campus primary administrator if you need
                          this request reconsidered.
                        </p>
                      )}
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSubmitAdminRequest}
                      className="space-y-3"
                    >
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Campus Role / Reason for Admin Access
                        </label>
                        <textarea
                          required
                          rows={2}
                          minLength={5}
                          maxLength={300}
                          value={adminRequestReason}
                          onChange={(e) =>
                            setAdminRequestReason(e.target.value)
                          }
                          placeholder="e.g. SorSu Bulan Housing Coordinator, Student Affairs staff..."
                          className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submittingAdminReq}
                        className="h-9 px-4 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 disabled:opacity-60"
                      >
                        {submittingAdminReq
                          ? 'Submitting...'
                          : 'Request Administrator Account'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Delete Boarding House Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => {
            if (!deletingHouse) setDeleteTarget(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-house-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">
                Confirm Deletion
              </p>
              <h3
                id="delete-house-title"
                className="text-lg font-bold text-slate-900 mt-1"
              >
                Delete “{deleteTarget.name}”?
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                This will permanently remove the boarding house listing, all of
                its room records, and all uploaded facility photos. This action
                cannot be undone.
              </p>
            </div>

            {deleteError && (
              <div className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg break-words">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingHouse}
                onClick={() => setDeleteTarget(null)}
                className="h-10 px-4 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingHouse}
                onClick={async () => {
                  setDeleteError('');
                  setDeletingHouse(true);
                  try {
                    const { deletedRooms, deletedPhotos } =
                      await deleteBoardingHouseCascade({
                        houseId: deleteTarget.id,
                        callerUid: userProfile.uid,
                        isAdmin,
                      });
                    const deletedName = deleteTarget.name;
                    setDeleteTarget(null);
                    await refreshWorkspace();
                    await onDirectoryChanged();
                    onNotify(
                      `Deleted “${deletedName}” (${deletedRooms} room${deletedRooms === 1 ? '' : 's'}, ${deletedPhotos} photo${deletedPhotos === 1 ? '' : 's'} removed).`
                    );
                  } catch (err) {
                    const msg =
                      err instanceof Error
                        ? err.message
                        : 'Unable to delete boarding house listing.';
                    console.error(
                      `[WorkspacePage] Delete failed for ${deleteTarget.id}:`,
                      err
                    );
                    setDeleteError(msg);
                    onNotify(msg, true);
                  } finally {
                    setDeletingHouse(false);
                  }
                }}
                className="h-10 px-4 text-sm font-semibold text-white bg-rose-700 rounded-lg hover:bg-rose-800 disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>{deletingHouse ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
