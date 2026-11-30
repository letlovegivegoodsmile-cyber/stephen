/* ============================================================
   SHARED BOOKING STORAGE & USER REGISTRY
   ============================================================ */
const STORAGE_KEY = 'stephan_eicher_bookings';
const USER_KEY = 'stephan_eicher_current_user';
const ADMIN_SESSION_KEY = 'se_admin_logged_in';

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
   DETECT PAGE
   ============================================================ */
const isAdminPage = document.body.classList.contains('admin-page');

/* ============================================================
   LANGUAGE TOGGLE (5 seconds circle swap)
   ============================================================ */
let currentLang = 'fr';
let isSwitchingLang = false;

function toggleLanguage() {
  if (isSwitchingLang) return;
  
  if (isAdminPage) {
    performLanguageSwap();
    return;
  }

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
    
    if (sessionStorage.getItem('client_logged_in') === 'true') {
      dashboardPanel.classList.add('active');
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
  renderTourDates();
}

/* ============================================================
   MODAL UTILS
   ============================================================ */
function openLogin() { document.getElementById('loginModal')?.classList.add('active'); }
function openRegister() { document.getElementById('registerModal')?.classList.add('active'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('active'); }
function openBookingForm() { document.getElementById('bookingModal')?.classList.add('active'); }

/* ============================================================
   CUSTOMER REGISTER & LOGIN
   ============================================================ */
function handleRegister() {
  const name = document.getElementById('regName').value.trim();
  const pass = document.getElementById('regPass').value.trim();
  
  if (!name || !pass) {
    alert(currentLang === 'fr' ? 'Veuillez remplir tous les champs.' : 'Please fill in all fields.');
    return;
  }

  // Save user name to localStorage
  localStorage.setItem(USER_KEY, name);
  closeModal('registerModal');
  
  // Automatically log them in
  sessionStorage.setItem('client_logged_in', 'true');
  startCustomerBuffer(name); 
}

function handleLogin() {
  const user = document.getElementById('loginUser').value.trim();
  const pass = document.getElementById('loginPass').value.trim();
  
  if (user && pass) {
    // For demo, any password works, but we save the username they typed
    localStorage.setItem(USER_KEY, user);
    sessionStorage.setItem('client_logged_in', 'true');
    closeModal('loginModal');
    startCustomerBuffer(user); 
  } else {
    alert(currentLang === 'fr' ? 'Veuillez entrer un nom et mot de passe.' : 'Please enter a name and password.');
  }
}

/* ============================================================
   BUFFERS & DASHBOARD
   ============================================================ */
let bufferTimeout = null;
function startCustomerBuffer(username) {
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

  const displayName = username.charAt(0).toUpperCase() + username.slice(1);
  
  bufferText.innerHTML = currentLang === 'fr' 
    ? `Bienvenue, <strong style="color:var(--gold); font-size:2.8rem;">${displayName}</strong>` 
    : `Welcome, <strong style="color:var(--gold); font-size:2.8rem;">${displayName}</strong>`;

  fillEl.style.transition = 'none';
  fillEl.style.width = '0%';
  
  setTimeout(() => {
    fillEl.style.transition = 'width 9s cubic-bezier(0.22, 1, 0.36, 1)';
    fillEl.style.width = '100%';
  }, 50);

  if (bufferTimeout) clearTimeout(bufferTimeout);
  
  bufferTimeout = setTimeout(() => {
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
    sessionStorage.removeItem('client_logged_in');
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
   TOUR DATES
   ============================================================ */
const tourDates = [
  { date: '2026-12-15', venue: 'Olympia', city: 'Paris', status: 'sold' },
  { date: '2027-01-20', venue: 'Le Liberchies', city: 'Bruxelles', status: 'ok' },
  { date: '2027-02-10', venue: 'Zénith', city: 'Lille', status: 'ok' },
  { date: '2027-03-05', venue: 'Halle Tony Garnier', city: 'Lyon', status: 'prem' },
  { date: '2027-03-28', venue: 'Le Dôme', city: 'Marseille', status: 'ok' },
  { date: '2027-04-18', venue: 'Casino de Paris', city: 'Paris', status: 'flux' },
];
const songbookDates = [
  { date: '2027-09-12', venue: 'Kunsthaus', city: 'Zurich', status: 'ok' },
  { date: '2027-09-19', venue: 'Stade de Suisse', city: 'Berne', status: 'ok' },
  { date: '2027-10-03', venue: 'Victoria Hall', city: 'Genève', status: 'prem' },
];

function renderTourDates() {
  if (isAdminPage) return;
  const lang = currentLang;
  const labels = {
    ok: lang === 'fr' ? 'Disponible' : 'Available',
    sold: lang === 'fr' ? 'Complet' : 'Sold out',
    prem: lang === 'fr' ? 'Première' : 'Premiere',
    flux: 'Flux'
  };
  function badge(s) { return `<span class="badge ${s}">${labels[s]}</span>`; }
  function fmt(ds) {
    const d = new Date(ds);
    return d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  const fr = document.getElementById('tourDatesFR');
  const sb = document.getElementById('songbookDates');
  if (fr) fr.innerHTML = tourDates.map(t => `
    <div class="date-row">
      <div class="d">${fmt(t.date)}</div>
      <div class="v"><strong>${t.venue}</strong><span>${t.city}</span></div>
      ${badge(t.status)}
    </div>`).join('');
  if (sb) sb.innerHTML = songbookDates.map(t => `
    <div class="date-row">
      <div class="d">${fmt(t.date)}</div>
      <div class="v"><strong>${t.venue}</strong><span>${t.city}</span></div>
      ${badge(t.status)}
    </div>`).join('');
}

/* ============================================================
   ADMIN PAGE LOGIC
   ============================================================ */
function handleAdminLogin() {
  const user = document.getElementById('adminUser').value.trim();
  const pass = document.getElementById('adminPass').value.trim();
  const err = document.getElementById('loginError');
  
  if (user === 'admin' && pass === 'admin123') {
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    document.getElementById('loginView').style.display = 'none';
    
    const overlay = document.getElementById('adminBufferOverlay');
    const fillEl = document.getElementById('adminBufferFill');
    
    overlay.classList.add('active');
    
    fillEl.style.transition = 'none';
    fillEl.style.width = '0%';
    
    setTimeout(() => {
      fillEl.style.transition = 'width 6s ease-in-out';
      fillEl.style.width = '100%';
    }, 50);

    setTimeout(() => {
      overlay.classList.remove('active');
      showAdminDashboard();
    }, 6000);
    
  } else {
    err.style.display = 'block';
    err.textContent = 'Identifiants invalides. Utilisez admin / admin123.';
  }
}

function showAdminDashboard() {
  document.getElementById('loginView').style.display = 'none';
  document.getElementById('adminMain').classList.add('active');
  
  const adminWelcome = document.getElementById('adminWelcomeMsg');
  if (adminWelcome) {
    adminWelcome.textContent = 'Bienvenue, Admin';
  }
  
  adminLoadBookings();
}

function adminLogout() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  document.getElementById('adminMain').classList.remove('active');
  document.getElementById('loginView').style.display = 'flex';
  document.getElementById('loginError').style.display = 'none';
}

function formatAdminDate(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function adminLoadBookings() {
  if (!document.getElementById('adminBookingsTable')) return;
  const bookings = loadBookings();
  const tbody = document.getElementById('adminBookingsTable');

  document.getElementById('statTotal').textContent = bookings.length;
  document.getElementById('statConfirmed').textContent = bookings.filter(b => b.status === 'confirmed').length;
  document.getElementById('statPending').textContent = bookings.filter(b => b.status === 'pending').length;

  if (!bookings.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Aucune réservation pour le moment.</td></tr>`;
    return;
  }

  tbody.innerHTML = bookings.map(b => `
    <tr>
      <td style="color:var(--muted); font-family:monospace;">#${String(b.id).padStart(4, '0')}</td>
      <td>${b.client}</td>
      <td>${formatAdminDate(b.date)}</td>
      <td>${b.venue}</td>
      <td>
        <select class="status-select" onchange="adminUpdateStatus(${b.id}, this.value)">
          <option value="pending" ${b.status === 'pending' ? 'selected' : ''}>En attente</option>
          <option value="confirmed" ${b.status === 'confirmed' ? 'selected' : ''}>Confirmé</option>
        </select>
      </td>
      <td>
        <div class="row-actions">
          <button onclick="adminDeleteBooking(${b.id})">Supprimer</button>
        </div>
      </td>
    </tr>
  `).join('');
}

function adminUpdateStatus(id, status) {
  const bookings = loadBookings();
  const b = bookings.find(x => x.id === id);
  if (b) {
    b.status = status;
    saveBookings(bookings);
    adminLoadBookings();
  }
}

function adminDeleteBooking(id) {
  if (!confirm('Supprimer cette réservation ?')) return;
  const bookings = loadBookings().filter(b => b.id !== id);
  saveBookings(bookings);
  adminLoadBookings();
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  if (isAdminPage) {
    if (sessionStorage.getItem(ADMIN_SESSION_KEY) === '1') {
      showAdminDashboard();
    }
    const passInput = document.getElementById('adminPass');
    if (passInput) {
      passInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleAdminLogin();
      });
    }
  } else {
    renderTourDates();
    document.querySelectorAll('.modal-overlay').forEach(o => {
      o.addEventListener('click', (e) => { if (e.target === o) o.classList.remove('active'); });
    });
  }
});
