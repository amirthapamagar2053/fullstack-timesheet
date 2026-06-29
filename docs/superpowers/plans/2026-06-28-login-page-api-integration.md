# Login Page & API Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a standalone login page that authenticates against the NestJS backend and replaces static JSON on the dashboard with live API data.

**Architecture:** A new `login.html` entry point handles auth; `index.html` (dashboard) is guarded by a token check on load. A thin `api.js` wrapper attaches the Bearer token to all requests and handles global 401 redirects. The dashboard fetches from role-aware endpoints (`/timesheets/pending` for supervisors, `/timesheets` for employees) and maps API fields to the shape expected by the existing `renderDashboard()` function.

**Tech Stack:** Vanilla HTML/CSS/JS (no bundler), NestJS backend on `http://localhost:3001`, JWT stored in `localStorage`, Material Symbols + Inter font (already loaded).

---

## File Map

| Action | File | Responsibility |
|---|---|---|
| Modify | `BE/timesheet-api/src/main.ts` | Add `app.enableCors()` |
| Create | `FE/TimeSheetManagement/js/api.js` | Fetch wrapper with Bearer token + 401 redirect |
| Create | `FE/TimeSheetManagement/css/login.css` | Login page styles |
| Create | `FE/TimeSheetManagement/js/auth.js` | Login form logic, token storage, `logout()` |
| Create | `FE/TimeSheetManagement/login.html` | Standalone login page |
| Modify | `FE/TimeSheetManagement/js/app.js` | Auth guard + live API fetch replacing static JSON |
| Modify | `FE/TimeSheetManagement/index.html` | Add `<script>` tags for `api.js` and `auth.js` |
| Modify | `FE/TimeSheetManagement/pages/sidebar.html` | Wire "Sign Out" link to `logout()` |

---

## Task 1: Enable CORS on the Backend

**Files:**
- Modify: `BE/timesheet-api/src/main.ts`

- [ ] **Step 1: Open `main.ts` and add `enableCors` before `listen`**

Replace the existing `bootstrap` function body so it reads:

```ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('Timesheet Management API')
    .setDescription('REST API for the HR Timesheet Management System. Authenticate via POST /auth/login to get a Bearer token, then click Authorize.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));

  await app.listen(process.env.PORT ?? 3001);
  console.log(`Application running on: ${await app.getUrl()}`);
  console.log(`Swagger docs available at: ${await app.getUrl()}/api/docs`);
}

bootstrap();
```

- [ ] **Step 2: Restart the backend and verify CORS header is present**

```bash
cd "BE/timesheet-api" && npm run start:dev
```

In a separate terminal:
```bash
curl -s -o /dev/null -w "%{http_code}" -X OPTIONS http://localhost:3001/auth/login \
  -H "Origin: http://127.0.0.1:5500" \
  -H "Access-Control-Request-Method: POST"
```
Expected output: `204` (or `200`). If you see `Access-Control-Allow-Origin` in the response headers, CORS is working.

- [ ] **Step 3: Commit**

```bash
git add BE/timesheet-api/src/main.ts
git commit -m "feat: enable CORS on NestJS backend for FE integration"
```

---

## Task 2: Create `api.js` — Fetch Wrapper

**Files:**
- Create: `FE/TimeSheetManagement/js/api.js`

- [ ] **Step 1: Create the file**

```js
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
    window.location.replace('login.html');
    return null;
  }
  return res;
}
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/js/api.js
git commit -m "feat: add api.js fetch wrapper with Bearer token and 401 redirect"
```

---

## Task 3: Create `login.css` — Login Page Styles

**Files:**
- Create: `FE/TimeSheetManagement/css/login.css`

- [ ] **Step 1: Create the file**

```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html,
body {
  height: 100%;
  font-family: "Inter", sans-serif;
  background: #f7f9fb;
  color: #191c1e;
}

.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.login-card {
  background: #ffffff;
  border: 1px solid #dfe3ea;
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(15, 23, 42, 0.07);
  padding: 40px 36px;
  width: 100%;
  max-width: 400px;
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 28px;
}

.brand-icon {
  font-size: 28px;
  color: #123b9f;
}

.login-brand h1 {
  font-size: 20px;
  font-weight: 700;
  color: #111827;
  letter-spacing: -0.01em;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

.form-group input {
  height: 40px;
  border: 1px solid #cfd6e4;
  border-radius: 6px;
  padding: 0 12px;
  font-size: 14px;
  font-family: inherit;
  color: #111827;
  background: #fff;
  outline: none;
  transition: border-color 0.15s;
  width: 100%;
}

.form-group input:focus {
  border-color: #4f6fd0;
  box-shadow: 0 0 0 3px rgba(79, 111, 208, 0.1);
}

.password-field {
  position: relative;
  display: flex;
  align-items: center;
}

.password-field input {
  padding-right: 42px;
}

.toggle-password {
  position: absolute;
  right: 10px;
  background: none;
  border: none;
  cursor: pointer;
  color: #6b7280;
  display: flex;
  align-items: center;
  padding: 0;
  line-height: 1;
}

.toggle-password:hover {
  color: #374151;
}

.toggle-password .material-symbols-outlined {
  font-size: 20px;
}

.error-banner {
  background: #fef2f2;
  border: 1px solid #f9c5c5;
  border-radius: 6px;
  color: #b42318;
  font-size: 13px;
  font-weight: 500;
  padding: 10px 14px;
}

.error-banner.hidden {
  display: none;
}

.submit-btn {
  height: 42px;
  background: #123b9f;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s;
  margin-top: 4px;
}

.submit-btn:hover:not(:disabled) {
  background: #0f3080;
}

.submit-btn:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/css/login.css
git commit -m "feat: add login page styles"
```

