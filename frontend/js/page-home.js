/**
 * page-home.js  —  Hero + overview stats
 */
import { API }  from './api.js';
import { fmt, riskPill, hbar, animateBars, setupReveal } from './ui.js';

export async function renderHome(root) {
  root.innerHTML = `
    <!-- Hero -->
    <div style="max-width:1020px;margin:0 auto;padding:0 48px">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:56px;align-items:start;padding:72px 0 56px">
        <div>
          <div class="label-tag">Final Year Research Project · 2026</div>
          <h1 style="margin-bottom:18px;line-height:1.15">
            Hybrid AI &amp; <em style="color:var(--accent);font-style:italic">Geospatial</em> Disaster Intelligence
          </h1>
          <p style="color:var(--ink-light);line-height:1.8;margin-bottom:28px;font-size:0.95rem">
            A system that predicts disasters before they happen — combining Random Forest ML,
            CNN satellite image analysis, and constraint-based resource optimisation.
            Trained on 500 real environmental records across India.
          </p>
          <a href="#predict" class="btn btn-dark" data-nav="predict">Try the predictor →</a>
          <a href="#data"    class="btn btn-ghost" data-nav="data"    style="margin-left:10px">Explore data</a>
        </div>
        <div id="hero-stats">
          <div class="loading"><div class="spinner"></div> Loading stats…</div>
        </div>
      </div>
    </div>

    <hr class="divider">

    <!-- Dashboard -->
    <div class="section container reveal" id="home-dash">
      <div class="section-head">
        <h2>At a Glance</h2>
        <span class="section-sub">disaster_enhanced_data_set.csv · 500 records</span>
      </div>
      <div id="metrics-grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:var(--border);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden;margin-bottom:28px">
        <div class="loading" style="grid-column:span 4"><div class="spinner"></div></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <div class="card reveal" id="chart-landuse">
          <div style="font-size:0.82rem;font-weight:500;margin-bottom:16px">Disaster rate by land use</div>
          <div class="loading"><div class="spinner"></div></div>
        </div>
        <div class="card reveal" id="chart-features">
          <div style="font-size:0.82rem;font-weight:500;margin-bottom:16px">Top feature importances</div>
          <div class="loading"><div class="spinner"></div></div>
        </div>
      </div>
    </div>

    <hr class="divider">

    <!-- How it works -->
    <div class="section container reveal">
      <div class="section-head"><h2>How it works</h2></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px">
        <div class="card" style="border-top:3px solid var(--accent)">
          <div class="label-tag" style="color:var(--accent)">ML Engine</div>
          <h3 style="margin-bottom:8px">Random Forest</h3>
          <p style="font-size:0.82rem;color:var(--ink-light);line-height:1.7">
            Trained on 18 environmental + geospatial features. Generates Flood Risk Index,
            Coastal Risk Index, and Composite Vulnerability Index from raw sensor data.
          </p>
          <div id="mini-metrics" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--paper-dark);display:flex;gap:16px">
            <div class="loading"><div class="spinner"></div></div>
          </div>
        </div>
        <div class="card" style="border-top:3px solid var(--blue)">
          <div class="label-tag" style="color:var(--blue)">Geo Processor</div>
          <h3 style="margin-bottom:8px">CNN Satellite Analysis</h3>
          <p style="font-size:0.82rem;color:var(--ink-light);line-height:1.7">
            Convolutional layers extract spatial features from satellite imagery.
            Fully connected layers classify post-disaster damage severity across 10 monitored zones.
          </p>
          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--paper-dark);display:flex;gap:6px;flex-wrap:wrap">
            <span class="pill pill-blue">Conv layers</span>
            <span class="pill pill-blue">Pooling</span>
            <span class="pill pill-blue">FC classify</span>
            <span class="pill pill-blue">10 zones</span>
          </div>
        </div>
        <div class="card" style="border-top:3px solid var(--green)">
          <div class="label-tag" style="color:var(--green)">Optimizer</div>
          <h3 style="margin-bottom:8px">Resource Allocation</h3>
          <p style="font-size:0.82rem;color:var(--ink-light);line-height:1.7">
            Constraint-based allocation considers severity score, population density,
            and logistics. Identifies and prioritises 72 under-resourced regions.
          </p>
          <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--paper-dark)">
            <div style="font-size:0.78rem;color:var(--ink-light)">Avg deficit/region: <strong style="color:var(--ink)">53.4 units</strong></div>
          </div>
        </div>
      </div>

      <!-- Pipeline -->
      <div class="card reveal" style="margin-top:20px;padding:22px 28px">
        <div style="font-size:0.78rem;color:var(--ink-light);margin-bottom:18px;font-weight:500">Processing pipeline</div>
        <div style="display:flex;gap:0">
          ${[
            ['01','Data Ingestion','Environmental sensors, satellite feeds, historical records merged into unified input stream'],
            ['02','Feature Engineering','Flood Risk Index, Coastal Risk Index, Vulnerability Index computed from raw data'],
            ['03','ML Prediction','RF classifier + CNN satellite analysis run in parallel, outputs probability scores'],
            ['04','Resource Allocation','Optimiser distributes emergency resources by severity, population, and logistics'],
          ].map((s,i,arr) => `
            <div style="flex:1;position:relative;padding-right:${i<arr.length-1?'20px':'0'}">
              <div style="font-size:0.68rem;font-weight:600;color:var(--accent);margin-bottom:4px">${s[0]} ·</div>
              <div style="font-size:0.85rem;font-weight:500;margin-bottom:4px">${s[1]}</div>
              <div style="font-size:0.75rem;color:var(--ink-light);line-height:1.5">${s[2]}</div>
              ${i<arr.length-1 ? `<span style="position:absolute;right:4px;top:8px;color:var(--border);font-size:1rem">→</span>` : ''}
            </div>`).join('')}
        </div>
      </div>
    </div>
  `;

  // Wire nav clicks
  root.querySelectorAll('[data-nav]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      document.dispatchEvent(new CustomEvent('navigate', { detail: a.dataset.nav }));
    });
  });

  setupReveal();

  // Load data
  await Promise.all([loadStats(), loadMetrics()]);
}

