/* ============================================================
   main.js — Core Utilities, Toast, Modal, Data Init
   IMS – Inventory Management System
   ============================================================ */

'use strict';

/* ── Constants ─────────────────────────────────────────────── */
const KEYS = {
  PRODUCTS:   'ims_products',
  INVENTORY:  'ims_inventory',
  MOVEMENTS:  'ims_movements',
  PROMOTIONS: 'ims_promotions',
  SALES:      'ims_sales',
  USER:       'ims_user',
  SETTINGS:   'ims_settings',
};

const CATEGORIES = ['Electronics', 'Clothing', 'Food & Beverage', 'Home & Garden',
                    'Sports', 'Books', 'Beauty', 'Toys', 'Automotive', 'Other'];

const EMOJI_MAP = {
  'Electronics': '💻', 'Clothing': '👕', 'Food & Beverage': '🍕',
  'Home & Garden': '🏡', 'Sports': '⚽', 'Books': '📚',
  'Beauty': '💄', 'Toys': '🧸', 'Automotive': '🚗', 'Other': '📦'
};

/* ── Local Storage Helpers ─────────────────────────────────── */
const Storage = {
  get: (key, def = null) => {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; }
    catch { return def; }
  },
  set: (key, val) => { try { localStorage.setItem(key, JSON.stringify(val)); } catch(e){ console.error(e); } },
  remove: (key) => localStorage.removeItem(key),
};

