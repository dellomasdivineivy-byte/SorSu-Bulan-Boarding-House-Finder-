import React, {useEffect,useMemo,useState} from 'react';
import {request} from './api';

const money = n => `₱${Number(n||0).toLocaleString('en-PH',{maximumFractionDigits:2})}`;
const initialForm = {name:'',address:'',barangay:'',monthly_rent:'',description:'',inclusions:'',wifi_available:false,signal_notes:'',room_condition:'',contact_number:''};
const sidebarMenus = {
  student: [
    { label: 'Overview', page: 'dashboard', icon: '🏠' },
    { label: 'Explore', page: 'home', icon: '🔎' },
    { label: 'My Reservations', page: 'reservations', icon: '📅' },
    { label: 'My Profile', page: 'profile', icon: '👤' },
    { label: 'Settings', page: 'settings', icon: '⚙️' }
  ],

  owner: [
    { label: 'Overview', page: 'dashboard', icon: '🏠' },
    { label: 'My Listings', page: 'my-listings', icon: '🏘️' },
    { label: 'Add Room', page: 'add-room', icon: '🛏️' },
    { label: 'Add Boarding House', page: 'add-house', icon: '➕' },
    { label: 'Reservation Requests', page: 'requests', icon: '📩' },
    { label: 'My Profile', page: 'profile', icon: '👤' },
    { label: 'Your Rooms', page: 'my-rooms', icon: '🚪' },
    { label: 'Manage Photos', page: 'manage-photos', icon: '📸' },
  ],

  admin: [
    { label: 'Overview', page: 'dashboard', icon: '🏠' },
    { label: 'Approvals', page: 'approvals', icon: '✅' },
    { label: 'Listings', page: 'listings', icon: '🏘️' },
    { label: 'Users', page: 'users', icon: '👥' },
    { label: 'Analytics', page: 'analytics', icon: '📊' }
  ]
};
function App(){
 const [listings,setListings]=useState([]),[query,setQuery]=useState(''),[page,setPage]=useState('home');
 const [sidebarOpen, setSidebarOpen] = useState(true);
 const [user,setUser]=useState(()=>JSON.parse(localStorage.getItem('bh_user')||'null'));
 const [selected,setSelected]=useState(null),[message,setMessage]=useState(''),[error,setError]=useState('');
 const [form,setForm]=useState(initialForm);
 const [selectedPhotos, setSelectedPhotos] = useState([]);
 const [updatePhotosId, setUpdatePhotosId] = useState(null);
const [updatePhotosFiles, setUpdatePhotosFiles] = useState([]);
 
 const [selectedFacilityPhotos, setSelectedFacilityPhotos] = useState({
  cr: [],
  kitchen: [],
  other: []
});
const [manageFacilityHouseId, setManageFacilityHouseId] = useState('');

const [manageFacilityFiles, setManageFacilityFiles] = useState({
  cr: [],
  kitchen: [],
  other: []
});
const [auth,setAuth]=useState({
 first_name:'',
 last_name:'',
 middle_name:'',
 email:'',
 contact_number:'',
 password:'',
 role:'student'
});
const [authMode,setAuthMode]=useState('login');
const [showPassword,setShowPassword]=useState(false);
 const [pending,setPending]=useState([]),[mine,setMine]=useState([]);
 const [adminStats, setAdminStats] = useState({
  users: 0,
  boarding_houses: 0,
  rooms: 0,
  reservations: 0,
  pending_approvals: 0
});
const [adminUsers, setAdminUsers] = useState([]);
const [adminListings, setAdminListings] = useState([]);
const [rooms,setRooms]=useState([]);
const [selectedRooms,setSelectedRooms]=useState([]);
const [myReservations, setMyReservations] = useState([]);
const [seenReservationStatuses, setSeenReservationStatuses] = useState({});
const [ownerReservations, setOwnerReservations] = useState([]);
const [activePhotoIndex, setActivePhotoIndex] = useState(null);
const [facilityPhotoViewer, setFacilityPhotoViewer] = useState(null);
const [selectedRoomPhotos, setSelectedRoomPhotos] = useState([]);
const [roomUpdateId, setRoomUpdateId] = useState(null);
const [roomUpdateFiles, setRoomUpdateFiles] = useState([]);
const [roomPhotoViewer, setRoomPhotoViewer] = useState(null);
const [roomForm,setRoomForm]=useState({
 boarding_house_id:'',
 room_type:'Single',
 capacity:'1',
 available_slots:'1',
 monthly_rent:''
});
 const [compare,setCompare]=useState([]);

const [profileEditing, setProfileEditing] = useState(false);

const [profileForm, setProfileForm] = useState({
  first_name: '',
  middle_name: '',
  last_name: '',
  contact_number: ''
});


 async function load(){try{const d=await request(`listings?q=${encodeURIComponent(query)}`);setListings(d.listings||[]);}catch(e){setError(e.message);}}
 useEffect(()=>{load();},[query]);
 useEffect(()=>{
 if(user?.role==='admin'){
  request('pending')
   .then(d=>setPending(d.listings||[]))
   .catch(()=>{});
 }

 if(user?.role==='admin'){
  request('pending')
    .then(d=>setPending(d.listings||[]))
    .catch(()=>{});

  request('admin-stats')
    .then(d=>setAdminStats(d))
    .catch(()=>{});
}

request('admin-listings')
  .then(d => setAdminListings(d.listings || []))
  .catch(() => {});

request('admin-users')
  .then(d => setAdminUsers(d.users || []))
  .catch(() => {});

 if(user?.role === 'owner'){
  request('mine')
    .then(d => setMine(d.listings || []))
    .catch(() => {});

    request('admin-stats')
  .then(d => setAdminStats(d))
  .catch(() => {});

  request('my-rooms')
    .then(d => setRooms(d.rooms || []))
    .catch(() => {});

  request('owner-reservations')
    .then(d => setOwnerReservations(d.reservations || []))
    .catch(() => {});
}

if(user?.role === 'student'){
  request('my-reservations')
    .then(d => setMyReservations(d.reservations || []))
    .catch(() => {});
}
},[user]);
 const selectedIds=useMemo(()=>new Set(compare),[compare]);
 function flash(msg) {
  setMessage(msg);
  setError('');

  setTimeout(() => {
    setMessage('');
  }, 5000);
}
 async function submitAuth(e){e.preventDefault();try{if(authMode==='register'){await request('register',{method:'POST',body:JSON.stringify(auth)});flash('Account created. Please log in.');setAuthMode('login');}else{const d=await request('login',{method:'POST',body:JSON.stringify(auth)});localStorage.setItem('bh_token',d.token);localStorage.setItem('bh_user',JSON.stringify(d.user));setUser(d.user);setPage('dashboard');flash(`Welcome, ${d.user.name}!`);}}catch(e){setError(e.message);}}


const saveProfile = async (e) => {
  e.preventDefault();

  try {
    const data = await request('profile', {
      method: 'PATCH',
      body: JSON.stringify(profileForm)
    });

    const updatedUser = {
      ...user,
      ...data.user
    };

    localStorage.setItem('bh_user', JSON.stringify(updatedUser));

    setUser(updatedUser);
    setProfileEditing(false);

    flash(data.message || 'Profile updated successfully!');

  } catch (error) {
    alert(error.message || 'Failed to update profile.');
  }
};


 async function submitListing(e) {
  e.preventDefault();

  try {
    const data = new FormData();

    Object.entries(form).forEach(([key, value]) => {
      data.append(
        key,
        key === 'wifi_available' ? (value ? '1' : '0') : value
      );
    });

    selectedPhotos.forEach(photo => {
      data.append('photos[]', photo);
    });

    Object.entries(selectedFacilityPhotos).forEach(([type, photos]) => {
  photos.forEach(photo => {
    data.append(`facility_photos[${type}][]`, photo);
  });
});

    await request('listings', {
      method: 'POST',
      body: data
    });

    setForm(initialForm);
    setSelectedPhotos([]);

    setSelectedFacilityPhotos({
  cr: [],
  kitchen: [],
  other: []
});

    flash('Your listing was submitted and is waiting for admin approval.');

    const d = await request('mine');
    setMine(d.listings || []);

  } catch (e) {
    setError(e.message);
  }
}


async function updateListingPhotos(e) {
  e.preventDefault();

  if (!updatePhotosId || updatePhotosFiles.length === 0) {
    setError('Please select photos first.');
    return;
  }

  if (updatePhotosFiles.length > 5) {
    setError('Maximum of 5 photos per upload.');
    return;
  }

  try {
    const data = new FormData();

    updatePhotosFiles.forEach(photo => {
      data.append('photos[]', photo);
    });

    const result = await request(
      `listings/${updatePhotosId}/photos`,
      {
        method: 'POST',
        body: data
      }
    );

    setUpdatePhotosId(null);
    setUpdatePhotosFiles([]);

    const d = await request('mine');
    setMine(d.listings || []);

    await load();

    flash(result.message || 'Photos updated successfully!');

  } catch (e) {
    setError(e.message);
  }
}

async function updateRoomPhotos(e) {
  e.preventDefault();

  if (!roomUpdateId || roomUpdateFiles.length === 0) {
    setError('Please select room photos first.');
    return;
  }

  try {
    const data = new FormData();

    roomUpdateFiles.forEach(photo => {
      data.append('photos[]', photo);
    });

    const result = await request(
      `rooms/${roomUpdateId}/photos`,
      {
        method: 'POST',
        body: data
      }
    );

    setRoomUpdateId(null);
    setRoomUpdateFiles([]);

    const d = await request('my-rooms');
    setRooms(d.rooms || []);

    flash(result.message || 'Room photos uploaded successfully!');

  } catch (e) {
    setError(e.message);
  }
}

async function uploadManageFacilityPhotos(e) {
  e.preventDefault();

  if (!manageFacilityHouseId) {
    setError('Please select a boarding house first.');
    return;
  }

  const totalPhotos = Object.values(manageFacilityFiles)
    .reduce((total, photos) => total + photos.length, 0);

  if (totalPhotos === 0) {
    setError('Please select at least one facility photo.');
    return;
  }

  for (const [type, photos] of Object.entries(manageFacilityFiles)) {
    if (photos.length > 5) {
      setError(`Maximum of 5 ${type} photos per upload.`);
      return;
    }
  }

  try {
    const data = new FormData();

    Object.entries(manageFacilityFiles).forEach(([type, photos]) => {
      photos.forEach(photo => {
        data.append(`facility_photos[${type}][]`, photo);
      });
    });

    const result = await request(
      `listings/${manageFacilityHouseId}/facility-photos`,
      {
        method: 'POST',
        body: data
      }
    );

    const d = await request('mine');
    setMine(d.listings || []);

    setManageFacilityFiles({
      cr: [],
      kitchen: [],
      other: []
    });

    setManageFacilityHouseId('');

    flash(result.message || 'Facility photos uploaded successfully!');

  } catch (e) {
    setError(e.message);
  }
}

async function deleteRoomPhoto(roomId, photoId) {
  const confirmDelete = window.confirm(
    'Are you sure you want to delete this room photo?'
  );

  if (!confirmDelete) return;

  try {
    const result = await request(
      `rooms/${roomId}/photos/${photoId}`,
      {
        method: 'DELETE'
      }
    );

    const d = await request('my-rooms');
    setRooms(d.rooms || []);

    flash(result.message || 'Room photo deleted successfully!');

  } catch (e) {
    setError(e.message);
  }
}

 async function submitRoom(e) {
  e.preventDefault();

  try {
    const data = new FormData();

    Object.entries(roomForm).forEach(([key, value]) => {
      data.append(key, value);
    });

    selectedRoomPhotos.forEach(photo => {
      data.append('photos[]', photo);
    });

    await request('rooms', {
      method: 'POST',
      body: data
    });

    setRoomForm({
      boarding_house_id: '',
      room_type: 'Single',
      capacity: '1',
      available_slots: '1',
      monthly_rent: ''
    });

    setSelectedRoomPhotos([]);

    const d = await request('my-rooms');
    setRooms(d.rooms || []);

    flash('Room added successfully!');

  } catch (e) {
    setError(e.message);
  }
}
async function openDetails(x) {
  setSelected(x);
  setSelectedRooms([]);
  setPage('details');

  try {
    const d = await request(`rooms/${x.id}`);
    setSelectedRooms(d.rooms || []);
  } catch (e) {
    setError(e.message);
  }
}


async function reserveRoom(roomId) {
  try {
    const result = await request('reservations', {
      method: 'POST',
      body: JSON.stringify({
        room_id: roomId,
        message: ''
      })
    });

    const d = await request('my-reservations');
    setMyReservations(d.reservations || []);

    flash(result.message);
  } catch (e) {
    setError(e.message);
  }
}

async function reviewReservation(id, status) {
  try {
    const result = await request(`reservation-review/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });

    const d = await request('owner-reservations');
    setOwnerReservations(d.reservations || []);

    const roomsData = await request('my-rooms');
    setRooms(roomsData.rooms || []);

    flash(result.message);
  } catch (e) {
    setError(e.message);
  }
}


async function markReservationSeen(id) {
  try {
    await request(`reservation-seen/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({})
    });

    const d = await request('my-reservations');
    setMyReservations(d.reservations || []);
  } catch (e) {
    setError(e.message);
  }
}


