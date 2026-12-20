import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  STARTER_FEEDBACK,
  STARTER_HOUSES,
  STARTER_PHOTOS,
  STARTER_ROOMS,
} from '../data/starterBulanListings';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AdminRequest,
  BoardingHouse,
  FeedbackItem,
  HousePhoto,
  ListingStatus,
  PhotoCategory,
  ReservationItem,
  ReservationStatus,
  RoomListing,
  UserPrivateInfo,
  UserProfile,
  UserRole,
} from '../types';

function makeSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

export async function fetchUserAccount(uid: string): Promise<{
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
}> {
  let profile: UserProfile | null = null;
  let privateInfo: UserPrivateInfo | null = null;

  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));
    if (profileSnap.exists()) {
      profile = profileSnap.data() as UserProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  try {
    const privateSnap = await getDoc(doc(db, 'users', uid, 'private', 'contact'));
    if (privateSnap.exists()) {
      privateInfo = privateSnap.data() as UserPrivateInfo;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/private/contact`);
  }

  return { profile, privateInfo };
}

export async function saveUserAccount(params: {
  uid: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  role: UserRole;
  email: string;
  contactNumber: string;
  isNew: boolean;
}): Promise<{ profile: UserProfile; privateInfo: UserPrivateInfo }> {
  const firstName = clampStr(params.firstName, 40) || 'User';
  const middleName = clampStr(params.middleName, 40);
  const lastName = clampStr(params.lastName, 40) || 'Account';
  const displayName = clampStr(
    [firstName, middleName, lastName].filter(Boolean).join(' '),
    100
  );
  const contactNumber = clampStr(params.contactNumber, 20);
  const email = clampStr(params.email, 120);

  const profilePayload: Record<string, unknown> = {
    uid: params.uid,
    displayName,
    firstName,
    lastName,
    role: params.role,
    updatedAt: serverTimestamp(),
  };
  if (middleName) {
    profilePayload.middleName = middleName;
  }

  try {
    const userRef = doc(db, 'users', params.uid);
    if (params.isNew) {
      await setDoc(userRef, {
        ...profilePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, profilePayload);
    }

    const privateRef = doc(db, 'users', params.uid, 'private', 'contact');
    await setDoc(
      privateRef,
      {
        uid: params.uid,
        email,
        contactNumber,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }

  return {
    profile: {
      uid: params.uid,
      displayName,
      firstName,
      middleName,
      lastName,
      role: params.role,
    },
    privateInfo: {
      uid: params.uid,
      email,
      contactNumber,
    },
  };
}

export async function fetchApprovedBoardingHouses(): Promise<BoardingHouse[]> {
  try {
    const q = query(
      collection(db, 'boardingHouses'),
      where('status', '==', 'approved'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BoardingHouse);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'boardingHouses');
  }
}

export async function fetchOwnerBoardingHouses(
  ownerId: string
): Promise<BoardingHouse[]> {
  try {
    const q = query(
      collection(db, 'boardingHouses'),
      where('ownerId', '==', ownerId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BoardingHouse);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'boardingHouses');
  }
}

export async function fetchAllBoardingHousesAdmin(): Promise<BoardingHouse[]> {
  try {
    const q = query(collection(db, 'boardingHouses'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BoardingHouse);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'boardingHouses');
  }
}

export async function createBoardingHouse(params: {
  ownerId: string;
  ownerName: string;
  name: string;
  address: string;
  barangay: string;
  monthlyRent: number;
  description?: string;
  inclusions?: string;
  wifiAvailable: boolean;
  subMeteredElectricity: boolean;
  signalNotes?: string;
  roomCondition?: string;
  contactNumber?: string;
  distanceMinutes?: number;
  curfewNotes?: string;
  coverPhoto?: string;
  availableSlots: number;
  isAdminCreated?: boolean;
}): Promise<BoardingHouse> {
  const id = makeSafeId('bh');
  const payload: Record<string, unknown> = {
    id,
    ownerId: params.ownerId,
    ownerName: clampStr(params.ownerName, 100) || 'Owner',
    name: clampStr(params.name, 80),
    address: clampStr(params.address, 160),
    barangay: clampStr(params.barangay, 60) || 'Bulan',
    monthlyRent: Math.max(1, Math.min(100000, Number(params.monthlyRent) || 1500)),
    wifiAvailable: Boolean(params.wifiAvailable),
    subMeteredElectricity: Boolean(params.subMeteredElectricity),
    availableSlots: Math.max(0, Math.min(500, Math.round(Number(params.availableSlots) || 0))),
    status: params.isAdminCreated ? 'approved' : 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.description?.trim()) payload.description = clampStr(params.description, 600);
  if (params.inclusions?.trim()) payload.inclusions = clampStr(params.inclusions, 500);
  if (params.signalNotes?.trim()) payload.signalNotes = clampStr(params.signalNotes, 140);
  if (params.roomCondition?.trim()) payload.roomCondition = clampStr(params.roomCondition, 300);
  if (params.contactNumber?.trim()) payload.contactNumber = clampStr(params.contactNumber, 20);
  if (params.distanceMinutes && params.distanceMinutes >= 1) {
    payload.distanceMinutes = Math.min(120, Math.round(Number(params.distanceMinutes)));
  }
  if (params.curfewNotes?.trim()) payload.curfewNotes = clampStr(params.curfewNotes, 120);
  if (params.coverPhoto?.trim()) payload.coverPhoto = params.coverPhoto.slice(0, 120000);

  try {
    await setDoc(doc(db, 'boardingHouses', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `boardingHouses/${id}`);
  }

  return payload as unknown as BoardingHouse;
}

export async function addHousePhoto(params: {
  boardingHouseId: string;
  ownerId: string;
  category: PhotoCategory;
  url: string;
  caption?: string;
}): Promise<HousePhoto> {
  const id = makeSafeId('photo');
  const payload: Record<string, unknown> = {
    id,
    boardingHouseId: params.boardingHouseId,
    ownerId: params.ownerId,
    category: params.category,
    url: params.url.slice(0, 120000),
    createdAt: serverTimestamp(),
  };
  if (params.caption?.trim()) {
    payload.caption = clampStr(params.caption, 100);
  }

  try {
    await setDoc(
      doc(db, 'boardingHouses', params.boardingHouseId, 'photos', id),
      payload
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `boardingHouses/${params.boardingHouseId}/photos/${id}`
    );
  }

  return payload as unknown as HousePhoto;
}

export async function fetchHousePhotos(
  boardingHouseId: string
): Promise<HousePhoto[]> {
  try {
    const q = query(
      collection(db, 'boardingHouses', boardingHouseId, 'photos'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as HousePhoto);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      `boardingHouses/${boardingHouseId}/photos`
    );
  }
}

export async function deleteHousePhoto(
  boardingHouseId: string,
  photoId: string
): Promise<void> {
  try {
    await deleteDoc(
      doc(db, 'boardingHouses', boardingHouseId, 'photos', photoId)
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `boardingHouses/${boardingHouseId}/photos/${photoId}`
    );
  }
}

export async function deleteBoardingHouseCascade(params: {
  houseId: string;
  callerUid: string;
  isAdmin: boolean;
}): Promise<{ deletedRooms: number; deletedPhotos: number }> {
  const { houseId, callerUid, isAdmin } = params;

  // Step 1: Delete rooms matching boardingHouseId first.
  let roomDocs;
  try {
    const roomsQuery = isAdmin
      ? query(
          collection(db, 'rooms'),
          where('boardingHouseId', '==', houseId),
          limit(200)
        )
      : query(
          collection(db, 'rooms'),
          where('boardingHouseId', '==', houseId),
          where('ownerId', '==', callerUid),
          limit(200)
        );
    const roomsSnap = await getDocs(roomsQuery);
    roomDocs = roomsSnap.docs;
  } catch (error) {
    console.error(`Failed to list rooms for deletion (${houseId}):`, error);
    handleFirestoreError(error, OperationType.LIST, 'rooms');
  }

  if (roomDocs.length > 0) {
    try {
      const roomsBatch = writeBatch(db);
      roomDocs.forEach((d) => roomsBatch.delete(d.ref));
      await roomsBatch.commit();
    } catch (error) {
      console.error(`Failed to delete rooms for house (${houseId}):`, error);
      handleFirestoreError(error, OperationType.DELETE, 'rooms');
    }
  }

  // Step 2: Delete photos subcollection while parent house still exists.
  let photoDocs;
  try {
    const photosCol = collection(db, 'boardingHouses', houseId, 'photos');
    const photosQuery = isAdmin
      ? query(photosCol, limit(200))
      : query(photosCol, where('ownerId', '==', callerUid), limit(200));
    const photosSnap = await getDocs(photosQuery);
    photoDocs = photosSnap.docs;
  } catch (error) {
    console.error(`Failed to list photos for deletion (${houseId}):`, error);
    handleFirestoreError(
      error,
      OperationType.LIST,
      `boardingHouses/${houseId}/photos`
    );
  }

  if (photoDocs.length > 0) {
    try {
      const photosBatch = writeBatch(db);
      photoDocs.forEach((d) => photosBatch.delete(d.ref));
      await photosBatch.commit();
    } catch (error) {
      console.error(`Failed to delete photos for house (${houseId}):`, error);
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `boardingHouses/${houseId}/photos`
      );
    }
  }

  // Step 3: Delete the boardingHouses document last.
  try {
    await deleteDoc(doc(db, 'boardingHouses', houseId));
  } catch (error) {
    console.error(`Failed to delete boarding house (${houseId}):`, error);
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `boardingHouses/${houseId}`
    );
  }

  return {
    deletedRooms: roomDocs.length,
    deletedPhotos: photoDocs.length,
  };
}

export async function fetchRoomsForHouse(
  boardingHouseId: string
): Promise<RoomListing[]> {
  try {
    const q = query(
      collection(db, 'rooms'),
      where('boardingHouseId', '==', boardingHouseId),
      where('houseStatus', '==', 'approved'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RoomListing);
  } catch (error) {
    console.error(`Failed to fetch rooms for house "${boardingHouseId}":`, error);
    handleFirestoreError(error, OperationType.LIST, 'rooms');
  }
}

export async function fetchOwnerRooms(ownerId: string): Promise<RoomListing[]> {
  try {
    const q = query(
      collection(db, 'rooms'),
      where('ownerId', '==', ownerId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RoomListing);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rooms');
  }
}

export async function fetchAllRoomsAdmin(): Promise<RoomListing[]> {
  try {
    const q = query(collection(db, 'rooms'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as RoomListing);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rooms');
  }
}

export async function createRoomListing(params: {
  house: BoardingHouse;
  ownerId: string;
  roomType: 'Single' | 'Shared' | 'Bedspace';
  capacity: number;
  availableSlots: number;
  monthlyRent: number;
  roomCondition?: string;
  photoUrl?: string;
}): Promise<RoomListing> {
  const id = makeSafeId('room');
  const cap = Math.max(1, Math.min(50, Math.round(params.capacity)));
  const slots = Math.max(0, Math.min(cap, Math.round(params.availableSlots)));
  const availabilityStatus = slots > 0 ? 'Available' : 'Full';

  const payload: Record<string, unknown> = {
    id,
    boardingHouseId: params.house.id,
    boardingHouseName: clampStr(params.house.name, 80),
    houseStatus: params.house.status,
    ownerId: params.ownerId,
    roomType: params.roomType,
    capacity: cap,
    availableSlots: slots,
    availabilityStatus,
    monthlyRent: Math.max(1, Math.min(100000, Number(params.monthlyRent) || 1500)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (params.roomCondition?.trim()) {
    payload.roomCondition = clampStr(params.roomCondition, 300);
  }
  if (params.photoUrl?.trim()) {
    payload.photoUrl = params.photoUrl.slice(0, 120000);
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'rooms', id), payload);
    batch.update(doc(db, 'boardingHouses', params.house.id), {
      availableSlots: (params.house.availableSlots || 0) + slots,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `rooms/${id}`);
  }

  return payload as unknown as RoomListing;
}

export async function updateRoomSlots(
  room: RoomListing,
  newSlots: number
): Promise<void> {
  const clamped = Math.max(0, Math.min(room.capacity, Math.round(newSlots)));
  const availabilityStatus = clamped > 0 ? 'Available' : 'Full';
  try {
    await updateDoc(doc(db, 'rooms', room.id), {
      availableSlots: clamped,
      availabilityStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${room.id}`);
  }
}

