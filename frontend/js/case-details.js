import { apiRequest } from './api.js';
import { makeStatusBadge, makeText, showMessage } from './ui.js';

const reportId = new URLSearchParams(window.location.search).get('id');
const message = document.getElementById('case-message');
const timeline = document.getElementById('case-timeline');
const statusForm = document.getElementById('status-form');
const nextStatus = document.getElementById('next-status');
const citizenControls = document.getElementById('citizen-controls');
const editReportButton = document.getElementById('edit-report-button');
const deleteReportButton = document.getElementById('delete-report-button');
const deleteConfirmPanel = document.getElementById('delete-confirm-panel');
const confirmDeleteButton = document.getElementById('confirm-delete-button');
const cancelDeleteButton = document.getElementById('cancel-delete-button');
const editReportCard = document.getElementById('edit-report-card');
const editReportForm = document.getElementById('edit-report-form');
const cancelEditButton = document.getElementById('cancel-edit-button');
const editFormMessage = document.getElementById('edit-form-message');

let currentReport = null;

if (editReportForm) {
  const editDateField = editReportForm.elements.namedItem('incident_date');
  const localNow = new Date();
  const localToday = new Date(localNow.getTime() - localNow.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  if (editDateField) editDateField.max = localToday;
}

function openEditForm() {
  if (!currentReport || !editReportForm || !editReportCard) return;
  editReportForm.elements.namedItem('incident_type_id').value = String(currentReport.incident_type_id || '');
  editReportForm.elements.namedItem('incident_date').value = currentReport.incident_date || '';
  editReportForm.elements.namedItem('location').value = currentReport.location || '';
  editReportForm.elements.namedItem('incident_time').value = currentReport.incident_time || '';
  editReportForm.elements.namedItem('description').value = currentReport.description || '';
  showMessage(editFormMessage, '');
  if (deleteConfirmPanel) deleteConfirmPanel.hidden = true;
  editReportCard.hidden = false;
  editReportForm.elements.namedItem('location')?.focus();
}
nextStatus?.addEventListener('change', () => {
  const note = document.getElementById('status-note');
  const earlyClose = nextStatus.value === 'Closed';
  note.required = earlyClose;
  note.setCustomValidity(earlyClose && !note.value.trim() ? 'Add a note before closing this case.' : '');
});
document.getElementById('status-note')?.addEventListener('input', (event) => {
  const earlyClose = nextStatus?.value === 'Closed';
  event.currentTarget.setCustomValidity(earlyClose && !event.currentTarget.value.trim() ? 'Add a note before closing this case.' : '');
});

function renderUpdate(update) {
  const item = document.createElement('div');
  item.className = 'timeline-item';
  const marker = document.createElement('div');
  marker.className = 'timeline-marker';
  marker.append(document.createElement('span'));
  const content = document.createElement('div');
  content.className = 'timeline-content';

  const statusRow = document.createElement('div');
  statusRow.className = 'timeline-status';
  const isInitialEntry = update.old_status === null && update.new_status === 'Pending';
  if (isInitialEntry) {
    content.append(makeText('strong', 'Report submitted'));
  }
  if (update.old_status && update.new_status && update.old_status !== update.new_status) {
    statusRow.append(makeStatusBadge(update.old_status), makeText('span', '→', 'timeline-arrow'), makeStatusBadge(update.new_status));
  } else if (update.new_status) {
    statusRow.append(makeStatusBadge(update.new_status));
  } else {
    content.append(makeText('strong', 'Case note'));
  }
  if (statusRow.childElementCount) content.append(statusRow);
  if (update.note) content.append(makeText('p', update.note, 'timeline-note'));

  const meta = [];
  if (update.created_at) meta.push(update.created_at);
  if (update.officer_name) meta.push(`Recorded by ${update.officer_name}`);
  else if (isInitialEntry) meta.push('Included with the original report');
  if (meta.length) content.append(makeText('p', meta.join(' · '), 'timeline-meta'));

  item.append(marker, content);
  return item;
}

function renderUpdates(updates = []) {
  if (!updates.length) {
    timeline.replaceChildren(makeText('p', 'No updates have been recorded yet.', 'muted'));
    return;
  }
  timeline.replaceChildren(...updates.map(renderUpdate));
}

async function loadCase() {
  if (!reportId) {
    showMessage(message, 'Choose a case from My cases or the case queue to view its details.');
    return;
  }
  try {
    const report = await apiRequest(`/api/reports.php?id=${encodeURIComponent(reportId)}`);
    currentReport = report;
    document.title = `${report.reference_number || 'Case details'} · CivicShield`;
    document.getElementById('case-heading').textContent = report.incident_type || 'Case details';
    document.getElementById('case-reference').textContent = report.reference_number || 'Reference pending';
    document.getElementById('case-type').textContent = report.incident_type || '—';
    document.getElementById('case-location').textContent = report.location || '—';
    document.getElementById('case-date').textContent = [report.incident_date, report.incident_time].filter(Boolean).join(' · ') || '—';
    document.getElementById('case-description').textContent = report.description || '—';
    document.getElementById('case-status').replaceChildren(makeStatusBadge(report.status));
    renderUpdates(report.updates || []);

    if (citizenControls) {
      const canEdit = Boolean(report.can_edit);
      const canDelete = Boolean(report.can_delete);
      citizenControls.hidden = !(canEdit || canDelete);
      if (editReportButton) editReportButton.hidden = !canEdit;
      if (deleteReportButton) deleteReportButton.hidden = !canDelete;
      if (!canEdit && editReportCard) editReportCard.hidden = true;
      if (!canDelete && deleteConfirmPanel) deleteConfirmPanel.hidden = true;
      if (canEdit && window.location.hash === '#edit') openEditForm();
    }
    if (report.can_update_status) {
      const controls = document.getElementById('officer-controls');
      const select = document.getElementById('next-status');
      const allowedNext = {
        Pending: ['Under Review', 'Closed'],
        'Under Review': ['Under Investigation', 'Closed'],
        'Under Investigation': ['Resolved'],
        Resolved: ['Closed'],
        Closed: [],
      };
      const options = allowedNext[report.status] ?? [];
      select.replaceChildren(new Option('Choose a status', ''), ...options.map((status) => new Option(status, status)));
      if (!options.length) {
        showMessage(document.getElementById('status-message'), 'This case is closed and cannot be changed.');
        select.disabled = true;
        controls.querySelector('button[type="submit"]').disabled = true;
      }
      controls.hidden = false;
    }
  } catch (error) {
    showMessage(message, error.message || 'We could not load this case. Check the reference and try again.');
    timeline.replaceChildren(makeText('p', 'Case history is unavailable.', 'muted'));
  }
}

statusForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!reportId || !statusForm.reportValidity()) return;
  const statusMessage = document.getElementById('status-message');
  const values = Object.fromEntries(new FormData(statusForm));
  try {
    await apiRequest(`/api/report-status.php?id=${encodeURIComponent(reportId)}`, { method: 'PATCH', data: values });
    showMessage(statusMessage, 'Case status updated.');
    statusForm.reset();
    await loadCase();
  } catch (error) {
    showMessage(statusMessage, error.message || 'We could not save this update. Please try again.');
  }
});

