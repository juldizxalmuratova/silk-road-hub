// Small helper around fetch() for talking to our own REST API.
// The JWT lives in an httpOnly cookie, so the browser sends it automatically
// ("same-origin") and JavaScript never touches the token itself.

class ApiError extends Error {
  constructor(status, body) {
    super((body && body.error) || `Request failed (${status})`);
    this.status = status;
    this.details = (body && body.details) || [];
  }
}

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  let data = null;
  try { data = await res.json(); } catch (err) { data = null; }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// Escapes text before it is put into HTML. Every value that comes from the
// database or the user goes through esc(), which prevents stored XSS.
function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Only allow image paths from our own site or https URLs (blocks javascript: URLs)
function safeImg(url, fallback = '/img/soon.svg') {
  return typeof url === 'string' && /^(\/|https:\/\/)/.test(url) ? esc(url) : fallback;
}

const money = (n) => `$${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const params = () => new URLSearchParams(window.location.search);
