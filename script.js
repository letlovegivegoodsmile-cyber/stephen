/* ============================================================
   SHARED BOOKING STORAGE & USER REGISTRY
   ============================================================ */
const STORAGE_KEY = 'stephan_eicher_bookings';
const USER_KEY = 'stephan_eicher_current_user';

const DEFAULT_BOOKINGS = [
  { id: 1, client: 'Client', date: '2026-12-15', venue: 'Olympia, Paris', status: 'confirmed' },
  { id: 2, client: 'Client', date: '2027-02-20', venue: 'Zénith, Lille', status: 'pending' },
  { id: 3, client: 'Client', date: '2027-03-10', venue: 'Halle Tony Garnier, Lyon', status: 'confirmed' },
  { id: 4, client: 'Client', date: '2027-04-05', venue: 'Le Dôme, Marseille', status: 'confirmed' },
  { id: 5, client: 'Client', date: '2027-05-12', venue: 'Casino de Paris', status: 'pending' },
];

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_BOOKINGS));
      return DEFAULT_BOOKINGS.slice();
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_BOOKINGS.slice();
  } catch (e) {
    return DEFAULT_BOOKINGS.slice();
  }
}
function saveBookings(list) { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }
function nextBookingId() {
  const list = loadBookings();
  return list.length ? Math.max(...list.map(b => b.id)) + 1 : 1;
}

function getCurrentUser() {
  return localStorage.getItem(USER_KEY) || 'Client';
}

/* ============================================================
   LOGIN LOGIC (From Bank UI)
   ============================================================ */
function handleLogin() {
  const name = document.getElementById('loginName').value.trim() || 'Client';
  const pass = document.getElementById('loginPass').value.trim();

  // For demo, any password works
  if (pass) {
    // Save user to local storage
    localStorage.setItem(USER_KEY, name);
    
    // Hide Login, Show App
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('appContainer').style.display = 'block';
    
    // Update Avatar Initial
    document.getElementById('userAvatar').textContent = name.charAt(0).toUpperCase();
  } else {
    alert('Please enter a password to continue.');
  }
}

/* ============================================================
   LANGUAGE TOGGLE (5 seconds circle swap)
   ============================================================ */
let currentLang = 'fr';
let isSwitchingLang = false;

function toggleLanguage() {
  if (isSwitchingLang) return;
  
  isSwitchingLang = true;
  const overlay = document.getElementById('dashboardOverlay');
  const langScreen = document.getElementById('langSwitchScreen');
  const bufferScreen = document.getElementById('bufferScreen');
  const dashboardPanel = document.getElementById('dashboardPanel');
  const logoutScreen = document.getElementById('logoutScreen');
  const langSwitchText = document.getElementById('langSwitchText');
  const fill = document.getElementById('langSwitchFill');

  const nextLang = currentLang === 'fr' ? 'en' : 'fr';
  langSwitchText.textContent = nextLang === 'en' ? 'Switching to English...' : 'Passage en Français...';
  
  overlay.classList.add('active');
  bufferScreen.classList.remove('active');
  dashboardPanel.classList.remove('active');
  logoutScreen.classList.remove('active');
  langScreen.classList.add('active');

  fill.style.transition = 'none';
  fill.style.width = '0%';
  
  setTimeout(() => {
    fill.style.transition = 'width 5s linear';
    fill.style.width = '100%';
  }, 50);

  setTimeout(() => {
    performLanguageSwap(nextLang);
    langScreen.classList.remove('active');
    isSwitchingLang = false;
    
    if (document.getElementById('appContainer').style.display === 'block') {
       // Just close the overlay if they are in the banking app
       overlay.classList.remove('active');
    } else {
       overlay.classList.remove('active');
    }
  }, 5000);
}

