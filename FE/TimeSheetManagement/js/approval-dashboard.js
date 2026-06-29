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
          by ${escapeHtml(log.actor.name)} on ${formatDate(log.createdAt)}
          ${log.comments ? `<div class="log-comments">${escapeHtml(log.comments)}</div>` : ''}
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
        <dt>Employee</dt><dd>${escapeHtml(ts.employee.name)}</dd>
        <dt>Date</dt><dd>${formatDate(ts.recordDate)}</dd>
        <dt>Project</dt><dd>${escapeHtml(ts.projectDepartment) || '—'}</dd>
        <dt>Hours</dt><dd>${Number(ts.hoursWorked).toFixed(1)}</dd>
        <dt>Task</dt><dd>${escapeHtml(ts.taskDescription)}</dd>
        ${ts.remarks ? `<dt>Remarks</dt><dd>${escapeHtml(ts.remarks)}</dd>` : ''}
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
  if (!res) {
    showReviewError('Unable to reach server. Try again.');
    approveBtn.disabled = false;
    returnBtn.disabled = false;
    approveBtn.textContent = 'Approve';
    return;
  }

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
  if (!res) {
    showReviewError('Unable to reach server. Try again.');
    returnBtn.disabled = false;
    approveBtn.disabled = false;
    returnBtn.textContent = 'Confirm Return';
    return;
  }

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
