/* ============================================================
   inventory.js — Stock, Entries, Outputs
   ============================================================ */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const { Storage, KEYS, requireAuth, formatMoney, formatDate, Toast,
          Validator, genId, today, getStockStatus, filterList,
          paginate, renderPagination, $ } = window.IMS;

  const user = requireAuth();
  if (!user) return;

  const path = window.location.pathname;
  const isStock   = path.includes('stock');
  const isEntries = path.includes('entries');
  const isOutputs = path.includes('outputs');

  /* ── Populate product dropdowns ─────────────────────────── */
  const populateProductSelect = (sel) => {
    if (!sel) return;
    const products = Storage.get(KEYS.PRODUCTS, []);
    sel.innerHTML = '<option value="">Select product…</option>' +
      products.map(p => `<option value="${p.id}" data-stock="${p.stock}">${p.name} (${p.code})</option>`).join('');
  };
  document.querySelectorAll('select[data-type="product"]').forEach(populateProductSelect);

  /* ══════════════════════════════════════════════════════════
     STOCK PAGE
  ══════════════════════════════════════════════════════════ */
  if (isStock) {
    let products = [];
    let filtered = [];
    let currentPage = 1;
    const PER_PAGE = 12;

    const searchEl  = $('#stock-search');
    const statusFilter = $('#status-filter');
    const tableBody = $('#stock-table-body');
    const pagEl     = $('#pagination');
    const countEl   = $('#stock-count');

    const statEl = (id) => document.getElementById(id);

    const load = () => {
      products = Storage.get(KEYS.PRODUCTS, []);
      statEl('total-items') && (statEl('total-items').textContent = products.length);
      statEl('in-stock-count') && (statEl('in-stock-count').textContent = products.filter(p => p.stock > 10).length);
      statEl('low-stock-count') && (statEl('low-stock-count').textContent = products.filter(p => p.stock > 0 && p.stock <= 10).length);
      statEl('out-stock-count') && (statEl('out-stock-count').textContent = products.filter(p => p.stock <= 0).length);
      applyFilters();
    };

    const applyFilters = () => {
      const q      = searchEl?.value || '';
      const status = statusFilter?.value || '';
      filtered = products.filter(p => {
        const s = getStockStatus(p.stock);
        if (status === 'in'  && s.cls !== 'in-stock')  return false;
        if (status === 'low' && s.cls !== 'low-stock') return false;
        if (status === 'out' && s.cls !== 'out-stock') return false;
        if (q && !p.name.toLowerCase().includes(q.toLowerCase()) &&
                 !p.code.toLowerCase().includes(q.toLowerCase())) return false;
        return true;
      });
      currentPage = 1;
      renderTable();
    };

    const renderTable = () => {
      if (!tableBody) return;
      const pager = paginate(filtered, currentPage, PER_PAGE);
      if (countEl) countEl.textContent = `${filtered.length} items`;

      if (!pager.items.length) {
        tableBody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">📦</div><h3>No items found</h3></div></td></tr>`;
        if (pagEl) pagEl.innerHTML = '';
        return;
      }

      tableBody.innerHTML = pager.items.map(p => {
        const s = getStockStatus(p.stock);
        return `<tr>
          <td class="font-semi text-sm">${p.code}</td>
          <td>
            <div class="product-cell">
              <div class="product-thumb">${window.IMS.getProductEmoji(p.category)}</div>
              <span class="font-semi">${p.name}</span>
            </div>
          </td>
          <td><span class="badge badge-primary">${p.category}</span></td>
          <td class="font-bold">${p.stock}</td>
          <td><span class="stock-status ${s.cls}"><span class="status-dot ${s.dot}"></span>${s.label}</span></td>
          <td>
            <div class="flex gap-1">
              <a href="../products/edit.html?id=${p.id}" class="btn btn-ghost btn-sm">Edit</a>
              <a href="entries.html" class="btn btn-success btn-sm">+ Entry</a>
            </div>
          </td>
        </tr>`;
      }).join('');

      if (pagEl) renderPagination(pagEl, pager, `(pg) => { window._stockPage=pg; window.IMS._stockRender && window.IMS._stockRender(pg); }`);
      window.IMS._stockRender = (pg) => { currentPage = pg; renderTable(); };
    };

    if (searchEl)    searchEl.addEventListener('input', applyFilters);
    if (statusFilter)statusFilter.addEventListener('change', applyFilters);
    load();
  }

  /* ══════════════════════════════════════════════════════════
     ENTRIES PAGE
  ══════════════════════════════════════════════════════════ */
  if (isEntries) {
    const form      = $('#entry-form');
    const prodSel   = $('#entry-product');
    const qtyEl     = $('#entry-qty');
    const dateEl    = $('#entry-date');
    const notesEl   = $('#entry-notes');
    const tableBody = $('#entries-table-body');

    if (dateEl) dateEl.value = today();

    // Current stock preview
    if (prodSel) {
      prodSel.addEventListener('change', () => {
        const opt = prodSel.options[prodSel.selectedIndex];
        const cur = document.getElementById('current-stock');
        if (cur) cur.textContent = `Current stock: ${opt.dataset.stock || 0}`;
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const valid = Validator.validate([
          { el: prodSel, rules: { required: true }, errEl: document.getElementById('prod-error') },
          { el: qtyEl,   rules: { required: true, positive: true }, errEl: document.getElementById('qty-error') },
          { el: dateEl,  rules: { required: true }, errEl: document.getElementById('date-error') },
        ]);
        if (!valid) return;

        const products = Storage.get(KEYS.PRODUCTS, []);
        const pidx = products.findIndex(p => p.id === prodSel.value);
        if (pidx < 0) { Toast.error('Product not found.'); return; }

        const qty = Number(qtyEl.value);
        products[pidx].stock += qty;
        Storage.set(KEYS.PRODUCTS, products);

        const movements = Storage.get(KEYS.MOVEMENTS, []);
        movements.push({
          id: genId(), productId: prodSel.value,
          productName: products[pidx].name, type: 'entry',
          qty, date: dateEl.value, notes: notesEl?.value || '',
          createdAt: today(),
        });
        Storage.set(KEYS.MOVEMENTS, movements);

        Toast.success(`Added ${qty} units to ${products[pidx].name}.`);
        form.reset();
        if (dateEl) dateEl.value = today();
        loadEntriesTable();
      });
    }

    const loadEntriesTable = () => {
      if (!tableBody) return;
      const movements = Storage.get(KEYS.MOVEMENTS, []).filter(m => m.type === 'entry');
      if (!movements.length) {
        tableBody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><p>No entries yet.</p></div></td></tr>';
        return;
      }
      tableBody.innerHTML = [...movements].reverse().slice(0, 20).map(m => `
        <tr>
          <td class="font-semi">${m.productName}</td>
          <td><span class="badge badge-success">+${m.qty}</span></td>
          <td>${formatDate(m.date)}</td>
          <td class="text-sm text-muted">${m.notes || '—'}</td>
          <td class="text-xs text-muted">${formatDate(m.createdAt)}</td>
        </tr>`).join('');
    };
    loadEntriesTable();
  }

  /* ══════════════════════════════════════════════════════════
     OUTPUTS PAGE
  ══════════════════════════════════════════════════════════ */
  if (isOutputs) {
    const form      = $('#output-form');
    const prodSel   = $('#output-product');
    const qtyEl     = $('#output-qty');
    const dateEl    = $('#output-date');
    const reasonEl  = $('#output-reason');
    const tableBody = $('#outputs-table-body');

    if (dateEl) dateEl.value = today();

    if (prodSel) {
      prodSel.addEventListener('change', () => {
        const opt = prodSel.options[prodSel.selectedIndex];
        const cur = document.getElementById('current-stock');
        if (cur) cur.textContent = `Current stock: ${opt.dataset.stock || 0}`;
        if (qtyEl) qtyEl.max = opt.dataset.stock || 9999;
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const valid = Validator.validate([
          { el: prodSel,  rules: { required: true }, errEl: document.getElementById('prod-error') },
          { el: qtyEl,    rules: { required: true, positive: true }, errEl: document.getElementById('qty-error') },
          { el: dateEl,   rules: { required: true }, errEl: document.getElementById('date-error') },
          { el: reasonEl, rules: { required: true }, errEl: document.getElementById('reason-error') },
        ]);
        if (!valid) return;

        const products = Storage.get(KEYS.PRODUCTS, []);
        const pidx = products.findIndex(p => p.id === prodSel.value);
        if (pidx < 0) { Toast.error('Product not found.'); return; }

        const qty = Number(qtyEl.value);
        if (qty > products[pidx].stock) {
          Toast.error(`Insufficient stock. Available: ${products[pidx].stock}`);
          return;
        }

        products[pidx].stock -= qty;
        Storage.set(KEYS.PRODUCTS, products);

        const movements = Storage.get(KEYS.MOVEMENTS, []);
        movements.push({
          id: genId(), productId: prodSel.value,
          productName: products[pidx].name, type: 'output',
          qty, date: dateEl.value, reason: reasonEl?.value || '',
          createdAt: today(),
        });
        Storage.set(KEYS.MOVEMENTS, movements);

        Toast.success(`Removed ${qty} units from ${products[pidx].name}.`);
        form.reset();
        if (dateEl) dateEl.value = today();
        // Refresh product select
        document.querySelectorAll('select[data-type="product"]').forEach(s => {
          const val = s.value;
          window.IMS.Storage.get(window.IMS.KEYS.PRODUCTS, []).forEach(p => {
            const opt = s.querySelector(`option[value="${p.id}"]`);
            if (opt) opt.dataset.stock = p.stock;
          });
          s.value = val;
        });
        loadOutputsTable();
      });
    }

    const loadOutputsTable = () => {
      if (!tableBody) return;
      const movements = Storage.get(KEYS.MOVEMENTS, []).filter(m => m.type === 'output');
      if (!movements.length) {
        tableBody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><p>No outputs yet.</p></div></td></tr>';
        return;
      }
      tableBody.innerHTML = [...movements].reverse().slice(0, 20).map(m => `
        <tr>
          <td class="font-semi">${m.productName}</td>
          <td><span class="badge badge-danger">-${m.qty}</span></td>
          <td>${formatDate(m.date)}</td>
          <td class="text-sm text-muted">${m.reason || '—'}</td>
          <td class="text-xs text-muted">${formatDate(m.createdAt)}</td>
        </tr>`).join('');
    };
    loadOutputsTable();
  }
});
