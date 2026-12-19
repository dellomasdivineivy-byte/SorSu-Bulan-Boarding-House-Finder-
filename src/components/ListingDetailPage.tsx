import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  GitCompare,
  MapPin,
  Phone,
  Star,
  User,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import {
  STARTER_FEEDBACK,
  STARTER_PHOTOS,
  STARTER_ROOMS,
} from '../data/starterBulanListings';
import {
  createReservation,
  fetchHouseFeedback,
  fetchHousePhotos,
  fetchRoomsForHouse,
  submitFeedback,
} from '../services/boardingHouseService';
import type {
  BoardingHouse,
  FeedbackItem,
  HousePhoto,
  ReservationItem,
  RoomListing,
  UserPrivateInfo,
  UserProfile,
} from '../types';
import { formatPhp } from './ExplorePage';
import { ResilientImage } from './ResilientImage';

interface ListingDetailPageProps {
  house: BoardingHouse;
  currentUser: UserProfile | null;
  currentPrivate: UserPrivateInfo | null;
  isCompared: boolean;
  myReservations: ReservationItem[];
  onToggleCompare: (id: string) => void;
  onBack: () => void;
  onRequireSignIn: () => void;
  onReservationCreated: (res: ReservationItem) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const ListingDetailPage: React.FC<ListingDetailPageProps> = ({
  house,
  currentUser,
  currentPrivate,
  isCompared,
  myReservations,
  onToggleCompare,
  onBack,
  onRequireSignIn,
  onReservationCreated,
  onNotify,
}) => {
  const [rooms, setRooms] = useState<RoomListing[]>([]);
  const [photos, setPhotos] = useState<HousePhoto[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Reservation modal state
  const [reserveTarget, setReserveTarget] = useState<RoomListing | null>(null);
  const [reserveMsg, setReserveMsg] = useState('');
  const [reserving, setReserving] = useState(false);

  // Feedback form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDetails() {
      setLoading(true);
      if (house.isCatalogDemo) {
        if (!active) return;
        setRooms(
          STARTER_ROOMS.filter((r) => r.boardingHouseId === house.id)
        );
        setPhotos(
          STARTER_PHOTOS.filter((p) => p.boardingHouseId === house.id)
        );
        setFeedback(
          STARTER_FEEDBACK.filter((f) => f.boardingHouseId === house.id)
        );
        setLoading(false);
        return;
      }

      try {
        const [roomDocs, photoDocs, fbDocs] = await Promise.all([
          fetchRoomsForHouse(house.id),
          fetchHousePhotos(house.id),
          fetchHouseFeedback(house.id),
        ]);
        if (!active) return;
        setRooms(roomDocs);
        setPhotos(photoDocs);
        setFeedback(fbDocs);
      } catch (err) {
        if (active) {
          onNotify(
            err instanceof Error ? err.message : 'Unable to load room details.',
            true
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDetails();
    return () => {
      active = false;
    };
  }, [house.id, house.isCatalogDemo, onNotify]);

  const galleryUrls = [
    ...(house.coverPhoto ? [{ url: house.coverPhoto, label: 'Exterior / Main' }] : []),
    ...photos.map((p) => ({
      url: p.url,
      label:
        p.category === 'cr'
          ? 'CR / Bathroom'
          : p.category === 'kitchen'
            ? 'Shared Kitchen'
            : p.category === 'exterior'
              ? 'Exterior'
              : 'Shared Facility',
    })),
  ];

  const avgRating = feedback.length
    ? (
        feedback.reduce((sum, f) => sum + Number(f.rating || 0), 0) /
        feedback.length
      ).toFixed(1)
    : null;

  async function handleReserveSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reserveTarget) return;
    if (!currentUser) {
      onRequireSignIn();
      return;
    }
    if (house.isCatalogDemo) {
      onNotify(
        'This is a starter preview listing. Ask an administrator to publish starter listings to the database or choose an owner-submitted listing.',
        true
      );
      setReserveTarget(null);
      return;
    }

    setReserving(true);
    try {
      const created = await createReservation({
        house,
        room: reserveTarget,
        studentId: currentUser.uid,
        studentName: currentUser.displayName,
        studentContact: currentPrivate?.contactNumber || '',
        message: reserveMsg,
      });
      onReservationCreated(created);
      setReserveTarget(null);
      setReserveMsg('');
      onNotify('Reservation request sent to the boarding house owner.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to submit reservation.',
        true
      );
    } finally {
      setReserving(false);
    }
  }

  async function handleFeedbackSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onRequireSignIn();
      return;
    }
    if (house.isCatalogDemo) {
      onNotify(
        'Publish starter listings from the Admin Workspace to enable live student reviews on this listing.',
        true
      );
      return;
    }
    if (comment.trim().length < 3) {
      onNotify('Please write at least 3 characters for your review.', true);
      return;
    }

