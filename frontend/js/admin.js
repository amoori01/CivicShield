import { apiRequest } from './api.js';
import { makeReferencePill, makeStatusBadge, makeText, showMessage } from './ui.js';

const message = document.getElementById('admin-message');
let assignmentReports = [];

function renderReportRows(reports = []) {
  const table = document.querySelector('#admin-reports tbody');
  if (!table) return;
  if (!reports.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 6;
    cell.append(makeText('p', 'No reports are waiting for review.', 'muted'));
    row.append(cell);
    table.replaceChildren(row);
    return;
  }
  table.replaceChildren(...reports.slice(0, 8).map((report) => {
    const row = document.createElement('tr');
    const reference = document.createElement('td');
    reference.append(makeReferencePill(report.reference_number));
    const type = makeText('td', report.incident_type || '—');
    const location = makeText('td', report.location || '—');
    const status = document.createElement('td');
    status.append(makeStatusBadge(report.status));
    const assignment = makeText('td', report.officer_name || 'Unassigned');
    const received = makeText('td', report.created_at || '—');
    row.append(reference, type, location, status, assignment, received);
    return row;
  }));
}

function addBarList(container, entries, total) {
  if (!container || !Array.isArray(entries) || !entries.length) return;
  const list = document.createElement('div');
  list.className = 'bar-list';
  entries.forEach((entry) => {
    const row = document.createElement('div');
    row.className = 'bar-row';
    const meta = document.createElement('div');
    meta.className = 'bar-meta';
    meta.append(makeText('span', entry.name), makeText('strong', String(entry.total)));
    const track = document.createElement('div');
    track.className = 'bar-track';
    track.setAttribute('role', 'img');
    track.setAttribute('aria-label', `${entry.name}: ${entry.total} of ${total}`);
    const fill = document.createElement('span');
    fill.className = 'bar-fill';
    fill.style.width = `${total ? Math.max(2, (Number(entry.total) / total) * 100) : 0}%`;
    track.append(fill);
    row.append(meta, track);
    list.append(row);
  });
  container.replaceChildren(list);
}

function fillSelect(select, items, label, valueKey, textKey) {
  if (!select) return;
  select.replaceChildren(new Option(label, ''), ...items.map((item) => new Option(item[textKey], String(item[valueKey]))));
}

managementActions();
loadOverview();
loadReports();
loadOfficers();
loadUsers();
loadIncidentTypes();
bindIncidentTypeActions();

function managementActions() {
  const actions = [
    { button: 'add-officer-button', form: 'officer-form-panel', endpoint: '/api/users.php', message: 'officer-form-message', success: 'Officer account created.' },
    { button: 'add-type-button', form: 'incident-type-form', endpoint: '/api/incident-types.php', message: 'type-form-message', success: 'Incident type added.' },
  ];
  actions.forEach(({ button: buttonId, form: formId, endpoint, message: messageId, success }) => {
    const button = document.getElementById(buttonId);
    const form = document.getElementById(formId);
    button?.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      form.hidden = expanded;
      if (!expanded) form.querySelector('input')?.focus();
    });
    form?.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const output = document.getElementById(messageId);
      try {
        await apiRequest(endpoint, { method: 'POST', data: Object.fromEntries(new FormData(form)) });
        showMessage(output, success);
        form.reset();
       if (endpoint === '/api/users.php') {
  loadUsers();
}

if (endpoint === '/api/incident-types.php') {
  loadIncidentTypes();
}
      } catch (error) {
        showMessage(output, error.message || 'We could not save those changes. Please try again.');
      }
    });
  });

  const assignmentForm = document.getElementById('assignment-form');

assignmentForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!assignmentForm.reportValidity()) return;

  const output = document.getElementById('assignment-message');
  const formData = Object.fromEntries(new FormData(assignmentForm));
  const selectedReport = assignmentReports.find(
    (report) => String(report.id) === String(formData.report_id)
  );

  if (!selectedReport) {
    showMessage(output, 'Please select a valid case.');
    return;
  }

  const isReassignment = Boolean(selectedReport.assigned_officer_id);
  const method = isReassignment ? 'PUT' : 'POST';

  try {
    await apiRequest('/api/assignments.php', {
      method,
      data: formData,
    });

    showMessage(
      output,
      isReassignment
        ? 'The case has been reassigned.'
        : 'The case has been assigned.'
    );

    assignmentForm.reset();
    await loadReports();
  } catch (error) {
    showMessage(
      output,
      error.message || 'We could not assign this case. Please try again.'
    );
  }
});
}