async function loadStats() {
  try {
    const s = await API.stats();
    // Hero stats card
    document.getElementById('hero-stats').innerHTML = `
      <div class="card">
        <div style="font-size:0.7rem;font-weight:500;letter-spacing:0.07em;text-transform:uppercase;color:var(--ink-light);margin-bottom:16px">Project at a glance</div>
        ${[
          [`${s.disaster_rate_pct}%`, `disaster occurrence rate`, 'accent'],
          [fmt(s.total_records),     `training records, ${s.env_averages ? 18 : '?'} features`, 'ink'],
          [`${Math.round(s.deficit_regions/s.total_regions*100)}%`, `regions under-resourced`, 'amber'],
          [fmt(s.total_regions),     `monitored regions`, 'ink'],
        ].map(([num, desc, col]) => `
          <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:12px">
            <div style="font-family:'Lora',serif;font-size:1.65rem;font-weight:600;color:var(--${col})">${num}</div>
            <div style="font-size:0.82rem;color:var(--ink-light)">${desc}</div>
          </div>`).join('')}
      </div>
      <div style="margin-top:10px;padding:11px 14px;background:var(--white);border:1px solid var(--border);border-radius:6px;font-size:0.78rem;color:var(--ink-light);line-height:1.6">
        <strong style="color:var(--ink);display:block;margin-bottom:2px">Three modules working together</strong>
        ML Engine → Geo Processor → Optimisation. Each feeds the next.
      </div>`;

    // Metrics grid
    const mg = document.getElementById('metrics-grid');
    mg.innerHTML = [
      ['Disaster Rate',    `${s.disaster_rate_pct}%`, `${s.disaster_count} of ${s.total_records} events`, 'accent'],
      ['Avg Rainfall',     `${fmt(s.env_averages?.rainfall,0)}mm`, 'Range: 0–299mm', 'ink'],
      ['Avg Flood Risk',   fmt(s.env_averages?.flood_risk_index,0), 'Index score (max 96k)', 'amber'],
      ['Deficit Regions',  `${s.deficit_regions}/${s.total_regions}`, 'Need more resources', 'accent'],
    ].map(([lbl, val, note, col]) => `
      <div style="background:white;padding:22px 18px;transition:background .15s;cursor:default" 
           onmouseenter="this.style.background='var(--accent-bg)'" 
           onmouseleave="this.style.background='white'">
        <div style="font-size:0.7rem;color:var(--ink-light);text-transform:uppercase;letter-spacing:.06em;font-weight:500;margin-bottom:8px">${lbl}</div>
        <div style="font-family:'Lora',serif;font-size:1.9rem;font-weight:600;color:var(--${col});line-height:1">${val}</div>
        <div style="font-size:0.73rem;color:var(--ink-light);margin-top:4px">${note}</div>
      </div>`).join('');

    // Land use chart
    const lu = document.getElementById('chart-landuse');
    lu.querySelector('.loading')?.remove();
    const luDiv = document.createElement('div');
    const maxRate = Math.max(...Object.values(s.disaster_by_land_use));
    luDiv.innerHTML = Object.entries(s.disaster_by_land_use)
      .sort((a,b)=>b[1]-a[1])
      .map(([k,v]) => hbar(k, `${v}%`, (v/maxRate*100).toFixed(1),
        k==='Forest'?'var(--green)':k==='Urban'?'var(--blue)':k==='Industrial'?'var(--accent)':'var(--amber)'))
      .join('');
    lu.appendChild(luDiv);
    animateBars(lu);

  } catch(e) {
    console.error('Stats error', e);
  }
}

async function loadMetrics() {
  try {
    const m = await API.metrics();

    // Mini metrics in "How it works" card
    document.getElementById('mini-metrics').innerHTML = [
      ['Accuracy', (m.accuracy*100).toFixed(1)+'%'],
      ['Precision', m.precision.toFixed(2)],
      ['Recall', m.recall.toFixed(2)],
      ['AUC', m.roc_auc.toFixed(2)],
    ].map(([l,v]) => `
      <div>
        <div style="font-family:'Lora',serif;font-size:1.1rem;font-weight:600;color:var(--accent)">${v}</div>
        <div style="font-size:0.68rem;color:var(--ink-light)">${l}</div>
      </div>`).join('');

    // Feature importance chart
    const fc = document.getElementById('chart-features');
    fc.querySelector('.loading')?.remove();
    const fi = m.feature_importances;
    const max = Math.max(...Object.values(fi));
    const fcDiv = document.createElement('div');
    fcDiv.innerHTML = Object.entries(fi).slice(0,7)
      .map(([k,v]) => hbar(
        k.replace(/_/g,' '),
        v.toFixed(3),
        (v/max*100).toFixed(1),
        'var(--accent)'
      )).join('');
    fc.appendChild(fcDiv);
    animateBars(fc);

  } catch(e) { console.error('Metrics error', e); }
}
