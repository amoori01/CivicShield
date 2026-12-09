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
      await apiRequest(`/api/auth.php?action=${formId === 'login-form' ? 'login' : 'register'}`, { method: 'POST', data: values });
      showMessage(message, 'Request completed.');
    } catch (error) {
      showMessage(message, error.message);
    }
  });
}
