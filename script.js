/* ============================================================
   SHARED STORAGE (Users & Bookings)
   ============================================================ */
const USERS_KEY = 'stephan_eicher_users';
const STORAGE_KEY = 'stephan_eicher_bookings';
const ADMIN_SESSION_KEY = 'se_admin_logged_in';
const CLIENT_SESSION_KEY = 'se_client_logged_in';
const CLICKER_DATA_KEY = 'se_clicker_data';

const DEFAULT_USERS = [
  { id: 1, name: 'Susanne', email: 'susanne@example.com', password: 'password123' },
  { id: 2, name: 'Client', email: 'client@example.com', password: 'client123' }
];

const DEFAULT_BOOKINGS = [
  { id: 1, clientEmail: 'client@example.com', clientName: 'Client', date: '2026-12-15', venue: 'Olympia, Paris', status: 'confirmed' },
  { id: 2, clientEmail: 'susanne@example.com', clientName: 'Susanne', date: '2027-02-20', venue: 'Zénith, Lille', status: 'pending' },
];

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) { localStorage.setItem(USERS_KEY, JSON.stringify(DEFAULT_USERS)); return DEFAULT_USERS.slice(); }
    return JSON.parse(raw);
  } catch (e) { return DEFAULT_USERS.slice(); }
}
function saveUsers(list) { localStorage.setItem(USERS_KEY, JSON.stringify(list)); }

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) { localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_BOOKINGS)); return DEFAULT_BOOKINGS.slice(); }
    return JSON.parse(raw);
  } catch (e) { return DEFAULT_BOOKINGS.slice(); }
}
function saveBookings(list) { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }
function nextId(list) { return list.length ? Math.max(...list.map(b => b.id)) + 1 : 1; }

const isAdminPage = document.body.classList.contains('admin-page');

/* ============================================================
   LANGUAGE TOGGLE
   ============================================================ */
let currentLang = 'fr';
let isSwitchingLang = false;

function toggleLanguage() {
  if (isSwitchingLang) return;
  if (isAdminPage) { performLanguageSwap(); return; }

  isSwitchingLang = true;
  const overlay = document.getElementById('dashboardOverlay');
  const langScreen = document.getElementById('langSwitchScreen');
  const bufferScreen = document.getElementById('bufferScreen');
  const logoutScreen = document.getElementById('logoutScreen');
  const langSwitchText = document.getElementById('langSwitchText');
  const fill = document.getElementById('langSwitchFill');

  const nextLang = currentLang === 'fr' ? 'en' : 'fr';
  langSwitchText.textContent = nextLang === 'en' ? 'Switching to English...' : 'Passage en Français...';
  
  overlay.classList.add('active');
  bufferScreen.classList.remove('active');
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
    
    if (sessionStorage.getItem(CLIENT_SESSION_KEY)) {
      document.getElementById('clientDashboard').style.display = 'flex';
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
}

/* ============================================================
   AUTH LOGIC
   ============================================================ */
function openAuth() { document.getElementById('authModal')?.classList.add('active'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('active'); }

function switchAuthTab(tab) {
  document.getElementById('tabLogin').classList.remove('active');
  document.getElementById('tabRegister').classList.remove('active');
  document.getElementById('loginForm').style.display = 'none';
  document.getElementById('registerForm').style.display = 'none';

  if (tab === 'login') {
    document.getElementById('tabLogin').classList.add('active');
    document.getElementById('loginForm').style.display = 'block';
  } else {
    document.getElementById('tabRegister').classList.add('active');
    document.getElementById('registerForm').style.display = 'block';
  }
}

function handleRegister() {
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const pass = document.getElementById('regPass').value.trim();

  if (!name || !email || !pass) {
    alert(currentLang === 'fr' ? 'Veuillez remplir tous les champs.' : 'Please fill all fields.');
    return;
  }

  const users = loadUsers();
  if (users.find(u => u.email === email)) {
    alert(currentLang === 'fr' ? 'Cet email est déjà utilisé.' : 'This email is already registered.');
    return;
  }

  const newUser = { id: nextId(users), name, email, password: pass };
  users.push(newUser);
  saveUsers(users);

  alert(currentLang === 'fr' ? 'Compte créé ! Vous pouvez vous connecter.' : 'Account created! You can now log in.');
  switchAuthTab('login');
  document.getElementById('loginEmail').value = email;
  document.getElementById('loginPass').value = pass;
}

function handleLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value.trim();
  const users = loadUsers();
  
  const user = users.find(u => u.email === email && u.password === pass);
  if (user) {
    sessionStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify(user));
    closeModal('authModal');
    startCustomerBuffer(user.name); 
  } else {
    alert(currentLang === 'fr' ? 'Identifiants incorrects.' : 'Invalid credentials.');
  }
}

