// Login and registration forms (used by login.html and register.html).

// Each role lands on its own panel after logging in
const HOME_BY_ROLE = { traveller: '/dashboard.html', agency: '/agency.html', seller: '/shop.html', admin: '/admin.html' };

// Only allow redirects to pages on this site (stops "open redirect" tricks like ?next=https://evil.com)
function nextUrl(role) {
  const next = params().get('next');
  if (next && next.startsWith('/') && !next.startsWith('//')) return next;
  return HOME_BY_ROLE[role] || '/';
}

const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(loginForm);
    if (!loginForm.checkValidity()) { loginForm.classList.add('was-validated'); return; }
    const button = loginForm.querySelector('button[type=submit]');
    button.disabled = true;
    try {
      const { user } = await api('/auth/login', {
        method: 'POST',
        body: { email: loginForm.elements.email.value, password: loginForm.elements.password.value },
      });
      window.location.href = nextUrl(user.role);
    } catch (err) {
      showFormErrors(loginForm, err);
      button.disabled = false;
    }
  });

  // Demo accounts for the marker (all use the same demo password)
  document.querySelectorAll('[data-demo]').forEach((btn) => btn.addEventListener('click', () => {
    loginForm.elements.email.value = btn.dataset.demo;
    loginForm.elements.password.value = 'SilkRoad#2026';
  }));
}

const registerForm = document.getElementById('register-form');
if (registerForm) {
  const roleSelect = registerForm.elements.role;
  const businessBox = document.getElementById('business-fields');
  const businessLabel = document.getElementById('business-label');

  const syncRole = () => {
    const role = roleSelect.value;
    const isBusiness = role === 'agency' || role === 'seller';
    businessBox.classList.toggle('d-none', !isBusiness);
    registerForm.elements.businessName.required = isBusiness;
    businessLabel.textContent = role === 'agency' ? 'Agency name' : 'Shop name';
    document.getElementById('city-field').classList.toggle('d-none', role !== 'seller');
  };
  if (['agency', 'seller'].includes(params().get('role'))) roleSelect.value = params().get('role');
  roleSelect.addEventListener('change', syncRole);
  syncRole();

  // Client-side check that mirrors the server rule (the server still checks again)
  const password = registerForm.elements.password;
  password.addEventListener('input', () => {
    const ok = password.value.length >= 8 && /[A-Za-z]/.test(password.value) && /[0-9]/.test(password.value);
    password.setCustomValidity(ok ? '' : 'At least 8 characters, with a letter and a number');
  });
  const confirm = registerForm.elements.confirm;
  confirm.addEventListener('input', () => {
    confirm.setCustomValidity(confirm.value === password.value ? '' : 'Passwords do not match');
  });

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearFormErrors(registerForm);
    if (!registerForm.checkValidity()) { registerForm.classList.add('was-validated'); return; }
    const f = registerForm.elements;
    const button = registerForm.querySelector('button[type=submit]');
    button.disabled = true;
    try {
      const { user } = await api('/auth/register', {
        method: 'POST',
        body: {
          fullName: f.fullName.value, email: f.email.value, password: f.password.value, role: f.role.value,
          businessName: f.businessName.value || undefined, phone: f.phone.value || undefined, city: f.city.value || undefined,
        },
      });
      window.location.href = nextUrl(user.role);
    } catch (err) {
      showFormErrors(registerForm, err);
      button.disabled = false;
    }
  });
}