async function review(id,status){try{await request(`review/${id}`,{method:'PATCH',body:JSON.stringify({status})});setPending(p=>p.filter(x=>x.id!==id));flash(`Listing ${status}.`);await load();}catch(e){setError(e.message);}}
 function logout() {
  localStorage.removeItem('bh_token');
  localStorage.removeItem('bh_user');

  setUser(null);
  setPage('home');
  setSelected(null);

  // Clear login form
  setAuth({
    first_name: '',
    last_name: '',
    middle_name: '',
    email: '',
    contact_number: '',
    password: '',
    role: 'student'
  });

  setAuthMode('login');
  setShowPassword(false);

  flash('You have logged out.');
}
 const go=p=>{setPage(p);setSelected(null);setMessage('');setError('');};
 return <div className="app">
  <header className="topbar"><button className="brand" onClick={()=>go('home')}><span className="brand-icon">⌂</span><span>SorSu <b>Bulan</b><small>BOARDING HOUSE FINDER</small></span></button>
   
<nav>
  <button onClick={() => go('home')}>Explore</button>

  
{user && (
  <button onClick={() => go('dashboard')}>
    Dashboard

    {user.role === 'owner' && ownerReservations.length > 0 && (
      <span style={{
        background: '#2563eb',
        color: 'white',
        padding: '3px 8px',
        borderRadius: '12px',
        fontSize: '12px',
        marginLeft: '6px'
      }}>
        {ownerReservations.length} New
      </span>
    )}
  </button>
)}

