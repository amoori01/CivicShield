import { apiRequest } from './api.js';
import { makeText, showMessage } from './ui.js';

const form = document.getElementById('assistant-form');
const messages = [];
if (form) form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = document.getElementById('message');
  const message = document.getElementById('assistant-message');
  messages.push({ role: 'user', content: input.value.trim() });
  try {
    const data = await apiRequest('/api/ai-chat.php', { method: 'POST', data: { messages } });
    messages.push({ role: 'assistant', content: data.reply });
    document.getElementById('chat-log').append(makeText('p', data.reply));
    showMessage(message, data.emergency ? 'Contact official emergency services now.' : '');
    input.value = '';
    const panel = document.getElementById('draft-panel');
    panel.hidden = !data.ready;
    if (data.ready) document.getElementById('draft-fields').replaceChildren(makeText('pre', JSON.stringify(data.draft, null, 2)));
  } catch (error) { showMessage(message, `${error.message} Use the regular report form if needed.`); }
});

document.getElementById('confirm-draft')?.addEventListener('click', async () => {
  showMessage(document.getElementById('assistant-message'), 'Draft editing and submission will be connected with report validation.');
});