function performLanguageSwap(forcedLang = null) {
  currentLang = forcedLang || (currentLang === 'fr' ? 'en' : 'fr');
  
  document.getElementById('currentLangText').textContent = currentLang === 'fr' ? 'FR' : 'EN';
  document.querySelectorAll('[data-fr]').forEach(el => {
    const fr = el.getAttribute('data-fr'), en = el.getAttribute('data-en');
    if (fr && en) el.textContent = currentLang === 'fr' ? fr : en;
  });
  const btn = document.getElementById('loginBtn');
  if (btn) btn.textContent = currentLang === 'fr' ? 'Connexion' : 'Log in';
  
  if (document.getElementById('dashboardPanel')?.classList.contains('active')) renderCustomerDashboard();
}

/* ============================================================
   MODAL UTILS
   ============================================================ */
function closeModal(id) { document.getElementById(id)?.classList.remove('active'); }
function openBookingForm() { document.getElementById('bookingModal')?.classList.add('active'); }

/* ============================================================
   BUFFERS & DASHBOARD (Your Custom View)
   ============================================================ */
function openCustomDashboard() {
  const overlay = document.getElementById('dashboardOverlay');
  const bufferScreen = document.getElementById('bufferScreen');
  const langScreen = document.getElementById('langSwitchScreen');
  const dashboardPanel = document.getElementById('dashboardPanel');
  const logoutScreen = document.getElementById('logoutScreen');
  const bufferText = document.getElementById('bufferText');
  const fillEl = document.getElementById('bufferFill');
  
  if (!overlay) return;
  overlay.classList.add('active');
  bufferScreen.classList.add('active');
  langScreen.classList.remove('active');
  dashboardPanel.classList.remove('active');
  logoutScreen.classList.remove('active');

  const user = getCurrentUser();
  const displayName = user.charAt(0).toUpperCase() + user.slice(1);
  
  bufferText.innerHTML = currentLang === 'fr' 
    ? `Bienvenue, <strong style="color:var(--gold); font-size:2.8rem;">${displayName}</strong>` 
    : `Welcome, <strong style="color:var(--gold); font-size:2.8rem;">${displayName}</strong>`;

  fillEl.style.transition = 'none';
  fillEl.style.width = '0%';
  
  setTimeout(() => {
    fillEl.style.transition = 'width 9s cubic-bezier(0.22, 1, 0.36, 1)';
    fillEl.style.width = '100%';
  }, 50);

  setTimeout(() => {
    bufferScreen.classList.remove('active');
    dashboardPanel.classList.add('active');
    renderCustomerDashboard();
  }, 9000);
}

function triggerLogout() {
  const overlay = document.getElementById('dashboardOverlay');
  const bufferScreen = document.getElementById('bufferScreen');
  const langScreen = document.getElementById('langSwitchScreen');
  const dashboardPanel = document.getElementById('dashboardPanel');
  const logoutScreen = document.getElementById('logoutScreen');
  const logoutText = document.getElementById('logoutText');
  const user = getCurrentUser();

  if (!overlay) return;
  
  logoutText.innerHTML = currentLang === 'fr' 
    ? `Au revoir, <strong style="color:var(--gold);">${user}</strong>` 
    : `Goodbye, <strong style="color:var(--gold);">${user}</strong>`;

  dashboardPanel.classList.remove('active');
  bufferScreen.classList.remove('active');
  langScreen.classList.remove('active');
  logoutScreen.classList.add('active');

  setTimeout(() => {
    logoutScreen.classList.remove('active');
    overlay.classList.remove('active');
    // Return to the bank UI
  }, 3000);
}

