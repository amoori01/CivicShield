/**
 * CivicShield shared UI helpers (B-09 / NFR-12)
 * Safe DOM builders, status badges, alerts/toasts, loading states, and form error rendering.
 */

const STATUS_STYLES = {
  Pending: ['pending', 'clock'],
  'Under Review': ['review', 'search'],
  'Under Investigation': ['investigation', 'shield'],
  Resolved: ['resolved', 'check'],
  Closed: ['closed', 'lock'],
};

const SVG_NS = 'http://www.w3.org/2000/svg';

const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function isSafeSvgAttribute(name) {
  const lower = String(name).toLowerCase();
  return !lower.startsWith('on') && lower !== 'href' && lower !== 'xlink:href';
}

function svgElement(tag, attributes = {}) {
  const element = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([name, value]) => {
    if (value !== undefined && value !== null && isSafeSvgAttribute(name)) {
      element.setAttribute(name, String(value));
    }
  });
  return element;
}

function statusIcon(kind) {
  const svg = svgElement('svg', {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.8',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    focusable: 'false',
  });

  const shapes = {
    clock: [
      ['circle', { cx: '12', cy: '12', r: '8' }],
      ['path', { d: 'M12 7.5v5l3 1.8' }],
    ],
    search: [
      ['circle', { cx: '10.8', cy: '10.8', r: '6.8' }],
      ['path', { d: 'm16 16 4.2 4.2' }],
    ],
    shield: [
      ['path', { d: 'M12 3 19 6v5.4c0 4.4-2.8 7.7-7 9.6-4.2-1.9-7-5.2-7-9.6V6l7-3Z' }],
      ['path', { d: 'M9.5 8h5v7h-5zM10.7 10.2h2.6m-2.6 2h2.6' }],
    ],
    check: [
      ['circle', { cx: '12', cy: '12', r: '8.5' }],
      ['path', { d: 'm8.5 12.2 2.3 2.3 4.8-5' }],
    ],
    lock: [
      ['rect', { x: '5', y: '10', width: '14', height: '10', rx: '2' }],
      ['path', { d: 'M8 10V7a4 4 0 1 1 8 0v3m-4 4v2' }],
    ],
  };

  (shapes[kind] ?? shapes.clock).forEach(([tag, attributes]) => {
    svg.append(svgElement(tag, attributes));
  });
  return svg;
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPE_MAP[char]);
}

export function showMessage(element, message) {
  if (element) element.textContent = message ?? '';
}

export function makeText(tag, value, className = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value ?? '';
  return element;
}

export function makeStatusBadge(status) {
  const label = typeof status === 'string' && status.trim() ? status.trim() : 'Unknown status';
  const [style, icon] = STATUS_STYLES[label] ?? ['closed', 'lock'];
  const badge = document.createElement('span');
  badge.className = `status-badge status-${style}`;
  badge.append(statusIcon(icon), document.createTextNode(label));
  return badge;
}

export function makeReferencePill(reference) {
  return makeText('span', reference || 'Reference pending', 'mono-pill');
}

export function addChatMessage(container, message, role = 'assistant') {
  if (!container) return;
  const safeRole = role === 'user' ? 'user' : 'assistant';
  const bubble = document.createElement('div');
  bubble.className = safeRole === 'user' ? 'chat-message user' : 'chat-message';
  bubble.append(makeText('p', message));
  container.append(bubble);
  container.scrollTop = container.scrollHeight;
}

export function showAlert(container, message, type = 'error') {
  const target = typeof container === 'string' ? document.querySelector(container) : container;
  if (!target) return;

  const safeType = ['error', 'success', 'warning', 'info'].includes(type) ? type : 'error';
  target.className = `alert alert-${safeType}`;
  target.textContent = message ?? '';
  target.hidden = false;
}

export function clearAlert(container) {
  const target = typeof container === 'string' ? document.querySelector(container) : container;
  if (!target) return;

  target.textContent = '';
  target.hidden = true;
}

export function showToast(message, type = 'info', durationMs = 3500) {
  if (typeof document === 'undefined' || !document.body) return;

  const safeType = ['error', 'success', 'warning', 'info'].includes(type) ? type : 'info';
  let host = document.getElementById('toast-container');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-container';
    host.setAttribute('aria-live', 'polite');
    document.body.append(host);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${safeType}`;
  toast.textContent = message ?? '';
  host.append(toast);

  window.setTimeout(() => {
    toast.remove();
  }, durationMs);
}

export function setButtonLoading(button, isLoading, loadingText = 'Working...') {
  if (!button) return;

  if (isLoading) {
    if (button.dataset.originalText === undefined) {
      button.dataset.originalText = button.textContent ?? '';
    }
    button.textContent = loadingText;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
  } else {
    if (button.dataset.originalText !== undefined) {
      button.textContent = button.dataset.originalText;
      delete button.dataset.originalText;
    }
    button.disabled = false;
    button.removeAttribute('aria-busy');
  }
}

export function clearFieldErrors(form) {
  if (!form) return;
  form.querySelectorAll('.field-error').forEach((el) => el.remove());
}

export function renderFieldErrors(form, fieldErrors) {
  if (!form) return;
  clearFieldErrors(form);
  if (!fieldErrors || typeof fieldErrors !== 'object') return;

  Object.entries(fieldErrors).forEach(([fieldName, msg]) => {
    const field = form.elements?.[fieldName];
    const target = field instanceof RadioNodeList ? field[field.length - 1] : field;
    if (!target || !target.parentNode) return;

    const text = Array.isArray(msg) ? msg[0] : String(msg ?? '');
    if (!text) return;

    const err = makeText('small', text, 'field-error');
    target.insertAdjacentElement('afterend', err);
  });
}