{user?.role === 'student' && (
  <button onClick={() => go('dashboard')}>
    My Reservations
    {myReservations.filter(
      res => res.status !== 'pending' &&
      res.seen_status !== res.status
    ).length > 0 && (
      <span style={{
        background: '#2563eb',
        color: 'white',
        padding: '3px 8px',
        borderRadius: '12px',
        fontSize: '12px',
        marginLeft: '6px'
      }}>
        {myReservations.filter(
          res => res.status !== 'pending' &&
          res.seen_status !== res.status
        ).length}
      </span>
    )}
  </button>
)}


  {user ? (
  <>
    <span className="user-pill">{user.name} · {user.role}</span>
    <button className="outline" onClick={logout}>Log out</button>
  </>
) : (
  <>
    <button
      className="outline"
      onClick={() => {
        setAuthMode('login');
        go('auth');
      }}
    >
      Sign In
    </button>

    <button
      className="primary small"
      onClick={() => {
        setAuthMode('register');
        go('auth');
      }}
    >
      Create Account
    </button>
  </>
)}
</nav>

  </header>
  {user && (
  <aside className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
    <div className="sidebar-heading">
      <span>MY MENU</span>

      <button
        type="button"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? '←' : '→'}
      </button>
    </div>

    <div className="sidebar-menu">
      {(sidebarMenus[user.role] || []).map(item => (
        <button
          key={item.page}
          type="button"
          className={`sidebar-link ${page === item.page ? 'active' : ''}`}
          onClick={() => go(item.page)}
          title={item.label}
        >
          <span className="sidebar-icon">{item.icon}</span>
          {sidebarOpen && <span>{item.label}</span>}
        </button>
      ))}
    </div>

    <div className="sidebar-account">
      {sidebarOpen && (
        <>
          <b>{user.name}</b>
          <small>{user.role}</small>
        </>
      )}
    </div>
  </aside>
)}
  <main>
   {message&&<div className="notice">{message}<button onClick={()=>setMessage('')}>×</button></div>}{error&&<div className="error">{error}<button onClick={()=>setError('')}>×</button></div>}
   {page==='home'&&<><section className="hero"><div className="hero-copy"><span className="eyebrow">YOUR NEXT HOME STARTS HERE</span><h1>Find a place to call <em>home.</em></h1><p>Explore boarding houses around SorSu Bulan. Compare rent, inclusions, and room details before you visit.</p><div className="search"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search by boarding house or location..."/><button className="primary" onClick={load}>Search</button></div><div className="hero-tags"><span>✓ Compare your options</span><span>✓ Check room details</span><span>✓ Plan before visiting</span></div></div><div className="hero-art"><div className="sun"></div><div className="house-art"><div className="roof"></div><div className="house-body"><div className="window"></div><div className="door"></div><div className="window"></div></div></div><div className="floating-note">🏡 <b>Your student home</b><small>Closer to campus, easier choices</small></div></div></section>
   <section className="section"><div className="section-head"><div><span className="eyebrow">EXPLORE YOUR OPTIONS</span><h2>Boarding houses in Bulan</h2><p>Browse approved listings and find the details that matter to you.</p></div><span className="count">{listings.length} listings</span></div>
    {listings.length?<div className="cards">{listings.map(x=><article className="listing-card" key={x.id}><div className="card-photo">
  {x.photos && x.photos.length > 0 ? (
    <img
      src={`http://localhost/boarding-house-system/backend/${x.photos[0]}`}
      alt={x.name}
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover'
      }}
    />
  ) : (
    <span className="photo-placeholder">🏠</span>
  )}

  <span className="verified">✓ Approved listing</span>
</div><div className="card-content"><div className="location">📍 {x.barangay||x.address}</div><h3>{x.name}</h3><p>{x.description||'Contact the owner to learn more about this boarding house.'}</p><div className="price">{money(x.monthly_rent)}<small> / month</small></div><div className="features"><span>{x.wifi_available?'📶 Wi-Fi':'Wi-Fi not listed'}</span><span>🛏 {x.available_slots} available slots</span></div><div className="card-actions"><button className="primary" onClick={()=>openDetails(x)}>
  View details
</button><button className={selectedIds.has(String(x.id))?'compare active':'compare'} onClick={()=>setCompare(c=>selectedIds.has(String(x.id))?c.filter(i=>i!==String(x.id)):[...c,String(x.id)].slice(-3))}>{selectedIds.has(String(x.id))?'✓ Added':'＋ Compare'}</button></div></div></article>)}</div>:<div className="empty"><div>🏘️</div><h3>No approved listings yet</h3><p>When boarding-house owners submit listings and the admin approves them, they will appear here.</p></div>}
   {compare.length>0&&<div className="compare-bar"><span>{compare.length} selected for comparison</span><button className="primary small" onClick={()=>go('compare')}>Compare now</button><button className="text-btn" onClick={()=>setCompare([])}>Clear</button></div>}
   </section></>}
   {page==='details'&&selected&&<section className="section detail"><button className="back" onClick={()=>go('home')}>← Back to listings</button>
<div className="detail-banner">
  {selected.photos && selected.photos.length > 0 ? (
    <div style={{
      display: 'flex',
      gap: '12px',
      flexWrap: 'wrap',
      width: '100%',
      justifyContent: 'center'
    }}>
      {selected.photos
  .filter((photo, index) => index !== 1 && index !== 2)
  .map((photo, index) => (
        <button
          key={index}
          type="button"
          onClick={() => setActivePhotoIndex(index)}
          style={{
            padding: 0,
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            width: 'min(100%, 300px)'
          }}
        >
          <img
            src={`http://localhost/boarding-house-system/backend/${photo}`}
            alt={`${selected.name} photo ${index + 1}`}
            style={{
              width: '100%',
              height: '200px',
              objectFit: 'cover',
              borderRadius: '10px'
            }}
          />
        </button>
      ))}
    </div>
  ) : (
    '🏡'
  )}
  <span>BOARDING HOUSE DETAILS</span>
</div>

{selected.facility_photos && selected.facility_photos.length > 0 && (
  <section className="facility-gallery">
    <h2>Shared Facilities</h2>

    {['cr', 'kitchen', 'other'].map(type => {
      const photos = selected.facility_photos.filter(
        photo => photo.facility_type === type
      );

      if (photos.length === 0) return null;

      const title =
        type === 'cr' ? 'CR / Bathroom' :
        type === 'kitchen' ? 'Kitchen' :
        'Other Shared Facilities';

      return (
        <div key={type} style={{ marginBottom: '25px' }}>
          <h3>{title}</h3>

          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px'
          }}>
            {photos.map((photo, index) => (
  <button
    key={index}
    type="button"
    onClick={() => setFacilityPhotoViewer({
      photos: photos.map(item => item.photo_path),
      index
    })}
    style={{
      padding: 0,
      border: 'none',
      background: 'transparent',
      cursor: 'pointer'
    }}
  >
    <img
      src={`http://localhost/boarding-house-system/backend/${photo.photo_path}`}
      alt={`${title} photo ${index + 1}`}
      style={{
        width: '220px',
        height: '160px',
        objectFit: 'cover',
        borderRadius: '10px',
        display: 'block'
      }}
    />
  </button>
))}
          </div>
        </div>
      );
    })}
  </section>
)}

<h2>Available Rooms</h2>
{activePhotoIndex !== null && selected.photos && (
  <div
    onClick={() => setActivePhotoIndex(null)}
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.9)',
      zIndex: 9999,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '15px',
      padding: '20px'
    }}
  >
    <button
      type="button"
      onClick={() => setActivePhotoIndex(null)}
      style={{
        position: 'absolute',
        top: '20px',
        right: '25px',
        fontSize: '35px',
        color: 'white',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer'
      }}
    >
      ×
    </button>

    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        setActivePhotoIndex(
          (activePhotoIndex - 1 + selected.photos.length) %
          selected.photos.length
        );
      }}
      style={{
        fontSize: '30px',
        color: 'white',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer'
      }}
    >
      ❮
    </button>

    <img
      onClick={e => e.stopPropagation()}
      src={`http://localhost/boarding-house-system/backend/${selected.photos[activePhotoIndex]}`}
      alt={`${selected.name} photo`}
      style={{
        maxWidth: '80%',
        maxHeight: '80vh',
        objectFit: 'contain',
        borderRadius: '10px'
      }}
    />

    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        setActivePhotoIndex(
          (activePhotoIndex + 1) % selected.photos.length
        );
      }}
      style={{
        fontSize: '30px',
        color: 'white',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer'
      }}
    >
      ❯
    </button>
  </div>
)}

{roomPhotoViewer !== null && (
  <div
    onClick={() => setRoomPhotoViewer(null)}
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.9)',
      zIndex: 10000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '15px',
      padding: '20px'
    }}
  >
    <button
      type="button"
      onClick={() => setRoomPhotoViewer(null)}
      style={{
        position: 'absolute',
        top: '20px',
        right: '25px',
        fontSize: '35px',
        color: 'white',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer'
      }}
    >
      ×
    </button>

    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        setRoomPhotoViewer(prev => ({
          ...prev,
          index: (prev.index - 1 + prev.photos.length) % prev.photos.length
        }));
      }}
      style={{
        fontSize: '30px',
        color: 'white',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer'
      }}
    >
      ❮
    </button>

    <img
      onClick={e => e.stopPropagation()}
      src={`http://localhost/boarding-house-system/backend/${roomPhotoViewer.photos[roomPhotoViewer.index]}`}
      alt="Room photo"
      style={{
        maxWidth: '80%',
        maxHeight: '80vh',
        objectFit: 'contain',
        borderRadius: '10px'
      }}
    />

    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        setRoomPhotoViewer(prev => ({
          ...prev,
          index: (prev.index + 1) % prev.photos.length
        }));
      }}
      style={{
        fontSize: '30px',
        color: 'white',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer'
      }}
    >
      ❯
    </button>
  </div>
)}

{facilityPhotoViewer !== null && (
  <div
    onClick={() => setFacilityPhotoViewer(null)}
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.9)',
      zIndex: 10002,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '15px',
      padding: '20px'
    }}
  >
    <button
      type="button"
      onClick={() => setFacilityPhotoViewer(null)}
      style={{
        position: 'absolute',
        top: '20px',
        right: '25px',
        fontSize: '35px',
        color: 'white',
        background: 'transparent',
        cursor: 'pointer'
      }}
    >
      ×
    </button>

    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        setFacilityPhotoViewer(prev => ({
          ...prev,
          index: (prev.index - 1 + prev.photos.length) % prev.photos.length
        }));
      }}
      style={{
        fontSize: '30px',
        color: 'white',
        background: 'transparent',
        cursor: 'pointer'
      }}
    >
      ❮
    </button>

    <img
      onClick={e => e.stopPropagation()}
      src={`http://localhost/boarding-house-system/backend/${facilityPhotoViewer.photos[facilityPhotoViewer.index]}`}
      alt="Shared facility photo"
      style={{
        maxWidth: '80%',
        maxHeight: '80vh',
        objectFit: 'contain',
        borderRadius: '10px'
      }}
    />

    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        setFacilityPhotoViewer(prev => ({
          ...prev,
          index: (prev.index + 1) % prev.photos.length
        }));
      }}
      style={{
        fontSize: '30px',
        color: 'white',
        background: 'transparent',
        cursor: 'pointer'
      }}
    >
      ❯
    </button>
  </div>
)}

