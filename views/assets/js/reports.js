/* ============================================================
   reports.js — Financial, Sales, Inventory Reports
   ============================================================ */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const { Storage, KEYS, requireAuth, formatMoney, formatDate,
          getStockStatus, $ } = window.IMS;

  const user = requireAuth();
  if (!user) return;

  const path = window.location.pathname;
  const isFinancial  = path.includes('financial');
  const isSales      = path.includes('sales');
  const isInventory  = path.includes('inventory');

  const products   = Storage.get(KEYS.PRODUCTS, []);
  const sales      = Storage.get(KEYS.SALES, []);
  const movements  = Storage.get(KEYS.MOVEMENTS, []);
  const promotions = Storage.get(KEYS.PROMOTIONS, []);

  const setVal = (id, val) => { const e = document.getElementById(id); if(e) e.textContent = val; };

  /* ══════════════════════════════════════════════════════════
     FINANCIAL REPORT
  ══════════════════════════════════════════════════════════ */
  if (isFinancial) {
    const totalRevenue = sales.reduce((s, m) => s + m.revenue, 0);
    const totalCost    = sales.reduce((s, m) => s + m.cost, 0);
    const netProfit    = totalRevenue - totalCost;
    const margin       = totalRevenue > 0 ? (netProfit / totalRevenue * 100).toFixed(1) : 0;

    setVal('fin-revenue', formatMoney(totalRevenue));
    setVal('fin-cost',    formatMoney(totalCost));
    setVal('fin-profit',  formatMoney(netProfit));
    setVal('fin-margin',  `${margin}%`);

    // Monthly bar chart
    const chartEl = document.getElementById('fin-bar-chart');
    if (chartEl && sales.length) {
      const maxRev = Math.max(...sales.map(s => s.revenue));
      chartEl.innerHTML = sales.map(s => {
        const pct = Math.round(s.revenue / maxRev * 100);
        return `<div class="bar-group">
          <div class="bar" style="height:${pct}%" data-value="${formatMoney(s.revenue)}"></div>
          <span class="bar-label">${s.month}</span>
        </div>`;
      }).join('');
    }

    // Profit vs Cost breakdown
    const pieEl = document.getElementById('profit-pie');
    if (pieEl && totalRevenue > 0) {
      const profitPct = Math.round(netProfit / totalRevenue * 100);
      const costPct   = 100 - profitPct;
      const r = 60, cx = 80, cy = 80;
      const circumference = 2 * Math.PI * r;
      const profitDash = circumference * (profitPct / 100);
      pieEl.innerHTML = `
        <div class="donut-chart-wrap">
          <div class="donut-chart">
            <svg width="160" height="160" viewBox="0 0 160 160">
              <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#F3F4F6" stroke-width="20"/>
              <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#22C55E" stroke-width="20"
                stroke-dasharray="${profitDash} ${circumference - profitDash}" stroke-linecap="round"/>
              <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EF4444" stroke-width="20"
                stroke-dasharray="${circumference - profitDash} ${profitDash}"
                stroke-dashoffset="${-profitDash}" stroke-linecap="round"/>
            </svg>
            <div class="donut-center">
              <span class="dc-val">${profitPct}%</span>
              <span class="dc-label">Profit</span>
            </div>
          </div>
          <div class="donut-legend">
            <div class="legend-item"><span class="legend-dot" style="background:#22C55E"></span><span class="legend-name">Net Profit</span><span class="legend-pct">${profitPct}%</span></div>
            <div class="legend-item"><span class="legend-dot" style="background:#EF4444"></span><span class="legend-name">Costs</span><span class="legend-pct">${costPct}%</span></div>
          </div>
        </div>`;
    }
  }

  /* ══════════════════════════════════════════════════════════
     SALES REPORT
  ══════════════════════════════════════════════════════════ */
  if (isSales) {
    const totalUnits = sales.reduce((s, m) => s + m.units, 0);
    const totalRev   = sales.reduce((s, m) => s + m.revenue, 0);
    const avgPerUnit = totalUnits > 0 ? totalRev / totalUnits : 0;

    setVal('sales-units',   totalUnits.toLocaleString());
    setVal('sales-revenue', formatMoney(totalRev));
    setVal('sales-avg',     formatMoney(avgPerUnit));

    // Best sellers mock
    const bestSellers = [
      { name: 'Running Shoes',       sold: 45, revenue: 4049.55 },
      { name: 'MacBook Pro 14"',     sold: 32, revenue: 63999.68 },
      { name: 'Wireless Headphones', sold: 28, revenue: 8399.72 },
      { name: 'Yoga Mat',            sold: 21, revenue: 734.79 },
      { name: 'Men\'s Casual Shirt', sold: 18, revenue: 719.82 },
    ];
    const maxSold = Math.max(...bestSellers.map(b => b.sold));

    const sellersEl = document.getElementById('sales-sellers-chart');
    if (sellersEl) {
      sellersEl.innerHTML = bestSellers.map((b, i) => {
        const colors = ['#2563EB','#22C55E','#F59E0B','#EF4444','#8B5CF6'];
        return `<div class="h-bar-item">
          <div class="h-bar-info">
            <span class="h-bar-name">${b.name}</span>
            <span class="h-bar-val">${b.sold} units · ${formatMoney(b.revenue)}</span>
          </div>
          <div class="h-bar-track">
            <div class="h-bar-fill" style="width:${Math.round(b.sold/maxSold*100)}%;background:${colors[i]}"></div>
          </div>
        </div>`;
      }).join('');
    }

    // Category breakdown
    const catMap = {};
    products.forEach(p => {
      catMap[p.category] = (catMap[p.category] || 0) + p.price * 2; // mock
    });
    const catTotal = Object.values(catMap).reduce((a, b) => a + b, 0);
    const catEl = document.getElementById('category-breakdown');
    if (catEl && catTotal > 0) {
      const colors = ['#2563EB','#22C55E','#F59E0B','#EF4444','#8B5CF6','#EC4899','#14B8A6','#F97316'];
      catEl.innerHTML = Object.entries(catMap)
        .sort((a,b) => b[1]-a[1]).slice(0,8)
        .map(([cat, val], i) => `
          <div class="progress-item">
            <div class="progress-info">
              <span class="p-name">${cat}</span>
              <span class="p-val">${formatMoney(val)} · ${Math.round(val/catTotal*100)}%</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${Math.round(val/catTotal*100)}%;background:${colors[i%colors.length]}"></div>
            </div>
          </div>`).join('');
    }
  }

  /* ══════════════════════════════════════════════════════════
     INVENTORY REPORT
  ══════════════════════════════════════════════════════════ */
  if (isInventory) {
    const outStock  = products.filter(p => p.stock <= 0);
    const lowStock  = products.filter(p => p.stock > 0 && p.stock <= 10);
    const slowItems = products.filter(p => {
      const moved = movements.filter(m => m.productId === p.id).length;
      return moved === 0 && p.stock > 0;
    });
    const totalValue = products.reduce((s, p) => s + p.price * p.stock, 0);

    setVal('inv-out-count',   outStock.length);
    setVal('inv-low-count',   lowStock.length);
    setVal('inv-slow-count',  slowItems.length);
    setVal('inv-total-value', formatMoney(totalValue));

    const renderList = (id, items, emptyMsg) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (!items.length) { el.innerHTML = `<tr><td colspan="4"><div class="empty-state"><p>${emptyMsg}</p></div></td></tr>`; return; }
      el.innerHTML = items.map(p => {
        const s = getStockStatus(p.stock);
        return `<tr>
          <td class="font-semi text-sm">${p.code}</td>
          <td>${p.name}</td>
          <td><span class="stock-status ${s.cls}"><span class="status-dot ${s.dot}"></span>${p.stock}</span></td>
          <td><a href="../products/edit.html?id=${p.id}" class="btn btn-primary btn-sm">Restock</a></td>
        </tr>`;
      }).join('');
    };

    renderList('out-stock-table', outStock,  'No out-of-stock products! 🎉');
    renderList('low-stock-table', lowStock,  'No low-stock products! 🎉');
    renderList('slow-table',      slowItems, 'No slow-moving products detected.');

    // Stock value by category
    const catValue = {};
    products.forEach(p => {
      catValue[p.category] = (catValue[p.category] || 0) + p.price * p.stock;
    });
    const cvTotal = Object.values(catValue).reduce((a,b)=>a+b,0);
    const cvEl = document.getElementById('stock-value-chart');
    if (cvEl && cvTotal > 0) {
      const colors = ['#2563EB','#22C55E','#F59E0B','#EF4444','#8B5CF6','#EC4899'];
      cvEl.innerHTML = Object.entries(catValue).sort((a,b)=>b[1]-a[1]).map(([cat,val],i) => `
        <div class="progress-item">
          <div class="progress-info">
            <span class="p-name">${cat}</span>
            <span class="p-val">${formatMoney(val)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${Math.round(val/cvTotal*100)}%;background:${colors[i%colors.length]}"></div>
          </div>
        </div>`).join('');
    }
  }
});
