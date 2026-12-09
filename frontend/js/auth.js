import { apiRequest } from './api.js';
import { showMessage } from './ui.js';

for (const formId of ['login-form', 'register-form']) {
  const form = document.getElementById(formId);
  if (!form) continue;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = document.getElementById('form-message');
    const values = Object.fromEntries(new FormData(form));
    try {
      const result = await apiRequest(`/api/auth.php?action=${formId === 'login-form' ? 'login' : 'register'}`, { method: 'POST', data: values });
      if (formId === 'login-form') {
        const destinations = { CITIZEN: '/my-reports.html', OFFICER: '/officer-dashboard.html', ADMIN: '/admin-dashboard.html' };
        window.location.assign(destinations[result.role] || '/my-reports.html');
        return;
      }
      showMessage(message, 'Your account is ready. Sign in to continue.');
      form.reset();
    } catch (error) {
      showMessage(message, error.message);
    }
  });
}
