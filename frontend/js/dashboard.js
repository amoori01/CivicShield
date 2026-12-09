import { apiRequest } from './api.js';
import { makeText, showMessage } from './ui.js';

const filters = document.getElementById('report-filters');
if (filters) filters.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = new URLSearchParams(new FormData(filters));
  const target = document.getElementById('reports-table');
  try {
    const reports = await apiRequest(`/api/reports.php?${query}`);
    target.replaceChildren(...reports.map((report) => makeText('p', `${report.reference_number} · ${report.status} · ${report.location}`)));
    showMessage(document.getElementById('dashboard-message'), `${reports.length} report(s)`);
  } catch (error) { showMessage(document.getElementById('dashboard-message'), error.message); }
});
