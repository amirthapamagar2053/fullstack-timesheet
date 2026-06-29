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
        <td>${escapeHtml(item.projectDepartment) || '—'}</td>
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
      ${returnRemarks ? `<div class="return-remarks-banner"><strong>Returned:</strong> ${escapeHtml(returnRemarks)}</div>` : ''}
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

  if (!recordDate || !taskDescription || isNaN(hoursWorked) || hoursWorked <= 0 || hoursWorked > 24) {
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

  if (!saveRes) {
    showTimesheetError('Unable to reach server. Try again.');
    saveDraftBtn.disabled = false;
    saveSubmitBtn.disabled = false;
    return;
  }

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
    if (!submitRes) {
      showTimesheetError('Unable to reach server. Try again.');
      saveDraftBtn.disabled = false;
      saveSubmitBtn.disabled = false;
      return;
    }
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
