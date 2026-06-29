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
  const titles = { 'my-timesheets': 'My Timesheets', 'approval-dashboard': 'Approval Dashboard' };
  const h1 = document.querySelector('.header-title h1');
  if (h1 && titles[viewName]) h1.textContent = titles[viewName];
  await view.init();
}

loadAllComponents();