async function loadIncidentTypes() {
  const list = document.querySelector('#incident-types .management-list');

  if (!list) return;

  try {
    const types = await apiRequest('/api/incident-types.php');

    list.replaceChildren();

    if (!Array.isArray(types) || types.length === 0) {
      const emptyState = document.createElement('div');
      emptyState.className = 'empty-state';

      const heading = document.createElement('h3');
      heading.textContent = 'No incident types available';

      const paragraph = document.createElement('p');
      paragraph.textContent = 'Add an incident type to make it available.';

      emptyState.append(heading, paragraph);
      list.appendChild(emptyState);
      return;
    }

    types.forEach((type) => {
      const row = document.createElement('div');
      row.className = 'management-row';
      row.dataset.incidentTypeId = type.id;

      const details = document.createElement('div');

      const name = document.createElement('strong');
      name.dataset.typeName = '';
      name.textContent = type.name;

      const description = document.createElement('span');
      const reportCount = Number(type.report_count || 0);

      description.textContent = reportCount > 0
        ? `${reportCount} report(s) using this type`
        : 'Available for reports';

      details.append(name, description);

      const editButton = document.createElement('button');
      editButton.type = 'button';
      editButton.className = 'text-button';
      editButton.dataset.editType = '';
      editButton.textContent = 'Edit';
      editButton.setAttribute(
        'aria-label',
        `Edit ${type.name} incident type`
      );

      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'text-button danger-action';
      deleteButton.dataset.deleteType = '';
      deleteButton.textContent = 'Delete';
      deleteButton.setAttribute(
        'aria-label',
        `Delete ${type.name} incident type`
      );

      row.append(details, editButton, deleteButton);
      list.appendChild(row);
    });
  } catch (error) {
    console.error('Could not load incident types:', error);

    list.replaceChildren();

    const message = document.createElement('p');
    message.className = 'empty-state';
    message.textContent = 'Could not load incident types. Please refresh the page.';

    list.appendChild(message);
  }
}


function bindIncidentTypeActions() {
  const list = document.querySelector('#incident-types .management-list');
  list?.addEventListener('click', async (event) => {
    const editButton = event.target.closest('[data-edit-type]');
    const deleteButton = event.target.closest('[data-delete-type]');
    const row = event.target.closest('[data-incident-type-id]');
    if (!row) return;
    const id = row.dataset.incidentTypeId;
    const nameNode = row.querySelector('[data-type-name]');

    if (editButton) {
      const next = row.nextElementSibling;
      if (next?.matches('.inline-manager-form')) return;
      const form = document.createElement('form');
      form.className = 'inline-manager-form';
      const field = document.createElement('div');
      field.className = 'field';
      const label = document.createElement('label');
      label.htmlFor = `edit-type-${id}`;
      label.textContent = 'Incident type name';
      const input = document.createElement('input');
      input.id = label.htmlFor;
      input.name = 'name';
      input.maxLength = 50;
      input.required = true;
      input.value = nameNode.textContent;
      field.append(label, input);
      const actions = document.createElement('div');
      actions.className = 'form-actions';
      const save = makeText('button', 'Save changes', 'button button-small');
      save.type = 'submit';
      const cancel = makeText('button', 'Cancel', 'button button-secondary button-small');
      cancel.type = 'button';
      cancel.addEventListener('click', () => form.remove());
      actions.append(save, cancel);
      form.append(field, actions);
      form.addEventListener('submit', async (submitEvent) => {
        submitEvent.preventDefault();
        try {
          await apiRequest(`/api/incident-types.php?id=${encodeURIComponent(id)}`, {
  method: 'PUT',
  data: { name: input.value.trim() }
});

await loadIncidentTypes();
        } catch (error) {
          let status = form.querySelector('[role="status"]');
          if (!status) {
            status = makeText('p', '', 'field-error');
            status.setAttribute('role', 'status');
            form.append(status);
          }
          showMessage(status, error.message || 'We could not update this incident type.');
        }
      });
      row.after(form);
      input.focus();
      return;
    }

    if (deleteButton && window.confirm(`Delete the incident type “${nameNode.textContent}”?`)) {
      try {
       await apiRequest(`/api/incident-types.php?id=${encodeURIComponent(id)}`, {
  method: 'DELETE'
});

await loadIncidentTypes();
      } catch (error) {
        showMessage(document.getElementById('type-form-message'), error.message || 'We could not delete this incident type.');
      }
    }
  });
}