/* ── ID Generator ──────────────────────────────────────────── */
const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2,8)}`;

/* ── Date Helpers ──────────────────────────────────────────── */
const formatDate  = (d) => new Date(d).toLocaleDateString('en-US', {year:'numeric',month:'short',day:'2-digit'});
const formatMoney = (n) => `$${Number(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,',')}`;
const isoDate     = (d) => new Date(d).toISOString().split('T')[0];
const today       = ()  => isoDate(new Date());

/* ── Toast Notifications ───────────────────────────────────── */
const Toast = (() => {
  let container;
  const init = () => {
    if (!document.getElementById('toast-container')) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    } else { container = document.getElementById('toast-container'); }
  };

  const show = (msg, type = 'info', duration = 3500) => {
    init();
    const icons = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span class="toast-icon">${icons[type]||'ℹ️'}</span><span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('fade-out');
      toast.addEventListener('animationend', () => toast.remove());
    }, duration);
  };

  return {
    success: (m) => show(m, 'success'),
    error:   (m) => show(m, 'error'),
    warning: (m) => show(m, 'warning'),
    info:    (m) => show(m, 'info'),
  };
})();

/* ── Modal System ──────────────────────────────────────────── */
const Modal = (() => {
  const open = (id) => {
    const el = document.getElementById(id);
    if (el) { el.classList.add('active'); document.body.style.overflow = 'hidden'; }
  };
  const close = (id) => {
    const el = document.getElementById(id);
    if (el) { el.classList.remove('active'); document.body.style.overflow = ''; }
  };
  const closeAll = () => {
    document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
    document.body.style.overflow = '';
  };

  // Close on overlay click
  document.addEventListener('click', e => {
    if (e.target.classList.contains('modal-overlay')) closeAll();
    if (e.target.classList.contains('modal-close')) {
      const overlay = e.target.closest('.modal-overlay');
      if (overlay) { overlay.classList.remove('active'); document.body.style.overflow = ''; }
    }
  });

  // Close on Escape
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });

  return { open, close, closeAll };
})();

/* ── Confirm Dialog ────────────────────────────────────────── */
const Confirm = {
  show: (msg, onConfirm, opts = {}) => {
    const existing = document.getElementById('confirm-dialog');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay confirm-dialog';
    overlay.id = 'confirm-dialog';
    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-body">
          <div class="confirm-icon">${opts.icon || '⚠️'}</div>
          <h3>${opts.title || 'Are you sure?'}</h3>
          <p>${msg}</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" id="confirm-cancel">Cancel</button>
          <button class="btn btn-${opts.type || 'danger'}" id="confirm-ok">${opts.confirmText || 'Confirm'}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    requestAnimationFrame(() => overlay.classList.add('active'));

    overlay.querySelector('#confirm-cancel').addEventListener('click', () => {
      overlay.classList.remove('active');
      setTimeout(() => overlay.remove(), 300);
    });
    overlay.querySelector('#confirm-ok').addEventListener('click', () => {
      overlay.classList.remove('active');
      setTimeout(() => overlay.remove(), 300);
      onConfirm();
    });
    overlay.addEventListener('click', e => {
      if (e.target === overlay) {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
      }
    });
  }
};

/* ── Form Validation ───────────────────────────────────────── */
const Validator = {
  required: (v) => v !== null && v !== undefined && String(v).trim() !== '',
  email:    (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  min:      (v, n) => Number(v) >= n,
  max:      (v, n) => Number(v) <= n,
  positive: (v) => Number(v) > 0,
  future:   (v) => new Date(v) >= new Date(today()),

  validate: (fields) => {
    let valid = true;
    fields.forEach(({ el, rules, errEl }) => {
      const v = el.value;
      let msg = '';
      if (rules.required && !Validator.required(v)) msg = 'This field is required.';
      else if (rules.email && !Validator.email(v)) msg = 'Please enter a valid email.';
      else if (rules.positive && !Validator.positive(v)) msg = 'Must be a positive number.';
      else if (rules.min !== undefined && !Validator.min(v, rules.min)) msg = `Minimum value is ${rules.min}.`;
      else if (rules.max !== undefined && !Validator.max(v, rules.max)) msg = `Maximum value is ${rules.max}.`;
      else if (rules.future && !Validator.future(v)) msg = 'Date must be today or in the future.';

      el.classList.toggle('error', !!msg);
      if (errEl) { errEl.textContent = msg; errEl.style.display = msg ? 'block' : 'none'; }
      if (msg) valid = false;
    });
    return valid;
  }
};

/* ── DOM Helpers ───────────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const el = (tag, cls, html = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
};
const setText = (sel, txt, ctx = document) => { const e = $(sel, ctx); if (e) e.textContent = txt; };
const setHTML = (sel, html, ctx = document) => { const e = $(sel, ctx); if (e) e.innerHTML = html; };

/* ── Product Utilities ─────────────────────────────────────── */
const getStockStatus = (qty) => {
  if (qty <= 0)  return { label: 'Out of Stock', cls: 'out-stock', dot: 'red' };
  if (qty <= 10) return { label: 'Low Stock',    cls: 'low-stock', dot: 'yellow' };
  return            { label: 'In Stock',      cls: 'in-stock',  dot: 'green' };
};

const getProductEmoji = (category) => EMOJI_MAP[category] || '📦';

/* ── Sidebar Toggle ────────────────────────────────────────── */
const initSidebar = () => {
  const toggle = $('#sidebar-toggle, .sidebar-toggle');
  const sidebar = $('.sidebar');
  const overlay = $('#sidebar-overlay');

  if (!sidebar) return;

  const isMobile = () => window.innerWidth <= 768;

  const toggleSidebar = () => {
    if (isMobile()) {
      sidebar.classList.toggle('mobile-open');
      if (overlay) overlay.classList.toggle('active');
    } else {
      sidebar.classList.toggle('collapsed');
      const main = $('.main-content');
      if (main) main.style.marginLeft = sidebar.classList.contains('collapsed') ? '64px' : 'var(--sidebar-width)';
      const header = $('.header');
      if (header) header.style.left = sidebar.classList.contains('collapsed') ? '64px' : 'var(--sidebar-width)';
    }
  };

  if (toggle) toggle.addEventListener('click', toggleSidebar);
  if (overlay) overlay.addEventListener('click', () => {
    sidebar.classList.remove('mobile-open');
    overlay.classList.remove('active');
  });
};

/* ── Active Nav Link ───────────────────────────────────────── */
const setActiveNav = () => {
  const path = window.location.pathname;
  $$('.nav-item').forEach(link => {
    const href = link.getAttribute('href') || '';
    link.classList.toggle('active', href && path.includes(href) && href !== '#');
  });
};

/* ── Search/Filter Utility ─────────────────────────────────── */
const filterList = (items, query, keys) => {
  if (!query.trim()) return items;
  const q = query.toLowerCase();
  return items.filter(item => keys.some(k => String(item[k] || '').toLowerCase().includes(q)));
};

/* ── Pagination Helper ─────────────────────────────────────── */
const paginate = (items, page, perPage) => ({
  items: items.slice((page - 1) * perPage, page * perPage),
  total: items.length,
  pages: Math.ceil(items.length / perPage),
  page,
  perPage,
});

const renderPagination = (container, pager, onPageChange) => {
  if (!container) return;
  if (pager.pages <= 1) { container.innerHTML = ''; return; }
  let html = `<button ${pager.page===1?'disabled':''} onclick="(${onPageChange})(${pager.page-1})">&#8249;</button>`;
  for (let i = 1; i <= pager.pages; i++) {
    html += `<button class="${i===pager.page?'active':''}" onclick="(${onPageChange})(${i})">${i}</button>`;
  }
  html += `<button ${pager.page===pager.pages?'disabled':''} onclick="(${onPageChange})(${pager.page+1})">&#8250;</button>`;
  container.innerHTML = html;
};

