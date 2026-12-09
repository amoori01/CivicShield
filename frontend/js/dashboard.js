import { apiRequest } from './api.js';
import { makeReferencePill, makeStatusBadge, makeText, showMessage } from './ui.js';

const filters = document.getElementById('report-filters');
if (filters) filters.addEventListener('submit', async (event) => {
  event.preventDefault();
  const query = new URLSearchParams(new FormData(filters));
  const target = document.getElementById('reports-table');
  try {
    const reports = await apiRequest(`/api/reports.php?${query}`);
    const rows = document.getElementById('report-rows');
    if (!Array.isArray(reports) || reports.length === 0) {
      const row = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 7;
      cell.append(makeText('p', 'No reports match those filters.', 'muted'));
      row.append(cell);
      rows.replaceChildren(row);
    } else {
      rows.replaceChildren(...reports.map((report) => {
        const row = document.createElement('tr');
        const referenceCell = document.createElement('td');
        referenceCell.append(makeReferencePill(report.reference_number));
        const typeCell = makeText('td', report.incident_type || '—');
        const locationCell = makeText('td', report.location || '—');
        const priorityCell = document.createElement('td');
        priorityCell.append(makeText('span', report.priority || 'Medium', `priority priority-${String(report.priority || 'medium').toLowerCase()}`));
        const statusCell = document.createElement('td');
        statusCell.append(makeStatusBadge(report.status));
        const dateCell = makeText('td', report.created_at || '—');
        const actionCell = document.createElement('td');
        const action = makeText('a', 'Review', 'text-button');
        action.href = `/case-details.html?id=${encodeURIComponent(report.id)}`;
        actionCell.append(action);
        row.append(referenceCell, typeCell, locationCell, priorityCell, statusCell, dateCell, actionCell);
        return row;
      }));
    }
    showMessage(document.getElementById('dashboard-message'), Array.isArray(reports) ? `${reports.length} report(s)` : 'Reports loaded');
  } catch (error) { showMessage(document.getElementById('dashboard-message'), error.message); }
});

try {
  const stats = await apiRequest('/api/stats.php');
  const values = stats.by_status ?? {};
  const total = Object.values(values).reduce((sum, count) => sum + Number(count), 0);
  const totalNode = document.getElementById('stat-total');
  if (totalNode) totalNode.textContent = String(total);
  [['Pending', 'stat-pending'], ['Under Review', 'stat-review'], ['Under Investigation', 'stat-investigation'], ['Resolved', 'stat-resolved'], ['Closed', 'stat-closed']].forEach(([status, id]) => {
    const node = document.getElementById(id);
    if (node) node.textContent = String(values[status] ?? 0);
  });
} catch {
  // Keep the neutral loading values when the dashboard data is unavailable.
}
