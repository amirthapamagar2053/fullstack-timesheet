# Full API Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire all remaining backend APIs (create/edit/submit for employees; approve/return for supervisors) into the UI with role-aware navigation and a shared modal pattern.

**Architecture:** `app.js` becomes a router that reads the JWT role on load, sets the default view, and handles nav-item clicks via `loadView()` in `loadComponents.js`. Supervisor logic lives in `approval-dashboard.js`; employee logic in `my-timesheets.js`. Both roles share a single `#modalOverlay` driven by `openModal()`/`closeModal()` helpers in `app.js`.

**Tech Stack:** Vanilla HTML/CSS/JS (no bundler), NestJS backend on `http://localhost:3001`, JWT in `localStorage`, Material Symbols + Inter (already loaded).

---

## File Map

| Action | File | Responsibility |
|---|---|---|
| Modify | `BE/timesheet-api/src/auth/auth.service.ts` | Add `name` to JWT payload |
| Create | `FE/TimeSheetManagement/css/modals.css` | Shared modal overlay, card, form, button styles |
| Modify | `FE/TimeSheetManagement/js/loadComponents.js` | Add `loadView(viewName)`; remove dashboard.html from initial load |
| Modify | `FE/TimeSheetManagement/pages/sidebar.html` | Add `data-view` attributes to nav items |
| Modify | `FE/TimeSheetManagement/pages/header.html` | Replace hardcoded avatar img with initials badge + name span |
| Modify | `FE/TimeSheetManagement/js/dashboard.js` | Add `data-id` to `<tr>` elements; show all records (remove `.slice(0,3)`) |
| Modify | `FE/TimeSheetManagement/js/app.js` | Router: role detection, default view, nav clicks, modal helpers |
| Create | `FE/TimeSheetManagement/js/approval-dashboard.js` | Supervisor view render + Review modal (approve/return) |
| Create | `FE/TimeSheetManagement/pages/my-timesheets.html` | Employee view HTML: summary cards + timesheets table |
| Create | `FE/TimeSheetManagement/js/my-timesheets.js` | Employee view render + create/edit/submit modal |
| Modify | `FE/TimeSheetManagement/index.html` | Add `#modalOverlay` div; add new `<script>` tags |

---

## Task 1: Add `name` to JWT Payload

**Files:**
- Modify: `BE/timesheet-api/src/auth/auth.service.ts`

- [ ] **Step 1: Update the `login` method to include `name` in the signed token**

Replace in `auth.service.ts`:
```ts
const token = this.jwt.sign({ sub: user.id, email: user.email, role: user.role });
```
With:
```ts
const token = this.jwt.sign({ sub: user.id, email: user.email, role: user.role, name: user.name });
```

- [ ] **Step 2: Verify the token contains `name`**

With the backend running (`npm run start:dev` in `BE/timesheet-api`), log in via curl and decode the token:
```bash
TOKEN=$(curl -s -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"your@email.com","password":"yourpassword"}' | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
echo $TOKEN | cut -d'.' -f2 | base64 -d 2>/dev/null | python3 -m json.tool
```
Expected: JSON with `"name": "..."` field present.

- [ ] **Step 3: Commit**

```bash
git add BE/timesheet-api/src/auth/auth.service.ts
git commit -m "feat: include name in JWT payload"
```

---

## Task 2: Create `css/modals.css`

**Files:**
- Create: `FE/TimeSheetManagement/css/modals.css`

- [ ] **Step 1: Create the file with full modal styles**