    setSubmittingFeedback(true);
    try {
      const created = await submitFeedback({
        house,
        studentId: currentUser.uid,
        studentName: currentUser.displayName,
        rating,
        comment: comment.trim(),
      });
      setFeedback((prev) => [created, ...prev]);
      setComment('');
      setRating(5);
      onNotify('Thank you! Your student feedback is now visible to others.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to post review.',
        true
      );
    } finally {
      setSubmittingFeedback(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-800 hover:text-indigo-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to all listings</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Main Column */}
        <div className="lg:col-span-8 space-y-8">
          {/* Primary Photo & Facility Gallery */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() =>
                house.coverPhoto && setLightboxUrl(house.coverPhoto)
              }
              className="w-full aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 block"
            >
              <ResilientImage
                src={house.coverPhoto}
                alt={house.name}
                className="w-full h-full object-cover"
                fallbackTitle={house.name}
              />
            </button>

            {galleryUrls.length > 1 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {galleryUrls.map((g, i) => (
                  <button
                    key={`${g.url}_${i}`}
                    type="button"
                    onClick={() => setLightboxUrl(g.url)}
                    className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100 text-left"
                  >
                    <ResilientImage
                      src={g.url}
                      alt={g.label}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/80 via-slate-900/40 to-transparent px-2 py-1 text-[11px] font-medium text-white truncate">
                      {g.label}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Overview & Inclusions */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                <span>{house.barangay}</span>
                <span aria-hidden="true">·</span>
                <span>Caretaker: {house.ownerName}</span>
                {avgRating && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-slate-700 font-semibold tabular-nums">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      {avgRating} ({feedback.length} reviews)
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {house.name}
              </h1>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                {house.description ||
                  'Verified student accommodation near SorSu Bulan Campus.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900 mb-1.5">
                  Inclusions & Amenities
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {house.inclusions || 'Contact caretaker for full inclusions.'}
                </p>
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 mb-1.5">
                  Room Condition & Ventilation
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {house.roomCondition || 'Standard tiled student room.'}
                </p>
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 mb-1.5">
                  Wi-Fi & Cellular Signal
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {house.signalNotes ||
                    (house.wifiAvailable
                      ? 'Wi-Fi available on site.'
                      : 'No shared Wi-Fi listed; check mobile signal.')}
                </p>
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 mb-1.5">
                  House Rules & Utilities
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {house.subMeteredElectricity
                    ? 'Individual electric sub-meter per room. '
                    : 'Shared or included electricity rate. '}
                  {house.curfewNotes || ''}
                </p>
              </div>
            </div>
          </div>

          {/* Available Rooms */}
          <div className="space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Rooms & Availability
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {rooms.length} room option{rooms.length === 1 ? '' : 's'}
              </span>
            </div>

            {loading ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">
                Loading room availability...
              </div>
            ) : rooms.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
                No individual room records added yet. Contact the caretaker at{' '}
                <span className="font-semibold text-slate-900">
                  {house.contactNumber || 'the listed number'}
                </span>{' '}
                to check current vacancy.
              </div>
            ) : (
              <div className="space-y-4">
                {rooms.map((room) => {
                  const alreadyPending = myReservations.some(
                    (r) => r.roomId === room.id && r.status === 'pending'
                  );
                  const isAvailable =
                    room.availableSlots > 0 &&
                    room.availabilityStatus !== 'Full';

                  return (
                    <div
                      key={room.id}
                      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <button
                          type="button"
                          onClick={() =>
                            room.photoUrl && setLightboxUrl(room.photoUrl)
                          }
                          className="w-24 h-20 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0"
                        >
                          <ResilientImage
                            src={room.photoUrl || house.coverPhoto}
                            alt={`${room.roomType} room`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-slate-900">
                              {room.roomType} Room
                            </h3>
                            <span
                              className={`text-xs font-semibold tabular-nums ${
                                isAvailable
                                  ? 'text-emerald-700'
                                  : 'text-rose-700'
                              }`}
                            >
                              · {room.availableSlots}/{room.capacity} slots open (
                              {room.availabilityStatus})
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">
                            {room.roomCondition ||
                              `Capacity for ${room.capacity} student${room.capacity > 1 ? 's' : ''}`}
                          </p>
                          <p className="text-base font-extrabold text-slate-900 mt-2 tabular-nums">
                            {formatPhp(room.monthlyRent)}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              / month
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {alreadyPending ? (
                          <button
                            type="button"
                            disabled
                            className="w-full sm:w-auto h-10 px-4 text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-lg cursor-not-allowed whitespace-nowrap"
                          >
                            Request Pending
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!isAvailable}
                            onClick={() => {
                              if (!currentUser) {
                                onRequireSignIn();
                                return;
                              }
                              setReserveTarget(room);
                            }}
                            className="w-full sm:w-auto h-10 px-4 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 disabled:bg-slate-200 disabled:text-slate-500 transition-colors whitespace-nowrap"
                          >
                            {isAvailable ? 'Reserve Slot' : 'Room Full'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Student Feedback & Reviews */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="flex items-baseline justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Student Feedback
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Real notes from SorSu Bulan students who visited or stayed
                  here
                </p>
              </div>
              {avgRating && (
                <div className="text-sm font-bold text-slate-900 tabular-nums">
                  {avgRating} / 5.0
                </div>
              )}
            </div>

            {feedback.length === 0 ? (
              <p className="text-sm text-slate-500">
                No student feedback posted yet. Be the first to share your
                experience after visiting.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {feedback.map((item) => (
                  <div key={item.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {item.studentName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {item.rating}/5
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      {item.comment}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleFeedbackSubmit}
              className="pt-5 border-t border-slate-200 space-y-3"
            >
              <h3 className="text-sm font-bold text-slate-900">
                Leave Student Feedback
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-600">
                  Rating:
                </span>
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors ${
                      rating === num
                        ? 'bg-indigo-800 text-white border-indigo-800'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {num} ★
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share notes about cleanliness, Wi-Fi signal, water supply, or caretaker responsiveness..."
                className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 tabular-nums">
                  {comment.length}/500
                </span>
                <button
                  type="submit"
                  disabled={submittingFeedback}
                  className="h-10 px-4 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 disabled:opacity-60 transition-colors"
                >
                  {currentUser
                    ? submittingFeedback
                      ? 'Posting...'
                      : 'Post Feedback'
                    : 'Sign in to Post Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Sticky Summary Module */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <span className="text-xs font-medium text-slate-500">
              Starting monthly rate
            </span>
            <div className="text-3xl font-extrabold text-slate-900 tabular-nums mt-0.5">
              {formatPhp(house.monthlyRent)}
              <span className="text-sm font-normal text-slate-500">
                {' '}
                / month
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-100 text-sm">
            <div className="flex items-start gap-2.5 text-slate-700">
              <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
              <span>{house.address}</span>
            </div>
            {house.distanceMinutes && (
              <div className="flex items-center gap-2.5 text-slate-700">
                <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="tabular-nums">
                  ~{house.distanceMinutes} min walk to SorSu Bulan
                </span>
              </div>
            )}
            <div className="flex items-center gap-2.5 text-slate-700">
              <User className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Caretaker: {house.ownerName}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-900 font-semibold">
              <Phone className="w-4 h-4 text-indigo-700 shrink-0" />
              <span className="tabular-nums">
                {house.contactNumber || 'Contact via reservation request'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Wifi className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                {house.wifiAvailable ? 'Wi-Fi ready' : 'No Wi-Fi listed'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Zap className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                {house.subMeteredElectricity
                  ? 'Individual electric sub-meter'
                  : 'Shared / included power'}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-2.5">
            <button
              type="button"
              onClick={() => onToggleCompare(house.id)}
              className={`w-full h-10 px-4 text-sm font-semibold rounded-lg border transition-colors inline-flex items-center justify-center gap-2 ${
                isCompared
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
              }`}
            >
              {isCompared ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Added to Compare</span>
                </>
              ) : (
                <>
                  <GitCompare className="w-4 h-4" />
                  <span>Add to Compare</span>
                </>
              )}
            </button>
            <p className="text-xs text-slate-500 leading-relaxed">
              Always confirm final vacancy, deposit terms, and utility rules
              directly with the caretaker before paying a down payment.
            </p>
          </div>
        </aside>
      </div>

      {/* Reservation Modal */}
      {reserveTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          onClick={() => setReserveTarget(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleReserveSubmit}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Request Room Slot
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {house.name} · {reserveTarget.roomType} Room (
                  {formatPhp(reserveTarget.monthlyRent)}/mo)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReserveTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
                aria-label="Close reservation dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Optional note for the caretaker (move-in date, visit schedule)
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={reserveMsg}
                onChange={(e) => setReserveMsg(e.target.value)}
                placeholder="Hi, I am an incoming SorSu Bulan student and would like to visit this weekend..."
                className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-700"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReserveTarget(null)}
                className="h-10 px-4 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reserving}
                className="h-10 px-4 text-sm font-semibold text-white bg-indigo-800 rounded-lg hover:bg-indigo-900 disabled:opacity-60 transition-colors"
              >
                {reserving ? 'Sending...' : 'Send Reservation Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox Viewer */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 p-2 text-white bg-white/10 rounded-lg hover:bg-white/20"
            aria-label="Close photo"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxUrl}
            alt="Full size boarding house view"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85vh] rounded-lg object-contain"
          />
        </div>
      )}
    </div>
  );
};
