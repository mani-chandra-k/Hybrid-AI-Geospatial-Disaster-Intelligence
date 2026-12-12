/**
 * page-data.js  —  Filterable data explorer
 */
import { API }  from './api.js';
import { fmt, riskPill, showLoading } from './ui.js';

export async function renderData(root) {
  root.innerHTML = `
    <div class="section container">
      <div class="section-head">
        <div>
          <div class="label-tag">Dataset Explorer</div>
          <h2>Environmental Records</h2>
        </div>
      </div>

      <!-- Tabs -->
      <div style="display:flex;gap:0;border-bottom:1px solid var(--border);margin-bottom:24px" id="data-tabs">
        <button class="tab-btn active" data-tab="disaster">Disaster Dataset (500)</button>
        <button class="tab-btn" data-tab="resource">Resource Allocation (100)</button>
      </div>

      <!-- Disaster tab -->
      <div id="tab-disaster">
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px;align-items:flex-end">
          <div class="form-group" style="margin:0;min-width:150px">
            <label>Land Use</label>
            <select id="filter-land">
              <option value="">All types</option>
              <option>Urban</option><option>Rural</option>
              <option>Forest</option><option>Industrial</option>
            </select>
          </div>
          <div class="form-group" style="margin:0;min-width:150px">
            <label>Disaster Occurred</label>
            <select id="filter-occurred">
              <option value="">All</option>
              <option value="1">Yes (1)</option>
              <option value="0">No (0)</option>
            </select>
          </div>
          <button class="btn btn-dark btn-sm" id="apply-filter" style="margin-bottom:1px">Apply Filter</button>
          <span id="total-label" style="font-size:0.78rem;color:var(--ink-light);align-self:center"></span>
        </div>
        <div class="table-wrap" id="disaster-table-wrap">
          <div class="loading"><div class="spinner"></div></div>
        </div>
        <div style="display:flex;gap:8px;margin-top:12px;align-items:center" id="pagination">
          <button class="btn btn-ghost btn-sm" id="prev-page" disabled>← Prev</button>
          <span id="page-info" style="font-size:0.8rem;color:var(--ink-light)"></span>
          <button class="btn btn-ghost btn-sm" id="next-page">Next →</button>
        </div>
      </div>

      <!-- Resource tab -->
      <div id="tab-resource" style="display:none">
        <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px;align-items:flex-end">
          <div class="form-group" style="margin:0;min-width:150px">
            <label>Severity</label>
            <select id="filter-severity">
              <option value="">All</option>
              <option>Low</option><option>Medium</option><option>High</option>
            </select>
          </div>
          <button class="btn btn-dark btn-sm" id="apply-res-filter">Apply</button>
        </div>
        <div class="table-wrap" id="resource-table-wrap">
          <div class="loading"><div class="spinner"></div></div>
        </div>
      </div>
    </div>
  `;

  // Tab styles
  const style = document.createElement('style');
  style.textContent = `.tab-btn{padding:10px 18px;border:none;background:transparent;font-family:'DM Sans',sans-serif;font-size:0.83rem;color:var(--ink-light);cursor:pointer;border-bottom:2px solid transparent;transition:color .15s,border-color .15s}.tab-btn.active{color:var(--accent);border-bottom-color:var(--accent)}`;
  root.appendChild(style);

  let currentPage = 1;
  let currentFilters = {};

  async function loadDisaster(page = 1, filters = {}) {
    currentPage = page;
    currentFilters = filters;
    const wrap = document.getElementById('disaster-table-wrap');
    showLoading(wrap);
    try {
      const r = await API.disasterData({ page, limit: 20, ...filters });
      document.getElementById('total-label').textContent = `${r.total} records`;
      document.getElementById('page-info').textContent = `Page ${r.page} of ${r.pages}`;
      document.getElementById('prev-page').disabled = r.page <= 1;
      document.getElementById('next-page').disabled = r.page >= r.pages;

      wrap.innerHTML = `
        <table>
          <thead><tr>
            <th>#</th><th>Lat</th><th>Lng</th><th>Rainfall</th><th>Humidity</th>
            <th>Wind</th><th>River Level</th><th>Land Use</th><th>Flood Risk</th><th>Occurred</th>
          </tr></thead>
          <tbody>${r.data.map((d,i) => `
            <tr>
              <td class="td-mono" style="color:var(--ink-light)">${(page-1)*20+i+1}</td>
              <td class="td-mono">${(+d.latitude).toFixed(2)}</td>
              <td class="td-mono">${(+d.longitude).toFixed(2)}</td>
              <td class="td-mono">${d.rainfall}mm</td>
              <td class="td-mono">${d.humidity}%</td>
              <td class="td-mono">${d.wind_speed}km/h</td>
              <td class="td-mono">${(+d.river_level).toFixed(1)}m</td>
              <td><span class="pill ${d.land_use_type==='Urban'?'pill-blue':d.land_use_type==='Forest'?'pill-green':d.land_use_type==='Industrial'?'pill-red':'pill-amber'}">${d.land_use_type}</span></td>
              <td class="td-mono">${fmt(d.flood_risk_index,0)}</td>
              <td>${d.disaster_occurred ? `<span class="pill pill-red">Yes</span>` : `<span class="pill pill-green">No</span>`}</td>
            </tr>`).join('')}
          </tbody>
        </table>`;
    } catch(e) {
      wrap.innerHTML = `<div class="alert alert-error">Error loading data: ${e.message}</div>`;
    }
  }

  async function loadResource(filters = {}) {
    const wrap = document.getElementById('resource-table-wrap');
    showLoading(wrap);
    try {
      const r = await API.resources(filters);
      wrap.innerHTML = `
        <table>
          <thead><tr>
            <th>Region</th><th>Population</th><th>Severity</th>
            <th>Available</th><th>Required</th><th>Gap</th><th>Coverage</th><th>Status</th>
          </tr></thead>
          <tbody>${r.data.map(d => {
            const gap = d.gap || (d.available_resources - d.required_resources);
            const cov = d.coverage_pct || (d.available_resources/d.required_resources*100).toFixed(1);
            const status = d.status || (gap < -80 ? 'Critical' : gap < 0 ? 'Deficit' : 'OK');
            return `<tr>
              <td style="font-weight:500">${d.region_id}</td>
              <td class="td-mono">${fmt(d.population)}</td>
              <td><span class="pill ${d.disaster_severity==='High'?'pill-red':d.disaster_severity==='Medium'?'pill-amber':'pill-green'}">${d.disaster_severity}</span></td>
              <td class="td-mono td-pos">${d.available_resources}</td>
              <td class="td-mono">${d.required_resources}</td>
              <td class="td-mono ${gap < 0 ? 'td-neg':'td-pos'}">${gap>0?'+':''}${fmt(gap,0)}</td>
              <td class="td-mono">${cov}%</td>
              <td><span class="pill ${status==='Critical'?'pill-red':status==='Deficit'?'pill-amber':'pill-green'}">${status}</span></td>
            </tr>`;
          }).join('')}
          </tbody>
        </table>`;
    } catch(e) {
      wrap.innerHTML = `<div class="alert alert-error">Error: ${e.message}</div>`;
    }
  }

  // Tabs
  document.getElementById('data-tabs').addEventListener('click', e => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    document.getElementById('tab-disaster').style.display = tab==='disaster' ? '' : 'none';
    document.getElementById('tab-resource').style.display = tab==='resource' ? '' : 'none';
    if (tab === 'resource') loadResource();
  });

  document.getElementById('apply-filter').addEventListener('click', () => {
    const land     = document.getElementById('filter-land').value;
    const occurred = document.getElementById('filter-occurred').value;
    loadDisaster(1, { land_use: land, occurred });
  });
  document.getElementById('apply-res-filter').addEventListener('click', () => {
    loadResource({ severity: document.getElementById('filter-severity').value });
  });
  document.getElementById('prev-page').addEventListener('click', () => loadDisaster(currentPage-1, currentFilters));
  document.getElementById('next-page').addEventListener('click', () => loadDisaster(currentPage+1, currentFilters));

  loadDisaster();
}