```css
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 16px;
}

.modal-overlay.hidden {
  display: none;
}

.modal-card {
  background: #ffffff;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(15, 23, 42, 0.16);
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px 16px;
  border-bottom: 1px solid #e5e9f0;
}

.modal-header h2 {
  font-size: 17px;
  font-weight: 700;
  color: #111827;
  margin: 0;
}

.modal-close-btn {
  background: none;
  border: none;
  font-size: 18px;
  color: #6b7280;
  cursor: pointer;
  line-height: 1;
  padding: 4px;
}

.modal-close-btn:hover {
  color: #111827;
}

.modal-body {
  padding: 20px 24px;
  flex: 1;
}

.modal-footer {
  padding: 16px 24px 20px;
  border-top: 1px solid #e5e9f0;
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

/* Form elements inside modal */
.modal-body .form-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 14px;
}

.modal-body .form-group label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.modal-body .form-group input,
.modal-body .form-group select,
.modal-body .form-group textarea {
  border: 1px solid #cfd6e4;
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 14px;
  font-family: inherit;
  color: #111827;
  background: #fff;
  outline: none;
  transition: border-color 0.15s;
  width: 100%;
}

.modal-body .form-group input:focus,
.modal-body .form-group select:focus,
.modal-body .form-group textarea:focus {
  border-color: #4f6fd0;
  box-shadow: 0 0 0 3px rgba(79, 111, 208, 0.1);
}

.modal-body .form-group textarea {
  resize: vertical;
  min-height: 80px;
}

/* Return remarks banner (yellow) */
.return-remarks-banner {
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: 6px;
  color: #92400e;
  font-size: 13px;
  padding: 10px 14px;
  margin-bottom: 16px;
}

/* Detail grid for review modal */
.detail-grid {
  display: grid;
  grid-template-columns: 120px 1fr;
  gap: 8px 12px;
  margin-bottom: 16px;
}

.detail-grid dt {
  font-size: 13px;
  font-weight: 600;
  color: #6b7280;
}

.detail-grid dd {
  font-size: 13px;
  color: #111827;
  margin: 0;
}

/* Approval history log */
.approval-history {
  border-top: 1px solid #e5e9f0;
  padding-top: 14px;
  margin-top: 4px;
  margin-bottom: 14px;
}

.approval-history h3 {
  font-size: 13px;
  font-weight: 600;
  color: #6b7280;
  margin: 0 0 10px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.log-entry {
  font-size: 13px;
  color: #374151;
  margin-bottom: 8px;
}

.log-action {
  font-weight: 700;
  text-transform: uppercase;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  margin-right: 4px;
}

.log-action.approved { background: #d1fae5; color: #065f46; }
.log-action.returned { background: #fee2e2; color: #991b1b; }

.log-comments {
  margin-top: 4px;
  padding: 6px 10px;
  background: #f9fafb;
  border-radius: 4px;
  font-style: italic;
}

/* Error banner inside modal */
.modal-body .error-banner {
  background: #fef2f2;
  border: 1px solid #f9c5c5;
  border-radius: 6px;
  color: #b42318;
  font-size: 13px;
  font-weight: 500;
  padding: 10px 14px;
  margin-top: 12px;
}

.modal-body .error-banner.hidden {
  display: none;
}

/* Buttons */
.btn-primary {
  height: 36px;
  padding: 0 16px;
  background: #123b9f;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s;
}

.btn-primary:hover:not(:disabled) { background: #0f3080; }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }

.btn-primary.btn-submit {
  background: #059669;
}
.btn-primary.btn-submit:hover:not(:disabled) { background: #047857; }

.btn-secondary {
  height: 36px;
  padding: 0 16px;
  background: #f3f4f6;
  color: #374151;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s;
}

.btn-secondary:hover:not(:disabled) { background: #e5e7eb; }

.btn-danger {
  height: 36px;
  padding: 0 16px;
  background: #dc2626;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s;
}

.btn-danger:hover:not(:disabled) { background: #b91c1c; }
.btn-danger:disabled { opacity: 0.6; cursor: not-allowed; }

/* Avatar initials in header */
.avatar-initials {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #123b9f;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.user-name {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
}

/* Empty state in tables */
.empty-state {
  text-align: center;
  color: #9ca3af;
  font-size: 14px;
  padding: 32px 0;
}

/* Status chip additional colours */
.status-chip.draft { background: #f3f4f6; color: #374151; }
.status-chip.submitted { background: #dbeafe; color: #1e40af; }
.status-chip.approved { background: #d1fae5; color: #065f46; }
.status-chip.returned { background: #fee2e2; color: #991b1b; }
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/css/modals.css
git commit -m "feat: add shared modal styles"
```

---

## Task 3: Update `loadComponents.js` — Add `loadView()`, Remove Content Load

**Files:**
- Modify: `FE/TimeSheetManagement/js/loadComponents.js`

- [ ] **Step 1: Replace the entire file contents**

