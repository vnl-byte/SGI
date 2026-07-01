/* ============================================================
   auth.js — Authentication Logic
   ============================================================ */

'use strict';

// Demo users
const DEMO_USERS = [
  { email: 'admin@ims.com', password: 'admin123', name: 'Admin User',  role: 'admin' },
  { email: 'staff@ims.com', password: 'staff123', name: 'Staff Member', role: 'employee' },
];

document.addEventListener('DOMContentLoaded', () => {
  const { Storage, KEYS, Validator, Toast } = window.IMS;

  // Redirect if already logged in
  const user = Storage.get(KEYS.USER);
  if (user && !window.location.pathname.includes('forgot')) {
    window.location.href = '../dashboard/index.html';
    return;
  }

  /* ── Login Form ─────────────────────────────────────────── */
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    const emailEl = document.getElementById('email');
    const passEl  = document.getElementById('password');
    const emailErr = document.getElementById('email-error');
    const passErr  = document.getElementById('pass-error');
    const loginBtn = document.getElementById('login-btn');

    // Role quick-fill
    document.querySelectorAll('.role-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.role-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const role = btn.dataset.role;
        const demo = DEMO_USERS.find(u => u.role === role);
        if (demo) { emailEl.value = demo.email; passEl.value = demo.password; }
      });
    });

    // Password toggle
    const toggleBtn = document.getElementById('toggle-password');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const type = passEl.type === 'password' ? 'text' : 'password';
        passEl.type = type;
        toggleBtn.textContent = type === 'password' ? '👁️' : '🙈';
      });
    }

    // Submit
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const valid = Validator.validate([
        { el: emailEl, rules: { required: true, email: true }, errEl: emailErr },
        { el: passEl,  rules: { required: true }, errEl: passErr },
      ]);
      if (!valid) return;

      loginBtn.disabled = true;
      loginBtn.textContent = 'Signing in…';

      setTimeout(() => {
        const found = DEMO_USERS.find(u => u.email === emailEl.value && u.password === passEl.value);
        if (found) {
          Storage.set(KEYS.USER, { ...found, loginAt: new Date().toISOString() });
          Toast.success(`Welcome back, ${found.name}!`);
          setTimeout(() => { window.location.href = '../dashboard/index.html'; }, 800);
        } else {
          loginBtn.disabled = false;
          loginBtn.textContent = 'Sign In';
          passErr.textContent = 'Invalid email or password.';
          passErr.style.display = 'block';
          passEl.classList.add('error');
          Toast.error('Login failed. Check credentials.');
        }
      }, 600);
    });

    // Clear errors on input
    [emailEl, passEl].forEach(input => {
      input.addEventListener('input', () => {
        input.classList.remove('error');
        const errEl = input.id === 'email' ? emailErr : passErr;
        if (errEl) errEl.style.display = 'none';
      });
    });
  }

  /* ── Forgot Password Form ───────────────────────────────── */
  const forgotForm = document.getElementById('forgot-form');
  if (forgotForm) {
    forgotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailEl = document.getElementById('reset-email');
      const valid = Validator.validate([
        { el: emailEl, rules: { required: true, email: true }, errEl: document.getElementById('reset-email-error') }
      ]);
      if (!valid) return;
      Toast.info(`If ${emailEl.value} exists, a reset link has been sent.`);
      forgotForm.reset();
    });
  }
});
