export async function apiRequest(url, { method = 'GET', data, csrfToken, headers = {} } = {}) {
  const requestHeaders = { Accept: 'application/json', ...headers };
  const options = { method, headers: requestHeaders, credentials: 'same-origin' };
  if (data !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    options.body = JSON.stringify(data);
  }
  if (csrfToken) requestHeaders['X-CSRF-Token'] = csrfToken;
  const response = await fetch(url, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    const safeMessages = {
      401: 'Please sign in to continue.',
      403: 'You do not have access to this page.',
      404: 'We could not find that record.',
      501: 'This service is temporarily unavailable. Please try again later.',
    };
    throw new Error(safeMessages[response.status] || payload.errors?.[0] || payload.message || 'We could not complete that request. Please try again.');
  }
  return payload.data ?? payload;
}