/* ── Data Initialization ───────────────────────────────────── */
const initMockData = () => {
  if (Storage.get(KEYS.SETTINGS)?.initialized) return;

  // ── Products
  const products = [
    { id:genId(), code:'PRD001', name:'MacBook Pro 14"', category:'Electronics', description:'Apple M3 Pro chip, 18GB RAM, 512GB SSD', price:1999.99, stock:12, supplier:'Apple Inc.', image:'', createdAt:'2024-01-15' },
    { id:genId(), code:'PRD002', name:'Wireless Headphones', category:'Electronics', description:'Active noise cancellation, 30hr battery', price:299.99, stock:8, supplier:'Sony Corp.', image:'', createdAt:'2024-01-20' },
    { id:genId(), code:'PRD003', name:'Running Shoes', category:'Sports', description:'Lightweight, breathable mesh upper', price:89.99, stock:35, supplier:'Nike Ltd.', image:'', createdAt:'2024-02-01' },
    { id:genId(), code:'PRD004', name:'Coffee Maker', category:'Home & Garden', description:'12-cup programmable, auto shut-off', price:59.99, stock:3, supplier:'Breville', image:'', createdAt:'2024-02-10' },
    { id:genId(), code:'PRD005', name:'Python Cookbook', category:'Books', description:'Advanced programming techniques', price:44.99, stock:22, supplier:'O\'Reilly', image:'', createdAt:'2024-02-15' },
    { id:genId(), code:'PRD006', name:'Yoga Mat', category:'Sports', description:'Non-slip, 6mm thick, eco-friendly', price:34.99, stock:50, supplier:'Manduka', image:'', createdAt:'2024-02-20' },
    { id:genId(), code:'PRD007', name:'4K Smart TV 55"', category:'Electronics', description:'OLED display, HDR10+, built-in Alexa', price:799.99, stock:5, supplier:'LG Electronics', image:'', createdAt:'2024-03-01' },
    { id:genId(), code:'PRD008', name:'Men\'s Casual Shirt', category:'Clothing', description:'100% cotton, regular fit', price:39.99, stock:80, supplier:'H&M', image:'', createdAt:'2024-03-05' },
    { id:genId(), code:'PRD009', name:'Organic Green Tea', category:'Food & Beverage', description:'Premium Japanese Matcha, 100g', price:24.99, stock:0, supplier:'Ippodo Tea', image:'', createdAt:'2024-03-10' },
    { id:genId(), code:'PRD010', name:'Face Moisturizer', category:'Beauty', description:'SPF 30, hyaluronic acid formula', price:49.99, stock:28, supplier:'CeraVe', image:'', createdAt:'2024-03-12' },
    { id:genId(), code:'PRD011', name:'LEGO City Set', category:'Toys', description:'800 pieces, police station theme', price:79.99, stock:15, supplier:'LEGO Group', image:'', createdAt:'2024-03-15' },
    { id:genId(), code:'PRD012', name:'Car Phone Mount', category:'Automotive', description:'Universal dashboard/windshield mount', price:19.99, stock:2, supplier:'iOttie', image:'', createdAt:'2024-03-18' },
  ];
  Storage.set(KEYS.PRODUCTS, products);

  // ── Inventory Movements
  const movements = [
    { id:genId(), productId:products[0].id, productName:products[0].name, type:'entry',  qty:5,  date:'2024-03-20', notes:'Initial stock', createdAt:'2024-03-20' },
    { id:genId(), productId:products[2].id, productName:products[2].name, type:'entry',  qty:20, date:'2024-03-21', notes:'Restock order', createdAt:'2024-03-21' },
    { id:genId(), productId:products[2].id, productName:products[2].name, type:'output', qty:5,  date:'2024-03-22', reason:'Sales', createdAt:'2024-03-22' },
    { id:genId(), productId:products[4].id, productName:products[4].name, type:'entry',  qty:10, date:'2024-03-23', notes:'New shipment', createdAt:'2024-03-23' },
    { id:genId(), productId:products[7].id, productName:products[7].name, type:'output', qty:15, date:'2024-03-24', reason:'Sales', createdAt:'2024-03-24' },
    { id:genId(), productId:products[3].id, productName:products[3].name, type:'output', qty:2,  date:'2024-03-25', reason:'Damaged', createdAt:'2024-03-25' },
  ];
  Storage.set(KEYS.MOVEMENTS, movements);

  // ── Sales (12 months of mock data)
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const sales = months.map((m, i) => ({
    id: genId(),
    month: m,
    monthIndex: i,
    year: 2024,
    revenue: Math.floor(Math.random() * 30000) + 15000,
    units: Math.floor(Math.random() * 500) + 150,
    cost: Math.floor(Math.random() * 15000) + 8000,
  }));
  Storage.set(KEYS.SALES, sales);

  // ── Promotions
  const promotions = [
    { id:genId(), productId:products[0].id, productName:products[0].name, discount:15, startDate:'2024-03-01', endDate:'2024-12-31', active:true, createdAt:'2024-03-01' },
    { id:genId(), productId:products[1].id, productName:products[1].name, discount:20, startDate:'2024-03-10', endDate:'2024-09-30', active:true, createdAt:'2024-03-10' },
    { id:genId(), productId:products[5].id, productName:products[5].name, discount:10, startDate:'2024-04-01', endDate:'2024-06-30', active:true, createdAt:'2024-04-01' },
    { id:genId(), productId:products[2].id, productName:products[2].name, discount:30, startDate:'2024-01-01', endDate:'2024-02-28', active:false, createdAt:'2024-01-01' },
  ];
  Storage.set(KEYS.PROMOTIONS, promotions);

  // Mark as initialized
  Storage.set(KEYS.SETTINGS, { initialized: true, initDate: today() });
};

