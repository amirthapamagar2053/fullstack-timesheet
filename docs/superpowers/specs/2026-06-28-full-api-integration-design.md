# Full API Integration Design

**Date:** 2026-06-28
**Scope:** Wire all remaining backend APIs into the UI — employee create/edit/submit workflow + supervisor approve/return workflow — with role-aware navigation and a shared modal pattern.

---

## 1. Context

The previous plan (login page + dashboard data fetch) is fully implemented. The following backend APIs remain unintegrated:

| API | Role |
|---|---|
| `POST /timesheets` | Employee — create draft |
| `PUT /timesheets/:id` | Employee — edit draft or returned |
| `PUT /timesheets/:id/submit` | Employee — submit draft |
| `GET /timesheets/:id` | Both — full detail for review modal |
| `PUT /timesheets/:id/approve` | Supervisor |
| `PUT /timesheets/:id/return` | Supervisor — requires remarks |

---

## 2. Architecture & File Map

### New Files

| File | Purpose |
|---|---|
| `FE/TimeSheetManagement/pages/my-timesheets.html` | Employee view — table of own timesheets + summary cards |
| `FE/TimeSheetManagement/css/modals.css` | Shared modal styles (overlay, card, form, buttons) |
| `FE/TimeSheetManagement/js/my-timesheets.js` | Fetch/render employee timesheets, drive create/edit/submit modal |
| `FE/TimeSheetManagement/js/approval-dashboard.js` | Supervisor table rendering + review modal logic |

### Modified Files

| File | Change |
|---|---|
| `FE/TimeSheetManagement/js/app.js` | Becomes the router — role detection, default view, nav click handler |
| `FE/TimeSheetManagement/js/loadComponents.js` | Add `loadView(viewName)` to swap `#content` partial without reloading sidebar/header |
| `FE/TimeSheetManagement/js/dashboard.js` | Remove inline render logic that moves to `approval-dashboard.js` |
| `FE/TimeSheetManagement/pages/sidebar.html` | Add `data-view` attributes to nav items |
| `FE/TimeSheetManagement/pages/header.html` | Replace hardcoded avatar img with initials badge; add user name display |
| `FE/TimeSheetManagement/index.html` | Add `<script>` tags for new JS files; add modal container div |
| `BE/timesheet-api/src/auth/auth.service.ts` | Add `name` to JWT sign payload |

---

## 3. View Routing

`app.js` reads `role` from the JWT payload on every load.

| Role | Default view | Nav items shown |
|---|---|---|
| `employee` | `my-timesheets` | My Timesheets only |
| `supervisor` | `approval-dashboard` | Approval Dashboard only |

The "New Timesheet" button in the sidebar is shown for `employee` and hidden for `supervisor` via JS on load.

`loadView(viewName)` fetches the relevant HTML partial into `#content` and then calls the view's init function (`initMyTimesheets()` or `initApprovalDashboard()`).

---

## 4. Employee — "My Timesheets" View

### 4.1 List

**Fetch:** `GET /timesheets` → array of timesheet records.

**Table columns:** Period | Project | Hours | Status | Action

**Status chips and actions per row:**

| Status | Chip colour | Action column |
|---|---|---|
| `Draft` | Grey | "Edit" button → opens edit modal |
| `Submitted` | Blue | — (locked) |
| `Approved` | Green | — (locked) |
| `Returned` | Red | "Edit" button → opens edit modal with return remarks banner |

**Summary cards** (top of view):
- Total timesheets (count of all records)
- Pending (count of Submitted)
- Approved (count of Approved)

### 4.2 Create/Edit Modal

Opened by:
- "New Timesheet" button in sidebar → blank form (create mode)
- "Edit" button on a Draft or Returned row → pre-filled form (edit mode)

**Fields:**

| Field | Input type | Rules |
|---|---|---|
| Record Date | `<input type="date">` | Required; JS prevents future dates and dates >7 days past |
| Task Description | `<textarea>` | Required |
| Hours Worked | `<input type="number">` | Required; 0.01–24 |
| Project / Department | `<input type="text">` | Optional |
| Leave Type | `<select>` (None / Sick_Leave / Annual_Leave / Emergency_Leave) | Optional |
| Remarks | `<textarea>` | Optional |

If the row status is `Returned`, show a yellow info banner at the top of the modal displaying the return remarks from the latest `approvalLogs` entry (fetched via `GET /timesheets/:id`).

**Modal action buttons:**

- **Save Draft** → `POST /timesheets` (create) or `PUT /timesheets/:id` (edit) → close modal, reload list
- **Save & Submit** → same save call, then `PUT /timesheets/:id/submit` on success → close modal, reload list

On any API error: show inline error banner inside modal, re-enable buttons.

---

## 5. Supervisor — Review Modal

### 5.1 Trigger

Clicking the "Review" button on an approval dashboard row calls `GET /timesheets/:id` to load full detail, then opens the modal.

### 5.2 Modal Content

- Employee name, record date, project, hours worked
- Task description
- Remarks (if present)
- Approval history log (from `approvalLogs` — actor name, action, timestamp, comments)

### 5.3 Actions

- **Approve** → `PUT /timesheets/:id/approve` → close modal, reload pending list
- **Return** → reveals a required remarks `<textarea>` in the modal → **Confirm Return** → `PUT /timesheets/:id/return` with `{ comments }` → close modal, reload pending list

While a call is in flight: buttons disabled, show loading text. On error: inline error banner inside modal.

---

## 6. Shared Modal Pattern

- Single `#modalOverlay` div appended to `<body>` in `index.html`; content injected by JS before opening
- Backdrop click → close; `Escape` key → close
- Closing: clear modal content, hide overlay
- One modal open at a time (opening a new one closes any existing)
- All modal styles live in `css/modals.css`

---

## 7. Header User Display

The current JWT payload is `{ sub, email, role }` — no `name`. Add `name` to the token in `auth.service.ts`:

```ts
const token = this.jwt.sign({ sub: user.id, email: user.email, role: user.role, name: user.name });
```

Replace the hardcoded `<img>` avatar in `header.html` with:

```html
<div class="avatar-initials" id="userAvatar"></div>
<span class="user-name" id="userName"></span>
```

`app.js` decodes the JWT on load and populates these from `payload.name` using the existing `getInitials()` function.

---

## 8. Error Handling Matrix

| Scenario | Behavior |
|---|---|
| `POST /timesheets` 400 (date out of range) | "Date must be within the last 7 days" in modal |
| `POST /timesheets` 400 (no supervisor assigned) | "Your account has no supervisor assigned. Contact admin." in modal |
| `PUT /timesheets/:id` 403 (not owner) | "You don't have permission to edit this timesheet." |
| `PUT /timesheets/:id/submit` 400 (not Draft) | "This timesheet cannot be submitted." |
| `PUT /timesheets/:id/approve` 400 (not Submitted) | "This timesheet cannot be approved." |
| `PUT /timesheets/:id/return` 400 (not Submitted) | "This timesheet cannot be returned." |
| Any 401 | `api.js` clears token → redirects to `login.html` |
| Network error on any call | "Unable to reach server. Try again." in modal |
| Empty list (no timesheets) | Empty state row: "No timesheets found." |

---

## 9. Out of Scope

- Registration page (`POST /auth/register`) — user accounts managed outside the UI
- Pagination (backend returns all records; UI shows all)
- Search / filter functionality (filter UI buttons remain non-functional stubs)
- Token refresh / expiry warnings
- Mobile responsive sidebar toggle