---

## Task 4: Create `auth.js` — Login Logic & Logout

**Files:**
- Create: `FE/TimeSheetManagement/js/auth.js`

- [ ] **Step 1: Create the file**

```js
if (localStorage.getItem('access_token')) {
  window.location.replace('index.html');
}

function logout() {
  localStorage.clear();
  window.location.replace('login.html');
}

const form = document.getElementById('loginForm');

if (form) {
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const submitBtn = document.getElementById('submitBtn');
  const errorBanner = document.getElementById('errorBanner');
  const eyeIcon = document.getElementById('eyeIcon');
  const togglePasswordBtn = document.querySelector('.toggle-password');

  togglePasswordBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    eyeIcon.textContent = isPassword ? 'visibility_off' : 'visibility';
  });

  function showError(msg) {
    errorBanner.textContent = msg;
    errorBanner.classList.remove('hidden');
  }

  function hideError() {
    errorBanner.classList.add('hidden');
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    submitBtn.textContent = loading ? 'Signing in…' : 'Sign In';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();
    setLoading(true);

    try {
      const res = await fetch('http://localhost:3001/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput.value.trim(),
          password: passwordInput.value,
        }),
      });

      if (res.status === 401) {
        showError('Invalid email or password.');
        setLoading(false);
        return;
      }

      if (!res.ok) {
        showError('Something went wrong. Please try again.');
        setLoading(false);
        return;
      }

      const { access_token } = await res.json();
      localStorage.setItem('access_token', access_token);
      window.location.replace('index.html');
    } catch {
      showError('Unable to reach server. Try again.');
      setLoading(false);
    }
  });
}
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/js/auth.js
git commit -m "feat: add auth.js with login form logic and logout function"
```

---

## Task 5: Create `login.html` — Login Page

**Files:**
- Create: `FE/TimeSheetManagement/login.html`

- [ ] **Step 1: Create the file**

```html
<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sign In — Timesheet Portal</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="css/login.css" />
</head>

<body>
  <div class="login-page">
    <div class="login-card">

      <div class="login-brand">
        <span class="material-symbols-outlined brand-icon">schedule</span>
        <h1>Timesheet Portal</h1>
      </div>

      <form id="loginForm" class="login-form" novalidate>

        <div class="form-group">
          <label for="email">Email</label>
          <input
            type="email"
            id="email"
            name="email"
            placeholder="you@company.com"
            required
            autocomplete="email"
          />
        </div>

        <div class="form-group">
          <label for="password">Password</label>
          <div class="password-field">
            <input
              type="password"
              id="password"
              name="password"
              placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
              required
              autocomplete="current-password"
            />
            <button type="button" class="toggle-password" aria-label="Toggle password visibility">
              <span class="material-symbols-outlined" id="eyeIcon">visibility</span>
            </button>
          </div>
        </div>

        <div id="errorBanner" class="error-banner hidden" role="alert"></div>

        <button type="submit" id="submitBtn" class="submit-btn">Sign In</button>

      </form>
    </div>
  </div>

  <script src="js/auth.js"></script>
</body>

</html>
```

- [ ] **Step 2: Open `login.html` in a browser (via Live Server or direct file) and verify the page renders correctly**

Expected: Centered white card, "Timesheet Portal" title with clock icon, email + password fields, "Sign In" button, no console errors.

- [ ] **Step 3: Commit**

```bash
git add FE/TimeSheetManagement/login.html
git commit -m "feat: add login.html standalone login page"
```

---

## Task 6: Update `app.js` — Auth Guard + Live API Fetch

**Files:**
- Modify: `FE/TimeSheetManagement/js/app.js`

- [ ] **Step 1: Replace the entire contents of `app.js`**