```js
async function loadComponent(id, file) {
  const response = await fetch(file);
  const html = await response.text();
  document.getElementById(id).innerHTML = html;
}

async function loadAllComponents() {
  await Promise.all([
    loadComponent('sidebar', 'pages/sidebar.html'),
    loadComponent('header', 'pages/header.html'),
  ]);
  document.dispatchEvent(new Event('componentsLoaded'));
}

async function loadView(viewName) {
  const viewMap = {
    'my-timesheets': { file: 'pages/my-timesheets.html', init: () => initMyTimesheets() },
    'approval-dashboard': { file: 'pages/dashboard.html', init: () => initApprovalDashboard() },
  };
  const view = viewMap[viewName];
  if (!view) return;
  const res = await fetch(view.file);
  const html = await res.text();
  document.getElementById('content').innerHTML = html;
  view.init();
}

loadAllComponents();
```

Key change: `loadAllComponents()` no longer loads `pages/dashboard.html` into `#content`. The `app.js` router calls `loadView()` after role detection.

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/js/loadComponents.js
git commit -m "feat: add loadView() to loadComponents and remove auto content load"
```

---

## Task 4: Update `sidebar.html` with `data-view` Attributes

**Files:**
- Modify: `FE/TimeSheetManagement/pages/sidebar.html`

- [ ] **Step 1: Replace the entire file contents**

```html
<aside class="sidebar">
  <div class="brand">
    <div class="brand-mark" aria-hidden="true">
      <span class="material-symbols-outlined">schedule</span>
    </div>
    <div class="brand-copy">
      <div class="brand-name">Timesheet Portal</div>
      <div class="brand-subtitle">HR Professional</div>
    </div>
  </div>

  <button class="new-btn" type="button">
    <span class="material-symbols-outlined btn-icon">add</span>
    <span>New Timesheet</span>
  </button>

  <nav class="sidebar-nav" aria-label="Sidebar">
    <a href="#" class="nav-item" data-view="my-timesheets">
      <span class="material-symbols-outlined nav-icon">pending_actions</span>
      <span>My Timesheets</span>
    </a>
    <a href="#" class="nav-item" data-view="approval-dashboard">
      <span class="material-symbols-outlined nav-icon filled">fact_check</span>
      <span>Approval Dashboard</span>
    </a>
  </nav>

  <div class="sidebar-footer">
    <a href="#" class="footer-link">
      <span class="material-symbols-outlined nav-icon">help</span>
      <span>Support</span>
    </a>
    <a href="#" class="footer-link" onclick="event.preventDefault(); logout();">
      <span class="material-symbols-outlined nav-icon">logout</span>
      <span>Sign Out</span>
    </a>
  </div>
</aside>
```

Change from previous: removed hardcoded `active` class (set dynamically by router) and added `data-view` attributes.

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/pages/sidebar.html
git commit -m "feat: add data-view attributes to sidebar nav items"
```

---

## Task 5: Update `header.html` with User Initials Display

**Files:**
- Modify: `FE/TimeSheetManagement/pages/header.html`

- [ ] **Step 1: Replace the avatar `<img>` with initials elements**

Replace:
```html
    <div class="avatar" aria-label="Profile">
      <img
        alt="Profile avatar"
        src="https://lh3.googleusercontent.com/aida-public/AB6AXuA9Ak7OoGOrp5r4dJOTv_VkrKvY-YsUJu1C7VHqAJ3hihnMYm1YP2817y7TZgEEkj2xZXvy-gGA-wNtSbf7bWBRuSFyr1UXlZGvjFkxIqwPQHPj90S5hQ_UloUqGyGvaY0MQFTeX9senj5pOiJ8b_E42vfIYvrewr_bEGe2vbatLILn308luTjfRMKjXEhCqWHHY_lBNo7yB9P_tbr5lPhYa24PO1gzSRp1uNA3bTBY0e3DEMrGJFS77cdbqWPA7d-wRXFAeoFe9Q"
      />
    </div>
```

With:
```html
    <div class="header-user">
      <span class="user-name" id="userName"></span>
      <div class="avatar-initials" id="userAvatar"></div>
    </div>
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/pages/header.html
git commit -m "feat: replace hardcoded avatar with dynamic user initials in header"
```

---

## Task 6: Update `dashboard.js` — Add `data-id` to Rows, Show All Records

**Files:**
- Modify: `FE/TimeSheetManagement/js/dashboard.js`

- [ ] **Step 1: Replace the entire file contents**

