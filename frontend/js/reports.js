import { apiRequest } from './api.js';
import { makeText, showMessage } from './ui.js';

const form = document.getElementById('report-form');
if (form) form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = document.getElementById('form-message');
  try {
    const result = await apiRequest('/api/reports.php', { method: 'POST', data: Object.fromEntries(new FormData(form)) });
    showMessage(message, `Report submitted: ${result.reference_number ?? ''}`);
    form.reset();
  } catch (error) { showMessage(message, error.message); }
});

const list = document.getElementById('reports-list');
if (list) {
  try {
    const reports = await apiRequest('/api/reports.php');
    list.replaceChildren(...reports.map((report) => makeText('p', `${report.reference_number}: ${report.status}`)));
  } catch (error) { showMessage(list, error.message); }
}