```js
if (!localStorage.getItem('access_token')) {
  window.location.replace('login.html');
}

function decodeJwtPayload(token) {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(base64));
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function mapTimesheets(records, role) {
  return records.map((item) => ({
    employee: role === 'supervisor' ? item.employee.name : 'Me',
    period: formatDate(item.recordDate),
    project: item.projectDepartment || '—',
    hours: Number(item.hoursWorked),
    status: item.status === 'Submitted' ? 'Pending' : item.status,
  }));
}

let timesheetData = { summary: {}, records: [] };

async function loadData() {
  const token = localStorage.getItem('access_token');
  const { role } = decodeJwtPayload(token);
  const path = role === 'supervisor' ? '/timesheets/pending' : '/timesheets';
  const res = await apiFetch(path);
  if (!res) return;
  const raw = await res.json();
  timesheetData = { summary: {}, records: mapTimesheets(raw, role) };
}

function renderApp() {
  renderDashboard();
}

document.addEventListener('componentsLoaded', async () => {
  await loadData();
  renderApp();
});
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/js/app.js
git commit -m "feat: replace static JSON load with live API fetch and add auth guard"
```

---

## Task 7: Update `index.html` — Add Script Tags

**Files:**
- Modify: `FE/TimeSheetManagement/index.html`

- [ ] **Step 1: Add `api.js` and `auth.js` before the existing scripts**

Replace the `<script>` block at the bottom of `<body>` from:

```html
  <script src="js/dashboard.js"></script>
  <script src="js/app.js"></script>
  <script src="js/loadComponents.js"></script>
```

To:

```html
  <script src="js/api.js"></script>
  <script src="js/auth.js"></script>
  <script src="js/dashboard.js"></script>
  <script src="js/app.js"></script>
  <script src="js/loadComponents.js"></script>
```

`api.js` must be first (defines `apiFetch` used by `app.js`). `auth.js` second (defines `logout` used by the sidebar).

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/index.html
git commit -m "feat: add api.js and auth.js script tags to index.html"
```

---

## Task 8: Wire Logout in `sidebar.html`

**Files:**
- Modify: `FE/TimeSheetManagement/pages/sidebar.html`

- [ ] **Step 1: Update the "Sign Out" anchor to call `logout()`**

Replace:

```html
    <a href="#" class="footer-link">
      <span class="material-symbols-outlined nav-icon">logout</span>
      <span>Sign Out</span>
    </a>
```

With:

```html
    <a href="#" class="footer-link" onclick="event.preventDefault(); logout();">
      <span class="material-symbols-outlined nav-icon">logout</span>
      <span>Sign Out</span>
    </a>
```

- [ ] **Step 2: Commit**

```bash
git add FE/TimeSheetManagement/pages/sidebar.html
git commit -m "feat: wire Sign Out link to logout() in sidebar"
```

---

## Task 9: End-to-End Manual Verification

- [ ] **Step 1: Start the backend**

```bash
cd "BE/timesheet-api" && npm run start:dev
```

Expected console output:
```
Application running on: http://[::1]:3001
Swagger docs available at: http://[::1]:3001/api/docs
```

- [ ] **Step 2: Serve the frontend**

Open `FE/TimeSheetManagement/login.html` via Live Server (VS Code extension) or any static file server. The URL will be something like `http://127.0.0.1:5500/login.html`.

- [ ] **Step 3: Test wrong credentials**

Enter any email + wrong password. Click "Sign In".
Expected: Button shows "Signing in…" briefly, then error banner appears: "Invalid email or password."

- [ ] **Step 4: Test network error**

Stop the backend (`Ctrl+C`), then try to log in.
Expected: Error banner: "Unable to reach server. Try again."

Restart the backend before the next step.

- [ ] **Step 5: Test successful login as supervisor**

Use a supervisor account (created via `POST /auth/register` with `role: "supervisor"` if needed — see Swagger at `http://localhost:3001/api/docs`).
Enter valid credentials. Click "Sign In".
Expected: Redirect to `index.html`, dashboard loads, table shows pending timesheets from direct reports fetched from `/timesheets/pending`.

- [ ] **Step 6: Test successful login as employee**

Log out (click "Sign Out" in sidebar), log in with an employee account.
Expected: Dashboard loads, table shows own timesheets from `/timesheets`.

- [ ] **Step 7: Test 401 guard**

Clear `localStorage` manually (DevTools → Application → Local Storage → Clear All), then navigate directly to `index.html`.
Expected: Immediate redirect to `login.html`.

- [ ] **Step 8: Test already-logged-in redirect**

While logged in, navigate directly to `login.html`.
Expected: Immediate redirect to `index.html` (no login form shown).

- [ ] **Step 9: Test logout**

While logged in on the dashboard, click "Sign Out" in the sidebar.
Expected: Redirect to `login.html`, `access_token` no longer in `localStorage`.