/* ============================================================
   CUSTOMER DASHBOARD & CLICKER
   ============================================================ */
let bufferTimeout = null;
function startCustomerBuffer(name) {
  const overlay = document.getElementById('dashboardOverlay');
  const bufferScreen = document.getElementById('bufferScreen');
  const bufferText = document.getElementById('bufferText');
  const fillEl = document.getElementById('bufferFill');
  
  if (!overlay) return;
  
  overlay.classList.add('active');
  bufferScreen.classList.add('active');
  document.getElementById('clientDashboard').style.display = 'none';

  bufferText.innerHTML = currentLang === 'fr' 
    ? `👋 Bienvenue, <strong style="color:var(--gold); font-size:2.8rem;">${name}</strong> 👋` 
    : `👋 Welcome, <strong style="color:var(--gold); font-size:2.8rem;">${name}</strong> 👋`;

  fillEl.style.transition = 'none';
  fillEl.style.width = '0%';
  
  setTimeout(() => {
    fillEl.style.transition = 'width 9s cubic-bezier(0.22, 1, 0.36, 1)';
    fillEl.style.width = '100%';
  }, 50);

  if (bufferTimeout) clearTimeout(bufferTimeout);
  
  bufferTimeout = setTimeout(() => {
    bufferScreen.classList.remove('active');
    overlay.classList.remove('active');
    openDashboard();
  }, 9000);
}

function openDashboard() {
  document.getElementById('clientDashboard').style.display = 'flex';
  document.body.classList.add('dashboard-open');
  renderCustomerDashboard();
  initClicker();
}

function switchView(view) {
  document.getElementById('nav-overview').classList.remove('active');
  document.getElementById('nav-portfolio').classList.remove('active');
  document.getElementById('view-overview').style.display = 'none';
  document.getElementById('view-portfolio').style.display = 'none';

  if (view === 'overview') {
    document.getElementById('nav-overview').classList.add('active');
    document.getElementById('view-overview').style.display = 'block';
  } else {
    document.getElementById('nav-portfolio').classList.add('active');
    document.getElementById('view-portfolio').style.display = 'block';
  }
}

function triggerLogout() {
  const overlay = document.getElementById('dashboardOverlay');
  const logoutScreen = document.getElementById('logoutScreen');
  const logoutText = document.getElementById('logoutText');

  const session = JSON.parse(sessionStorage.getItem(CLIENT_SESSION_KEY));
  const name = session ? session.name : 'Client';

  if (!overlay) return;
  
  logoutText.innerHTML = currentLang === 'fr' 
    ? `Au revoir, <strong style="color:var(--gold);">${name}</strong>` 
    : `Goodbye, <strong style="color:var(--gold);">${name}</strong>`;

  document.getElementById('clientDashboard').style.display = 'none';
  document.body.classList.remove('dashboard-open');
  overlay.classList.add('active');
  logoutScreen.classList.add('active');

  setTimeout(() => {
    logoutScreen.classList.remove('active');
    overlay.classList.remove('active');
    sessionStorage.removeItem(CLIENT_SESSION_KEY);
  }, 3000);
}

/* ============================================================
   CLICKER LOGIC (6 clicks daily)
   ============================================================ */
let clickerTimer = null;

function initClicker() {
  const session = JSON.parse(sessionStorage.getItem(CLIENT_SESSION_KEY));
  if (!session) return;
  
  const data = getClickerData();
  updateClickerUI(data);
  
  if (data.clicks >= 6 && Date.now() < data.nextReset) {
    startCountdown(data.nextReset);
  }
}

function getClickerData() {
  const raw = localStorage.getItem(CLICKER_DATA_KEY);
  if (raw) return JSON.parse(raw);
  return { clicks: 0, balance: 0, nextReset: 0 };
}

function saveClickerData(data) {
  localStorage.setItem(CLICKER_DATA_KEY, JSON.stringify(data));
}

function handleClicker() {
  const data = getClickerData();
  
  // Check if waiting for reset
  if (data.clicks >= 6 && Date.now() < data.nextReset) {
    return;
  }

  // If time is up, reset clicks
  if (Date.now() >= data.nextReset) {
    data.clicks = 0;
  }

  // Add 25€
  data.clicks += 1;
  data.balance += 25;
  
  // If reached 6 clicks, set 24hr timer
  if (data.clicks >= 6) {
    data.nextReset = Date.now() + (24 * 60 * 60 * 1000);
  }

  saveClickerData(data);
  updateClickerUI(data);
  renderCustomerDashboard();
  
  if (data.clicks >= 6) {
    startCountdown(data.nextReset);
  }
}

