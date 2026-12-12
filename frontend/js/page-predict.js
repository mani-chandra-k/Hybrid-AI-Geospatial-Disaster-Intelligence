/**
 * page-predict.js  —  Live disaster probability predictor with Area Intelligence
 */
import { API }  from './api.js';
import { toast } from './ui.js';

export function renderPredict(root) {
  root.innerHTML = `
    <div class="section container">
      <div class="section-head">
        <div>
          <div class="label-tag">Live Prediction Engine</div>
          <h2>Disaster Probability Predictor</h2>
        </div>
        <span class="section-sub">Random Forest · 94% accuracy · Geospatial AI</span>
      </div>

      <!-- Quick Region Auto-Fill Bar -->
      <div class="card" style="margin-bottom:20px;background:var(--paper);border:1px solid var(--border)">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px">
          <div>
            <div style="font-size:0.75rem;font-weight:600;letter-spacing:0.05em;text-transform:uppercase;color:var(--ink-light)">
              📍 Area Intelligence Auto-Fill
            </div>
            <div style="font-size:0.85rem;color:var(--ink)">
              Select a city or region to automatically load topography, environmental metrics, and live satellite telemetry:
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <select id="quick-area-select" style="padding:7px 12px;font-size:0.85rem;border-radius:6px;border:1px solid var(--border);background:var(--card-bg);color:var(--ink)">
              <option value="">— Select an Area / Metro —</option>
              <option value="Mumbai">Mumbai (Coastal Megacity)</option>
              <option value="Chennai">Chennai (Coromandel Coast)</option>
              <option value="Kolkata">Kolkata (Ganges Delta)</option>
              <option value="Hyderabad">Hyderabad (Deccan Plateau)</option>
              <option value="Delhi">Delhi (NCR / Yamuna Basin)</option>
              <option value="Bengaluru">Bengaluru (Urban Watershed)</option>
              <option value="Kochi">Kochi (Kerala Backwaters)</option>
              <option value="Guwahati">Guwahati (Brahmaputra Valley)</option>
              <option value="Bhubaneswar">Bhubaneswar (Odisha Coast)</option>
              <option value="Ahmedabad">Ahmedabad (Sabarmati Basin)</option>
              <option value="Patna">Patna (Gangetic Floodplain)</option>
              <option value="Visakhapatnam">Visakhapatnam (Bay of Bengal)</option>
            </select>
            <button type="button" id="btn-fetch-area-weather" class="btn btn-ghost btn-sm" title="Fetch live satellite weather for this region">
              🌦 Load Live Telemetry
            </button>
          </div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:28px">
        <!-- Form -->
        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
            <h3 style="margin:0;font-size:1rem">Enter Environmental Conditions</h3>
            <span id="active-area-badge" class="pill pill-blue" style="display:none">Custom</span>
          </div>

          <form id="predict-form">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              ${formFields().map(f => `
                <div class="form-group">
                  <label>${f.label} <span style="color:var(--ink-light);font-weight:400">(${f.unit})</span></label>
                  ${f.type === 'select'
                    ? `<select name="${f.name}">
                        ${f.opts.map(o=>`<option value="${o}">${o}</option>`).join('')}
                       </select>`
                    : `<input type="number" name="${f.name}" value="${f.default}" 
                          min="${f.min}" max="${f.max}" step="${f.step||1}">`}
                </div>`).join('')}
            </div>
            <button type="submit" class="btn btn-dark" style="width:100%;margin-top:14px;padding:11px">
              Run Prediction
            </button>
          </form>
        </div>

        <!-- Result -->
        <div>
          <div class="card" id="result-card" style="margin-bottom:16px">
            <h3 style="font-size:1rem;margin-bottom:16px">Prediction Result</h3>
            <div id="result-body">
              <div style="text-align:center;padding:32px;color:var(--ink-light)">
                <div style="font-size:2.5rem;margin-bottom:8px">🎯</div>
                Fill in the form or pick a region and click <strong>Run Prediction</strong>
              </div>
            </div>
          </div>

          <!-- Computed features -->
          <div class="card" id="computed-card" style="display:none">
            <div style="font-size:0.78rem;font-weight:500;margin-bottom:12px">Computed Risk Indices</div>
            <div id="computed-body"></div>
          </div>
        </div>
      </div>

      <!-- Example presets -->
      <div style="margin-top:20px">
        <div style="font-size:0.78rem;color:var(--ink-light);margin-bottom:10px">Or try a benchmark hazard scenario:</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${presets().map(p => `
            <button class="btn btn-ghost btn-sm" data-preset='${JSON.stringify(p.data)}'>${p.name}</button>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  const form        = document.getElementById('predict-form');
  const result      = document.getElementById('result-body');
  const computed    = document.getElementById('computed-card');
  const compBody    = document.getElementById('computed-body');
  const areaSelect  = document.getElementById('quick-area-select');
  const liveBtn     = document.getElementById('btn-fetch-area-weather');
  const areaBadge   = document.getElementById('active-area-badge');

  // Fill form helper
  function populateForm(data, label) {
    Object.entries(data).forEach(([k, v]) => {
      const el = form.elements[k];
      if (el) el.value = v;
    });
    if (label) {
      areaBadge.textContent = label;
      areaBadge.style.display = 'inline-block';
    }
  }

  // Handle region dropdown selection
  async function loadRegionData(cityName, fetchLive = false) {
    if (!cityName) return;
    try {
      toast(`Loading telemetry for ${cityName}…`, 'info');
      const matches = await API.searchArea(cityName);
      let area = (matches && matches.length > 0) ? matches[0] : null;

      if (!area) {
        toast(`No preconfigured database entry for ${cityName}`, 'error');
        return;
      }

      let wx = {
        temperature: area.temperature ?? 30,
        rainfall: area.rainfall ?? 120,
        humidity: area.humidity ?? 65,
        wind_speed: area.wind_speed ?? 40,
        soil_moisture: area.soil_moisture ?? 50
      };

      if (fetchLive && area.lat && area.lng) {
        try {
          const wxRes = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${area.lat}&longitude=${area.lng}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,surface_pressure`
          );
          if (wxRes.ok) {
            const wxData = await wxRes.json();
            const cur = wxData.current || {};
            if (cur.temperature_2m !== undefined) wx.temperature = Math.round(cur.temperature_2m);
            if (cur.relative_humidity_2m !== undefined) wx.humidity = Math.round(cur.relative_humidity_2m);
            if (cur.wind_speed_10m !== undefined) wx.wind_speed = Math.round(cur.wind_speed_10m);
            if (cur.precipitation !== undefined) wx.rainfall = Math.round(cur.precipitation * 24);
            toast(`Live weather retrieved for ${cityName}!`, 'success');
          }
        } catch (e) {
          console.warn('Live weather fallback', e);
        }
      }

      populateForm({
        temperature: wx.temperature,
        rainfall: wx.rainfall,
        humidity: wx.humidity,
        wind_speed: wx.wind_speed,
        soil_moisture: wx.soil_moisture,
        river_level: area.river_level ?? 4.5,
        elevation: area.elevation ?? 50,
        distance_to_coast: area.distance_to_coast ?? 50,
        distance_to_river: area.distance_to_river ?? 5,
        land_use_type: area.land_use_type ?? 'Urban',
        population_density: area.population_density ?? 1500,
        past_disaster_count: area.past_disaster_count ?? 3
      }, cityName);

      form.requestSubmit();
    } catch (err) {
      toast(`Error loading ${cityName}: ${err.message}`, 'error');
    }
  }

  areaSelect.addEventListener('change', () => {
    loadRegionData(areaSelect.value, false);
  });

  liveBtn.addEventListener('click', () => {
    const val = areaSelect.value || 'Mumbai';
    areaSelect.value = val;
    loadRegionData(val, true);
  });

  // Check sessionStorage for prefilled area passed from Map page
  const prefill = window.sessionStorage.getItem('prefill_area');
  if (prefill) {
    try {
      const data = JSON.parse(prefill);
      populateForm(data, 'From Map Search');
      window.sessionStorage.removeItem('prefill_area');
      toast('Loaded area parameters from Geospatial Map', 'info');
      setTimeout(() => form.requestSubmit(), 150);
    } catch (e) {
      console.error('Error loading prefill data', e);
    }
  }

  // Form submission
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const body = {};
    new FormData(form).forEach((v,k) => {
      body[k] = isNaN(v) ? v : +v;
    });

    result.innerHTML = `<div class="loading"><div class="spinner"></div> Predicting…</div>`;
    computed.style.display = 'none';

    try {
      const res = await API.predict(body);
      const pct = (res.disaster_probability * 100).toFixed(1);
      const col = res.risk_level === 'HIGH' ? 'var(--accent)' : res.risk_level === 'MEDIUM' ? 'var(--amber)' : 'var(--green)';
      const pillCls = res.risk_level === 'HIGH' ? 'red' : res.risk_level === 'MEDIUM' ? 'amber' : 'green';

      // Gauge arc
      const angle = res.disaster_probability * 180;
      result.innerHTML = `
        <div style="text-align:center;padding:16px 0 8px">
          <svg viewBox="0 0 140 80" width="160" style="display:block;margin:0 auto 12px">
            <path d="M10,70 A60,60 0 0,1 130,70" fill="none" stroke="var(--paper-dark)" stroke-width="10" stroke-linecap="round"/>
            <path d="M10,70 A60,60 0 0,1 130,70" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round"
              stroke-dasharray="${angle * 1.047} 999" opacity="0.9"/>
            <text x="70" y="65" text-anchor="middle" font-family="Lora,serif" font-size="18" font-weight="600" fill="${col}">${pct}%</text>
          </svg>
          <div style="font-size:1.6rem;font-weight:600;font-family:'Lora',serif;color:${col}">${res.risk_level} RISK</div>
          <div style="margin-top:6px"><span class="pill pill-${pillCls}">${res.disaster_predicted ? 'Disaster likely' : 'No disaster predicted'}</span></div>
        </div>
        <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--paper-dark);font-size:0.8rem;color:var(--ink-light);line-height:1.7">
          ${res.risk_level === 'HIGH'
            ? '⚠ High-risk conditions detected. Emergency resource pre-positioning recommended.'
            : res.risk_level === 'MEDIUM'
            ? 'Moderate risk. Monitor environmental conditions closely.'
            : '✓ Low risk conditions. Standard monitoring sufficient.'}
        </div>`;

      // Computed features
      const cf = res.computed_features;
      compBody.innerHTML = `
        ${[
          ['Flood Risk Index',    cf.flood_risk_index.toFixed(1)],
          ['Coastal Risk Index',  cf.coastal_risk_index.toFixed(4)],
          ['Vulnerability Index', cf.vulnerability_index.toFixed(0)],
          ['Land Use (encoded)',  cf.land_use_encoded],
        ].map(([l,v]) => `
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:6px 0;border-bottom:1px solid var(--paper-dark)">
            <span style="color:var(--ink-light)">${l}</span>
            <strong>${v}</strong>
          </div>`).join('')}`;
      computed.style.display = 'block';

      toast('Prediction complete', 'success');
    } catch(err) {
      result.innerHTML = `<div class="alert alert-error">Error: ${err.message}</div>`;
    }
  });

  // Presets
  root.querySelectorAll('[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const data = JSON.parse(btn.dataset.preset);
      populateForm(data, btn.textContent.trim());
      toast('Preset loaded — click Run Prediction', 'info');
    });
  });
}

function formFields() {
  return [
    { name:'temperature',       label:'Temperature',      unit:'°C',  type:'number', default:32,   min:0,   max:55  },
    { name:'rainfall',          label:'Rainfall',         unit:'mm',  type:'number', default:120,  min:0,   max:400 },
    { name:'humidity',          label:'Humidity',         unit:'%',   type:'number', default:65,   min:0,   max:100 },
    { name:'wind_speed',        label:'Wind Speed',       unit:'km/h',type:'number', default:45,   min:0,   max:200 },
    { name:'soil_moisture',     label:'Soil Moisture',    unit:'%',   type:'number', default:40,   min:0,   max:100 },
    { name:'river_level',       label:'River Level',      unit:'m',   type:'number', default:5,    min:0,   max:20, step:0.1 },
    { name:'population_density',label:'Pop Density',      unit:'/km²',type:'number', default:800,  min:0,   max:5000 },
    { name:'past_disaster_count',label:'Past Disasters',  unit:'count',type:'number',default:3,    min:0,   max:20  },
    { name:'elevation',         label:'Elevation',        unit:'m',   type:'number', default:100,  min:0,   max:2000 },
    { name:'distance_to_river', label:'Dist. to River',   unit:'km',  type:'number', default:8,    min:0.1, max:100, step:0.1 },
    { name:'distance_to_coast', label:'Dist. to Coast',   unit:'km',  type:'number', default:80,   min:0.1, max:500 },
    { name:'land_use_type',     label:'Land Use',         unit:'type',type:'select',
      opts: ['Urban','Rural','Forest','Industrial'] },
  ];
}

function presets() {
  return [
    {
      name: '🌊 Flood Scenario',
      data: { temperature:28, rainfall:290, humidity:92, wind_speed:75, soil_moisture:88,
              river_level:12, population_density:1800, past_disaster_count:6,
              elevation:18, distance_to_river:1.2, distance_to_coast:12, land_use_type:'Urban' }
    },
    {
      name: '🏜 Drought Zone',
      data: { temperature:44, rainfall:5, humidity:18, wind_speed:30, soil_moisture:8,
              river_level:1.2, population_density:200, past_disaster_count:1,
              elevation:350, distance_to_river:40, distance_to_coast:300, land_use_type:'Rural' }
    },
    {
      name: '🌿 Low Risk Forest',
      data: { temperature:24, rainfall:60, humidity:55, wind_speed:20, soil_moisture:35,
              river_level:3, population_density:150, past_disaster_count:1,
              elevation:420, distance_to_river:15, distance_to_coast:200, land_use_type:'Forest' }
    },
    {
      name: '🏭 Industrial Alert',
      data: { temperature:35, rainfall:200, humidity:80, wind_speed:90, soil_moisture:70,
              river_level:9, population_density:2200, past_disaster_count:5,
              elevation:30, distance_to_river:2.5, distance_to_coast:45, land_use_type:'Industrial' }
    },
  ];
}
