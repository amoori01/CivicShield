import { apiRequest } from './api.js';
import { makeReferencePill, makeStatusBadge, makeText, showMessage } from './ui.js';

const form = document.getElementById('report-form');
if (form) {
  const dateField = form.elements.namedItem('incident_date');
  const localNow = new Date();
  const localToday = new Date(localNow.getTime() - localNow.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  if (dateField) dateField.max = localToday;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = document.getElementById('form-message');
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    try {
      const result = await apiRequest('/api/reports.php', { method: 'POST', data: values });
      showMessage(message, `Your report has been submitted. Case reference: ${result.reference_number}.`);
      form.reset();
    } catch (error) {
      showMessage(message, error.message || 'We could not submit your report. Please try again.');
    }
  });
}

function reportCard(report) {
  const article = document.createElement('article');
  article.className = 'card';
  article.style.marginBottom = '.75rem';
  const heading = document.createElement('div');
  heading.className = 'card-header';
  const left = document.createElement('div');
  left.append(makeReferencePill(report.reference_number), makeText('h2', report.incident_type || 'Incident report'));
  left.lastChild.style.marginTop = '.6rem';
  const status = makeStatusBadge(report.status);
  heading.append(left, status);
  const details = makeText('p', [report.location, report.incident_date].filter(Boolean).join(' · '), 'muted');
  const actions = document.createElement('div');
  actions.className = 'form-actions';
  actions.style.marginTop = '.5rem';
  const link = makeText('a', 'View case updates →', 'text-button');
  link.href = `/case-details.html?id=${encodeURIComponent(report.id)}`;
  actions.append(link);
  if (report.can_edit) {
    const editLink = makeText('a', 'Edit or delete', 'text-button');
    editLink.href = `/case-details.html?id=${encodeURIComponent(report.id)}#edit`;
    actions.append(editLink);
  }
  article.append(heading, details, actions);
  return article;
}

const casesMessage = document.getElementById('cases-message');
if (casesMessage && new URLSearchParams(window.location.search).get('deleted') === '1') {
  showMessage(casesMessage, 'Your pending report has been deleted.');
  window.history.replaceState({}, '', '/my-reports.html');
}

const list = document.getElementById('reports-list');
if (list) {
  try {
    const reports = await apiRequest('/api/reports.php');
    if (Array.isArray(reports) && reports.length > 0) {
      list.replaceChildren(...reports.map(reportCard));
    }
  } catch (error) {
    showMessage(list, error.message || 'We could not load your cases. Please try again.');
  }
}

const filterButton = document.getElementById('case-filter-button');
filterButton?.addEventListener('click', async () => {
  const listTarget = document.getElementById('reports-list');
  const searchInput = document.getElementById('case-search');
  const search = searchInput?.value.trim() ?? '';
  if (search.length > 100) {
    showMessage(casesMessage, 'Search must be 100 characters or fewer.');
    searchInput?.focus();
    return;
  }
  showMessage(casesMessage, '');
  const status = document.getElementById('case-status')?.value ?? '';
  const query = new URLSearchParams({ search, status });
  try {
    const reports = await apiRequest(`/api/reports.php?${query}`);
    listTarget.replaceChildren(...(reports.length ? reports.map(reportCard) : [makeText('p', 'No cases match those filters.', 'muted')]));
  } catch (error) {
    showMessage(listTarget, error.message || 'We could not filter your cases. Please try again.');
  }
});