function updateClickerUI(data) {
  const btn = document.getElementById('clickerBtn');
  const status = document.getElementById('clickerStatus');
  
  if (!btn || !status) return;

  if (data.clicks >= 6 && Date.now() < data.nextReset) {
    btn.disabled = true;
    status.textContent = currentLang === 'fr' ? "Veuillez patienter..." : "Please wait...";
    status.style.color = "var(--warning)";
  } else {
    btn.disabled = false;
    status.textContent = currentLang === 'fr' ? `${data.clicks} / 6 Clics aujourd'hui` : `${data.clicks} / 6 Clicks today`;
    status.style.color = "var(--accent-green)";
  }
}

function startCountdown(nextReset) {
  if (clickerTimer) clearInterval(clickerTimer);
  const status = document.getElementById('clickerStatus');
  const btn = document.getElementById('clickerBtn');
  
  clickerTimer = setInterval(() => {
    const now = Date.now();
    const diff = nextReset - now;
    
    if (diff <= 0) {
      clearInterval(clickerTimer);
      const data = getClickerData();
      data.clicks = 0;
      saveClickerData(data);
      updateClickerUI(data);
      return;
    }

    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);
    
    status.textContent = currentLang === 'fr' 
      ? `Prochain bonus dans : ${hours}h ${minutes}m ${seconds}s` 
      : `Next bonus in: ${hours}h ${minutes}m ${seconds}s`;
  }, 1000);
}

function contactManagement() {
  window.location.href = "mailto:dianavolknant@outlook.com?subject=Demande%20de%20contact%20-%20Stephan%20Eicher&body=Bonjour%2C%20je%20souhaite%20contacter%20le%20management.";
}

/* ============================================================
   RENDER DASHBOARD DATA
   ============================================================ */
function renderCustomerDashboard() {
  const session = JSON.parse(sessionStorage.getItem(CLIENT_SESSION_KEY));
  if (!session) return;

  document.getElementById('dashUserFullName').textContent = session.name;
  document.getElementById('dashUserEmail').textContent = session.email;
  document.getElementById('dashAvatar').textContent = session.name.charAt(0).toUpperCase();

  // Update Balances
  const clickerData = getClickerData();
  document.getElementById('displayBalance').textContent = `${clickerData.balance} €`;
  document.getElementById('portBalance').textContent = `${clickerData.balance}€`;
  document.getElementById('streakBadge').textContent = `${Math.min(clickerData.clicks, 6)} days`;

  // Load Bookings
  const allBookings = loadBookings();
  const myBookings = allBookings.filter(b => b.clientEmail === session.email);
  
  const list = document.getElementById('recentBookingsList');
  if (myBookings.length === 0) {
    list.innerHTML = `<div style="color:var(--muted); font-size:0.9rem; padding:1rem 0;">No recent bookings found.</div>`;
  } else {
    list.innerHTML = myBookings.map(b => {
      const d = new Date(b.date);
      const dateStr = d.toLocaleDateString(currentLang === 'fr' ? 'fr-FR' : 'en-GB', { day: '2-digit', month: 'short' });
      return `
        <div class="booking-list-item">
          <div class="b-info">
            <strong>${b.venue}</strong>
            <span>${dateStr} · ${b.status === 'confirmed' ? (currentLang === 'fr' ? 'Confirmé' : 'Confirmed') : (currentLang === 'fr' ? 'En attente' : 'Pending')}</span>
          </div>
          <div class="b-amount">0 €</div>
        </div>
      `;
    }).join('');
  }
}

function openBookingForm() { document.getElementById('bookingModal')?.classList.add('active'); }

function submitBooking() {
  const dateVal = document.getElementById('bookingDate').value;
  const venueVal = document.getElementById('bookingVenue').value.trim();
  const session = JSON.parse(sessionStorage.getItem(CLIENT_SESSION_KEY));
  
  if (!dateVal || !venueVal || !session) {
    alert(currentLang === 'fr' ? 'Veuillez remplir la date et le lieu.' : 'Please fill in the date and venue.');
    return;
  }

  const bookings = loadBookings();
  bookings.push({ 
    id: nextId(bookings), 
    clientEmail: session.email, 
    clientName: session.name, 
    date: dateVal, 
    venue: venueVal, 
    status: 'pending' 
  });
  
  saveBookings(bookings);
  closeModal('bookingModal');
  document.getElementById('bookingDate').value = '';
  document.getElementById('bookingVenue').value = '';
  renderCustomerDashboard();
}

