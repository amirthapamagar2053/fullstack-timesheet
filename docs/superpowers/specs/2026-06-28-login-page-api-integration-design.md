# Login Page & API Integration Design

**Date:** 2026-06-28  
**Scope:** Login page (Option A — separate `login.html`) + replace static JSON with live API calls on the dashboard, with role-aware timesheet fetching.

---

## 1. Architecture & Files

### New Files
| File | Purpose |
|---|---|
| `FE/TimeSheetManagement/login.html` | Standalone login page — no sidebar/header |
| `FE/TimeSheetManagement/css/login.css` | Login-specific styles (centered card, form, error banner) |
| `FE/TimeSheetManagement/js/auth.js` | Form submit handler, POST /auth/login, token storage, logout() |
| `FE/TimeSheetManagement/js/api.js` | Fetch wrapper: attaches Bearer token, redirects to login on 401 |

### Modified Files
| File | Change |
|---|---|
| `BE/timesheet-api/src/main.ts` | Add `app.enableCors()` before `app.listen()` |
| `FE/TimeSheetManagement/app.js` | Auth guard on load + role-aware API fetch replacing static JSON |
| `FE/TimeSheetManagement/index.html` | Add `<script>` tags for `auth.js` and `api.js` |

---

## 2. Auth Flow

### Login (`login.html`)
1. On page load: if `localStorage.getItem('access_token')` exists, redirect to `index.html` immediately.
2. User submits email + password.
3. `auth.js` calls `POST http://localhost:3001/auth/login` with `{ email, password }`.
4. **Success (200):** Store `access_token` in `localStorage`. Decode JWT payload via `atob()` to extract `{ role }`. Redirect to `index.html`.
5. **Failure (401):** Show inline error — "Invalid email or password."
6. **Network error:** Show inline error — "Unable to reach server. Try again."
7. Button shows loading state ("Signing in…") while request is in flight; re-enabled on error.

### Dashboard guard (`app.js`)
1. First line on load: if no `access_token` in `localStorage`, `window.location = 'login.html'`.
2. After `componentsLoaded` event fires, decode token to read `role`.
3. Fetch timesheets based on role:
   - `supervisor` → `GET http://localhost:3001/timesheets/pending`
   - `employee` → `GET http://localhost:3001/timesheets`
4. Map API response array to `timesheetData.records` using the field mapping below.
5. Call existing `renderDashboard()` — no changes needed to that function.

### API Response → Dashboard Field Mapping

`renderDashboard()` expects each record to have `{ employee, period, project, hours, status }`. The API returns different field names:

| Dashboard field | Supervisor (`/timesheets/pending`) | Employee (`/timesheets`) |
|---|---|---|
| `employee` | `item.employee.name` | `"Me"` (own records) |
| `period` | `item.recordDate` formatted as `MMM D, YYYY` | same |
| `project` | `item.projectDepartment` | same |
| `hours` | `item.hoursWorked` | same |
| `status` | map `Submitted→Pending`, pass others as-is | same |

The status display mapping (`Submitted` → `"Pending"`) is needed because the dashboard CSS and action buttons check for `item.status === "Pending"` and the API enum uses `Submitted` for the same state.

### 401 handling (`api.js`)
- Any response with status 401: clear `localStorage`, `window.location = 'login.html'`.

### Logout
- `auth.js` exposes `logout()`: clears `localStorage`, redirects to `login.html`.
- Wired to header logout button (added to `header.html` if not already present).

---

## 3. API Layer (`api.js`)

```js
// Thin wrapper — attaches Bearer token, handles 401 globally
async function apiFetch(path, options = {}) {
  const token = localStorage.getItem('access_token');
  const res = await fetch(`http://localhost:3001${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (res.status === 401) {
    localStorage.clear();
    window.location = 'login.html';
    return;
  }
  return res;
}
```

---

## 4. Login Page UI

- Background: `#f7f9fb` (matches existing global CSS)
- Centered card: white, `border-radius: 12px`, subtle box-shadow
- Header: "Timesheet Portal" title
- Fields: Email, Password (with show/hide toggle via eye icon)
- Button: full-width "Sign In", loading state text "Signing in…"
- Error banner: red-tinted inline block below the button
- Font: Inter (already loaded via Google Fonts in `global.css` — `login.html` loads it independently too)

---

## 5. Backend Change

In `BE/timesheet-api/src/main.ts`, add before `app.listen()`:
```ts
app.enableCors(); // allows all origins in development
```

---

## 6. Error Handling Matrix

| Scenario | Behavior |
|---|---|
| Wrong credentials (401) | Inline error: "Invalid email or password" |
| Network error on login | Inline error: "Unable to reach server. Try again." |
| 401 on any dashboard API call | Clear token → redirect to `login.html` |
| No token on dashboard load | Redirect to `login.html` immediately |
| API returns empty array | Dashboard renders with 0 records (existing empty-state behavior) |

---

## 7. Out of Scope

- Registration page
- Remember me / refresh tokens
- Role-based dashboard UI differences (both roles use the same table layout)
- Token expiry UI warning