{selectedRooms.length > 0 ? (
  <div className="room-list">
    
{selectedRooms
  .filter(r => r.photos && r.photos.length > 0)
  .map(r => (
  <div key={r.id} className="room-card">

    <div className="room-card-info">
      <div className="room-card-heading">
        <b>{r.room_type}</b>
        <span className="room-availability">
          {r.available_slots} Slot(s) Available
        </span>
      </div>

      
{r.photos && r.photos.length > 0 && (
  <div className="room-photo-gallery">
    {r.photos.map((photo, index) => {
      const photoPath =
        typeof photo === 'string'
          ? photo
          : photo.photo_path;

      return (
        <img
          key={photo.id || index}
          src={`http://localhost/boarding-house-system/backend/${photoPath}`}
          alt={`${r.room_type} photo ${index + 1}`}
          onClick={() => setRoomPhotoViewer({
            photos: r.photos.map(p =>
              typeof p === 'string' ? p : p.photo_path
            ),
            index: index
          })}
          className="room-photo"
        />
      );
    })}
  </div>
)}

    </div>

    <div className="room-card-meta">
      <small>Room ID: {r.id}</small>


      {user?.role === 'student' && (
        myReservations.some(
          res => Number(res.room_id) === Number(r.id)
        ) ? (
          <button type="button" className="small" disabled>
            Pending
          </button>
        ) : (
          <button
            type="button"
            className="primary small"
            onClick={() => reserveRoom(r.id)}
          >
            Reserve Room
          </button>
        )
      )}
    </div>

  </div>
))}

  </div>
) : (
  <p className="muted">No available rooms at the moment.</p>
)}
</section>}
   {page==='auth'&&<section className="auth-wrap"><form className="form-card" onSubmit={submitAuth}><span className="eyebrow">WELCOME TO SORSU BULAN</span><h2>{authMode==='login'?'Welcome back':'Create your account'}</h2><p>{authMode==='login'?'Sign in to access your student or owner dashboard.':'Register as a student or boarding-house owner.'}</p>{authMode==='register'&&<>
 <label>First Name
  <input
    required
    maxLength={30}
    value={auth.first_name}
    onChange={e=>setAuth({...auth,first_name:e.target.value})}
  />
</label>

 <label>Last Name
  <input
    required
    maxLength={30}
    value={auth.last_name}
    onChange={e=>setAuth({...auth,last_name:e.target.value})}
  />
</label>

 <label>Middle Name (Optional)
  <input
    maxLength={30}
    value={auth.middle_name}
    onChange={e=>setAuth({...auth,middle_name:e.target.value})}
  />
</label>

 <label>Contact Number
  <input
    required
    type="tel"
    placeholder="09XXXXXXXXX"
    maxLength={11}
    value={auth.contact_number}
    onChange={e =>
      setAuth({
        ...auth,
        contact_number: e.target.value.replace(/\D/g, '').slice(0, 11)
      })
    }
  />
</label>

 <label>Account type
  <select value={auth.role}
   onChange={e=>setAuth({...auth,role:e.target.value})}>
   <option value="student">Student</option>
      <option value="owner">Boarding House Owner</option>
  </select>
 </label>
</>}

<label>Email address<input
  required
  type="email"
  maxLength={30}
  autoComplete="off"
  value={auth.email}
  onChange={e=>setAuth({...auth,email:e.target.value})}
/></label><label>Password
 <div style={{position:'relative'}}>
  <input
  required
  minLength="8"
  maxLength={30}
  autoComplete="new-password"
  type={showPassword ? 'text' : 'password'}
  value={auth.password}
  onChange={e=>setAuth({...auth,password:e.target.value})}
  style={{paddingRight:'50px'}}
/>
  <button
   type="button"
   onClick={()=>setShowPassword(!showPassword)}
   style={{
    position:'absolute',
    right:'12px',
    top:'50%',
    transform:'translateY(-50%)',
    border:'none',
    background:'transparent',
    cursor:'pointer',
    fontSize:'18px'
   }}
   aria-label={showPassword ? 'Hide password' : 'Show password'}
  >
   {showPassword ? '🙈' : '👁️'}
  </button>
 </div>
</label>

<button className="primary full">{authMode==='login'?'Sign in':'Create account'}</button><button type="button" className="text-btn full" onClick={()=>setAuthMode(authMode==='login'?'register':'login')}>{authMode==='login'?"Don't have an account? Register":"Already registered? Sign in"}</button></form></section>}
   {page==='dashboard'&&<section className="section"><span className="eyebrow">YOUR WORKSPACE</span><h2>Hello, {user?.name}!</h2><p className="muted">You are signed in as {user?.role}.</p>
    
{user?.role === 'owner' && (
  <div className="form-card wide">
    <h3>＋ Add a room</h3>
    <p>Add rooms to your approved boarding houses.</p>

    <form onSubmit={submitRoom}>
      <label>Boarding house
        <select
          required
          value={roomForm.boarding_house_id}
          onChange={e=>setRoomForm({...roomForm,boarding_house_id:e.target.value})}
        >
          <option value="">Select an approved boarding house</option>
          {mine.filter(x=>x.status==='approved').map(x=>(
            <option key={x.id} value={x.id}>{x.name}</option>
          ))}
        </select>
      </label>

      <label>Room type
        <select
          value={roomForm.room_type}
          onChange={e=>setRoomForm({...roomForm,room_type:e.target.value})}
        >
          <option>Single</option>
          <option>Shared</option>
          <option>Bedspace</option>
        </select>
      </label>

      <label>Capacity
        <input type="number" min="1" required
          value={roomForm.capacity}
          onChange={e=>setRoomForm({...roomForm,capacity:e.target.value})}
        />
      </label>

      <label>Available slots
        <input type="number" min="0" required
          value={roomForm.available_slots}
          onChange={e=>setRoomForm({...roomForm,available_slots:e.target.value})}
        />
      </label>

      <label>Monthly rent (₱)
        <input type="number" min="1" required
          value={roomForm.monthly_rent}
          onChange={e=>setRoomForm({...roomForm,monthly_rent:e.target.value})}
        />
      </label>
      <label>
  Room photos (maximum 5)
  <input
    type="file"
    accept="image/jpeg,image/png,image/webp"
    multiple
    onChange={e =>
      setSelectedRoomPhotos(
        Array.from(e.target.files || []).slice(0, 5)
      )
    }
  />
</label>

{selectedRoomPhotos.length > 0 && (
  <p>{selectedRoomPhotos.length} photo(s) selected.</p>
)}

      <button className="primary" type="submit"
        disabled={!mine.some(x=>x.status==='approved')}>
        Add Room
      </button>
    </form>
  </div>
)}

{user?.role === 'owner' && (
  <div className="form-card wide">
    <h3>Your rooms</h3>

    {rooms.map(r => (
      <div className="mini-row" key={r.id}>
        <b>{r.boarding_house_name} – {r.room_type}</b>
        <span>{r.available_slots}/{r.capacity} slots available</span>
      </div>
    ))}

    {!rooms.length && (
      <p className="muted">No rooms added yet.</p>
    )}
  </div>
)}
Your listings
    {user?.role==='owner'&&<div className="dashboard-grid"><form className="form-card wide" onSubmit={submitListing}><h3>＋ Add a boarding house</h3><p>New listings are sent to the administrator for review.</p><div className="form-grid">{[['name','Boarding house name'],['address','Complete address'],['barangay','Barangay'],['monthly_rent','Monthly rent (₱)'],['contact_number','Contact number'],['signal_notes','Signal details']].map(([k,l])=><label key={k}>{l}<input
  required={['name','address','monthly_rent'].includes(k)}
  type={k==='monthly_rent'?'number':'text'}
  maxLength={k === 'contact_number' ? 11 : k === 'monthly_rent' ? undefined : 30}
  min={k==='monthly_rent'?'1':undefined}
  value={form[k]}
  onChange={e=>setForm({...form,[k]:e.target.value})}
/></label>)}</div>
<label>Description
  <textarea
    maxLength={400}
    value={form.description}
    onChange={e =>
      setForm({...form, description: e.target.value})
    }
  />
  <small>{form.description.length}/400 characters</small>
</label>
<label>Inclusions
  <textarea
    maxLength={400}
    value={form.inclusions}
    onChange={e =>
      setForm({...form, inclusions: e.target.value})
    }
  />
  <small>{form.inclusions.length}/400 characters</small>
</label>
<label>Room condition
  <input
    maxLength={300}
    value={form.room_condition}
    onChange={e =>
      setForm({...form, room_condition: e.target.value})
    }
  />
  <small>{form.room_condition.length}/300 characters</small>
</label>
<label className="check"><input type="checkbox" checked={form.wifi_available} onChange={e=>setForm({...form,wifi_available:e.target.checked})}/> Wi-Fi available</label>

{user?.role === 'owner' && (
  <>
    <label>
      Boarding house photos (maximum 5)
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={e =>
          setSelectedPhotos(Array.from(e.target.files || []).slice(0, 5))
        }
      />
    </label>

    {selectedPhotos.length > 0 && (
      <p>{selectedPhotos.length} photo(s) selected.</p>
    )}
  </>
)}


<div className="facility-uploads">
  <h4>Shared Facilities Photos</h4>
  <p>Upload photos of the shared CR, kitchen, and other facilities (maximum 5 each).</p>

  <label>
    CR / Bathroom Photos
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      onChange={e =>
        setSelectedFacilityPhotos(prev => ({
          ...prev,
          cr: Array.from(e.target.files || []).slice(0, 5)
        }))
      }
    />
  </label>
  {selectedFacilityPhotos.cr.length > 0 && (
    <p>{selectedFacilityPhotos.cr.length} CR photo(s) selected.</p>
  )}

  <label>
    Kitchen Photos
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      onChange={e =>
        setSelectedFacilityPhotos(prev => ({
          ...prev,
          kitchen: Array.from(e.target.files || []).slice(0, 5)
        }))
      }
    />
  </label>
  {selectedFacilityPhotos.kitchen.length > 0 && (
    <p>{selectedFacilityPhotos.kitchen.length} kitchen photo(s) selected.</p>
  )}

  <label>
    Other Shared Facilities Photos
    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      onChange={e =>
        setSelectedFacilityPhotos(prev => ({
          ...prev,
          other: Array.from(e.target.files || []).slice(0, 5)
        }))
      }
    />
  </label>
  {selectedFacilityPhotos.other.length > 0 && (
    <p>{selectedFacilityPhotos.other.length} other facility photo(s) selected.</p>
  )}
</div>


<button className="primary">Submit listing for approval</button>
</form>
<div className="form-card">
  <h3>Your Boarding Houses</h3>

  {mine.map(x => (
    <div className="mini-row" key={x.id}>
      <div>
        <b>{x.name}</b>
        <span className={`status ${x.status}`}>
          {x.status}
        </span>

        {x.status === 'approved' && (
          <button
            type="button"
            className="primary small"
            onClick={() => {
              setUpdatePhotosId(
                Number(updatePhotosId) === Number(x.id)
                  ? null
                  : x.id
              );
              setUpdatePhotosFiles([]);
            }}
          >
            ＋ Update Photos
          </button>
        )}

        {Number(updatePhotosId) === Number(x.id) && (
          <form
            onSubmit={updateListingPhotos}
            style={{ marginTop: '15px' }}
          >
            <label>
              Select boarding house photos (maximum 5)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                required
                onChange={e =>
                  setUpdatePhotosFiles(
                    Array.from(e.target.files || []).slice(0, 5)
                  )
                }
              />
            </label>

            {updatePhotosFiles.length > 0 && (
              <p>
                {updatePhotosFiles.length} photo(s) selected.
              </p>
            )}

            <button
              type="submit"
              className="primary small"
              disabled={updatePhotosFiles.length === 0}
            >
              Upload Photos
            </button>

            <button
              type="button"
              className="text-btn"
              onClick={() => {
                setUpdatePhotosId(null);
                setUpdatePhotosFiles([]);
              }}
            >
              Cancel
            </button>
          </form>
        )}
      </div>
    </div>
  ))}

  {!mine.length && (
    <p className="muted">
      You have not submitted a listing yet.
    </p>
  )}
</div>
</div>}

    
   {user?.role === 'owner' && (
  <div className="form-card">
    <h3>Reservation Requests ({ownerReservations.length})</h3>

    {ownerReservations.map(res => (
      <div className="review-row" key={res.id}>
        <div>
          <b>{res.student_name}</b>
          <p>{res.student_email}</p>
          <p>{res.boarding_house_name} · {res.room_type}</p>
          <p>Monthly rent: {money(res.monthly_rent)}</p>
          <p>{res.message || 'No additional message.'}</p>
        </div>

        <div className="review-actions">
          <button
  type="button"
  className="primary small"
  onClick={() => reviewReservation(res.id, 'approved')}
>
  Approve
</button>

<button
  type="button"
  className="danger small"
  onClick={() => reviewReservation(res.id, 'rejected')}
>
  Reject
</button>
        </div>
      </div>
    ))}

    {!ownerReservations.length && (
      <p className="muted">No pending reservation requests.</p>
    )}
  </div>
)}
    {user?.role==='admin'&&<div className="form-card"><h3>Listings awaiting approval ({pending.length})</h3>{pending.map(x=><div className="review-row" key={x.id}><div><b>{x.name}</b><p>{x.address} · {money(x.monthly_rent)} / month · Owner: {x.owner_name}</p></div><div className="review-actions"><button className="primary small" onClick={()=>review(x.id,'approved')}>Approve</button><button className="danger small" onClick={()=>review(x.id,'rejected')}>Reject</button></div></div>)}{!pending.length&&<p className="muted">No pending listings.</p>}</div>}
    {user?.role === 'admin' && (
  <div className="form-card wide">
    <h3>Admin Overview Statistics</h3>

    <div className="stats-grid">
      <div className="stat-card">
        <h4>Total Users</h4>
        <h2>{adminStats.users}</h2>
      </div>

      <div className="stat-card">
        <h4>Boarding Houses</h4>
        <h2>{adminStats.boarding_houses}</h2>
      </div>

      <div className="stat-card">
        <h4>Total Rooms</h4>
        <h2>{adminStats.rooms}</h2>
      </div>

      <div className="stat-card">
        <h4>Total Reservations</h4>
        <h2>{adminStats.reservations}</h2>
      </div>

      <div className="stat-card">
        <h4>Pending Approvals</h4>
        <h2>{adminStats.pending_approvals}</h2>
      </div>
    </div>
  </div>
)}
    

{user?.role === 'student' && (
  <>
    <div className="form-card">
      <h3>Start exploring</h3>
      <p>Browse approved boarding-house listings and compare your options.</p>
      <button type="button" className="primary" onClick={() => go('home')}>
        Explore boarding houses
      </button>
    </div>

    <div className="form-card">
      
<h3>
  My Reservations ({myReservations.length})

  {myReservations.filter(
    res => res.status !== 'pending' &&
    res.seen_status !== res.status
  ).length > 0 && (
    <span style={{
      background: '#2563eb',
      color: 'white',
      padding: '3px 8px',
      borderRadius: '12px',
      fontSize: '12px',
      marginLeft: '8px'
    }}>
      {myReservations.filter(
        res => res.status !== 'pending' &&
        res.seen_status !== res.status
      ).length} New
    </span>
  )}
</h3>


      {myReservations.map(res => (
        <div className="review-row" key={res.id}>
          <div>
            <b>{res.boarding_house_name}</b>
            <p>{res.room_type}</p>
            <p>Monthly rent: {money(res.monthly_rent)}</p>
          </div>

          <div>
            <span className={`status ${res.status}`}>
              {res.status}
            </span>

            {res.status !== 'pending' &&
              res.seen_status !== res.status && (
                <div className="notification-message">
                  <p>
                    {res.status === 'approved'
                      ? 'Your reservation has been approved!'
                      : 'Your reservation has been rejected.'}
                  </p>

                  
<button
  type="button"
  className="small"
  onClick={() => markReservationSeen(res.id)}
>
  Mark as seen
</button>

                </div>
              )}
          </div>
        </div>
      ))}

      {!myReservations.length && (
        <p className="muted">You have no reservations yet.</p>
      )}
    </div>
  </>
)}


   </section>}