/* ============================================================
   ADMIN LOGIC (Kept for admin.html)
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
    fillEl.style.width = '0%';
    setTimeout(() => { fillEl.style.width = '100%'; }, 50);
    setTimeout(() => {
      overlay.classList.remove('active');
      showAdminDashboard();
    }, 6000);
  } else {
    err.style.display = 'block';
    err.textContent = 'Identifiants invalides.';
  }
}

function showAdminDashboard() {
  document.getElementById('loginView').style.display = 'none';
  document.getElementById('adminMain').classList.add('active');
  adminReloadAll();
}

function adminReloadAll() { adminLoadBookings(); adminLoadUsers(); }

function switchAdminTab(tab) {
  document.getElementById('tabBookings').classList.remove('active');
  document.getElementById('tabUsers').classList.remove('active');
  document.getElementById('bookingsView').style.display = 'none';
  document.getElementById('usersView').style.display = 'none';

  if (tab === 'bookings') {
    document.getElementById('tabBookings').classList.add('active');
    document.getElementById('bookingsView').style.display = 'block';
  } else {
    document.getElementById('tabUsers').classList.add('active');
    document.getElementById('usersView').style.display = 'block';
  }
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
  document.getElementById('statPending').textContent = bookings.filter(b => b.status === 'pending').length;

  if (!bookings.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Aucune réservation.</td></tr>`;
    return;
  }

  tbody.innerHTML = bookings.map(b => `
    <tr>
      <td style="color:var(--muted); font-family:monospace;">#${String(b.id).padStart(4, '0')}</td>
      <td>${b.clientName}</td>
      <td>${formatAdminDate(b.date)}</td>
      <td>${b.venue}</td>
      <td>
        <select class="status-select" onchange="adminUpdateStatus(${b.id}, this.value)">
          <option value="pending" ${b.status === 'pending' ? 'selected' : ''}>En attente</option>
          <option value="confirmed" ${b.status === 'confirmed' ? 'selected' : ''}>Confirmé</option>
        </select>
      </td>
      <td><div class="row-actions"><button onclick="adminDeleteBooking(${b.id})">Supprimer</button></div></td>
    </tr>
  `).join('');
}

function adminLoadUsers() {
  if (!document.getElementById('adminUsersTable')) return;
  const users = loadUsers();
  const tbody = document.getElementById('adminUsersTable');
  document.getElementById('statUsers').textContent = users.length;

  tbody.innerHTML = users.map(u => `
    <tr>
      <td style="color:var(--muted); font-family:monospace;">#${String(u.id).padStart(4, '0')}</td>
      <td>${u.name}</td>
      <td>${u.email}</td>
      <td><span class="b-status confirmed" style="display:inline-block; font-size:0.7rem; padding:0.2rem 0.5rem; background:var(--success); color:#fff; border-radius:3px;">Actif</span></td>
    </tr>
  `).join('');
}

function adminUpdateStatus(id, status) {
  const bookings = loadBookings();
  const b = bookings.find(x => x.id === id);
  if (b) { b.status = status; saveBookings(bookings); adminReloadAll(); }
}

function adminDeleteBooking(id) {
  if (!confirm('Supprimer cette réservation ?')) return;
  const bookings = loadBookings().filter(b => b.id !== id);
  saveBookings(bookings);
  adminReloadAll();
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  if (isAdminPage) {
    if (sessionStorage.getItem(ADMIN_SESSION_KEY) === '1') { showAdminDashboard(); }
    const passInput = document.getElementById('adminPass');
    if (passInput) { passInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAdminLogin(); }); }
  } else {
    document.querySelectorAll('.modal-overlay').forEach(o => {
      o.addEventListener('click', (e) => { if (e.target === o) o.classList.remove('active'); });
    });
    const lp = document.getElementById('loginPass');
    if (lp) lp.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleLogin(); });
  }
});

/* ============================================================
   FLOATING CONTACT WIDGET
   ============================================================ */
function seToggleChat() {
  const panel = document.getElementById('seChatPanel');
  if (!panel) return;
  panel.classList.toggle('open');
}

function seSendMessage(e) {
  e.preventDefault();
  const form = document.getElementById('seChatForm');
  const status = document.getElementById('seChatStatus');
  const btn = form.querySelector('.se-chat-send');
  const name = document.getElementById('seChatName').value.trim();
  const email = document.getElementById('seChatEmail').value.trim();
  const msg = document.getElementById('seChatMsg').value.trim();

  status.textContent = 'Sending...';
  status.className = 'se-chat-status';
  btn.disabled = true;

  fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      access_key: form.querySelector('input[name="access_key"]').value,
      subject: 'New message from website — Stephan Eicher',
      from_name: name,
      email: email,
      message: msg
    })
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      status.textContent = currentLang === 'fr' ? 'Message envoyé ✓' : 'Message sent ✓';
      status.className = 'se-chat-status ok';
      form.reset();
      setTimeout(() => seToggleChat(), 1800);
    } else {
      status.textContent = currentLang === 'fr' ? 'Erreur. Réessayez.' : 'Error. Try again.';
      status.className = 'se-chat-status err';
    }
  })
  .catch(() => {
    status.textContent = currentLang === 'fr' ? 'Erreur réseau.' : 'Network error.';
    status.className = 'se-chat-status err';
  })
  .finally(() => { btn.disabled = false; });
}
