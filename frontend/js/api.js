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
    throw new Error(payload.errors?.[0] || payload.message || `Request failed (${response.status})`);
  }
  return payload.data ?? payload;
}
