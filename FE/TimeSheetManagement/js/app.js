if (!localStorage.getItem('access_token')) {
  window.location.replace('login.html');
}

function decodeJwtPayload(token) {
  const parts = token.split('.');
  if (parts.length < 3) throw new Error('Invalid token structure');
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(base64));
}

function formatDate(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function openModal(html) {
  document.getElementById('modalContent').innerHTML = html;
  document.getElementById('modalOverlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.add('hidden');
  document.getElementById('modalContent').innerHTML = '';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name) {
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

document.addEventListener('componentsLoaded', async () => {
  const token = localStorage.getItem('access_token');
  const payload = decodeJwtPayload(token);

  // Populate header
  const avatarEl = document.getElementById('userAvatar');
  const nameEl = document.getElementById('userName');
  if (avatarEl) avatarEl.textContent = getInitials(payload.name || payload.email);
  if (nameEl) nameEl.textContent = payload.name || payload.email;

  // Role-based nav visibility
  const navItems = document.querySelectorAll('[data-view]');
  const newBtn = document.querySelector('.new-btn');

  navItems.forEach((item) => {
    const view = item.getAttribute('data-view');
    if (payload.role === 'employee' && view === 'approval-dashboard') item.style.display = 'none';
    if (payload.role === 'supervisor' && view === 'my-timesheets') item.style.display = 'none';
  });

  if (newBtn) {
    if (payload.role === 'supervisor') {
      newBtn.style.display = 'none';
    } else {
      newBtn.addEventListener('click', () => openTimesheetModal(null));
    }
  }

  // Nav click handlers
  navItems.forEach((item) => {
    item.addEventListener('click', async (e) => {
      e.preventDefault();
      navItems.forEach((n) => n.classList.remove('active'));
      item.classList.add('active');
      await loadView(item.getAttribute('data-view'));
    });
  });

  // Modal: close on Escape or backdrop click
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modalOverlay')) closeModal();
  });

  // Load default view and set active nav
  const defaultView = payload.role === 'supervisor' ? 'approval-dashboard' : 'my-timesheets';
  const defaultNavItem = document.querySelector(`[data-view="${defaultView}"]`);
  if (defaultNavItem) defaultNavItem.classList.add('active');
  await loadView(defaultView);
});
