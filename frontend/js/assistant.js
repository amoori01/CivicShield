import { apiRequest } from './api.js';
import { addChatMessage, showMessage } from './ui.js';

const form = document.getElementById('assistant-form');
const chatLog = document.getElementById('chat-log');
const draftPanel = document.getElementById('draft-fields');
const confirmButton = document.getElementById('confirm-draft');
const messages = [];
let draftReady = false;

function draftField(labelText, name, value = '', type = 'text') {
  const wrapper = document.createElement('div');
  wrapper.className = 'field';
  const id = `draft-${name}`;
  const label = document.createElement('label');
  label.htmlFor = id;
  label.textContent = labelText;
  let input;
  if (name === 'incident_type_id') {
    input = document.createElement('select');
    input.required = true;
    input.append(new Option('Choose an incident type', ''));
    ['Theft', 'Robbery', 'Assault', 'Vandalism', 'Burglary', 'Fraud', 'Suspicious Activity', 'Other'].forEach((typeName, index) => input.append(new Option(typeName, String(index + 1))));
    const option = [...input.options].find((item) => item.text.toLowerCase() === String(value).toLowerCase());
    if (option) input.value = option.value;
  } else if (name === 'description') {
    input = document.createElement('textarea');
    input.required = true;
    input.minLength = 20;
    input.maxLength = 5000;
    input.value = value ?? '';
  } else {
    input = document.createElement('input');
    input.type = type;
    input.required = !['incident_time'].includes(name);
    input.value = value ?? '';
  }
  input.id = id;
  input.name = name;
  wrapper.append(label, input);
  return wrapper;
}

function renderDraft(draft = {}, ready = false) {
  const form = document.createElement('form');
  form.id = 'assistant-draft-form';
  form.append(
    draftField('Incident type', 'incident_type_id', draft.incident_type),
    draftField('Location', 'location', draft.location),
    draftField('Date of incident', 'incident_date', draft.incident_date, 'date'),
    draftField('Approximate time', 'incident_time', draft.incident_time, 'time'),
    draftField('Description', 'description', draft.description),
  );
  draftPanel.replaceChildren(form);
  const date = form.elements.namedItem('incident_date');
  const localNow = new Date();
  const localToday = new Date(localNow.getTime() - localNow.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  if (date) date.max = localToday;
  confirmButton.disabled = !ready;
  draftReady = ready;
}

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = document.getElementById('message');
  const message = document.getElementById('assistant-message');
  const content = input.value.trim();
  if (!content || content.length > 1000) return;
  if (messages.filter((item) => item.role === 'user').length >= 10) {
    showMessage(message, 'This conversation has reached its limit. Continue with the report form to finish your report.');
    return;
  }

  addChatMessage(chatLog, content, 'user');
  messages.push({ role: 'user', content });
  input.value = '';
  const sendButton = form.querySelector('button[type="submit"]');
  sendButton.disabled = true;
  sendButton.textContent = 'Sending…';
  showMessage(message, '');
  try {
    const data = await apiRequest('/api/ai-chat.php', { method: 'POST', data: { messages } });
    addChatMessage(chatLog, data.reply || 'Tell me a little more about what happened.');
    messages.push({ role: 'assistant', content: data.reply || '' });
    if (data.emergency) showMessage(message, 'If someone is in immediate danger, call 991 now.');
    if (data.draft) renderDraft(data.draft, Boolean(data.ready));
    const draftState = document.getElementById('draft-state');
    if (draftState && data.ready) draftState.textContent = 'Ready to review';
  } catch (error) {
    showMessage(message, `${error.message || 'The assistant is unavailable right now.'} You can continue with the report form.`);
  } finally {
    sendButton.disabled = false;
    sendButton.textContent = 'Send';
    input.focus();
  }
});

confirmButton?.addEventListener('click', async () => {
  if (!draftReady) return;
  const fields = new FormData(document.getElementById('assistant-draft-form'));
  const data = Object.fromEntries(fields);
  const status = document.getElementById('assistant-message');
  if (!data.incident_type_id || !data.location || !data.incident_date || (data.description || '').trim().length < 20) {
    showMessage(status, 'Complete the incident type, location, date, and description before submitting.');
    return;
  }
  confirmButton.disabled = true;
  showMessage(status, 'Submitting your report…');
  try {
    const result = await apiRequest('/api/reports.php', { method: 'POST', data: { ...data, ai_assisted: 1 } });
    showMessage(status, `Your report has been submitted. Case reference: ${result.reference_number}.`);
    confirmButton.textContent = 'Report submitted';
  } catch (error) {
    showMessage(status, error.message || 'We could not submit your report. Please try again.');
    confirmButton.disabled = false;
  }
});
