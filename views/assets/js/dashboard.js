/* ============================================================
   dashboard.js — Dashboard Statistics & Charts
   ============================================================ */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const { Storage, KEYS, requireAuth, formatMoney, formatDate, getStockStatus,
          getProductEmoji, setText, setHTML } = window.IMS;

  const user = requireAuth();
  if (!user) return;

  const products   = Storage.get(KEYS.PRODUCTS, []);
  const promotions = Storage.get(KEYS.PROMOTIONS, []);
  const sales      = Storage.get(KEYS.SALES, []);
  const movements  = Storage.get(KEYS.MOVEMENTS, []);

  /* ── Stats ─────────────────────────────────────────────── */
  const totalProducts  = products.length;
  const lowStockProds  = products.filter(p => p.stock <= 10 && p.stock > 0).length;
  const outStockProds  = products.filter(p => p.stock <= 0).length;
  const activePromos   = promotions.filter(p => p.active).length;
  const totalRevenue   = sales.reduce((s, m) => s + m.revenue, 0);
  const totalUnits     = sales.reduce((s, m) => s + m.units, 0);

  setText('#stat-total-products', totalProducts);
  setText('#stat-low-stock',      lowStockProds + outStockProds);
  setText('#stat-active-promos',  activePromos);
  setText('#stat-revenue',        formatMoney(totalRevenue));

  /* ── Welcome Banner ─────────────────────────────────────── */
  const banner = document.getElementById('welcome-name');
  if (banner) banner.textContent = user.name.split(' ')[0];

  /* ── Monthly Bar Chart ──────────────────────────────────── */
  const chartEl = document.getElementById('sales-bar-chart');
  if (chartEl && sales.length) {
    const maxRev = Math.max(...sales.map(s => s.revenue));
    chartEl.innerHTML = sales.map(s => {
      const pct = Math.round((s.revenue / maxRev) * 100);
      return `<div class="bar-group">
        <div class="bar" style="height:${pct}%" data-value="${formatMoney(s.revenue)}"></div>
        <span class="bar-label">${s.month}</span>
      </div>`;
    }).join('');
  }

  /* ── Best Sellers Chart ─────────────────────────────────── */
  const sellersEl = document.getElementById('best-sellers-chart');
  if (sellersEl) {
    // Simulate sold quantities from movements
    const soldMap = {};
    movements.filter(m => m.type === 'output').forEach(m => {
      soldMap[m.productName] = (soldMap[m.productName] || 0) + m.qty;
    });
    // Add mock data
    const mockSellers = [
      { name: 'Running Shoes', sold: 45 }, { name: 'MacBook Pro 14"', sold: 32 },
      { name: 'Wireless Headphones', sold: 28 }, { name: 'Yoga Mat', sold: 21 },
      { name: 'Men\'s Casual Shirt', sold: 18 },
    ];
    const maxSold = Math.max(...mockSellers.map(s => s.sold));
    sellersEl.innerHTML = mockSellers.map(s => `
      <div class="h-bar-item">
        <div class="h-bar-info">
          <span class="h-bar-name">${s.name}</span>
          <span class="h-bar-val">${s.sold} units</span>
        </div>
        <div class="h-bar-track">
          <div class="h-bar-fill" style="width:${Math.round(s.sold/maxSold*100)}%"></div>
        </div>
      </div>`).join('');
  }

  /* ── Recent Products Table ──────────────────────────────── */
  const tableEl = document.getElementById('recent-products-table');
  if (tableEl) {
    const recent = [...products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 8);
    if (recent.length) {
      tableEl.innerHTML = recent.map(p => {
        const s = getStockStatus(p.stock);
        return `<tr>
          <td>
            <div class="product-cell">
              <div class="product-thumb">${getProductEmoji(p.category)}</div>
              <div>
                <div class="font-semi text-sm">${p.name}</div>
                <div class="text-xs text-muted">${p.code}</div>
              </div>
            </div>
          </td>
          <td><span class="badge badge-primary">${p.category}</span></td>
          <td><span class="stock-status ${s.cls}"><span class="status-dot ${s.dot}"></span>${p.stock}</span></td>
          <td class="text-sm text-muted">${formatDate(p.createdAt)}</td>
          <td><a href="../products/details.html?id=${p.id}" class="btn btn-ghost btn-sm">View</a></td>
        </tr>`;
      }).join('');
    } else {
      tableEl.innerHTML = '<tr><td colspan="5"><div class="empty-state"><p>No products yet.</p></div></td></tr>';
    }
  }

  /* ── Low Stock Alert List ───────────────────────────────── */
  const lowListEl = document.getElementById('low-stock-list');
  if (lowListEl) {
    const lowProds = products.filter(p => p.stock <= 10).sort((a, b) => a.stock - b.stock).slice(0, 6);
    if (lowProds.length) {
      lowListEl.innerHTML = lowProds.map(p => `
        <div class="low-stock-item">
          <span class="item-name">${p.name}</span>
          <span class="item-qty">${p.stock <= 0 ? 'Out of stock' : `${p.stock} left`}</span>
        </div>`).join('');
    } else {
      lowListEl.innerHTML = '<p class="text-sm text-muted text-center" style="padding:1rem">All products are well stocked! 🎉</p>';
    }
  }

  /* ── Quick Stats ─────────────────────────────────────────── */
  setText('#qs-total-units', totalUnits.toLocaleString());
  setText('#qs-products',    totalProducts);
  setText('#qs-categories',  [...new Set(products.map(p => p.category))].length);
  setText('#qs-movements',   movements.length);
});
