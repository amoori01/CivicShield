const statusStyles = {
  Pending: ['pending', 'clock'],
  'Under Review': ['review', 'search'],
  'Under Investigation': ['investigation', 'shield'],
  Resolved: ['resolved', 'check'],
  Closed: ['closed', 'lock'],
};

const svgNs = 'http://www.w3.org/2000/svg';

function svgElement(tag, attributes = {}) {
  const element = document.createElementNS(svgNs, tag);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  return element;
}

function statusIcon(kind) {
  const svg = svgElement('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false' });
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
  (shapes[kind] ?? shapes.clock).forEach(([tag, attributes]) => svg.append(svgElement(tag, attributes)));
  return svg;
}

export function showMessage(element, message) {
  if (element) element.textContent = message;
}

export function makeText(tag, value, className = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value ?? '';
  return element;
}

export function makeStatusBadge(status) {
  const [style, icon] = statusStyles[status] ?? ['closed', 'lock'];
  const badge = document.createElement('span');
  badge.className = `status-badge status-${style}`;
  badge.append(statusIcon(icon), document.createTextNode(status || 'Unknown status'));
  return badge;
}

export function makeReferencePill(reference) {
  return makeText('span', reference || 'Reference pending', 'mono-pill');
}

export function addChatMessage(container, message, role = 'assistant') {
  const bubble = document.createElement('div');
  bubble.className = `chat-message${role === 'user' ? ' user' : ''}`;
  bubble.append(makeText('p', message));
  container.append(bubble);
  container.scrollTop = container.scrollHeight;
}