```js
function renderDashboard() {
  const tbody = document.getElementById('tableBody');
  if (!tbody) return;

  const summary = timesheetData.summary || {};
  const records = timesheetData.records || [];
  const totalRecords = records.length;
  const pendingCount = records.filter((item) => item.status === 'Pending').length;
  const totalHours = records.reduce((sum, item) => sum + Number(item.hours || 0), 0);

  tbody.innerHTML = '';

  if (records.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No timesheets found.</td></tr>';
  } else {
    records.forEach((item) => {
      const statusClass = item.status.toLowerCase();
      const action =
        item.status === 'Pending'
          ? `<button class="action-btn row-actions" type="button" data-action="review"><span class="action-arrow">↩</span><span>Review</span></button>`
          : `<span class="returned-note">—</span>`;

      tbody.innerHTML += `
        <tr data-id="${item.id || ''}" role="button" tabindex="0" aria-label="Open timesheet for ${item.employee}">
          <td class="period-cell">${item.period}</td>
          <td>
            <div class="employee-cell">
              <span class="avatar-badge">${getInitials(item.employee)}</span>
              <span class="employee-name">${item.employee}</span>
            </div>
          </td>
          <td class="project-cell">${item.project}</td>
          <td class="hours-cell">${Number(item.hours).toFixed(1)}</td>
          <td><span class="status-chip ${statusClass}">${item.status}</span></td>
          <td>${action}</td>
        </tr>
      `;
    });
  }

  document.getElementById('pendingCount').innerText = pendingCount;
  document.getElementById('totalHours').innerText = Number(totalHours).toFixed(0);
  document.getElementById('dateRangeValue').innerText = summary.dateRange || '—';
  document.getElementById('statusValue').innerText = summary.statusFilter || 'Pending';
  document.getElementById('projectValue').innerText = summary.projectFilter || 'All Projects';
  document.getElementById('recordRange').innerText = `Showing ${totalRecords} record${totalRecords !== 1 ? 's' : ''}`;
  const pageRange = document.getElementById('pageRange');
  if (pageRange) pageRange.innerText = `Page 1 of 1`;
}

function getInitials(name) {
  return String(name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}
```

Key changes: `data-id="${item.id}"` on `<tr>`, `data-action="review"` on Review button, show all records (no `.slice(0,3)`), empty-state row.

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/js/dashboard.js
git commit -m "feat: add data-id to dashboard rows and show all records"
```

---

## Task 7: Refactor `app.js` — Router + Modal Helpers

**Files:**
- Modify: `FE/TimeSheetManagement/js/app.js`

- [ ] **Step 1: Replace the entire file contents**

```js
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
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/js/app.js
git commit -m "feat: refactor app.js into role-aware router with modal helpers"
```

---

## Task 8: Create `js/approval-dashboard.js`

**Files:**
- Create: `FE/TimeSheetManagement/js/approval-dashboard.js`

- [ ] **Step 1: Create the file**

```js
let timesheetData = { summary: {}, records: [] };

async function initApprovalDashboard() {
  await loadPendingTimesheets();
  document.getElementById('tableBody').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="review"]');
    if (!btn) return;
    const id = btn.closest('tr').getAttribute('data-id');
    if (id) openReviewModal(id);
  });
}

async function loadPendingTimesheets() {
  const res = await apiFetch('/timesheets/pending');
  if (!res) return;
  const raw = await res.json();
  timesheetData = {
    summary: { statusFilter: 'Pending', projectFilter: 'All Projects' },
    records: raw.map((item) => ({
      id: item.id,
      employee: item.employee?.name ?? '(unknown)',
      period: formatDate(item.recordDate),
      project: item.projectDepartment || '—',
      hours: Number(item.hoursWorked),
      status: 'Pending',
    })),
  };
  renderDashboard();
}