editReportButton?.addEventListener('click', openEditForm);

cancelEditButton?.addEventListener('click', () => {
  if (editReportCard) editReportCard.hidden = true;
  showMessage(editFormMessage, '');
});

editReportForm?.elements.namedItem('location')?.addEventListener('input', (event) => {
  event.currentTarget.setCustomValidity('');
});
editReportForm?.elements.namedItem('description')?.addEventListener('input', (event) => {
  event.currentTarget.setCustomValidity('');
});

editReportForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!reportId) return;
  const locationField = editReportForm.elements.namedItem('location');
  const descriptionField = editReportForm.elements.namedItem('description');
  const trimmedLocation = locationField.value.trim();
  const trimmedDescription = descriptionField.value.trim();
  locationField.setCustomValidity(trimmedLocation ? '' : 'Enter a location of no more than 255 characters.');
  descriptionField.setCustomValidity(trimmedDescription.length >= 20 ? '' : 'Description must be at least 20 characters.');
  if (!editReportForm.reportValidity()) return;

  const values = Object.fromEntries(new FormData(editReportForm));
  try {
    await apiRequest(`/api/reports.php?id=${encodeURIComponent(reportId)}`, { method: 'PUT', data: values });
    if (editReportCard) editReportCard.hidden = true;
    showMessage(message, 'Your pending report has been updated.');
    if (window.location.hash === '#edit') {
      window.history.replaceState({}, '', `/case-details.html?id=${encodeURIComponent(reportId)}`);
    }
    await loadCase();
  } catch (error) {
    showMessage(editFormMessage, error.message || 'We could not update this report. Please try again.');
  }
});

deleteReportButton?.addEventListener('click', () => {
  if (editReportCard) editReportCard.hidden = true;
  if (deleteConfirmPanel) deleteConfirmPanel.hidden = false;
});

cancelDeleteButton?.addEventListener('click', () => {
  if (deleteConfirmPanel) deleteConfirmPanel.hidden = true;
});

confirmDeleteButton?.addEventListener('click', async () => {
  if (!reportId) return;
  confirmDeleteButton.disabled = true;
  try {
    await apiRequest(`/api/reports.php?id=${encodeURIComponent(reportId)}`, { method: 'DELETE' });
    window.location.href = '/my-reports.html?deleted=1';
  } catch (error) {
    confirmDeleteButton.disabled = false;
    if (deleteConfirmPanel) deleteConfirmPanel.hidden = true;
    showMessage(message, error.message || 'We could not delete this report. Please try again.');
  }
});

loadCase();
