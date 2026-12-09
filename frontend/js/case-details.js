import { apiRequest } from './api.js';
import { makeStatusBadge, makeText, showMessage } from './ui.js';

const reportId = new URLSearchParams(window.location.search).get('id');
const message = document.getElementById('case-message');
const timeline = document.getElementById('case-timeline');
const statusForm = document.getElementById('status-form');
const nextStatus = document.getElementById('next-status');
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

function renderUpdates(updates = []) {
  if (!updates.length) {
    timeline.replaceChildren(makeText('p', 'No updates have been recorded yet.', 'muted'));
    return;
  }
  timeline.replaceChildren(...updates.map((update) => {
    const item = document.createElement('div');
    item.className = 'timeline-item';
    const marker = document.createElement('div');
    marker.className = 'timeline-marker';
    marker.append(document.createElement('span'));
    const content = document.createElement('div');
    content.className = 'timeline-content';
    if (update.new_status) content.append(makeStatusBadge(update.new_status));
    else content.append(makeText('strong', 'Case note'));
    if (update.note) content.append(makeText('p', update.note));
    if (update.created_at) content.append(makeText('p', update.created_at));
    item.append(marker, content);
    return item;
  }));
}

async function loadCase() {
  if (!reportId) {
    showMessage(message, 'Choose a case from My cases or the case queue to view its details.');
    return;
  }
  try {
    const report = await apiRequest(`/api/reports.php?id=${encodeURIComponent(reportId)}`);
    document.title = `${report.reference_number || 'Case details'} · CivicShield`;
    document.getElementById('case-heading').textContent = report.incident_type || 'Case details';
    document.getElementById('case-reference').textContent = report.reference_number || 'Reference pending';
    document.getElementById('case-type').textContent = report.incident_type || '—';
    document.getElementById('case-location').textContent = report.location || '—';
    document.getElementById('case-date').textContent = [report.incident_date, report.incident_time].filter(Boolean).join(' · ') || '—';
    document.getElementById('case-description').textContent = report.description || '—';
    document.getElementById('case-status').replaceChildren(makeStatusBadge(report.status));
    renderUpdates(report.updates || []);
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

loadCase();