async function openReviewModal(id) {
  const res = await apiFetch(`/timesheets/${id}`);
  if (!res) return;
  const ts = await res.json();

  const logsHtml = ts.approvalLogs && ts.approvalLogs.length
    ? ts.approvalLogs.map((log) => `
        <div class="log-entry">
          <span class="log-action ${log.action.toLowerCase()}">${log.action}</span>
          by ${log.actor.name} on ${formatDate(log.createdAt)}
          ${log.comments ? `<div class="log-comments">${log.comments}</div>` : ''}
        </div>
      `).join('')
    : '';

  openModal(`
    <div class="modal-header">
      <h2>Review Timesheet</h2>
      <button class="modal-close-btn" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      <dl class="detail-grid">
        <dt>Employee</dt><dd>${ts.employee.name}</dd>
        <dt>Date</dt><dd>${formatDate(ts.recordDate)}</dd>
        <dt>Project</dt><dd>${ts.projectDepartment || '—'}</dd>
        <dt>Hours</dt><dd>${Number(ts.hoursWorked).toFixed(1)}</dd>
        <dt>Task</dt><dd>${ts.taskDescription}</dd>
        ${ts.remarks ? `<dt>Remarks</dt><dd>${ts.remarks}</dd>` : ''}
      </dl>
      ${logsHtml ? `<div class="approval-history"><h3>History</h3>${logsHtml}</div>` : ''}
      <div id="returnRemarksGroup" class="form-group hidden">
        <label>Return Remarks (required)</label>
        <textarea id="returnRemarks" placeholder="Explain what needs to be corrected..."></textarea>
      </div>
      <div id="reviewErrorBanner" class="error-banner hidden"></div>
    </div>
    <div class="modal-footer">
      <button class="btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn-danger" id="returnBtn" onclick="showReturnRemarks('${id}')">Return</button>
      <button class="btn-primary" id="approveBtn" onclick="approveTimesheet('${id}')">Approve</button>
    </div>
  `);
}

function showReturnRemarks(id) {
  document.getElementById('returnRemarksGroup').classList.remove('hidden');
  const returnBtn = document.getElementById('returnBtn');
  returnBtn.textContent = 'Confirm Return';
  returnBtn.setAttribute('onclick', `confirmReturn('${id}')`);
}

async function approveTimesheet(id) {
  const approveBtn = document.getElementById('approveBtn');
  const returnBtn = document.getElementById('returnBtn');
  approveBtn.disabled = true;
  returnBtn.disabled = true;
  approveBtn.textContent = 'Approving…';

  const res = await apiFetch(`/timesheets/${id}/approve`, { method: 'PUT' });
  if (!res) return;

  if (!res.ok) {
    const err = await res.json();
    showReviewError(err.message || 'Failed to approve timesheet.');
    approveBtn.disabled = false;
    returnBtn.disabled = false;
    approveBtn.textContent = 'Approve';
    return;
  }

  closeModal();
  await loadPendingTimesheets();
}

async function confirmReturn(id) {
  const comments = document.getElementById('returnRemarks').value.trim();
  if (!comments) {
    showReviewError('Return remarks are required.');
    return;
  }

  const returnBtn = document.getElementById('returnBtn');
  const approveBtn = document.getElementById('approveBtn');
  returnBtn.disabled = true;
  approveBtn.disabled = true;
  returnBtn.textContent = 'Returning…';

  const res = await apiFetch(`/timesheets/${id}/return`, {
    method: 'PUT',
    body: JSON.stringify({ comments }),
  });
  if (!res) return;

  if (!res.ok) {
    const err = await res.json();
    showReviewError(err.message || 'Failed to return timesheet.');
    returnBtn.disabled = false;
    approveBtn.disabled = false;
    returnBtn.textContent = 'Confirm Return';
    return;
  }

  closeModal();
  await loadPendingTimesheets();
}