/* ── Auth Check ────────────────────────────────────────────── */
const requireAuth = (role = null) => {
  const user = Storage.get(KEYS.USER);
  if (!user) { window.location.href = authPath(); return null; }
  if (role && user.role !== role && user.role !== 'admin') {
    Toast.error('Access denied.');
    window.location.href = authPath();
    return null;
  }
  return user;
};

const authPath = () => {
  // Detect relative depth
  const depth = (window.location.pathname.match(/\//g) || []).length - 1;
  return '../'.repeat(Math.max(depth - 1, 1)) + 'auth/login.html';
};

const dashPath = () => {
  const depth = (window.location.pathname.match(/\//g) || []).length - 1;
  return '../'.repeat(Math.max(depth - 1, 1)) + 'dashboard/index.html';
};

/* ── Logout ────────────────────────────────────────────────── */
const logout = () => {
  Confirm.show('You will be signed out of the system.', () => {
    Storage.remove(KEYS.USER);
    window.location.href = authPath();
  }, { title: 'Sign Out?', icon: '👋', confirmText: 'Sign Out', type: 'primary' });
};

/* ── Render Sidebar User ───────────────────────────────────── */
const renderSidebarUser = () => {
  const user = Storage.get(KEYS.USER);
  if (!user) return;
  const nameEl = $('.u-name');
  const roleEl = $('.u-role');
  const avatarEl = $('.user-avatar');
  if (nameEl) nameEl.textContent = user.name;
  if (roleEl)  roleEl.textContent = user.role === 'admin' ? 'Administrator' : 'Employee';
  if (avatarEl) avatarEl.textContent = user.name.charAt(0).toUpperCase();
};

/* ── On DOM Ready ──────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initMockData();
  initSidebar();
  setActiveNav();
  renderSidebarUser();

  // Logout buttons
  $$('[data-action="logout"]').forEach(btn => btn.addEventListener('click', logout));

  // Animate cards on load
  $$('.stat-card, .card').forEach((c, i) => {
    c.style.animationDelay = `${i * 0.05}s`;
    c.classList.add('fade-in');
  });
});

/* Export globals */
window.IMS = {
  Storage, KEYS, CATEGORIES, EMOJI_MAP, genId, formatDate, formatMoney,
  isoDate, today, Toast, Modal, Confirm, Validator, $, $$, el,
  setText, setHTML, getStockStatus, getProductEmoji, filterList,
  paginate, renderPagination, requireAuth, logout, formatMoney,
};
