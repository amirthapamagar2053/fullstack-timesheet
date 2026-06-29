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