function showReviewError(msg) {
  const banner = document.getElementById('reviewErrorBanner');
  if (banner) {
    banner.textContent = msg;
    banner.classList.remove('hidden');
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/js/approval-dashboard.js
git commit -m "feat: add approval-dashboard.js with review modal (approve/return)"
```

---

## Task 9: Create `pages/my-timesheets.html`

**Files:**
- Create: `FE/TimeSheetManagement/pages/my-timesheets.html`

- [ ] **Step 1: Create the file**

```html
<div class="dashboard-page">
  <section class="top-grid" aria-label="My Timesheets summary">
    <div class="summary-grid">

      <article class="metric-card">
        <div class="metric-label">
          <span class="metric-icon">
            <span class="material-symbols-outlined">assignment</span>
          </span>
          <span>TOTAL</span>
        </div>
        <div class="metric-value" id="myTotalCount">0</div>
      </article>

      <article class="metric-card">
        <div class="metric-label">
          <span class="metric-icon">
            <span class="material-symbols-outlined">pending</span>
          </span>
          <span>SUBMITTED</span>
        </div>
        <div class="metric-value" id="myPendingCount">0</div>
      </article>

      <article class="metric-card">
        <div class="metric-label">
          <span class="metric-icon">
            <span class="material-symbols-outlined">check_circle</span>
          </span>
          <span>APPROVED</span>
        </div>
        <div class="metric-value" id="myApprovedCount">0</div>
      </article>

    </div>
  </section>

  <section class="table-card">
    <table class="approval-table">
      <thead>
        <tr>
          <th>Date</th>
          <th>Project</th>
          <th>Hours</th>
          <th>Status</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody id="myTableBody">
      </tbody>
    </table>
    <div class="table-footer">
      <span id="myRecordRange">Showing 0 records</span>
    </div>
  </section>
</div>
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/pages/my-timesheets.html
git commit -m "feat: add my-timesheets.html employee view template"
```

---

## Task 10: Create `js/my-timesheets.js`

**Files:**
- Create: `FE/TimeSheetManagement/js/my-timesheets.js`

- [ ] **Step 1: Create the file**

```js
async function initMyTimesheets() {
  await loadMyTimesheets();
}

async function loadMyTimesheets() {
  const res = await apiFetch('/timesheets');
  if (!res) return;
  const records = await res.json();
  renderMyTimesheets(records);
}

function renderMyTimesheets(records) {
  const total = records.length;
  const submitted = records.filter((r) => r.status === 'Submitted').length;
  const approved = records.filter((r) => r.status === 'Approved').length;

  document.getElementById('myTotalCount').textContent = total;
  document.getElementById('myPendingCount').textContent = submitted;
  document.getElementById('myApprovedCount').textContent = approved;
  document.getElementById('myRecordRange').textContent =
    `Showing ${total} record${total !== 1 ? 's' : ''}`;

  const tbody = document.getElementById('myTableBody');
  tbody.innerHTML = '';

  if (records.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No timesheets found. Click "New Timesheet" to create one.</td></tr>';
    return;
  }

  records.forEach((item) => {
    const statusClass = item.status.toLowerCase();
    const canEdit = item.status === 'Draft' || item.status === 'Returned';
    const action = canEdit
      ? `<button class="action-btn" onclick="openTimesheetModal('${item.id}')">Edit</button>`
      : '—';

    tbody.innerHTML += `
      <tr>
        <td>${formatDate(item.recordDate)}</td>
        <td>${item.projectDepartment || '—'}</td>
        <td>${Number(item.hoursWorked).toFixed(1)}</td>
        <td><span class="status-chip ${statusClass}">${item.status}</span></td>
        <td>${action}</td>
      </tr>
    `;
  });
}

async function openTimesheetModal(id) {
  let timesheet = null;
  let returnRemarks = null;

  if (id) {
    const res = await apiFetch(`/timesheets/${id}`);
    if (!res) return;
    timesheet = await res.json();
    if (timesheet.status === 'Returned' && timesheet.approvalLogs && timesheet.approvalLogs.length) {
      returnRemarks = timesheet.approvalLogs[0].comments || null;
    }
  }

  // Compute date bounds (today and 7 days ago in YYYY-MM-DD)
  const today = new Date();
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(today.getDate() - 7);
  const maxDate = today.toISOString().split('T')[0];
  const minDate = sevenDaysAgo.toISOString().split('T')[0];

  const existingDate = timesheet ? timesheet.recordDate.split('T')[0] : '';
  const existingDesc = timesheet ? timesheet.taskDescription : '';
  const existingHours = timesheet ? Number(timesheet.hoursWorked) : '';
  const existingProject = timesheet ? (timesheet.projectDepartment || '') : '';
  const existingLeave = timesheet ? (timesheet.leaveType || '') : '';
  const existingRemarks = timesheet ? (timesheet.remarks || '') : '';

  openModal(`
    <div class="modal-header">
      <h2>${id ? 'Edit Timesheet' : 'New Timesheet'}</h2>
      <button class="modal-close-btn" onclick="closeModal()">✕</button>
    </div>
    <div class="modal-body">
      ${returnRemarks ? `<div class="return-remarks-banner"><strong>Returned:</strong> ${returnRemarks}</div>` : ''}
      <div class="form-group">
        <label for="tsRecordDate">Record Date</label>
        <input type="date" id="tsRecordDate" min="${minDate}" max="${maxDate}" value="${existingDate}" required />
      </div>
      <div class="form-group">
        <label for="tsTaskDescription">Task Description</label>
        <textarea id="tsTaskDescription" required>${existingDesc}</textarea>
      </div>
      <div class="form-group">
        <label for="tsHoursWorked">Hours Worked</label>
        <input type="number" id="tsHoursWorked" min="0.01" max="24" step="0.01" value="${existingHours}" required />
      </div>
      <div class="form-group">
        <label for="tsProjectDepartment">Project / Department</label>
        <input type="text" id="tsProjectDepartment" value="${existingProject}" />
      </div>
      <div class="form-group">
        <label for="tsLeaveType">Leave Type</label>
        <select id="tsLeaveType">
          <option value="">None</option>
          <option value="Sick_Leave" ${existingLeave === 'Sick_Leave' ? 'selected' : ''}>Sick Leave</option>
          <option value="Annual_Leave" ${existingLeave === 'Annual_Leave' ? 'selected' : ''}>Annual Leave</option>
          <option value="Emergency_Leave" ${existingLeave === 'Emergency_Leave' ? 'selected' : ''}>Emergency Leave</option>
        </select>
      </div>
      <div class="form-group">
        <label for="tsRemarks">Remarks</label>
        <textarea id="tsRemarks">${existingRemarks}</textarea>
      </div>
      <div id="tsErrorBanner" class="error-banner hidden"></div>
    </div>
    <div class="modal-footer">
      <button class="btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn-primary" id="tsSaveDraftBtn" onclick="saveTimesheet('${id || ''}', false)">Save Draft</button>
      <button class="btn-primary btn-submit" id="tsSaveSubmitBtn" onclick="saveTimesheet('${id || ''}', true)">Save &amp; Submit</button>
    </div>
  `);
}

async function saveTimesheet(id, andSubmit) {
  const recordDate = document.getElementById('tsRecordDate').value;
  const taskDescription = document.getElementById('tsTaskDescription').value.trim();
  const hoursWorked = parseFloat(document.getElementById('tsHoursWorked').value);
  const projectDepartment = document.getElementById('tsProjectDepartment').value.trim() || undefined;
  const leaveType = document.getElementById('tsLeaveType').value || undefined;
  const remarks = document.getElementById('tsRemarks').value.trim() || undefined;

  if (!recordDate || !taskDescription || isNaN(hoursWorked)) {
    showTimesheetError('Please fill in all required fields.');
    return;
  }

  const body = { recordDate, taskDescription, hoursWorked, projectDepartment, leaveType, remarks };

  const saveDraftBtn = document.getElementById('tsSaveDraftBtn');
  const saveSubmitBtn = document.getElementById('tsSaveSubmitBtn');
  saveDraftBtn.disabled = true;
  saveSubmitBtn.disabled = true;

  const saveRes = id
    ? await apiFetch(`/timesheets/${id}`, { method: 'PUT', body: JSON.stringify(body) })
    : await apiFetch('/timesheets', { method: 'POST', body: JSON.stringify(body) });

  if (!saveRes) return;

  if (!saveRes.ok) {
    const err = await saveRes.json();
    const msg = Array.isArray(err.message) ? err.message.join(', ') : (err.message || 'Failed to save timesheet.');
    showTimesheetError(msg);
    saveDraftBtn.disabled = false;
    saveSubmitBtn.disabled = false;
    return;
  }

  const saved = await saveRes.json();

  if (andSubmit) {
    const submitRes = await apiFetch(`/timesheets/${saved.id}/submit`, { method: 'PUT' });
    if (!submitRes) return;
    if (!submitRes.ok) {
      const err = await submitRes.json();
      showTimesheetError(err.message || 'Saved but failed to submit.');
      saveDraftBtn.disabled = false;
      saveSubmitBtn.disabled = false;
      return;
    }
  }

  closeModal();
  await loadMyTimesheets();
}

function showTimesheetError(msg) {
  const banner = document.getElementById('tsErrorBanner');
  if (banner) {
    banner.textContent = msg;
    banner.classList.remove('hidden');
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/js/my-timesheets.js
git commit -m "feat: add my-timesheets.js with employee create/edit/submit modal"
```

---

## Task 11: Update `index.html` — Modal Overlay + New Scripts + Modals CSS

**Files:**
- Modify: `FE/TimeSheetManagement/index.html`

- [ ] **Step 1: Replace the entire file contents**

```html
<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Timesheet Portal</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />

  <link rel="stylesheet" href="css/global.css" />
  <link rel="stylesheet" href="css/sidebar.css" />
  <link rel="stylesheet" href="css/header.css" />
  <link rel="stylesheet" href="css/dashboard.css" />
  <link rel="stylesheet" href="css/modals.css" />
</head>

<body>

  <!-- Layout Wrapper -->
  <div class="app-container">

    <!-- Sidebar -->
    <div id="sidebar"></div>

    <!-- Main Area -->
    <div class="main-area">

      <!-- Header -->
      <div id="header"></div>

      <!-- Page Content -->
      <div id="content"></div>

    </div>
  </div>

  <!-- Shared Modal Overlay -->
  <div id="modalOverlay" class="modal-overlay hidden">
    <div id="modalContent" class="modal-card"></div>
  </div>

  <script src="js/api.js"></script>
  <script src="js/auth.js"></script>
  <script src="js/dashboard.js"></script>
  <script src="js/approval-dashboard.js"></script>
  <script src="js/my-timesheets.js"></script>
  <script src="js/app.js"></script>
  <script src="js/loadComponents.js"></script>
</body>

</html>
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/index.html
git commit -m "feat: add modal overlay and new script tags to index.html"
```

---

## Task 12: End-to-End Manual Verification

- [ ] **Step 1: Start the backend**

```bash
cd "BE/timesheet-api" && npm run start:dev
```
Expected: `Application running on: http://[::1]:3001`

- [ ] **Step 2: Serve the frontend**

Open `FE/TimeSheetManagement/index.html` via VS Code Live Server or any static file server (e.g., `npx serve FE/TimeSheetManagement`). Visit `http://127.0.0.1:5500`.

Expected: Redirect to `login.html` (no token).

- [ ] **Step 3: Log in as supervisor**

Use a supervisor account (create via Swagger at `http://localhost:3001/api/docs` if needed — `POST /auth/register` with `role: "supervisor"`).

Expected:
- Redirect to `index.html`
- Header shows supervisor's name + initials circle
- Sidebar shows only "Approval Dashboard" nav item; "New Timesheet" button is hidden
- Dashboard table shows pending timesheets from direct-report employees

- [ ] **Step 4: Test Review → Approve**

Click the "Review" button on any pending row.

Expected: Modal opens with employee details, task description, history log.

Click "Approve".

Expected: Modal closes, row disappears from the table (no longer pending).

- [ ] **Step 5: Test Review → Return**

Click "Review" on another pending row. Click "Return".

Expected: Return remarks textarea appears.

Try clicking "Confirm Return" without entering remarks.

Expected: Error banner "Return remarks are required."

Enter remarks and click "Confirm Return".

Expected: Modal closes, row disappears from table.

- [ ] **Step 6: Log out and log in as employee**

Click "Sign Out" in sidebar. Log in with an employee account.

Expected:
- Header shows employee's name + initials
- Sidebar shows only "My Timesheets"; "New Timesheet" button is visible
- Employee's own timesheets table loads

- [ ] **Step 7: Create a new timesheet**

Click "New Timesheet" in the sidebar.

Expected: Create modal opens with blank form.

Try submitting with empty fields.

Expected: Error banner "Please fill in all required fields."

Fill in: record date (today), task description, hours (8). Click "Save Draft".

Expected: Modal closes, new row appears in table with status "Draft".

- [ ] **Step 8: Edit and submit**

Click "Edit" on the Draft row just created.

Expected: Modal opens pre-filled with the saved values.

Click "Save & Submit".

Expected: Modal closes, row status changes to "Submitted".

- [ ] **Step 9: Verify returned timesheet shows remarks**

Log back in as supervisor, find the employee's submitted timesheet, click "Review", click "Return" with remarks "Please fix the hours".

Log back in as employee.

Expected: The row shows status "Returned". Click "Edit".

Expected: Modal opens with a yellow banner at the top showing "Returned: Please fix the hours".

- [ ] **Step 10: Verify empty state**

Create a fresh employee account with no timesheets.

Expected: My Timesheets table shows "No timesheets found. Click 'New Timesheet' to create one."
