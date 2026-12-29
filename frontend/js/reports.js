import { apiRequest } from './api.js';
import { makeReferencePill, makeStatusBadge, makeText, showMessage } from './ui.js';

const form = document.getElementById('report-form');
if (form) {
  const message = document.getElementById('form-message');
  const submitButton = form.querySelector('button[type="submit"]');
  const fields = {
    incident_type_id: form.elements.namedItem('incident_type_id'),
    incident_date: form.elements.namedItem('incident_date'),
    incident_time: form.elements.namedItem('incident_time'),
    location: form.elements.namedItem('location'),
    description: form.elements.namedItem('description'),
  };
  const localNow = new Date();
  const localToday = new Date(localNow.getTime() - localNow.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  if (fields.incident_date) fields.incident_date.max = localToday;

  const validators = {
    incident_type_id: () => {
      const value = fields.incident_type_id?.value ?? '';
      if (!value) return 'Choose an incident type.';
      if (!/^\d+$/.test(value) || Number(value) <= 0) return 'Choose a valid incident type.';
      return '';
    },
    incident_date: () => {
      const value = fields.incident_date?.value ?? '';
      if (!value) return 'Enter the incident date.';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Enter a valid incident date.';
      if (value > localToday) return 'Incident date cannot be in the future.';
      return '';
    },
    incident_time: () => {
      const value = fields.incident_time?.value ?? '';
      if (!value) return '';
      return /^\d{2}:\d{2}(:\d{2})?$/.test(value) ? '' : 'Enter a valid incident time.';
    },
    location: () => {
      const value = fields.location?.value.trim() ?? '';
      if (!value) return 'Enter a location.';
      if (value.length > 255) return 'Location must be 255 characters or fewer.';
      return '';
    },
    description: () => {
      const value = fields.description?.value.trim() ?? '';
      if (!value) return 'Enter a description.';
      if (value.length < 20) return 'Description must be at least 20 characters.';
      if (value.length > 5000) return 'Description must be 5000 characters or fewer.';
      return '';
    },
  };

  const setFieldError = (field, text) => {
    if (!field) return;
    const error = document.getElementById(`${field.id}-error`);
    if (error) {
      error.textContent = text;
      error.hidden = !text;
    }
    if (text) {
      field.setAttribute('aria-invalid', 'true');
      field.setCustomValidity(text);
    } else {
      field.removeAttribute('aria-invalid');
      field.setCustomValidity('');
    }
  };

  const validateField = (name) => {
    const field = fields[name];
    if (!field) return '';
    const error = validators[name]?.() ?? '';
    setFieldError(field, error);
    return error;
  };

  const validateAll = () => {
    let firstInvalid = null;
    Object.keys(fields).forEach((name) => {
      if (validateField(name) && !firstInvalid) firstInvalid = fields[name];
    });
    return firstInvalid;
  };

  Object.entries(fields).forEach(([name, field]) => {
    if (!field) return;
    const events = field.tagName === 'SELECT' ? ['change', 'blur'] : ['input', 'change', 'blur'];
    events.forEach((eventName) => field.addEventListener(eventName, () => validateField(name)));
  });

  const fieldMatchers = [
    [/incident type/i, 'incident_type_id'],
    [/date/i, 'incident_date'],
    [/time/i, 'incident_time'],
    [/location/i, 'location'],
    [/description/i, 'description'],
  ];

  const showServerErrors = (errors) => {
    Object.keys(fields).forEach((name) => setFieldError(fields[name], ''));
    const list = Array.isArray(errors)
      ? errors
      : errors && typeof errors === 'object'
        ? Object.values(errors).flatMap((value) => (Array.isArray(value) ? value : [value]))
        : [];
    const unmatched = [];
    let firstInvalid = null;
    list.forEach((raw) => {
      const text = String(raw ?? '').trim();
      if (!text) return;
      const match = fieldMatchers.find(([pattern]) => pattern.test(text));
      const field = match ? fields[match[1]] : null;
      if (field) {
        setFieldError(field, text);
        if (!firstInvalid) firstInvalid = field;
      } else {
        unmatched.push(text);
      }
    });
    return { firstInvalid, unmatched };
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    showMessage(message, '');
    const firstInvalid = validateAll();
    if (firstInvalid) {
      showMessage(message, 'Please fix the highlighted fields.');
      firstInvalid.focus();
      return;
    }
    const values = Object.fromEntries(new FormData(form));
    if (submitButton) submitButton.disabled = true;
    try {
      const result = await apiRequest('/api/reports.php', { method: 'POST', data: values });
      showMessage(message, `Your report has been submitted. Case reference: ${result.reference_number}.`);
      form.reset();
      Object.keys(fields).forEach((name) => setFieldError(fields[name], ''));
    } catch (error) {
      const { firstInvalid: serverInvalid, unmatched } = showServerErrors(error.errors);
      const fallback = error.message || 'We could not submit your report. Please try again.';
      showMessage(message, unmatched.length ? unmatched.join(' ') : (serverInvalid ? 'Please fix the highlighted fields.' : fallback));
      if (serverInvalid) serverInvalid.focus();
    } finally {
      if (submitButton) submitButton.disabled = false;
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
