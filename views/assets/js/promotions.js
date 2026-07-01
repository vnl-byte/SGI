/* ============================================================
   promotions.js — Promotions CRUD
   ============================================================ */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const { Storage, KEYS, requireAuth, formatDate, Toast,
          Validator, Confirm, genId, today, formatMoney, $ } = window.IMS;

  const user = requireAuth();
  if (!user) return;

  const path = window.location.pathname;
  const isCreate = path.includes('create');

  /* ── Populate product dropdown ───────────────────────────── */
  const populateProductSelect = (sel) => {
    if (!sel) return;
    const products = Storage.get(KEYS.PRODUCTS, []);
    sel.innerHTML = '<option value="">Select product…</option>' +
      products.map(p => `<option value="${p.id}">${p.name} (${p.code})</option>`).join('');
  };
  document.querySelectorAll('select[data-type="product"]').forEach(populateProductSelect);

  /* ══════════════════════════════════════════════════════════
     LIST PAGE
  ══════════════════════════════════════════════════════════ */
  if (!isCreate) {
    const promoGrid = document.getElementById('promo-grid');
    const filterEl  = document.getElementById('promo-filter');
    const countEl   = document.getElementById('promo-count');

    let allPromos = [];

    const load = () => {
      allPromos = Storage.get(KEYS.PROMOTIONS, []);
      render(allPromos);
    };

    const render = (promos) => {
      if (countEl) countEl.textContent = `${promos.length} promotions`;
      if (!promoGrid) return;

      if (!promos.length) {
        promoGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
          <div class="empty-icon">🏷️</div>
          <h3>No promotions found</h3>
          <p>Create your first promotion to get started.</p>
          <a href="create.html" class="btn btn-primary mt-2">+ New Promotion</a>
        </div>`;
        return;
      }

      promoGrid.innerHTML = promos.map(p => {
        const isActive = p.active && new Date(p.endDate) >= new Date();
        const totalDays = Math.ceil((new Date(p.endDate)-new Date(p.startDate))/(1000*60*60*24));
        const elapsed   = Math.ceil((new Date()-new Date(p.startDate))/(1000*60*60*24));
        const progress  = Math.min(100, Math.max(0, Math.round(elapsed/totalDays*100)));
        const daysLeft  = Math.ceil((new Date(p.endDate)-new Date())/(1000*60*60*24));

        return `<div class="promo-card">
          <div class="promo-header" style="${!isActive?'background:linear-gradient(135deg,#6B7280,#9CA3AF)':''}">
            <div class="promo-discount">${p.discount}% OFF</div>
            <div class="promo-name">${p.productName}</div>
          </div>
          <div class="promo-body">
            <div class="promo-dates">
              📅 ${formatDate(p.startDate)} → ${formatDate(p.endDate)}
            </div>
            <div class="flex-between mb-1">
              <span class="badge ${isActive ? 'badge-success' : 'badge-gray'}">${isActive ? '✅ Active' : '⏸️ Inactive'}</span>
              <span class="text-xs text-muted">${isActive ? daysLeft > 0 ? `${daysLeft}d left` : 'Ended' : 'Ended'}</span>
            </div>
            <div class="promo-status-bar">
              <div class="promo-progress" style="width:${progress}%"></div>
            </div>
          </div>
          <div class="promo-actions">
            <button class="btn btn-ghost btn-sm" onclick="togglePromo('${p.id}')">
              ${p.active ? '⏸️ Deactivate' : '▶️ Activate'}
            </button>
            <button class="btn btn-ghost btn-sm" onclick="editPromo('${p.id}')">✏️ Edit</button>
            <button class="btn btn-danger btn-sm" onclick="deletePromo('${p.id}')">🗑️</button>
          </div>
        </div>`;
      }).join('');
    };

    if (filterEl) {
      filterEl.addEventListener('change', () => {
        const val = filterEl.value;
        if (val === 'active') render(allPromos.filter(p => p.active));
        else if (val === 'inactive') render(allPromos.filter(p => !p.active));
        else render(allPromos);
      });
    }

    window.togglePromo = (id) => {
      const promos = Storage.get(KEYS.PROMOTIONS, []);
      const idx = promos.findIndex(p => p.id === id);
      if (idx >= 0) {
        promos[idx].active = !promos[idx].active;
        Storage.set(KEYS.PROMOTIONS, promos);
        Toast.success(`Promotion ${promos[idx].active ? 'activated' : 'deactivated'}.`);
        load();
      }
    };

    window.editPromo = (id) => {
      const promo = Storage.get(KEYS.PROMOTIONS, []).find(p => p.id === id);
      if (!promo) return;
      const modal = document.getElementById('edit-promo-modal');
      if (!modal) return;

      document.getElementById('edit-promo-id').value        = id;
      document.getElementById('edit-discount').value        = promo.discount;
      document.getElementById('edit-start-date').value      = promo.startDate;
      document.getElementById('edit-end-date').value        = promo.endDate;
      document.getElementById('edit-promo-name').textContent= promo.productName;

      window.IMS.Modal.open('edit-promo-modal');
    };

    window.deletePromo = (id) => {
      Confirm.show('This promotion will be permanently deleted.', () => {
        const promos = Storage.get(KEYS.PROMOTIONS, []);
        Storage.set(KEYS.PROMOTIONS, promos.filter(p => p.id !== id));
        Toast.success('Promotion deleted.');
        load();
      }, { title: 'Delete Promotion?', icon: '🗑️' });
    };

    // Edit modal submit
    const editForm = document.getElementById('edit-promo-form');
    if (editForm) {
      editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id      = document.getElementById('edit-promo-id').value;
        const discount= Number(document.getElementById('edit-discount').value);
        const start   = document.getElementById('edit-start-date').value;
        const end     = document.getElementById('edit-end-date').value;

        if (!discount || discount < 1 || discount > 99) { Toast.error('Discount must be 1-99%.'); return; }
        if (!start || !end || end < start) { Toast.error('End date must be after start date.'); return; }

        const promos = Storage.get(KEYS.PROMOTIONS, []);
        const idx = promos.findIndex(p => p.id === id);
        if (idx >= 0) {
          promos[idx] = { ...promos[idx], discount, startDate: start, endDate: end };
          Storage.set(KEYS.PROMOTIONS, promos);
          Toast.success('Promotion updated!');
          window.IMS.Modal.close('edit-promo-modal');
          load();
        }
      });
    }

    load();
  }

  /* ══════════════════════════════════════════════════════════
     CREATE PAGE
  ══════════════════════════════════════════════════════════ */
  if (isCreate) {
    const form      = $('#promo-form');
    const prodEl    = $('#promo-product');
    const discEl    = $('#discount');
    const startEl   = $('#start-date');
    const endEl     = $('#end-date');

    if (startEl) startEl.value = today();
    if (endEl)   endEl.min     = today();
    if (startEl) startEl.addEventListener('change', () => { if(endEl) endEl.min = startEl.value; });

    // Live preview
    if (discEl) discEl.addEventListener('input', updatePreview);
    if (prodEl) prodEl.addEventListener('change', updatePreview);
    function updatePreview() {
      const prev = document.getElementById('discount-preview');
      if (prev) prev.textContent = discEl.value ? `${discEl.value}% OFF` : '–%';
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const valid = Validator.validate([
          { el: prodEl,  rules: { required: true }, errEl: document.getElementById('prod-error') },
          { el: discEl,  rules: { required: true, min: 1, max: 99 }, errEl: document.getElementById('disc-error') },
          { el: startEl, rules: { required: true }, errEl: document.getElementById('start-error') },
          { el: endEl,   rules: { required: true }, errEl: document.getElementById('end-error') },
        ]);
        if (!valid) return;
        if (endEl.value < startEl.value) { Toast.error('End date must be after start date.'); return; }

        const products = Storage.get(KEYS.PRODUCTS, []);
        const product  = products.find(p => p.id === prodEl.value);
        if (!product)  { Toast.error('Product not found.'); return; }

        const promos = Storage.get(KEYS.PROMOTIONS, []);
        promos.push({
          id: genId(), productId: prodEl.value, productName: product.name,
          discount: Number(discEl.value), startDate: startEl.value,
          endDate: endEl.value, active: true, createdAt: today(),
        });
        Storage.set(KEYS.PROMOTIONS, promos);
        Toast.success('Promotion created!');
        setTimeout(() => window.location.href = 'list.html', 800);
      });
    }
  }
});
