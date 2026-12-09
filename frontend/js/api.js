let csrfTokenCache = '';

async function getCsrfToken() {
  if (!csrfTokenCache) {
    const response = await fetch('/api/auth.php?action=csrf', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.success) throw new Error('We could not start a secure session. Please refresh and try again.');
    csrfTokenCache = payload.data.csrf_token;
  }
  return csrfTokenCache;
}

export async function apiRequest(url, { method = 'GET', data, csrfToken, headers = {} } = {}) {
  const requestHeaders = { Accept: 'application/json', ...headers };
  const options = { method, headers: requestHeaders, credentials: 'same-origin' };
  const writes = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());
  if (writes) requestHeaders['X-CSRF-Token'] = csrfToken || await getCsrfToken();
  if (data !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    options.body = JSON.stringify(data);
  }
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));
  if (payload.data?.csrf_token) csrfTokenCache = payload.data.csrf_token;
  if (url.includes('action=logout') && response.ok) csrfTokenCache = '';
  if (!response.ok || payload.success === false) {
    const safeMessages = {
      401: 'Please sign in to continue.',
      403: 'You do not have access to this page.',
      404: 'We could not find that record.',
      409: 'That change conflicts with an existing account or case record.',
      422: 'Please check the information and try again.',
      501: 'This service is temporarily unavailable. Please try again later.',
    };
    throw new Error(safeMessages[response.status] || payload.errors?.[0] || payload.message || 'We could not complete that request. Please try again.');
  }
  return payload.data ?? payload;
}