export async function fetchHouseFeedback(
  boardingHouseId: string
): Promise<FeedbackItem[]> {
  try {
    const q = query(
      collection(db, 'feedback'),
      where('boardingHouseId', '==', boardingHouseId),
      where('houseStatus', '==', 'approved'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as FeedbackItem);
  } catch (error) {
    console.error(
      `Failed to fetch feedback for house "${boardingHouseId}":`,
      error
    );
    handleFirestoreError(error, OperationType.LIST, 'feedback');
  }
}

export async function submitFeedback(params: {
  house: BoardingHouse;
  studentId: string;
  studentName: string;
  rating: number;
  comment: string;
}): Promise<FeedbackItem> {
  const id = makeSafeId('fb');
  const payload = {
    id,
    boardingHouseId: params.house.id,
    houseStatus: params.house.status,
    studentId: params.studentId,
    studentName: clampStr(params.studentName, 100) || 'Student',
    rating: Math.max(1, Math.min(5, Math.round(params.rating))),
    comment: clampStr(params.comment, 500),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'feedback', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `feedback/${id}`);
  }

  return payload;
}

export async function fetchStudentReservations(
  studentId: string
): Promise<ReservationItem[]> {
  try {
    const q = query(
      collection(db, 'reservations'),
      where('studentId', '==', studentId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ReservationItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reservations');
  }
}

export async function fetchOwnerReservations(
  ownerId: string
): Promise<ReservationItem[]> {
  try {
    const q = query(
      collection(db, 'reservations'),
      where('ownerId', '==', ownerId),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ReservationItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reservations');
  }
}

export async function fetchAllReservationsAdmin(): Promise<ReservationItem[]> {
  try {
    const q = query(collection(db, 'reservations'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ReservationItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reservations');
  }
}

export async function createReservation(params: {
  house: BoardingHouse;
  room: RoomListing;
  studentId: string;
  studentName: string;
  studentContact?: string;
  message?: string;
}): Promise<ReservationItem> {
  const id = makeSafeId('res');
  const payload: Record<string, unknown> = {
    id,
    boardingHouseId: params.house.id,
    boardingHouseName: clampStr(params.house.name, 80),
    roomId: params.room.id,
    roomType: clampStr(params.room.roomType, 30),
    monthlyRent: Number(params.room.monthlyRent) || Number(params.house.monthlyRent),
    ownerId: params.room.ownerId,
    studentId: params.studentId,
    studentName: clampStr(params.studentName, 100) || 'Student',
    status: 'pending',
    seenByStudent: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.studentContact?.trim()) {
    payload.studentContact = clampStr(params.studentContact, 20);
  }
  if (params.message?.trim()) {
    payload.message = clampStr(params.message, 400);
  }

  try {
    await setDoc(doc(db, 'reservations', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reservations/${id}`);
  }

  return payload as unknown as ReservationItem;
}

export async function reviewReservationOwner(params: {
  reservation: ReservationItem;
  nextStatus: 'approved' | 'rejected';
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'reservations', params.reservation.id), {
      status: params.nextStatus,
      updatedAt: serverTimestamp(),
    });

    if (params.nextStatus === 'approved') {
      const roomRef = doc(db, 'rooms', params.reservation.roomId);
      const roomSnap = await getDoc(roomRef);
      if (roomSnap.exists()) {
        const roomData = roomSnap.data() as RoomListing;
        const nextSlots = Math.max(0, (roomData.availableSlots || 0) - 1);
        batch.update(roomRef, {
          availableSlots: nextSlots,
          availabilityStatus: nextSlots > 0 ? 'Available' : 'Full',
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `reservations/${params.reservation.id}`
    );
  }
}

export async function updateReservationStatusStudent(
  reservationId: string,
  updates: { status?: ReservationStatus; seenByStudent?: boolean }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reservations', reservationId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `reservations/${reservationId}`
    );
  }
}

export async function reviewListingAdmin(
  houseId: string,
  nextStatus: ListingStatus
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'boardingHouses', houseId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    const roomsSnap = await getDocs(
      query(collection(db, 'rooms'), where('boardingHouseId', '==', houseId), limit(40))
    );
    roomsSnap.docs.forEach((roomDoc) => {
      batch.update(roomDoc.ref, {
        houseStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `boardingHouses/${houseId}`);
  }
}

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

function buildStarterHousePayload(
  house: BoardingHouse,
  adminUid: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: house.id,
    ownerId: adminUid,
    ownerName: clampStr(house.ownerName, 100) || 'Owner',
    name: clampStr(house.name, 80),
    address: clampStr(house.address, 160),
    barangay: clampStr(house.barangay, 60),
    monthlyRent: Math.max(1, Math.min(100000, Number(house.monthlyRent) || 1500)),
    wifiAvailable: Boolean(house.wifiAvailable),
    subMeteredElectricity: Boolean(house.subMeteredElectricity),
    availableSlots: Math.max(
      0,
      Math.min(500, Math.round(Number(house.availableSlots) || 0))
    ),
    status: 'approved',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (house.description?.trim()) {
    payload.description = clampStr(house.description, 600);
  }
  if (house.inclusions?.trim()) {
    payload.inclusions = clampStr(house.inclusions, 500);
  }
  if (house.signalNotes?.trim()) {
    payload.signalNotes = clampStr(house.signalNotes, 140);
  }
  if (house.roomCondition?.trim()) {
    payload.roomCondition = clampStr(house.roomCondition, 300);
  }
  if (house.contactNumber?.trim()) {
    payload.contactNumber = clampStr(house.contactNumber, 20);
  }
  if (house.distanceMinutes !== undefined) {
    payload.distanceMinutes = Math.max(
      1,
      Math.min(120, Math.round(Number(house.distanceMinutes)))
    );
  }
  if (house.curfewNotes?.trim()) {
    payload.curfewNotes = clampStr(house.curfewNotes, 120);
  }
  if (house.coverPhoto?.trim()) {
    payload.coverPhoto = house.coverPhoto.slice(0, 120000);
  }

  return payload;
}

function buildStarterRoomPayload(
  room: RoomListing,
  adminUid: string
): Record<string, unknown> {
  const capacity = Math.max(1, Math.min(50, Math.round(Number(room.capacity) || 1)));
  const availableSlots = Math.max(
    0,
    Math.min(capacity, Math.round(Number(room.availableSlots) || 0))
  );
  const payload: Record<string, unknown> = {
    id: room.id,
    boardingHouseId: room.boardingHouseId,
    boardingHouseName: clampStr(room.boardingHouseName, 80),
    houseStatus: 'approved',
    ownerId: adminUid,
    roomType: room.roomType,
    capacity,
    availableSlots,
    availabilityStatus: availableSlots > 0 ? 'Available' : 'Full',
    monthlyRent: Math.max(1, Math.min(100000, Number(room.monthlyRent) || 1500)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (room.roomCondition?.trim()) {
    payload.roomCondition = clampStr(room.roomCondition, 300);
  }
  if (room.photoUrl?.trim()) {
    payload.photoUrl = room.photoUrl.slice(0, 120000);
  }

  return payload;
}

function buildStarterPhotoPayload(
  photo: HousePhoto,
  adminUid: string
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: photo.id,
    boardingHouseId: photo.boardingHouseId,
    ownerId: adminUid,
    category: photo.category,
    url: photo.url.slice(0, 120000),
    createdAt: serverTimestamp(),
  };
  if (photo.caption?.trim()) {
    payload.caption = clampStr(photo.caption, 100);
  }
  return payload;
}

function buildStarterFeedbackPayload(
  fb: FeedbackItem,
  adminUid: string
): Record<string, unknown> {
  return {
    id: fb.id,
    boardingHouseId: fb.boardingHouseId,
    houseStatus: 'approved',
    studentId: adminUid,
    studentName: clampStr(fb.studentName, 100) || 'Student',
    rating: Math.max(1, Math.min(5, Math.round(Number(fb.rating) || 5))),
    comment: clampStr(fb.comment, 500),
    createdAt: serverTimestamp(),
  };
}

export async function seedStarterCatalogAdmin(adminUid: string): Promise<void> {
  // Step 1: Commit missing boardingHouses FIRST so exists(/boardingHouses/{id}) passes
  // for child rooms/photos/feedback reads and creates.
  let houseSnaps;
  try {
    houseSnaps = await Promise.all(
      STARTER_HOUSES.map((h) => getDoc(doc(db, 'boardingHouses', h.id)))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'boardingHouses');
  }

  const missingHouses = STARTER_HOUSES.filter((_, i) => !houseSnaps[i].exists());
  if (missingHouses.length > 0) {
    try {
      const housesBatch = writeBatch(db);
      missingHouses.forEach((house) => {
        housesBatch.set(
          doc(db, 'boardingHouses', house.id),
          buildStarterHousePayload(house, adminUid)
        );
      });
      await housesBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'boardingHouses');
    }
  }

  // Step 2: Check and commit rooms after houses exist in committed DB state.
  let roomSnaps;
  try {
    roomSnaps = await Promise.all(
      STARTER_ROOMS.map((r) => getDoc(doc(db, 'rooms', r.id)))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'rooms');
  }

  const missingRooms = STARTER_ROOMS.filter((_, i) => !roomSnaps[i].exists());
  if (missingRooms.length > 0) {
    try {
      const roomsBatch = writeBatch(db);
      missingRooms.forEach((room) => {
        roomsBatch.set(
          doc(db, 'rooms', room.id),
          buildStarterRoomPayload(room, adminUid)
        );
      });
      await roomsBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'rooms');
    }
  }

  // Step 3: Check and commit facility photos after parent houses exist.
  let photoSnaps;
  try {
    photoSnaps = await Promise.all(
      STARTER_PHOTOS.map((p) =>
        getDoc(doc(db, 'boardingHouses', p.boardingHouseId, 'photos', p.id))
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'boardingHouses/photos');
  }

  const missingPhotos = STARTER_PHOTOS.filter((_, i) => !photoSnaps[i].exists());
  if (missingPhotos.length > 0) {
    try {
      const photosBatch = writeBatch(db);
      missingPhotos.forEach((photo) => {
        photosBatch.set(
          doc(db, 'boardingHouses', photo.boardingHouseId, 'photos', photo.id),
          buildStarterPhotoPayload(photo, adminUid)
        );
      });
      await photosBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'boardingHouses/photos');
    }
  }

  // Step 4: Check and commit starter feedback after parent houses exist.
  let feedbackSnaps;
  try {
    feedbackSnaps = await Promise.all(
      STARTER_FEEDBACK.map((f) => getDoc(doc(db, 'feedback', f.id)))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'feedback');
  }

  const missingFeedback = STARTER_FEEDBACK.filter(
    (_, i) => !feedbackSnaps[i].exists()
  );
  if (missingFeedback.length > 0) {
    try {
      const feedbackBatch = writeBatch(db);
      missingFeedback.forEach((fb) => {
        feedbackBatch.set(
          doc(db, 'feedback', fb.id),
          buildStarterFeedbackPayload(fb, adminUid)
        );
      });
      await feedbackBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'feedback');
    }
  }
}

export async function checkIsAdminRecord(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchMyAdminRequest(
  uid: string
): Promise<AdminRequest | null> {
  try {
    const snap = await getDoc(doc(db, 'adminRequests', uid));
    if (!snap.exists()) return null;
    return snap.data() as AdminRequest;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `adminRequests/${uid}`);
  }
}

export async function submitAdminRequest(params: {
  uid: string;
  displayName: string;
  email: string;
  contactNumber: string;
  reason: string;
}): Promise<AdminRequest> {
  const payload = {
    uid: params.uid,
    displayName: clampStr(params.displayName, 100) || 'Applicant',
    email: clampStr(params.email, 120),
    contactNumber: clampStr(params.contactNumber, 20),
    reason: clampStr(params.reason, 300),
    status: 'pending' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'adminRequests', params.uid), payload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `adminRequests/${params.uid}`
    );
  }

  return payload;
}

export async function fetchAllAdminRequests(): Promise<AdminRequest[]> {
  try {
    const q = query(collection(db, 'adminRequests'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AdminRequest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'adminRequests');
  }
}

export async function reviewAdminRequest(params: {
  request: AdminRequest;
  nextStatus: 'approved' | 'rejected';
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'adminRequests', params.request.uid), {
      status: params.nextStatus,
      updatedAt: serverTimestamp(),
    });
    if (params.nextStatus === 'approved') {
      batch.set(doc(db, 'admins', params.request.uid), {
        uid: params.request.uid,
        email: params.request.email,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `adminRequests/${params.request.uid}`
    );
  }
}
