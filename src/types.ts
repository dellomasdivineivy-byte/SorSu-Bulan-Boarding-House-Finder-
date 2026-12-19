export type UserRole = 'student' | 'owner';

export type AccountSelection = 'student' | 'owner' | 'admin';

export type AdminRequestStatus = 'pending' | 'approved' | 'rejected';

export interface AdminRequest {
  uid: string;
  displayName: string;
  email: string;
  contactNumber: string;
  reason: string;
  status: AdminRequestStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ListingStatus = 'pending' | 'approved' | 'rejected';

export type RoomType = 'Single' | 'Shared' | 'Bedspace';

export type AvailabilityStatus = 'Available' | 'Full' | 'Unknown';

export type PhotoCategory = 'exterior' | 'cr' | 'kitchen' | 'other';

export type ReservationStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface UserProfile {
  uid: string;
  displayName: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  contactNumber: string;
  updatedAt?: unknown;
}

export interface BoardingHouse {
  id: string;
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
  status: ListingStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
  isCatalogDemo?: boolean;
}

export interface HousePhoto {
  id: string;
  boardingHouseId: string;
  ownerId: string;
  category: PhotoCategory;
  url: string;
  caption?: string;
  createdAt?: unknown;
}

export interface RoomListing {
  id: string;
  boardingHouseId: string;
  boardingHouseName: string;
  houseStatus: ListingStatus;
  ownerId: string;
  roomType: RoomType;
  capacity: number;
  availableSlots: number;
  availabilityStatus: AvailabilityStatus;
  monthlyRent: number;
  roomCondition?: string;
  photoUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FeedbackItem {
  id: string;
  boardingHouseId: string;
  houseStatus: ListingStatus;
  studentId: string;
  studentName: string;
  rating: number;
  comment: string;
  createdAt?: unknown;
}

export interface ReservationItem {
  id: string;
  boardingHouseId: string;
  boardingHouseName: string;
  roomId: string;
  roomType: string;
  monthlyRent: number;
  ownerId: string;
  studentId: string;
  studentName: string;
  studentContact?: string;
  message?: string;
  status: ReservationStatus;
  seenByStudent: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}
