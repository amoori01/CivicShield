import { apiRequest } from './api.js';
import { showMessage } from './ui.js';

document.querySelectorAll('[data-logout]').forEach((button) => {
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      await apiRequest('/api/auth.php?action=logout', { method: 'POST', data: {} });
      window.location.assign('/login.html');
    } catch (error) {
      document.querySelectorAll('[data-session-message]').forEach((message) => {
        showMessage(message, error.message || 'We could not sign you out. Please try again.');
      });
      button.disabled = false;
    }
  });
});
