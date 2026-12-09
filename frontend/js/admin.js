import { apiRequest } from './api.js';
import { showMessage } from './ui.js';

const message = document.getElementById('admin-message');
if (message) {
  try {
    await apiRequest('/api/stats.php');
    showMessage(message, 'Administrator data loaded.');
  } catch (error) { showMessage(message, error.message); }
}
