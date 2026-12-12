/**
 * page-map.js  —  Interactive Geospatial Risk Map & Live Area Assessment
 * Features:
 * - High-Res Leaflet satellite/terrain engine
 * - Disaster type identification & cause breakdown
 * - Dynamic hazard zone (affected areas) vs safe havens
 * - Escaping routes including Dedicated Ambulance Corridor
 * - Multi-Agency Alert System (Police, Hospitals, NDRF, Rescue Team Head SMS to 9390823264)
 */
import { API }    from './api.js';
import { RiskMap } from './map.js';
import { fmt, riskPill, setupReveal, toast } from './ui.js';

export async function renderMap(root) {
  root.innerHTML = `
    <div class="section container">
      <div class="section-head reveal">
        <div>
          <div class="label-tag">Geospatial Intelligence Platform</div>
          <h2>Interactive Risk &amp; Satellite Map</h2>
        </div>
        <span class="section-sub">Real-time Area Assessment · Leaflet High-Res Satellite Engine · Escape Routing</span>
      </div>

      <!-- Area Search & Quick Assessment Bar -->
      <div class="area-search-container reveal">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <div style="font-size:0.75rem;font-weight:600;letter-spacing:0.07em;text-transform:uppercase;color:var(--accent)">
            Search Disaster Assessment by City / Region
          </div>
          <span style="font-size:0.72rem;color:var(--ink-light)">Live Weather + Random Forest ML + Dynamic Escape Routes</span>
        </div>
        <div class="area-search-row">
          <div class="area-search-input-wrap">
            <span class="search-icon">🔍</span>
            <input type="text" id="area-search-input" class="area-search-input" 
                   placeholder="Search any city, state, country or region in the world (e.g. Tokyo, Kerala, California, Sahara...)" 
                   autocomplete="off">
            <div id="suggestions-box" class="suggestions-box"></div>
          </div>
          <button class="btn btn-dark" id="btn-assess-area" style="width:auto;margin:0;padding:10px 18px;white-space:nowrap">
            ⚡ Run Assessment
          </button>
          <button class="btn btn-ghost" id="btn-my-location" style="width:auto;margin:0;padding:10px 15px;white-space:nowrap" title="Detect your current location">
            📍 My Location
          </button>
        </div>
        <div id="area-search-error" role="alert"
             style="display:none;margin-top:10px;padding:9px 14px;border-radius:6px;font-size:0.8rem;
                    background:var(--red-bg);color:var(--accent);border:1px solid #f5c5b5"></div>
        <div class="quick-chips-wrap">
          <span class="quick-chips-label">Quick Picks:</span>
          ${['Mumbai', 'Chennai', 'Kolkata', 'Hyderabad', 'Delhi', 'Kochi', 'Visakhapatnam', 'Ahmedabad', 'Tokyo', 'London', 'New York', 'Sydney'].map(c => `
            <button type="button" class="city-chip" data-city="${c}">${c}</button>
          `).join('')}
        </div>
      </div>

      <!-- Map Viewport -->
      <div style="background:var(--white);border:1px solid var(--border);border-radius:var(--radius);overflow:hidden" class="reveal">
        <div style="padding:12px 20px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div style="display:flex;align-items:center;gap:10px">
            <span style="font-size:0.85rem;font-weight:600">Geospatial Disaster View</span>
            <span id="active-area-badge" class="pill pill-blue">Pan-India Monitored</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap" id="layer-btns">
            <button class="btn btn-sm btn-dark" data-layer="satellite">🛰 Satellite</button>
            <button class="btn btn-sm btn-ghost" data-layer="streets">🗺 Standard</button>
            <button class="btn btn-sm btn-ghost" data-layer="terrain">🏔 Terrain</button>
            <button class="btn btn-sm btn-ghost" data-layer="risk">⚠ Risk Zones</button>
            <button class="btn btn-sm btn-ghost" data-layer="resource">📦 Resources</button>
            <button class="btn btn-sm btn-ghost" id="btn-reset-map" title="Reset View">↺ Reset</button>
          </div>
        </div>
        
        <div id="map-canvas" style="height:520px;position:relative;background:#f5f4f1">
          <div class="loading" style="height:100%"><div class="spinner"></div> Loading Geospatial Map Engine…</div>
        </div>

        <div style="padding:10px 20px;border-top:1px solid var(--border);display:flex;gap:18px;flex-wrap:wrap;align-items:center;background:var(--paper)">
          <div style="display:flex;align-items:center;gap:6px;font-size:0.75rem;color:var(--ink-light)">
            <div style="width:10px;height:10px;border-radius:50%;background:#ff1744"></div>🔴 Affected Hazard Zone
          </div>
          <div style="display:flex;align-items:center;gap:6px;font-size:0.75rem;color:var(--ink-light)">
            <div style="width:10px;height:10px;border-radius:50%;background:#00e676"></div>🟢 🚑 Ambulance Corridor (Hospital)
          </div>
          <div style="display:flex;align-items:center;gap:6px;font-size:0.75rem;color:var(--ink-light)">
            <div style="width:10px;height:10px;border-radius:50%;background:#00b4d8"></div>🔵 🚶‍♂️ Civilian Evacuation Route
          </div>
          <div style="display:flex;align-items:center;gap:6px;font-size:0.75rem;color:var(--ink-light)">
            <div style="width:10px;height:10px;border-radius:50%;background:#ff9f1c"></div>🟠 🚒 NDRF Logistics Line
          </div>
          <span style="margin-left:auto;font-size:0.72rem;color:var(--ink-light)">Search any city to generate live disaster escape corridors and trigger alerts</span>
        </div>
      </div>

      <!-- Area Disaster Assessment Results Card (Dynamic) -->
      <div id="area-assessment-container" style="display:none" class="reveal"></div>

      <!-- Pan-India Zone summary -->
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:24px" id="zone-summary">
        <div class="loading" style="grid-column:span 4"><div class="spinner"></div></div>
      </div>
    </div>

    <!-- Satellite imagery gallery -->
    <hr class="divider" style="margin-top:0">
    <div class="section container reveal">
      <div class="section-head">
        <div>
          <div class="label-tag">CNN Post-Disaster Analysis</div>
          <h2>Monitored Satellite Zones</h2>
        </div>
        <span class="section-sub">10 key hazard zones · damage severity assessment</span>
      </div>
      <div id="sat-grid" style="display:grid;grid-template-columns:repeat(5,1fr);gap:12px">
        <div class="loading" style="grid-column:span 5"><div class="spinner"></div></div>
      </div>
    </div>
  `;

  setupReveal();

  // Load points & satellite datasets
  const [pts, sats] = await Promise.all([API.mapPoints(), API.satellite()]);

  const canvas = document.getElementById('map-canvas');
  canvas.innerHTML = '';
  const rmap = new RiskMap('map-canvas');
  rmap.setPoints(pts, sats);
  window.riskMapInstance = rmap;

  // Layer buttons
  document.getElementById('layer-btns').addEventListener('click', e => {
    const btn = e.target.closest('[data-layer]');
    if (!btn) return;
    const layer = btn.dataset.layer;
    rmap.showLayer(layer);
    document.querySelectorAll('#layer-btns .btn[data-layer]').forEach(b => {
      b.className = b === btn ? 'btn btn-sm btn-dark' : 'btn btn-sm btn-ghost';
    });
    toast(`Layer switched: ${btn.textContent.trim()}`, 'info');
  });

  // Reset map view
  document.getElementById('btn-reset-map').addEventListener('click', () => {
    rmap.resetView();
    document.getElementById('active-area-badge').textContent = 'Pan-India Monitored';
    document.getElementById('active-area-badge').className = 'pill pill-blue';
    const container = document.getElementById('area-assessment-container');
    if (container) container.style.display = 'none';
    toast('Map view reset to Pan-India', 'info');
  });

  // Autocomplete search input
  const searchInput = document.getElementById('area-search-input');
  const suggestBox  = document.getElementById('suggestions-box');
  let debounceTimer = null;

  // ── Input validation helpers ──────────────────────────────────────────────
  const errBox = document.getElementById('area-search-error');

  function clearSearchError() {
    errBox.style.display = 'none';
    errBox.textContent = '';
    searchInput.style.borderColor = '';
    searchInput.style.boxShadow = '';
  }

  function showSearchError(msg) {
    errBox.textContent = '⚠ ' + msg;
    errBox.style.display = 'block';
    searchInput.style.borderColor = 'var(--accent)';
    searchInput.style.boxShadow = '0 0 0 3px rgba(200,68,10,0.12)';
    suggestBox.style.display = 'none';
    const ac = document.getElementById('area-assessment-container');
    if (ac) ac.style.display = 'none';
    toast(msg, 'error');
  }

  const INVALID = 'Invalid text or region';

  /** Returns an error message, or null if the text looks like a place name (any language). */
  function validateAreaQuery(q) {
    if (!q) return 'Please enter a city, state, country or region name.';
    if (q.length < 2 || q.length > 100)
      return `${INVALID}: a place name must be 2–100 characters long.`;
    if (!/^[\p{L}\p{M}\p{N}\s.,'’()\-\/]+$/u.test(q))
      return `${INVALID}: place names can only contain letters, numbers and basic punctuation.`;
    if ((q.match(/\p{L}/gu) || []).length < 2)
      return `${INVALID}: enter a real city, state, country or region (for example Tokyo or Kerala).`;
    return null;
  }

  /**
   * A geocoder hit counts only if it is a real place / administrative area / natural region.
   * Streets, shops, bus stops etc. and open ocean are not regions.
   */
  const PLACE_CLASSES = new Set(['place', 'boundary', 'natural']);
  const NOT_A_REGION  = new Set(['ocean', 'sea']);
  const isPlaceResult = g => g && PLACE_CLASSES.has(g.class || g.category) && !NOT_A_REGION.has(g.type);

  /** Resolve free text to a real place anywhere in the world (OpenStreetMap Nominatim). */
  async function geocodeWorld(q) {
    const ctrl  = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=8&addressdetails=1&accept-language=en`,
        { signal: ctrl.signal }
      );
      if (!res.ok) throw new Error('geocoder unavailable');
      const data = await res.json();
      return (data || []).find(isPlaceResult) || null;
    } finally {
      clearTimeout(timer);
    }
  }

  /** One entry point for the Run button, Enter key and quick chips. */
  async function searchAndAssess(rawQuery) {
    const q = (rawQuery || '').trim();
    clearSearchError();
    suggestBox.style.display = 'none';

    const problem = validateAreaQuery(q);
    if (problem) { showSearchError(problem); return; }

    // 1) Exact match in our own area database (works offline)
    let matches = [];
    try { matches = await API.searchArea(q); } catch { matches = []; }
    const ql = q.toLowerCase();
    const exact = (matches || []).find(m =>
      m.name.toLowerCase() === ql || `${m.name}, ${m.state}`.toLowerCase() === ql);
    if (exact) { runAreaAssessment(exact); return; }

    // 2) Anything else must resolve to a real place somewhere in the world
    let place = null;
    try {
      place = await geocodeWorld(q);
    } catch {
      showSearchError('Could not verify this location right now (network issue). Please check your connection and try again.');
      return;
    }

    if (!place) {
      showSearchError(`${INVALID}: "${q}" is not a recognised city, state, country or region. Check the spelling or try a nearby larger place.`);
      return;
    }

    const addr  = place.address || {};
    const canon = place.name && validateAreaQuery(place.name) === null ? place.name : q;
    runAreaAssessment({
      name: canon,
      lat: parseFloat(place.lat),
      lng: parseFloat(place.lon),
      country: addr.country,
      country_code: addr.country_code,
      region: addr.state || addr.region || addr.county
    });
  }

  searchInput.addEventListener('input', () => {
    clearSearchError();
    clearTimeout(debounceTimer);
    const q = searchInput.value.trim();
    if (!q) { suggestBox.style.display = 'none'; return; }

    debounceTimer = setTimeout(async () => {
      try {
        const matches = await API.searchArea(q);
        if (matches && matches.length > 0) {
          suggestBox.innerHTML = matches.map(m => `
            <div class="suggestion-item" data-area='${JSON.stringify(m).replace(/'/g,"&#39;")}'>
              <div><strong>${m.name}</strong> <span style="color:#74706a">(${m.state})</span></div>
              <span class="pill pill-blue">${m.land_use_type}</span>
            </div>
          `).join('');
          suggestBox.style.display = 'block';
        } else {
          suggestBox.style.display = 'none';
        }
      } catch (err) {
        suggestBox.style.display = 'none';
      }
    }, 200);
  });

  // Click suggestion item
  suggestBox.addEventListener('click', e => {
    const item = e.target.closest('.suggestion-item');
    if (!item) return;
    const area = JSON.parse(item.dataset.area);
    clearSearchError();
    searchInput.value = `${area.name}, ${area.state}`;
    suggestBox.style.display = 'none';
    runAreaAssessment(area);
  });

  document.addEventListener('click', e => {
    if (!e.target.closest('.area-search-input-wrap')) {
      suggestBox.style.display = 'none';
    }
  });

  // Quick Chips click
  root.querySelectorAll('.city-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      searchInput.value = chip.dataset.city;
      searchAndAssess(chip.dataset.city);
    });
  });

  // Search button + Enter key
  document.getElementById('btn-assess-area').addEventListener('click', () => searchAndAssess(searchInput.value));
  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); searchAndAssess(searchInput.value); }
  });

  // My Location (HTML5 Geolocation)
  document.getElementById('btn-my-location').addEventListener('click', () => {
    if (!navigator.geolocation) {
      toast('Geolocation is not supported by your browser', 'error');
      return;
    }
    toast('Detecting your location…', 'info');
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        searchInput.value = `My Location (${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(2)}°${lng >= 0 ? 'E' : 'W'})`;
        runAreaAssessment({
          name: 'Your Current Location',
          lat: lat,
          lng: lng
        });
      },
      err => {
        toast('Unable to retrieve location: ' + err.message, 'error');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  });

  // Audio Siren Synthesizer
  function playEmergencySiren() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      gain.gain.setValueAtTime(0.18, ctx.currentTime);

      osc.frequency.setValueAtTime(650, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(950, ctx.currentTime + 0.35);
      osc.frequency.linearRampToValueAtTime(650, ctx.currentTime + 0.7);
      osc.frequency.linearRampToValueAtTime(950, ctx.currentTime + 1.05);
      osc.frequency.linearRampToValueAtTime(650, ctx.currentTime + 1.4);
      osc.frequency.linearRampToValueAtTime(950, ctx.currentTime + 1.75);
      osc.frequency.linearRampToValueAtTime(650, ctx.currentTime + 2.1);

      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 2.4);
    } catch (e) {
      console.warn('Audio siren fallback', e);
    }
  }

  // Interactive Multi-Agency Dispatch Modal HUD
  function showDispatchModal(dispatchRes, result) {
    document.getElementById('dispatch-modal-backdrop')?.remove();

    const backdrop = document.createElement('div');
    backdrop.id = 'dispatch-modal-backdrop';
    backdrop.className = 'dispatch-modal-backdrop';
    backdrop.innerHTML = `
      <div class="dispatch-modal-card" style="max-width:840px">
        <!-- Top Title Bar -->
        <div style="padding:16px 22px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;background:linear-gradient(90deg, #18170f 0%, #2a2823 100%);color:#fff;border-radius:12px 12px 0 0">
          <div style="display:flex;align-items:center;gap:12px">
            <span style="font-size:1.6rem">🚨</span>
            <div>
              <div style="font-size:0.7rem;font-weight:700;letter-spacing:0.08em;color:#ff5252;text-transform:uppercase">
                GOVT. EMERGENCY MULTI-AGENCY INCIDENT DISPATCH
              </div>
              <div style="font-size:1.15rem;font-weight:700">
                ${result.area_name}: ${result.disaster_type} (Intensity: ${result.risk_level})
              </div>
            </div>
          </div>
          <button id="btn-close-dispatch-modal" style="background:none;border:none;color:#aaa;font-size:1.6rem;cursor:pointer;padding:4px 8px">&times;</button>
        </div>

        <!-- Live Mobile Dispatch Action Strip -->
        <div style="padding:14px 22px;background:linear-gradient(90deg, #0d381e 0%, #134e2c 100%);color:#fff;border-bottom:1px solid #1e5e38;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div>
            <div style="font-size:0.7rem;font-weight:700;letter-spacing:0.08em;color:#6ee7b7;text-transform:uppercase">
              ⚡ DIRECT MOBILE HANDSET DISPATCH
            </div>
            <div style="font-size:0.92rem;font-weight:600;margin-top:2px">
              Target Phone Number: <span style="font-family:'JetBrains Mono',monospace;color:#a7f3d0;font-weight:700">+91 ${dispatchRes.clean_phone}</span>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <a href="${dispatchRes.whatsapp_url}" target="_blank" rel="noopener noreferrer"
               style="background:#25D366;color:#111b21;font-weight:700;padding:9px 16px;border-radius:6px;font-size:0.84rem;text-decoration:none;display:inline-flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(0,0,0,0.3);transition:transform 0.15s">
              <span style="font-size:1.15rem">💬</span> Send Alert to My WhatsApp (+91 ${dispatchRes.clean_phone})
            </a>
            <a href="${dispatchRes.native_sms_url}"
               style="background:#0288d1;color:#fff;font-weight:700;padding:9px 16px;border-radius:6px;font-size:0.84rem;text-decoration:none;display:inline-flex;align-items:center;gap:6px;box-shadow:0 2px 8px rgba(0,0,0,0.3)">
              <span style="font-size:1.15rem">📱</span> Open Cellular SMS
            </a>
          </div>
        </div>

        <div style="padding:22px;display:grid;grid-template-columns:1.1fr 1fr;gap:20px">
          <!-- Left: Agency Telemetry & Confirmations -->
          <div>
            <div style="font-size:0.75rem;font-weight:700;letter-spacing:0.05em;color:var(--ink-light);text-transform:uppercase;margin-bottom:10px">
              Multi-Agency Dispatch Status (Ref: ${dispatchRes.dispatch_id})
            </div>

            ${dispatchRes.agencies.map(a => `
              <div class="agency-status-row">
                <div>
                  <div style="font-weight:700;color:var(--ink);display:flex;align-items:center;gap:6px">
                    <span>${a.agency.includes('Police') ? '🚓' : a.agency.includes('Hospital') ? '🏥' : a.agency.includes('Rescue') || a.agency.includes('NDRF') ? '🚒' : '📱'}</span>
                    <span>${a.agency}</span>
                  </div>
                  <div style="font-size:0.74rem;color:var(--ink-light);margin-top:2px">${a.details}</div>
                  <div style="font-size:0.68rem;color:#777;margin-top:2px;font-family:'JetBrains Mono',monospace">${a.channel}</div>
                </div>
                <span class="pill pill-${a.badge}" style="font-size:0.7rem;font-weight:700;white-space:nowrap;margin-left:8px">
                  ✓ ${a.status}
                </span>
              </div>
            `).join('')}

            <div style="margin-top:14px;padding:12px;background:#e8f5e9;border:1px solid #c8e6c9;border-radius:6px;font-size:0.76rem;color:#2e7d32">
              <strong>Telecom Gateway:</strong> ${dispatchRes.sms_provider}
              <div style="font-size:0.7rem;color:#388e3c;margin-top:2px">Timestamp: ${dispatchRes.timestamp} · Network Priority 1 Authorized</div>
            </div>

            <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap">
              <button id="btn-copy-sms-body" class="btn btn-dark btn-sm">
                📋 Copy Dispatch Order
              </button>
              <button id="btn-focus-ambulance-corridor" class="btn btn-ghost btn-sm" style="color:#00796b;border-color:#00796b">
                🚑 Highlight Ambulance Route
              </button>
            </div>
          </div>

          <!-- Right: Mobile Device QR Code & Handset Display -->
          <div>
            <!-- QR Code Scan Box -->
            <div style="background:#f8f9fa;border:1px solid #dde1e5;border-radius:8px;padding:12px 14px;margin-bottom:12px;display:flex;align-items:center;gap:14px">
              <img src="${dispatchRes.qr_code_url}" alt="Scan QR Code" style="width:110px;height:110px;border-radius:6px;border:1px solid #d0d7de;background:#fff;padding:3px;flex-shrink:0" />
              <div>
                <div style="font-size:0.82rem;font-weight:700;color:var(--ink)">
                  📸 Scan with Mobile Camera
                </div>
                <div style="font-size:0.72rem;color:var(--ink-light);margin-top:3px;line-height:1.4">
                  Point your smartphone camera at this QR code to instantly receive this emergency order on WhatsApp on <b>+91 ${dispatchRes.clean_phone}</b>.
                </div>
                <div style="font-size:0.7rem;color:#1b5e20;font-weight:700;margin-top:5px">
                  ✓ Instant 100% Free Handset Delivery
                </div>
              </div>
            </div>

            <div class="phone-screen-hud">
              <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid #222e35;margin-bottom:10px;font-size:0.75rem">
                <div>
                  <strong>Emergency SMS Broadcast</strong>
                  <div style="font-size:0.68rem;color:#8696a0">Recipient: +91 ${dispatchRes.clean_phone}</div>
                </div>
                <span style="font-size:0.7rem;background:#00a884;color:#111b21;padding:2px 7px;border-radius:10px;font-weight:700">DELIVERED</span>
              </div>

              <div class="sms-bubble">
                ${dispatchRes.sms_text.replace(/\n/g, '<br>')}
              </div>

              <div style="font-size:0.68rem;color:#8696a0;text-align:right">
                ${dispatchRes.timestamp} · Encrypted CAD Dispatch
              </div>
            </div>

            <div style="font-size:0.69rem;color:#78909c;margin-top:8px;line-height:1.4">
              ℹ️ <b>TRAI DLT Notice:</b> Indian telecom regulations mandate commercial enterprise DLT template whitelisting to push automated A2P cellular SMS directly to personal SIM cards. The <b>WhatsApp Dispatch</b> button and <b>QR Code</b> guarantee instant delivery directly to your phone <b>9390823264</b> without carrier drops.
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    document.getElementById('btn-close-dispatch-modal').addEventListener('click', () => backdrop.remove());
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.remove();
    });

    document.getElementById('btn-copy-sms-body').addEventListener('click', () => {
      navigator.clipboard.writeText(dispatchRes.sms_text).then(() => {
        toast('Emergency dispatch order copied to clipboard!', 'success');
      });
    });

    document.getElementById('btn-focus-ambulance-corridor').addEventListener('click', () => {
      backdrop.remove();
      const ambRoute = result.escape_routes?.find(r => r.type === 'ambulance');
      if (ambRoute && ambRoute.waypoints && window.riskMapInstance?.map) {
        window.riskMapInstance.map.fitBounds(L.latLngBounds(ambRoute.waypoints), { padding: [60, 60] });
        toast('Focused on Dedicated Ambulance Green Corridor', 'info');
      }
    });
  }

  // Core assessment execution function
  async function runAreaAssessment(area) {
    const assessContainer = document.getElementById('area-assessment-container');
    assessContainer.style.display = 'block';
    assessContainer.innerHTML = `
      <div class="card" style="padding:28px;text-align:center">
        <div class="loading"><div class="spinner"></div> Running AI Hazard Prediction, Generating Escape Routes &amp; Checking Agency Telemetry for <strong>${area.name}</strong>…</div>
      </div>
    `;

    try {
      let liveWx = null;
      if (Number.isFinite(+area.lat) && Number.isFinite(+area.lng)) {
        try {
          const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${area.lat}&longitude=${area.lng}&current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m`;
          const wxRes = await fetch(wxUrl);
          if (wxRes.ok) {
            const wxData = await wxRes.json();
            const c   = wxData.current || {};
            // Use ?? semantics: a real 0 (0 °C, calm wind, dry day) must not be replaced by a default
            const num = (v, d) => Number.isFinite(v) ? v : d;
            liveWx = {
              temperature: Math.round(num(c.temperature_2m, 30)),
              humidity:    Math.round(num(c.relative_humidity_2m, 65)),
              rainfall:    Math.round(Math.max(num(c.rain, 0), num(c.precipitation, 0)) * 12),
              wind_speed:  Math.round(num(c.wind_speed_10m, 40))
            };
            // Places outside our database have no stored elevation: take it from the weather grid
            if (!area.id && Number.isFinite(wxData.elevation)) liveWx.elevation = Math.round(wxData.elevation);
          }
        } catch { /* fallback to defaults */ }
      }

      const reqBody = {
        name: area.name,
        lat: area.lat,
        lng: area.lng,
        country: area.country,
        country_code: area.country_code,
        region: area.region,
        ...(liveWx || {})
      };

      const result = await API.assessArea(reqBody);

      // Render Escape Network, Hazard Zone, Safe Havens & Ambulance Corridors on Leaflet Map
      rmap.renderDisasterEscapeSystem(result);

      // Update badge
      const activeBadge = document.getElementById('active-area-badge');
      activeBadge.textContent = `${result.area_name} — ${result.disaster_type} (${result.risk_level})`;
      activeBadge.className = `pill ${result.risk_level === 'CRITICAL' || result.risk_level === 'HIGH' ? 'pill-red' : result.risk_level === 'MEDIUM' ? 'pill-amber' : 'pill-green'}`;

      const probPct = (result.disaster_probability * 100).toFixed(1);
      const isDangerous = result.risk_level === 'CRITICAL' || result.risk_level === 'HIGH';

      assessContainer.innerHTML = `
        <div class="assessment-card" style="border-top:4px solid ${result.risk_color}">

          <!-- Hazard Classification Banner -->
          <div style="background:${isDangerous ? 'var(--red-bg)' : 'var(--paper)'};border:1px solid ${isDangerous ? '#f5b0a0' : 'var(--border)'};border-radius:8px;padding:14px 18px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
            <div style="display:flex;align-items:center;gap:12px">
              <span style="font-size:2.2rem;line-height:1">${result.disaster_icon || '⚠️'}</span>
              <div>
                <div style="font-size:0.72rem;font-weight:700;letter-spacing:0.07em;text-transform:uppercase;color:${result.risk_color}">
                  Specific Disaster Causing Risk · ${result.disaster_category}
                </div>
                <div style="font-size:1.25rem;font-weight:700;color:var(--ink)">
                  ${result.disaster_type}
                </div>
                <div style="font-size:0.78rem;color:var(--ink-light);margin-top:2px">
                  <b>Root Cause:</b> ${result.disaster_cause}
                </div>
              </div>
            </div>
            <div style="text-align:right">
              <span class="pill ${isDangerous ? 'pill-red' : result.risk_level === 'MEDIUM' ? 'pill-amber' : 'pill-green'}" style="font-size:0.85rem;padding:5px 14px;font-weight:700">
                ${result.risk_level} INTENSITY
              </span>
              <div style="font-family:'Lora',serif;font-size:2rem;font-weight:700;color:${result.risk_color};line-height:1;margin-top:4px">
                ${probPct}%
              </div>
              <div style="font-size:0.68rem;color:var(--ink-light)">ML Disaster Probability</div>
            </div>
          </div>

          <!-- Main Assessment Grid -->
          <div class="assessment-body">
            <!-- Left: Hydrology, Hazard Zone & Telemetry -->
            <div>
              <div style="font-size:0.85rem;font-weight:600;margin-bottom:8px">Live Weather &amp; Hydrological Metrics (${result.area_name})</div>
              
              <!-- Probability Bar -->
              <div style="margin-bottom:14px">
                <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:4px">
                  <span>ML Predicted Severity Threshold</span>
                  <strong>${probPct}% (${result.disaster_predicted ? 'Disaster Imminent' : 'Baseline Safe'})</strong>
                </div>
                <div style="height:8px;background:var(--paper-dark);border-radius:4px;overflow:hidden">
                  <div style="height:100%;width:${probPct}%;background:${result.risk_color};transition:width 1s ease"></div>
                </div>
              </div>

              <div class="wx-metric-grid">
                <div class="wx-metric-tile">
                  <div class="wx-metric-val">${result.conditions.rainfall}<span style="font-size:0.75rem">mm</span></div>
                  <div class="wx-metric-lbl">Rainfall</div>
                </div>
                <div class="wx-metric-tile">
                  <div class="wx-metric-val">${result.conditions.river_level}<span style="font-size:0.75rem">m</span></div>
                  <div class="wx-metric-lbl">River Level</div>
                </div>
                <div class="wx-metric-tile">
                  <div class="wx-metric-val">${result.conditions.temperature}<span style="font-size:0.75rem">°C</span></div>
                  <div class="wx-metric-lbl">Temperature</div>
                </div>
                <div class="wx-metric-tile">
                  <div class="wx-metric-val">${result.conditions.humidity}<span style="font-size:0.75rem">%</span></div>
                  <div class="wx-metric-lbl">Humidity</div>
                </div>
                <div class="wx-metric-tile">
                  <div class="wx-metric-val">${result.conditions.wind_speed}<span style="font-size:0.75rem">km/h</span></div>
                  <div class="wx-metric-lbl">Wind Speed</div>
                </div>
                <div class="wx-metric-tile">
                  <div class="wx-metric-val">${result.conditions.elevation}<span style="font-size:0.75rem">m</span></div>
                  <div class="wx-metric-lbl">Elevation</div>
                </div>
              </div>

              <!-- Hazard Impact Zone (Affected Area) Details -->
              <div style="margin-top:16px;background:var(--red-bg);border:1px solid #ffcdd2;border-radius:8px;padding:14px">
                <div style="font-size:0.75rem;font-weight:700;letter-spacing:0.05em;color:#c62828;text-transform:uppercase;margin-bottom:6px">
                  🔴 Affected Regions &amp; Inundation Perimeter
                </div>
                <div style="font-size:0.8rem;color:var(--ink);margin-bottom:8px">
                  Impact Radius: <b>${result.hazard_zone.radius_km} km</b> · Estimated Affected Population: <b>${result.hazard_zone.affected_population_est.toLocaleString()} residents</b>
                </div>
                <div style="font-size:0.74rem;color:var(--ink-light);line-height:1.6">
                  <b>High-Risk Sectors:</b><br>
                  ${result.hazard_zone.vulnerable_sectors.map(s => `• ${s}`).join('<br>')}
                </div>
              </div>

              <!-- Designated Safe Havens / Shelters -->
              <div style="margin-top:16px;background:#e8f5e9;border:1px solid #c8e6c9;border-radius:8px;padding:14px">
                <div style="font-size:0.75rem;font-weight:700;letter-spacing:0.05em;color:#2e7d32;text-transform:uppercase;margin-bottom:8px">
                  ✅ Designated Safe Havens (High-Ground Sanctuaries)
                </div>
                ${result.safe_zones.map(sz => `
                  <div style="padding:6px 0;border-bottom:1px solid rgba(46,125,50,0.15);font-size:0.78rem">
                    <div style="font-weight:700;color:#1b5e20">${sz.icon} ${sz.name}</div>
                    <div style="font-size:0.72rem;color:#333">${sz.elevation_advantage} · ${sz.capacity}</div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Right: Escaping Routes & Multi-Agency Dispatch Center -->
            <div>
              <div class="alert ${isDangerous ? 'alert-error' : result.risk_level === 'MEDIUM' ? 'alert-info' : 'alert-success'}" style="margin-bottom:14px;font-size:0.8rem">
                <strong>Advisory:</strong> ${result.advisory}
              </div>

              <!-- Escaping Routes -->
              <div style="background:var(--paper);border:1px solid var(--border);border-radius:8px;padding:14px;margin-bottom:16px">
                <div style="font-size:0.75rem;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;color:var(--ink);margin-bottom:10px">
                  🛣️ Active Disaster Escaping Corridors
                </div>
                ${result.escape_routes.map(r => `
                  <div style="padding:8px 10px;background:#fff;border-radius:6px;border-left:4px solid ${r.color};margin-bottom:8px;box-shadow:0 1px 3px rgba(0,0,0,0.04)">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.78rem">
                      <strong style="color:var(--ink)">${r.name}</strong>
                      <span class="pill pill-${r.type === 'ambulance' ? 'green' : 'blue'}" style="font-size:0.65rem">${r.transit_time}</span>
                    </div>
                    <div style="font-size:0.72rem;color:var(--ink-light);margin-top:3px">${r.purpose}</div>
                    <div style="font-size:0.7rem;color:#00796b;font-weight:600;margin-top:2px">Status: ${r.status} (${r.distance_km} km)</div>
                  </div>
                `).join('')}
              </div>

              <!-- Multi-Agency Emergency Alert & SMS Panel -->
              <div style="background:linear-gradient(135deg, #1e1e1e 0%, #2c2b28 100%);color:#fff;border-radius:8px;padding:18px;margin-bottom:16px;box-shadow:0 4px 18px rgba(0,0,0,0.25)">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
                  <div style="font-size:0.72rem;font-weight:700;letter-spacing:0.07em;text-transform:uppercase;color:#ff5252">
                    🚨 Emergency Multi-Agency Dispatch System
                  </div>
                  <span style="font-size:0.68rem;background:#ff1744;color:#fff;padding:2px 8px;border-radius:10px;font-weight:700">Priority 1 Ready</span>
                </div>

                <div style="font-size:0.8rem;line-height:1.5;margin-bottom:12px;color:#e0e0e0">
                  Instantly transmit tactical orders and victim evacuation routes to all emergency responders:
                </div>

                <div style="background:rgba(255,255,255,0.06);border-radius:6px;padding:10px 12px;margin-bottom:14px;font-size:0.75rem">
                  <div style="color:#aaa;margin-bottom:4px">Emergency Response SMS Dispatch Phone:</div>
                  <div style="display:flex;align-items:center;gap:8px">
                    <input type="text" id="alert-phone-input" value="+91 9390823264" 
                           style="background:#111;border:1px solid #444;color:#00e676;font-family:'JetBrains Mono',monospace;font-weight:700;font-size:0.88rem;padding:6px 10px;border-radius:4px;width:100%">
                  </div>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:0.72rem;margin-bottom:14px">
                  <div style="background:rgba(255,255,255,0.05);padding:6px 8px;border-radius:4px">✓ 🚓 Nearby Police Station</div>
                  <div style="background:rgba(255,255,255,0.05);padding:6px 8px;border-radius:4px">✓ 🏥 Trauma Hospital</div>
                  <div style="background:rgba(255,255,255,0.05);padding:6px 8px;border-radius:4px">✓ 🚒 NDRF Rescue Squads</div>
                  <div style="background:rgba(255,255,255,0.05);padding:6px 8px;border-radius:4px">✓ 📱 SMS to 9390823264</div>
                </div>

                <button id="btn-trigger-multi-alert" class="btn-emergency-dispatch" style="width:100%">
                  🚨 TRANSMIT MULTI-AGENCY ALERT &amp; SEND SMS (9390823264)
                </button>
              </div>

              <div style="display:flex;gap:10px">
                <a href="#predict" class="btn btn-dark btn-sm" id="btn-open-predict" style="flex:1;text-align:center">
                  ⚡ Open in Predictor Simulator →
                </a>
              </div>
            </div>
          </div>
        </div>
      `;

      // Wire button to pass prefilled values to Predictor
      document.getElementById('btn-open-predict')?.addEventListener('click', () => {
        window.sessionStorage.setItem('prefill_area', JSON.stringify({
          temperature: result.conditions.temperature,
          rainfall: result.conditions.rainfall,
          humidity: result.conditions.humidity,
          wind_speed: result.conditions.wind_speed,
          soil_moisture: result.conditions.soil_moisture,
          river_level: result.conditions.river_level,
          elevation: result.conditions.elevation,
          distance_to_coast: result.conditions.distance_to_coast,
          distance_to_river: result.conditions.distance_to_river,
          land_use_type: result.conditions.land_use_type,
          population_density: result.conditions.population_density
        }));
      });

      // Wire Emergency Dispatch Button
      document.getElementById('btn-trigger-multi-alert')?.addEventListener('click', async () => {
        const phoneInput = document.getElementById('alert-phone-input')?.value || '9390823264';
        playEmergencySiren();
        toast('Synthesizing Emergency Siren & Transmitting Multi-Agency Dispatch…', 'info');

        try {
          const dispatchPayload = {
            phone_number: phoneInput,
            area_name: result.area_name,
            state: result.state,
            disaster_type: result.disaster_type,
            risk_level: result.risk_level,
            disaster_probability: result.disaster_probability,
            radius_km: result.hazard_zone.radius_km,
            hospital: result.safe_zones.find(s => s.type === 'hospital')?.name
          };

          const dispatchRes = await API.dispatchAlert(dispatchPayload);
          if (dispatchRes.live_cellular_delivered) {
            toast(`🚨 Direct SMS delivered to mobile handset: +91 ${dispatchRes.clean_phone}!`, 'success');
          } else {
            toast(`🚨 Direct Dispatch transmitted to +91 ${dispatchRes.clean_phone}`, 'success');
          }
          showDispatchModal(dispatchRes, result);
        } catch (err) {
          toast('Dispatch error: ' + err.message, 'error');
        }
      });

      // Smooth scroll to assessment card
      assessContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      toast(`Assessment complete: ${result.disaster_type} (${probPct}%)`, isDangerous ? 'error' : 'success');

    } catch (err) {
      if (/^Invalid (text or region|input)/i.test(err.message)) {
        showSearchError(err.message);
        return;
      }
      assessContainer.innerHTML = `<div class="alert alert-error">Assessment failed: ${err.message}</div>`;
      toast('Assessment failed: ' + err.message, 'error');
    }
  }

  // Pan-India Zone summary
  const high   = pts.filter(p => p.risk_prob > 0.5).length;
  const medium = pts.filter(p => p.risk_prob > 0.3 && p.risk_prob <= 0.5).length;
  const low    = pts.filter(p => p.risk_prob <= 0.3).length;
  const avgRainfall = (pts.reduce((s,p)=>s+p.rainfall,0)/pts.length).toFixed(1);

  document.getElementById('zone-summary').innerHTML = [
    ['High/Critical Risk Zones', high, '#cc2200'],
    ['Moderate Watch Zones',    medium, '#c97d10'],
    ['Normal / Low Risk Zones', low,    '#1a8c48'],
    ['Avg Rainfall Monitored',  avgRainfall+' mm', 'var(--ink)'],
  ].map(([l,v,c]) => `
    <div class="card">
      <div style="font-size:0.7rem;color:var(--ink-light);text-transform:uppercase;letter-spacing:.06em;font-weight:500;margin-bottom:6px">${l}</div>
      <div style="font-family:'Lora',serif;font-size:1.8rem;font-weight:600;color:${c};line-height:1">${v}</div>
    </div>`).join('');

  // Satellite grid
  const sg = document.getElementById('sat-grid');
  const pillMap = { High:'red', Medium:'amber', Low:'green' };
  sg.innerHTML = sats.map(s => `
    <div style="border-radius:6px;overflow:hidden;border:1px solid var(--border);transition:transform .2s,box-shadow .2s;cursor:pointer"
         onmouseenter="this.style.transform='translateY(-2px)';this.style.boxShadow='0 8px 24px rgba(0,0,0,0.08)'"
         onmouseleave="this.style.transform='';this.style.boxShadow=''">
      <img src="${s.url}" alt="${s.city}" style="width:100%;height:100px;object-fit:cover;filter:saturate(.85)">
      <div style="padding:8px 10px;background:white">
        <div style="font-size:0.65rem;color:var(--accent);font-weight:500;margin-bottom:2px">${s.id}</div>
        <div style="font-size:0.78rem;color:var(--ink)">${s.city} · ${s.type}</div>
        <div style="margin-top:5px"><span class="pill pill-${pillMap[s.risk]}">${s.risk} risk</span></div>
      </div>
    </div>`).join('');
}