async function loadUsers() {
  const list = document.getElementById('admin-users');
  if (!list) return;
  try {
    const users = await apiRequest('/api/users.php');
    if (!Array.isArray(users) || users.length === 0) return;
    list.replaceChildren(...users.map((user) => {
      const row = document.createElement('div');
      row.className = 'management-row';
      const identity = document.createElement('div');
      identity.append(makeText('strong', user.full_name), makeText('span', `${user.email} · ${user.role}`));
      const edit = makeText('button', 'Edit', 'text-button');
      edit.type = 'button';
      edit.hidden = user.role === 'ADMIN';
      edit.addEventListener('click', () => {
        if (row.nextElementSibling?.matches('.account-edit-form')) return;
        const form = document.createElement('form');
        form.className = 'inline-manager-form account-edit-form';
        const nameLabel = makeText('label', 'Full name');
        const nameInput = document.createElement('input');
        nameInput.name = 'full_name';
        nameInput.maxLength = 100;
        nameInput.required = true;
        nameInput.value = user.full_name;
        nameLabel.append(nameInput);
        const emailLabel = makeText('label', 'Email address');
        const emailInput = document.createElement('input');
        emailInput.name = 'email';
        emailInput.type = 'email';
        emailInput.maxLength = 150;
        emailInput.required = true;
        emailInput.value = user.email;
        emailLabel.append(emailInput);
        const save = makeText('button', 'Save changes', 'button button-small');
        save.type = 'submit';
        const cancel = makeText('button', 'Cancel', 'button button-secondary button-small');
        cancel.type = 'button';
        cancel.addEventListener('click', () => form.remove());
        const status = makeText('p', '');
        status.setAttribute('role', 'status');
        form.append(nameLabel, emailLabel, save, cancel, status);
        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          try {
            await apiRequest(`/api/users.php?id=${encodeURIComponent(user.id)}`, {
              method: 'PUT',
              data: { full_name: nameInput.value.trim(), email: emailInput.value.trim() },
            });
            await loadUsers();
          } catch (error) {
            showMessage(status, error.message || 'We could not update this account.');
          }
        });
        row.after(form);
        nameInput.focus();
      });
      const toggle = makeText('button', user.is_active ? 'Deactivate' : 'Reactivate', 'text-button');
      toggle.type = 'button';
      toggle.hidden = user.role === 'ADMIN';
      toggle.addEventListener('click', async () => {
        toggle.disabled = true;
        try {
          await apiRequest(`/api/users.php?id=${encodeURIComponent(user.id)}`, { method: 'PATCH', data: { is_active: !user.is_active } });
          await loadUsers();
        } catch (error) {
          showMessage(message, error.message || 'We could not update this account.');
          toggle.disabled = false;
        }
      });
      const remove = makeText('button', 'Delete', 'text-button danger-action');
      remove.type = 'button';
      remove.hidden = user.role === 'ADMIN';
      remove.addEventListener('click', async () => {
        if (!window.confirm(`Delete the account for ${user.full_name}?`)) return;
        remove.disabled = true;
        try {
          await apiRequest(`/api/users.php?id=${encodeURIComponent(user.id)}`, { method: 'DELETE' });
          await loadUsers();
        } catch (error) {
          showMessage(message, error.message || 'We could not delete this account.');
          remove.disabled = false;
        }
      });
      row.append(identity, edit, toggle, remove);
      return row;
    }));
  } catch {
    // Leave the account empty state in place when accounts are not available.
  }
}

async function loadOverview() {
  if (!message) return;
  try {
    const stats = await apiRequest('/api/stats.php');
    const byStatus = stats.by_status ?? {};
    const total = Object.values(byStatus).reduce((sum, value) => sum + Number(value), 0);
    [['admin-total', total], ['admin-pending', byStatus.Pending ?? 0], ['admin-review', byStatus['Under Review'] ?? 0], ['admin-investigation', byStatus['Under Investigation'] ?? 0], ['admin-resolved', byStatus.Resolved ?? 0], ['admin-closed', byStatus.Closed ?? 0]].forEach(([id, value]) => {
      const target = document.getElementById(id);
      if (target) target.textContent = String(value);
    });
    addBarList(document.getElementById('status-chart'), Object.entries(byStatus).map(([name, count]) => ({ name, total: Number(count) })), total);
    const byType = stats.by_type ?? [];
    const typeEntries = Array.isArray(byType)
      ? byType.map((item) => ({ name: item.name, total: Number(item.total) }))
      : Object.entries(byType).map(([name, count]) => ({ name, total: Number(count) }));
    addBarList(document.getElementById('type-chart'), typeEntries, total);
    const byLocation = stats.by_location ?? [];
    const locationEntries = Array.isArray(byLocation)
      ? byLocation.map((item) => ({ name: item.location || item.name, total: Number(item.total) }))
      : Object.entries(byLocation).map(([name, count]) => ({ name, total: Number(count) }));
    addBarList(document.getElementById('location-chart'), locationEntries, total);
    showMessage(message, 'Case summary updated.');
  } catch (error) {
    showMessage(message, error.message || 'The case summary is not available right now.');
  }
}

async function loadReports() {
  try {
    const reports = await apiRequest('/api/reports.php');
    const items = Array.isArray(reports) ? reports : (reports.data ?? []);
    renderReportRows(items);
    assignmentReports = items.map((report) => ({
  ...report,
  assignment_label: report.officer_name
    ? `${report.reference_number} — Assigned to ${report.officer_name}`
    : `${report.reference_number} — Unassigned`,
}));

fillSelect(
  document.getElementById('assignment-report'),
  assignmentReports,
  'Select a case to assign or reassign',
  'id',
  'assignment_label'
);
  } catch {
    // Keep the page's clear empty state while case access is unavailable.
  }
}

async function loadOfficers() {
  try {
    const users = await apiRequest('/api/users.php?role=OFFICER');
    fillSelect(document.getElementById('assignment-officer'), Array.isArray(users) ? users : [], 'Select an officer', 'id', 'full_name');
  } catch {
    // The select keeps its prompt until officer accounts can be loaded.
  }
}