{page === 'users' && (
  <section className="section">
    <div className="section-heading">
      <div>
        <span className="eyebrow">ADMIN DASHBOARD</span>
        <h2>Registered Users</h2>
        <p>View all users registered in the system.</p>
      </div>
    </div>

    <div className="form-card wide">
      <h3>Total Users: {adminUsers.length}</h3>

      {adminUsers.length === 0 ? (
        <p className="muted">No registered users found.</p>
      ) : (
        <div className="reservation-list">
          {adminUsers.map(userItem => (
            <div className="review-row" key={userItem.id}>
              <div>
                <b>{userItem.name}</b>
                <p>{userItem.email}</p>
              </div>

              <span className="status">
                {userItem.role}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  </section>
)}


{page === 'approvals' && (
  <section className="section">
    <div className="section-heading">
      <div>
        <span className="eyebrow">ADMIN DASHBOARD</span>
        <h2>Boarding House Approvals</h2>
        <p>Review boarding houses submitted by owners.</p>
      </div>
    </div>

    <div className="form-card wide">
      <h3>Pending Approvals ({pending.length})</h3>

      {pending.length === 0 ? (
        <p className="muted">No pending boarding houses.</p>
      ) : (
        pending.map(item => (
          <div className="review-row" key={item.id}>
            <div>
              <b>{item.name}</b>
              <p>{item.address}</p>
              <p>Monthly Rent: {money(item.monthly_rent)}</p>
              <p>Owner: {item.owner_name}</p>
            </div>

            <div className="review-actions">
              <button
                className="primary small"
                onClick={() => review(item.id, 'approved')}
              >
                Approve
              </button>

              <button
                className="danger small"
                onClick={() => review(item.id, 'rejected')}
              >
                Reject
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  </section>
)}

{page === 'listings' && (
  <section className="section">
    <div className="section-heading">
      <div>
        <span className="eyebrow">ADMIN DASHBOARD</span>
        <h2>All Boarding House Listings</h2>
        <p>View all boarding houses submitted to the system.</p>
      </div>
    </div>

    <div className="form-card wide">
      <h3>Total Listings: {adminListings.length}</h3>

      {adminListings.length === 0 ? (
        <p className="muted">No boarding house listings found.</p>
      ) : (
        adminListings.map(item => (
          <div className="review-row" key={item.id}>
            <div>
              <b>{item.name}</b>
              <p>{item.address}</p>
              <p>Monthly Rent: {money(item.monthly_rent)}</p>
              <p>Owner: {item.owner_name}</p>
            </div>

            <span className={`status ${item.status}`}>
              {item.status}
            </span>
          </div>
        ))
      )}
    </div>
  </section>
)}


{page === 'analytics' && (
  <section className="section">
    <div className="section-heading">
      <div>
        <span className="eyebrow">ADMIN DASHBOARD</span>
        <h2>Analytics Overview</h2>
        <p>Summary of your boarding house system.</p>
      </div>
    </div>

    <div className="stats-grid">
      <div className="stat-card">
        <h3>Total Users</h3>
        <strong>{adminStats.users || 0}</strong>
      </div>

      <div className="stat-card">
        <h3>Boarding Houses</h3>
        <strong>{adminStats.boarding_houses || 0}</strong>
      </div>

      <div className="stat-card">
        <h3>Total Rooms</h3>
        <strong>{adminStats.rooms || 0}</strong>
      </div>

      <div className="stat-card">
        <h3>Reservations</h3>
        <strong>{adminStats.reservations || 0}</strong>
      </div>

      <div className="stat-card">
        <h3>Pending Approvals</h3>
        <strong>{adminStats.pending_approvals || 0}</strong>
      </div>
    </div>

    <div className="analytics-chart">
{user?.role === 'admin' && (
  <>
  <h3>System Statistics</h3>
  <p>Boarding house system data comparison.</p>

  {(() => {
    const data = [
      { label: 'Users', value: Number(adminStats.users) || 0, color: '#ff78a8' },
      { label: 'Boarding Houses', value: Number(adminStats.boarding_houses) || 0, color: '#79a9df' },
      { label: 'Rooms', value: Number(adminStats.rooms) || 0, color: '#45bd91' },
      { label: 'Reservations', value: Number(adminStats.reservations) || 0, color: '#f2ad55' },
      { label: 'Pending', value: Number(adminStats.pending_approvals) || 0, color: '#aa83df' }
    ];

    const maxValue = Math.max(1, ...data.map(x => x.value));
    const chartMax = Math.ceil(maxValue / 5) * 5 || 5;

    return (
      <div className="vertical-chart">
        <div className="chart-y-label">Count</div>

        <div className="chart-content">
          <div className="chart-axis">
            {[4, 3, 2, 1, 0].map(n => (
              <span key={n}>
                {Math.round(chartMax * n / 4)}
              </span>
            ))}
          </div>

          <div className="chart-plot">
            {[0, 1, 2, 3, 4].map(n => (
              <div
                className="chart-gridline"
                key={n}
                style={{ bottom: `${n * 25}%` }}
              />
            ))}

            <div className="chart-bars">
              {data.map(item => (
                <div className="vertical-bar-item" key={item.label}>
                  <strong className="bar-value">{item.value}</strong>

                  <div
                    className="vertical-bar"
                    style={{
                      height: `${item.value / chartMax * 100}%`,
                      background: item.color
                    }}
                  />

                  <span className="bar-name">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  })()}
    </>
)}
</div>
  </section>
)}


{page === 'reservations' && (
  <section className="section">
    <div className="section-heading">
      <div>
        <span className="eyebrow">STUDENT DASHBOARD</span>
        <h2>My Reservations</h2>
        <p>Track the status of your boarding house reservation requests.</p>
      </div>
    </div>

    <div className="reservation-list">
      {myReservations.length === 0 ? (
        <div className="empty-state">
          <h3>No reservations yet</h3>
          <p>Your reservation requests will appear here.</p>
          <button onClick={() => go('home')}>
            Explore Boarding Houses
          </button>
        </div>
      ) : (
        myReservations.map((reservation, index) => (
          <div className="reservation-card" key={reservation.id || index}>
            <h3>
              {reservation.boarding_house_name ||
                reservation.house_name ||
                reservation.name ||
                'Boarding House'}
            </h3>

            <p>
              Room: {reservation.room_name || 'Not specified'}
            </p>

            <p>
              Date requested: {reservation.created_at || 'Not available'}
            </p>

            <p>
              Status: <strong>{reservation.status || 'Pending'}</strong>
            </p>
          </div>
        ))
      )}
    </div>
  </section>
)}


{page === 'my-listings' && user?.role === 'owner' && (
  <section className="section">
    <span className="eyebrow">OWNER DASHBOARD</span>
    <h2>My Listings</h2>
    <p className="muted">
      View your submitted boarding houses and their approval status.
    </p>

    <div className="cards">
      {mine.map(x => (
        <article className="listing-card" key={x.id}>
          <div className="card-content">
            <h3>{x.name}</h3>
            <p>📍 {x.barangay || x.address}</p>
            <div className="price">
              {money(x.monthly_rent)}
              <small> / month</small>
            </div>

            <span className={`status ${x.status}`}>
              {x.status}
            </span>

            {x.status === 'approved' && (
              <button
                type="button"
                className="primary small"
                onClick={() => {
                  setUpdatePhotosId(
                    Number(updatePhotosId) === Number(x.id)
                      ? null
                      : x.id
                  );
                  setUpdatePhotosFiles([]);
                }}
              >
                ＋ Update Photos
              </button>
            )}

            {Number(updatePhotosId) === Number(x.id) && (
              <form onSubmit={updateListingPhotos}>
                <label>
                  Select photos (maximum 5)
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    required
                    onChange={e =>
                      setUpdatePhotosFiles(
                        Array.from(e.target.files || []).slice(0, 5)
                      )
                    }
                  />
                </label>

                <p>{updatePhotosFiles.length} photo(s) selected.</p>

                <button
                  type="submit"
                  className="primary small"
                  disabled={updatePhotosFiles.length === 0}
                >
                  Upload Photos
                </button>

                <button
                  type="button"
                  className="text-btn"
                  onClick={() => {
                    setUpdatePhotosId(null);
                    setUpdatePhotosFiles([]);
                  }}
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
        </article>
      ))}
    </div>

    {!mine.length && (
      <div className="empty">
        <h3>No boarding houses yet</h3>
        <p>You have not submitted a boarding house listing.</p>
      </div>
    )}
  </section>
)}


{page === 'add-room' && user?.role === 'owner' && (
  <section className="section">
    <span className="eyebrow">OWNER DASHBOARD</span>
    <h2>Add Room</h2>
    <p className="muted">
      Add a room to one of your approved boarding houses.
    </p>

    <div className="form-card wide">
      <form onSubmit={submitRoom}>
        <label>Boarding house
          <select
            required
            value={roomForm.boarding_house_id}
            onChange={e =>
              setRoomForm({
                ...roomForm,
                boarding_house_id: e.target.value
              })
            }
          >
            <option value="">Select an approved boarding house</option>
            {mine.filter(x => x.status === 'approved').map(x => (
              <option key={x.id} value={x.id}>{x.name}</option>
            ))}
          </select>
        </label>

        <label>Room type
          <select
            value={roomForm.room_type}
            onChange={e =>
              setRoomForm({...roomForm, room_type: e.target.value})
            }
          >
            <option>Single</option>
            <option>Shared</option>
            <option>Bedspace</option>
          </select>
        </label>

        <label>Capacity
          <input
            type="number"
            min="1"
            required
            value={roomForm.capacity}
            onChange={e =>
              setRoomForm({...roomForm, capacity: e.target.value})
            }
          />
        </label>

        <label>Available slots
          <input
            type="number"
            min="0"
            required
            value={roomForm.available_slots}
            onChange={e =>
              setRoomForm({...roomForm, available_slots: e.target.value})
            }
          />
        </label>

        <label>Monthly rent (₱)
          <input
            type="number"
            min="1"
            required
            value={roomForm.monthly_rent}
            onChange={e =>
              setRoomForm({...roomForm, monthly_rent: e.target.value})
            }
          />
        </label>

        <label>Room photos (maximum 5)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={e =>
              setSelectedRoomPhotos(
                Array.from(e.target.files || []).slice(0, 5)
              )
            }
          />
        </label>

        {selectedRoomPhotos.length > 0 && (
          <p>{selectedRoomPhotos.length} photo(s) selected.</p>
        )}

        <button
          className="primary"
          type="submit"
          disabled={!mine.some(x => x.status === 'approved')}
        >
          Add Room
        </button>

        {!mine.some(x => x.status === 'approved') && (
          <p className="muted">
            You need an approved boarding house before adding a room.
          </p>
        )}
      </form>
    </div>
  </section>
)}


{page === 'add-house' && user?.role === 'owner' && (
  <section className="section">
    <span className="eyebrow">OWNER DASHBOARD</span>
    <h2>Add Boarding House</h2>
    <p className="muted">
      Submit your boarding house details for administrator approval.
    </p>

    <div className="form-card wide">
      <form onSubmit={submitListing}>
        <div className="form-grid">
          {[
            ['name', 'Boarding house name'],
            ['address', 'Complete address'],
            ['barangay', 'Barangay'],
            ['monthly_rent', 'Monthly rent (₱)'],
            ['contact_number', 'Contact number'],
            ['signal_notes', 'Signal details']
          ].map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                required={['name', 'address', 'monthly_rent'].includes(k)}
                type={k === 'monthly_rent' ? 'number' : 'text'}
                min={k === 'monthly_rent' ? '1' : undefined}
                maxLength={
  k === 'contact_number' ? 11 :
  k === 'signal_notes' ? 100 :
  k === 'address' ? 100 :
  k === 'monthly_rent' ? undefined : 30
}
                value={form[k]}
                onChange={e =>
                  setForm({...form, [k]: e.target.value})
                }
              />
              {k === 'signal_notes' && (
  <small>{form.signal_notes.length}/100 characters</small>
)}
{k === 'address' && (
  <small>{form.address.length}/100 characters</small>
)}
            </label>
          ))}
        </div>

        <label>Description
  <textarea
    maxLength={400}
    value={form.description}
    onChange={e =>
      setForm({...form, description: e.target.value})
    }
  />
  <small>{form.description.length}/400 characters</small>
</label>

         <label>Inclusions
  <textarea
    maxLength={400}
    value={form.inclusions}
    onChange={e =>
      setForm({...form, inclusions: e.target.value})
    }
  />
  <small>{form.inclusions.length}/400 characters</small>
</label>

        <label>Room condition
  <input
    maxLength={300}
    value={form.room_condition}
    onChange={e =>
      setForm({...form, room_condition: e.target.value})
    }
  />
  <small>{form.room_condition.length}/300 characters</small>
</label>

        <label className="check">
          <input
            type="checkbox"
            checked={form.wifi_available}
            onChange={e =>
              setForm({...form, wifi_available: e.target.checked})
            }
          />
          Wi-Fi available
        </label>

        <label>Boarding house photos (maximum 5)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={e =>
              setSelectedPhotos(
                Array.from(e.target.files || []).slice(0, 5)
              )
            }
          />
        </label>

        {selectedPhotos.length > 0 && (
          <p>{selectedPhotos.length} photo(s) selected.</p>
        )}

        <div className="facility-uploads">
          <h4>Shared Facilities Photos</h4>
          <p>Upload up to 5 photos for each facility.</p>

          <label>CR / Bathroom Photos
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={e =>
                setSelectedFacilityPhotos(prev => ({
                  ...prev,
                  cr: Array.from(e.target.files || []).slice(0, 5)
                }))
              }
            />
          </label>
          {selectedFacilityPhotos.cr.length > 0 && (
            <p>{selectedFacilityPhotos.cr.length} CR photo(s) selected.</p>
          )}

          <label>Kitchen Photos
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={e =>
                setSelectedFacilityPhotos(prev => ({
                  ...prev,
                  kitchen: Array.from(e.target.files || []).slice(0, 5)
                }))
              }
            />
          </label>
          {selectedFacilityPhotos.kitchen.length > 0 && (
            <p>{selectedFacilityPhotos.kitchen.length} kitchen photo(s) selected.</p>
          )}

          <label>Other Shared Facilities Photos
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={e =>
                setSelectedFacilityPhotos(prev => ({
                  ...prev,
                  other: Array.from(e.target.files || []).slice(0, 5)
                }))
              }
            />
          </label>
          {selectedFacilityPhotos.other.length > 0 && (
            <p>{selectedFacilityPhotos.other.length} other photo(s) selected.</p>
          )}
        </div>

        <button type="submit" className="primary">
          Submit listing for approval
        </button>
      </form>
    </div>

    
{user?.role === 'admin' && (
  <div className="analytics-chart">
  <>
  <h3>System Statistics</h3>
  <p>Boarding house system data comparison.</p>

  {(() => {
    const data = [
      { label: 'Users', value: Number(adminStats.users) || 0, color: '#ff78a8' },
      { label: 'Boarding Houses', value: Number(adminStats.boarding_houses) || 0, color: '#79a9df' },
      { label: 'Rooms', value: Number(adminStats.rooms) || 0, color: '#45bd91' },
      { label: 'Reservations', value: Number(adminStats.reservations) || 0, color: '#f2ad55' },
      { label: 'Pending', value: Number(adminStats.pending_approvals) || 0, color: '#aa83df' }
    ];

    const maxValue = Math.max(1, ...data.map(x => x.value));
    const chartMax = Math.ceil(maxValue / 5) * 5 || 5;

    return (
      <div className="vertical-chart">
        <div className="chart-y-label">Count</div>

        <div className="chart-content">
          <div className="chart-axis">
            {[4, 3, 2, 1, 0].map(n => (
              <span key={n}>
                {Math.round(chartMax * n / 4)}
              </span>
            ))}
          </div>

          <div className="chart-plot">
            {[0, 1, 2, 3, 4].map(n => (
              <div
                className="chart-gridline"
                key={n}
                style={{ bottom: `${n * 25}%` }}
              />
            ))}

            <div className="chart-bars">
              {data.map(item => (
                <div className="vertical-bar-item" key={item.label}>
                  <strong className="bar-value">{item.value}</strong>

                  <div
                    className="vertical-bar"
                    style={{
                      height: `${item.value / chartMax * 100}%`,
                      background: item.color
                    }}
                  />
                  <span className="bar-name">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  })()}
        </>
  </div>
)}

  </section>
)}


{page === 'requests' && user?.role === 'owner' && (
  <section className="section">
    <span className="eyebrow">OWNER DASHBOARD</span>
    <h2>Reservation Requests</h2>
    <p className="muted">
      Review reservation requests submitted by students.
    </p>

    <div className="reservation-list">
      {ownerReservations.length === 0 ? (
        <div className="empty-state">
          <h3>No reservation requests yet</h3>
          <p>
            Student reservation requests will appear here.
          </p>
        </div>
      ) : (
        ownerReservations.map((reservation, index) => (
          <article
            className="reservation-card"
            key={reservation.id || index}
          >
            <h3>
              {reservation.boarding_house_name ||
                reservation.house_name ||
                'Boarding House'}
            </h3>

            <p>
              Student: {reservation.student_name ||
                reservation.name || 'Student'}
            </p>

            <p>
              Room: {reservation.room_name || 'Not specified'}
            </p>

            <p>
              Date requested: {reservation.created_at || 'Not available'}
            </p>

            <p>
              Message: {reservation.message || 'No message'}
            </p>

            <p>
              Status: <strong>{reservation.status || 'Pending'}</strong>
            </p>

            {String(reservation.status).toLowerCase() === 'pending' && (
              <div className="reservation-actions">
                <button
                  type="button"
                  className="primary small"
                  onClick={() =>
                    reviewReservation(reservation.id, 'approved')
                  }
                >
                  Approve
                </button>

                <button
                  type="button"
                  className="danger small"
                  onClick={() =>
                    reviewReservation(reservation.id, 'rejected')
                  }
                >
                  Reject
                </button>
              </div>
            )}
          </article>
        ))
      )}
    </div>
  </section>
)}


{page === 'my-rooms' && user?.role === 'owner' && (
  <section className="section">
    <span className="eyebrow">OWNER DASHBOARD</span>
    <h2>Your Rooms</h2>
    <p className="muted">
      View and monitor the rooms in your boarding houses.
    </p>

    {!rooms.some(room => room.photos && room.photos.length > 0) ? (
      <div className="empty-state">
        <h3>No rooms added yet</h3>
        <p>
          Add rooms to your approved boarding house to see them here.
        </p>
        <button
          type="button"
          className="primary"
          onClick={() => go('add-room')}
        >
          Add Room
        </button>
      </div>
    ) : (
      <div className="cards">
        {rooms
  .filter(room => room.photos && room.photos.length > 0)
  .map((room, index) => (
          <article className="listing-card" key={room.id || index}>
            <div className="card-content">
              <h3>{room.room_name || room.name || `Room ${index + 1}`}</h3>

              <p>
                🏠 {room.boarding_house_name || 'Boarding House'}
              </p>

              <p>
                Room type: {room.room_type || 'Not specified'}
              </p>

              <p>
                Capacity: {room.capacity ?? 0} person(s)
              </p>

              <p>
                Available slots: {room.available_slots ?? 0}
              </p>

              <div className="price">
                {money(room.monthly_rent)}
                <small> / month</small>
              </div>

              <span className={`status ${room.status || 'available'}`}>
                {room.status || 'Available'}
              </span>
              {/* EXISTING ROOM PHOTOS */}
{room.photos && room.photos.length > 0 && (
  <div className="room-photos">
    <h4>Room Photos</h4>

    <div className="room-photo-grid">
      {room.photos.map(photo => (
        <div className="room-photo-item" key={photo.id}>
          <img
            src={photo.photo_path}
            alt="Room photo"
          />

          <button
            type="button"
            className="text-btn"
            onClick={() =>
              deleteRoomPhoto(room.id, photo.id)
            }
          >
            🗑 Delete Photo
          </button>
        </div>
      ))}
    </div>
  </div>
)}
              <button
  type="button"
  className="primary small"
  onClick={() => {
    setRoomUpdateId(
      Number(roomUpdateId) === Number(room.id)
        ? null
        : room.id
    );
    setRoomUpdateFiles([]);
  }}
>
  ＋ Update Room Photos
</button>

{Number(roomUpdateId) === Number(room.id) && (
  <form onSubmit={updateRoomPhotos}>
    <label>
      Select room photos (maximum 5)
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        required
        onChange={e =>
          setRoomUpdateFiles(
            Array.from(e.target.files || []).slice(0, 5)
          )
        }
      />
    </label>

    <p>{roomUpdateFiles.length} photo(s) selected.</p>

    <button
      type="submit"
      className="primary small"
      disabled={roomUpdateFiles.length === 0}
    >
      Upload Photos
    </button>

    <button
      type="button"
      className="text-btn"
      onClick={() => {
        setRoomUpdateId(null);
        setRoomUpdateFiles([]);
      }}
    >
      Cancel
    </button>
  </form>
)}
            </div>
          </article>
        ))}
      </div>
    )}
  </section>
)}

{page === 'manage-photos' && user?.role === 'owner' && (
  <section className="section">
    <span className="eyebrow">OWNER DASHBOARD</span>
    <h2>Manage Facility Photos</h2>
    <p className="muted">
      Upload additional photos for your approved boarding houses.
    </p>

    <form
      className="form-card wide"
      onSubmit={uploadManageFacilityPhotos}
    >
      <label>
        Select Boarding House
        <select
          required
          value={manageFacilityHouseId}
          onChange={e => setManageFacilityHouseId(e.target.value)}
        >
          <option value="">Choose a boarding house</option>

          {mine
            .filter(house => house.status === 'approved')
            .map(house => (
              <option key={house.id} value={house.id}>
                {house.name}
              </option>
            ))}
        </select>
      </label>

      <label>
        CR / Bathroom Photos (Maximum 5)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={e =>
            setManageFacilityFiles(prev => ({
              ...prev,
              cr: Array.from(e.target.files || []).slice(0, 5)
            }))
          }
        />
      </label>
      <p>{manageFacilityFiles.cr.length} CR photo(s) selected.</p>

      <label>
        Kitchen Photos (Maximum 5)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={e =>
            setManageFacilityFiles(prev => ({
              ...prev,
              kitchen: Array.from(e.target.files || []).slice(0, 5)
            }))
          }
        />
      </label>
      <p>{manageFacilityFiles.kitchen.length} Kitchen photo(s) selected.</p>

      <label>
        Other Facility Photos (Maximum 5)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={e =>
            setManageFacilityFiles(prev => ({
              ...prev,
              other: Array.from(e.target.files || []).slice(0, 5)
            }))
          }
        />
      </label>
      <p>{manageFacilityFiles.other.length} Other photo(s) selected.</p>

      <button
        type="submit"
        className="primary"
        disabled={!manageFacilityHouseId}
      >
        📸 Upload Facility Photos
      </button>
    </form>
  </section>
)}

{page === 'profile' && user && (
  <section className="section">
    <span className="eyebrow">ACCOUNT SETTINGS</span>
    <h2>My Profile</h2>
    <p className="muted">
      View and update your personal information.
    </p>

    <div className="form-card wide profile-card">
      <div className="profile-avatar">
        {(user.first_name?.charAt(0) || user.name?.charAt(0) || 'U').toUpperCase()}
      </div>

      <h3>
        {[user.first_name, user.middle_name, user.last_name]
          .filter(Boolean).join(' ') || user.name || 'User'}
      </h3>

      <span className="status approved">
        {(user.role || 'student').toUpperCase()}
      </span>

      {!profileEditing ? (
        <>
          <div className="profile-details">
            <div><small>First Name</small><strong>{user.first_name || 'Not provided'}</strong></div>
            <div><small>Middle Name</small><strong>{user.middle_name || 'Not provided'}</strong></div>
            <div><small>Last Name</small><strong>{user.last_name || 'Not provided'}</strong></div>
            <div><small>Email Address</small><strong>{user.email || 'Not provided'}</strong></div>
            <div><small>Contact Number</small><strong>{user.contact_number || 'Not provided'}</strong></div>
            <div><small>Account Type</small><strong>{user.role || 'Student'}</strong></div>
          </div>

          <button
            type="button"
            className="primary"
            onClick={() => {
              setProfileForm({
                first_name: user.first_name || '',
                middle_name: user.middle_name || '',
                last_name: user.last_name || '',
                contact_number: user.contact_number || ''
              });
              setProfileEditing(true);
            }}
          >
            ✏️ Edit Profile
          </button>
        </>
      ) : (
        <form onSubmit={saveProfile} className="profile-edit-form">
          <label>First Name
            <input
              required
              value={profileForm.first_name}
              onChange={e => setProfileForm({...profileForm, first_name: e.target.value})}
            />
          </label>

          <label>Middle Name
            <input
              value={profileForm.middle_name}
              onChange={e => setProfileForm({...profileForm, middle_name: e.target.value})}
            />
          </label>

          <label>Last Name
            <input
              required
              value={profileForm.last_name}
              onChange={e => setProfileForm({...profileForm, last_name: e.target.value})}
            />
          </label>

          <label>Email Address
            <input type="email" value={user.email || ''} disabled />
          </label>

          <label>Contact Number
            <input
              type="tel"
              maxLength={11}
              value={profileForm.contact_number}
              onChange={e => setProfileForm({...profileForm, contact_number: e.target.value})}
            />
          </label>

          <div className="reservation-actions">
            <button type="submit" className="primary">
              Save Changes
            </button>

            <button
              type="button"
              className="secondary"
              onClick={() => setProfileEditing(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  </section>
)}

{page === 'settings' && user && (
  <section className="section">
    <span className="eyebrow">ACCOUNT PREFERENCES</span>
    <h2>Settings</h2>
    <p className="muted">
      Manage your account preferences and settings.
    </p>

    <div className="form-card wide">
      <h3>Account Information</h3>
      <p className="muted">
        Your account details and account type.
      </p>

      <div className="profile-details">
        <div>
          <small>Email Address</small>
          <strong>{user.email || 'Not provided'}</strong>
        </div>

        <div>
          <small>Account Type</small>
          <strong>{(user.role || 'student').toUpperCase()}</strong>
        </div>
      </div>

      <button
        type="button"
        className="primary"
        onClick={() => go('profile')}
      >
        👤 Manage My Profile
      </button>
    </div>

    <div className="form-card wide">
      <h3>Privacy & Security</h3>
      <p>
        Keep your account information private. Make sure you log out
        when using a shared computer.
      </p>
    </div>

    <div className="form-card wide">
      <h3>Notifications</h3>
      <p>
        Stay updated with your reservation requests and boarding-house
        information through the system.
      </p>
    </div>
  </section>
)}

   {page==='compare'&&<section className="section"><button className="back" onClick={()=>go('home')}>← Back</button><h2>Compare selected listings</h2><div className="compare-table-wrap"><table><thead><tr><th>Information</th>{listings.filter(x=>compare.includes(String(x.id))).map(x=><th key={x.id}>{x.name}</th>)}</tr></thead><tbody>{[['Monthly rent',x=>money(x.monthly_rent)],['Location',x=>x.address],['Barangay',x=>x.barangay||'Not listed'],['Wi-Fi',x=>x.wifi_available?'Available':'Not listed'],['Inclusions',x=>x.inclusions||'Not listed'],['Room condition',x=>x.room_condition||'Not listed'],['Available slots',x=>x.available_slots]].map(([label,fn])=><tr key={label}><td>{label}</td>{listings.filter(x=>compare.includes(String(x.id))).map(x=><td key={x.id}>{fn(x)}</td>)}</tr>)}</tbody></table></div></section>}
  </main>
  <footer><b>SorSu Bulan Boarding House Finder</b><span>Helping students make informed housing choices.</span><small>Information should be confirmed with the boarding-house owner before visiting.</small></footer>
 </div>
}
export default App;