function renderCustomerDashboard() {
  if (!document.getElementById('dashboardPanel')) return;

  const user = getCurrentUser();
  document.getElementById('dashWelcome').textContent = currentLang === 'fr' ? 'Bienvenue' : 'Welcome back';
  document.getElementById('dashUserName').textContent = currentLang === 'fr' ? `Bonjour, ${user}` : `Hello, ${user}`;
  document.getElementById('dashUserTag').textContent = user;

  const bookings = loadBookings();
  const ticketView = document.getElementById('customerTicketView');
  const now = new Date();
  const upcoming = bookings
    .filter(b => new Date(b.date) > now)
    .sort((a, b) => new Date(a.date) - new Date(b.date));
  const nextShow = upcoming[0];

  if (nextShow) {
    const showDate = new Date(nextShow.date);
    const diffDays = Math.ceil((showDate - now) / (1000 * 60 * 60 * 24));
    const dateStr = showDate.toLocaleDateString(currentLang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    let bars = '';
    for (let i = 0; i < 40; i++) bars += '<span></span>';

    ticketView.innerHTML = `
      <div class="ticket-card">
        <div class="ticket-header">
          <span class="ticket-type">${currentLang === 'fr' ? 'Billet officiel' : 'Official Ticket'}</span>
          <span class="ticket-id">#SE-${String(nextShow.id).padStart(5, '0')}</span>
        </div>
        <div class="ticket-main">
          <div>
            <h3>Stephan Eicher</h3>
            <div class="ticket-venue">${nextShow.venue}</div>
          </div>
          <div class="ticket-countdown">
            <div class="label">${currentLang === 'fr' ? 'Jours restants' : 'Days until show'}</div>
            <div class="days">${diffDays}<small> ${currentLang === 'fr' ? 'jours' : 'days'}</small></div>
          </div>
        </div>
        <div class="ticket-footer">
          <span>${dateStr} · ${currentLang === 'fr' ? 'Ouverture 19h30' : 'Doors 7:30 PM'}</span>
          <div class="barcode">${bars}</div>
        </div>
      </div>`;
  } else {
    ticketView.innerHTML = `<div class="no-ticket">${currentLang === 'fr' ? 'Aucun concert à venir. Réservez votre prochaine date !' : 'No upcoming shows. Book your next date!'}</div>`;
  }

  const list = document.getElementById('dashBookings');
  const header = `
    <div class="booking-header">
      <span>${currentLang === 'fr' ? 'Date' : 'Date'}</span>
      <span>${currentLang === 'fr' ? 'Lieu' : 'Venue'}</span>
      <span>${currentLang === 'fr' ? 'Statut' : 'Status'}</span>
      <span></span>
    </div>`;
  const rows = bookings.map(b => {
    const d = new Date(b.date);
    const dateShort = d.toLocaleDateString(currentLang === 'fr' ? 'fr-FR' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const statusClass = b.status === 'confirmed' ? 'confirmed' : 'pending';
    const statusLabel = b.status === 'confirmed'
      ? (currentLang === 'fr' ? 'Confirmé' : 'Confirmed')
      : (currentLang === 'fr' ? 'En attente' : 'Pending');
    return `
      <div class="booking-row">
        <span class="b-date">${dateShort}</span>
        <span class="b-venue">${b.venue}<span>${currentLang === 'fr' ? 'Billet électronique' : 'E-ticket'}</span></span>
        <span class="b-status ${statusClass}">${statusLabel}</span>
        <span style="font-size:0.75rem; color:var(--muted);">#${b.id}</span>
      </div>`;
  }).join('');
  list.innerHTML = header + rows;
}

function submitBooking() {
  const dateVal = document.getElementById('bookingDate').value;
  const venueVal = document.getElementById('bookingVenue').value.trim();
  if (!dateVal || !venueVal) {
    alert(currentLang === 'fr' ? 'Veuillez remplir la date et le lieu.' : 'Please fill in the date and venue.');
    return;
  }
  const user = getCurrentUser();
  const bookings = loadBookings();
  bookings.push({ id: nextBookingId(), client: user, date: dateVal, venue: venueVal, status: 'pending' });
  saveBookings(bookings);
  closeModal('bookingModal');
  document.getElementById('bookingDate').value = '';
  document.getElementById('bookingVenue').value = '';
  renderCustomerDashboard();
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  // If the user is already logged in, show app, otherwise show login
  if (localStorage.getItem(USER_KEY)) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('appContainer').style.display = 'block';
    document.getElementById('userAvatar').textContent = getCurrentUser().charAt(0).toUpperCase();
  }

  document.querySelectorAll('.modal-overlay').forEach(o => {
    o.addEventListener('click', (e) => { if (e.target === o) o.classList.remove('active'); });
  });
});
