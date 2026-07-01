/* ============================================================
   products.js — Product CRUD, Search, Filter
   ============================================================ */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const { Storage, KEYS, CATEGORIES, requireAuth, formatMoney, formatDate,
          Toast, Modal, Confirm, Validator, genId, today, getProductEmoji,
          getStockStatus, filterList, paginate, renderPagination, $ } = window.IMS;

  const user = requireAuth();
  if (!user) return;

  const page = window.IMS._page || detectPage();
  function detectPage() {
    const path = window.location.pathname;
    if (path.includes('create')) return 'create';
    if (path.includes('edit'))   return 'edit';
    if (path.includes('details'))return 'details';
    return 'list';
  }

  /* ── Populate Category Selects ─────────────────────────── */
  const populateCategorySelect = (sel) => {
    if (!sel) return;
    const blank = sel.dataset.blank;
    sel.innerHTML = (blank ? `<option value="">${blank}</option>` : '') +
      CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('');
  };
  document.querySelectorAll('select[data-type="category"]').forEach(populateCategorySelect);

  /* ══════════════════════════════════════════════════════════
     LIST PAGE
  ══════════════════════════════════════════════════════════ */
  if (page === 'list') {
    let currentPage = 1;
    const PER_PAGE = 10;
    let products = [];
    let filtered = [];

    const searchEl   = $('#product-search');
    const catFilter  = $('#category-filter');
    const tableBody  = $('#products-table-body');
    const pagEl      = $('#pagination');
    const countEl    = $('#product-count');

    const loadProducts = () => {
      products = Storage.get(KEYS.PRODUCTS, []);
      applyFilters();
    };

    const applyFilters = () => {
      const q   = searchEl?.value || '';
      const cat = catFilter?.value || '';
      filtered = products
        .filter(p => !cat || p.category === cat)
        .filter(p => !q || p.name.toLowerCase().includes(q.toLowerCase())
                        || p.code.toLowerCase().includes(q.toLowerCase())
                        || p.supplier.toLowerCase().includes(q.toLowerCase()));
      currentPage = 1;
      renderTable();
    };

    const renderTable = () => {
      if (!tableBody) return;
      const pager = paginate(filtered, currentPage, PER_PAGE);
      if (countEl) countEl.textContent = `${filtered.length} products`;

      if (!pager.items.length) {
        tableBody.innerHTML = `<tr><td colspan="7">
          <div class="empty-state">
            <div class="empty-icon">📦</div>
            <h3>No products found</h3>
            <p>Try adjusting your search or filters.</p>
          </div></td></tr>`;
        if (pagEl) pagEl.innerHTML = '';
        return;
      }

      tableBody.innerHTML = pager.items.map(p => {
        const s = getStockStatus(p.stock);
        return `<tr>
          <td>
            <div class="product-cell">
              <div class="product-thumb">${getProductEmoji(p.category)}</div>
              <div>
                <div class="font-semi">${p.name}</div>
                <div class="text-xs text-muted">${p.code}</div>
              </div>
            </div>
          </td>
          <td><span class="badge badge-primary">${p.category}</span></td>
          <td>${formatMoney(p.price)}</td>
          <td>
            <span class="stock-status ${s.cls}">
              <span class="status-dot ${s.dot}"></span>${p.stock}
            </span>
          </td>
          <td class="text-sm text-muted">${p.supplier}</td>
          <td class="text-sm text-muted">${formatDate(p.createdAt)}</td>
          <td>
            <div class="flex gap-1">
              <a href="details.html?id=${p.id}" class="btn btn-ghost btn-sm btn-icon" title="View">👁️</a>
              <a href="edit.html?id=${p.id}" class="btn btn-ghost btn-sm btn-icon" title="Edit">✏️</a>
              <button class="btn btn-ghost btn-sm btn-icon" onclick="deleteProduct('${p.id}')" title="Delete">🗑️</button>
            </div>
          </td>
        </tr>`;
      }).join('');

      if (pagEl) renderPagination(pagEl, pager, `(pg) => { window._prodPage=pg; window.IMS.renderProdPage(pg); }`);
    };

    window.IMS.renderProdPage = (pg) => { currentPage = pg; renderTable(); };

    window.deleteProduct = (id) => {
      Confirm.show('This product will be permanently deleted.', () => {
        const prods = Storage.get(KEYS.PRODUCTS, []);
        Storage.set(KEYS.PRODUCTS, prods.filter(p => p.id !== id));
        Toast.success('Product deleted.');
        loadProducts();
      }, { title: 'Delete Product?', icon: '🗑️' });
    };

    if (searchEl)  searchEl.addEventListener('input', applyFilters);
    if (catFilter) catFilter.addEventListener('change', applyFilters);

    loadProducts();
  }

  /* ══════════════════════════════════════════════════════════
     CREATE / EDIT PAGE
  ══════════════════════════════════════════════════════════ */
  if (page === 'create' || page === 'edit') {
    const form     = $('#product-form');
    const codeEl   = $('#code');
    const nameEl   = $('#name');
    const catEl    = $('#category');
    const descEl   = $('#description');
    const priceEl  = $('#price');
    const stockEl  = $('#stock');
    const supplierEl = $('#supplier');
    const dateEl   = $('#createdAt');

    // Auto-fill date on create
    if (page === 'create' && dateEl) dateEl.value = today();

    // Auto-generate code on create
    if (page === 'create' && codeEl) {
      const prods = Storage.get(KEYS.PRODUCTS, []);
      codeEl.value = `PRD${String(prods.length + 1).padStart(3, '0')}`;
    }

    // Load existing product on edit
    if (page === 'edit') {
      const params = new URLSearchParams(window.location.search);
      const id = params.get('id');
      const product = Storage.get(KEYS.PRODUCTS, []).find(p => p.id === id);
      if (!product) { Toast.error('Product not found.'); return; }

      if (codeEl)    codeEl.value    = product.code;
      if (nameEl)    nameEl.value    = product.name;
      if (catEl)     { populateCategorySelect(catEl); catEl.value = product.category; }
      if (descEl)    descEl.value    = product.description;
      if (priceEl)   priceEl.value   = product.price;
      if (stockEl)   stockEl.value   = product.stock;
      if (supplierEl)supplierEl.value= product.supplier;
      if (dateEl)    dateEl.value    = product.createdAt;

      const title = document.getElementById('page-title');
      if (title) title.textContent = 'Edit Product';
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();

        const fields = [
          { el: nameEl,    rules: { required: true }, errEl: document.getElementById('name-error') },
          { el: catEl,     rules: { required: true }, errEl: document.getElementById('cat-error') },
          { el: priceEl,   rules: { required: true, positive: true }, errEl: document.getElementById('price-error') },
          { el: stockEl,   rules: { required: true, min: 0 }, errEl: document.getElementById('stock-error') },
        ];

        if (!Validator.validate(fields)) return;

        const prods = Storage.get(KEYS.PRODUCTS, []);

        if (page === 'create') {
          const newProd = {
            id: genId(), code: codeEl?.value || '', name: nameEl.value,
            category: catEl.value, description: descEl?.value || '',
            price: Number(priceEl.value), stock: Number(stockEl.value),
            supplier: supplierEl?.value || '', image: '',
            createdAt: dateEl?.value || today(),
          };
          prods.push(newProd);
          Storage.set(KEYS.PRODUCTS, prods);
          Toast.success('Product created successfully!');
          setTimeout(() => window.location.href = 'list.html', 800);
        } else {
          const params = new URLSearchParams(window.location.search);
          const id = params.get('id');
          const idx = prods.findIndex(p => p.id === id);
          if (idx >= 0) {
            prods[idx] = { ...prods[idx],
              name: nameEl.value, category: catEl.value,
              description: descEl?.value || '', price: Number(priceEl.value),
              stock: Number(stockEl.value), supplier: supplierEl?.value || '',
              createdAt: dateEl?.value || prods[idx].createdAt,
            };
            Storage.set(KEYS.PRODUCTS, prods);
            Toast.success('Product updated successfully!');
            setTimeout(() => window.location.href = 'list.html', 800);
          }
        }
      });
    }
  }

  /* ══════════════════════════════════════════════════════════
     DETAILS PAGE
  ══════════════════════════════════════════════════════════ */
  if (page === 'details') {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const product = Storage.get(KEYS.PRODUCTS, []).find(p => p.id === id);

    if (!product) { Toast.error('Product not found.'); return; }

    const s = getStockStatus(product.stock);

    const setVal = (sel, val) => { const e = document.getElementById(sel); if(e) e.textContent = val; };
    setVal('d-emoji',    getProductEmoji(product.category));
    setVal('d-name',     product.name);
    setVal('d-code',     product.code);
    setVal('d-category', product.category);
    setVal('d-price',    formatMoney(product.price));
    setVal('d-stock',    product.stock);
    setVal('d-supplier', product.supplier);
    setVal('d-date',     formatDate(product.createdAt));
    setVal('d-desc',     product.description || 'No description provided.');

    const statusEl = document.getElementById('d-status');
    if (statusEl) statusEl.innerHTML = `<span class="stock-status ${s.cls}"><span class="status-dot ${s.dot}"></span>${s.label}</span>`;

    const editBtn = document.getElementById('edit-btn');
    if (editBtn) editBtn.href = `edit.html?id=${id}`;

    const deleteBtn = document.getElementById('delete-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        Confirm.show('This product will be permanently deleted.', () => {
          const prods = Storage.get(KEYS.PRODUCTS, []);
          Storage.set(KEYS.PRODUCTS, prods.filter(p => p.id !== id));
          Toast.success('Product deleted.');
          setTimeout(() => window.location.href = 'list.html', 800);
        }, { title: 'Delete Product?', icon: '🗑️' });
      });
    }

    // Related movements
    const movements = Storage.get(KEYS.MOVEMENTS, []).filter(m => m.productId === id);
    const movEl = document.getElementById('product-movements');
    if (movEl && movements.length) {
      movEl.innerHTML = movements.slice(-5).reverse().map(m => `
        <tr>
          <td><span class="badge ${m.type==='entry'?'badge-success':'badge-danger'}">${m.type}</span></td>
          <td>${m.qty}</td>
          <td>${formatDate(m.date)}</td>
          <td class="text-sm text-muted">${m.notes || m.reason || '—'}</td>
        </tr>`).join('');
    } else if (movEl) {
      movEl.innerHTML = '<tr><td colspan="4" class="text-center text-muted text-sm" style="padding:1rem">No movements recorded.</td></tr>';
    }
  }
});
