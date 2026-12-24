/**
 * CivicShield shared API client (B-09 / NFR-12)
 * Handles JSON parsing, session cookies, CSRF token caching/retry, and normalized ApiError responses.
 */

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

const SAFE_MESSAGES = {
  401: 'Please sign in to continue.',
  403: 'You do not have access to this page.',
  404: 'We could not find that record.',
  409: 'That change conflicts with an existing account or case record.',
  419: 'Your session expired. Please refresh and try again.',
  422: 'Please check the information and try again.',
  501: 'This service is temporarily unavailable. Please try again later.',
};

let csrfTokenCache = '';
let csrfTokenPromise = null;

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', errors = null, payload = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.payload = payload;
  }
}

export function clearCsrfToken() {
  csrfTokenCache = '';
  csrfTokenPromise = null;
}

function normalizeHeaders(headers = {}) {
  const normalized = {};
  for (const [key, value] of Object.entries(headers)) {
    if (value !== undefined && value !== null) {
      normalized[key.toLowerCase()] = { name: key, value };
    }
  }
  return normalized;
}

function setHeaderIfMissing(headerMap, name, value) {
  const key = name.toLowerCase();
  if (!headerMap[key]) {
    headerMap[key] = { name, value };
  }
}

function headersToObject(headerMap) {
  const out = {};
  for (const { name, value } of Object.values(headerMap)) {
    out[name] = value;
  }
  return out;
}

async function fetchCsrfToken(forceRefresh = false) {
  if (!forceRefresh && csrfTokenCache) return csrfTokenCache;
  if (!forceRefresh && csrfTokenPromise) return csrfTokenPromise;

  csrfTokenPromise = (async () => {
    let response;
    try {
      response = await fetch('/api/auth.php?action=csrf', {
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
    } catch {
      throw new ApiError(
        'We could not start a secure session. Please check your connection and try again.',
        { status: 0, code: 'NETWORK_ERROR' }
      );
    }

    const payload = await response.json().catch(() => ({}));
    const token = payload?.data?.csrf_token;
    if (!response.ok || payload?.success === false || !token) {
      throw new ApiError(
        'We could not start a secure session. Please refresh and try again.',
        { status: response.status, code: 'CSRF_ERROR', payload }
      );
    }

    csrfTokenCache = token;
    return csrfTokenCache;
  })();

  try {
    return await csrfTokenPromise;
  } finally {
    csrfTokenPromise = null;
  }
}

function extractFirstError(errors) {
  if (!errors) return '';
  if (Array.isArray(errors)) return errors[0] || '';
  if (typeof errors === 'object') {
    const first = Object.values(errors)[0];
    return Array.isArray(first) ? first[0] : String(first || '');
  }
  return '';
}

export async function apiRequest(
  url,
  { method = 'GET', data, csrfToken, headers = {}, signal, _retried = false } = {}
) {
  const upperMethod = method.toUpperCase();
  const headerMap = normalizeHeaders(headers);
  setHeaderIfMissing(headerMap, 'Accept', 'application/json');

  const isMutating = MUTATING_METHODS.has(upperMethod);
  if (isMutating) {
    const token = csrfToken || (await fetchCsrfToken(false));
    headerMap['x-csrf-token'] = { name: 'X-CSRF-Token', value: token };
  }

  const options = {
    method: upperMethod,
    credentials: 'same-origin',
    signal,
  };

  if (data !== undefined && data !== null) {
    if (data instanceof FormData) {
      options.body = data;
    } else if (typeof data === 'string') {
      setHeaderIfMissing(headerMap, 'Content-Type', 'application/json');
      options.body = data;
    } else {
      headerMap['content-type'] = { name: 'Content-Type', value: 'application/json' };
      options.body = JSON.stringify(data);
    }
  }

  options.headers = headersToObject(headerMap);

  let response;
  try {
    response = await fetch(url, options);
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError('Request was cancelled.', { status: 0, code: 'ABORTED' });
    }
    throw new ApiError('Network error. Please check your connection.', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  }

  const payload = response.status === 204 ? {} : await response.json().catch(() => ({}));

  if (response.status === 401) {
    clearCsrfToken();
  }
  if (payload?.data?.csrf_token) {
    csrfTokenCache = payload.data.csrf_token;
  }
  if (url.includes('action=logout') && response.ok) {
    clearCsrfToken();
  }

  const isCsrfFailure =
    !csrfToken &&
    isMutating &&
    !_retried &&
    (response.status === 419 ||
      (response.status === 403 &&
        /csrf/i.test(String(payload?.message || extractFirstError(payload?.errors)))));

  if (isCsrfFailure) {
    clearCsrfToken();
    await fetchCsrfToken(true);
    return apiRequest(url, { method, data, csrfToken, headers, signal, _retried: true });
  }

  if (!response.ok || payload?.success === false) {
    const fieldMessage =
      response.status === 422
        ? extractFirstError(payload?.errors) || payload?.message
        : null;

    const message =
      fieldMessage ||
      SAFE_MESSAGES[response.status] ||
      extractFirstError(payload?.errors) ||
      payload?.message ||
      'We could not complete that request. Please try again.';

    throw new ApiError(message, {
      status: response.status,
      code: payload?.code || (response.status ? `HTTP_${response.status}` : 'API_ERROR'),
      errors: payload?.errors ?? null,
      payload,
    });
  }

  return payload.data ?? payload;
}

export const apiGet = (url, options = {}) =>
  apiRequest(url, { ...options, method: 'GET' });

export const apiPost = (url, data, options = {}) =>
  apiRequest(url, { ...options, method: 'POST', data });

export const apiPut = (url, data, options = {}) =>
  apiRequest(url, { ...options, method: 'PUT', data });

export const apiPatch = (url, data, options = {}) =>
  apiRequest(url, { ...options, method: 'PATCH', data });

export const apiDelete = (url, options = {}) =>
  apiRequest(url, { ...options, method: 'DELETE' });