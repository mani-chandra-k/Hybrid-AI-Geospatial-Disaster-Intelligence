/**
 * map.js — Advanced Geospatial Leaflet + SVG Fallback Risk Map for DisasterIQ
 * Supports Satellite, Topo, Streets, Risk Zones, and Area Geocoding Search.
 */

export class RiskMap {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.currentLayer = 'satellite';
    this.points = [];
    this.satData = [];
    this.useLeaflet = typeof window.L !== 'undefined';
    
    if (this.useLeaflet) {
      this._initLeaflet();
    } else {
      this._buildSVG();
      this._buildTooltip();
    }
  }

  // ─────────────────────────────────────────────────────────
  //  LEAFLET REAL-WORLD TILES & INTERACTIVE MAP ENGINE
  // ─────────────────────────────────────────────────────────
  _initLeaflet() {
    this.container.innerHTML = '';
    
    // Base tile providers
    this.tileLayers = {
      satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Esri, Maxar, Earthstar Geographics',
        maxZoom: 18
      }),
      streets: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18
      }),
      terrain: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenTopoMap contributors',
        maxZoom: 17
      })
    };

    // Initialize map centered on India
    this.map = L.map(this.container, {
      center: [21.8, 79.5],
      zoom: 5,
      zoomControl: true,
      layers: [this.tileLayers.satellite]
    });

    // Layer groups
    this.riskLayer     = L.layerGroup().addTo(this.map);
    this.satelliteLayer = L.layerGroup().addTo(this.map);
    this.resourceLayer  = L.layerGroup().addTo(this.map);
    this.searchLayer    = L.layerGroup().addTo(this.map);
    this.evacLayer      = L.layerGroup().addTo(this.map);

    // Invalidate size on load to ensure smooth rendering
    setTimeout(() => { this.map.invalidateSize(); }, 200);
  }

  setPoints(points, satData = []) {
    this.points  = points || [];
    this.satData = satData || [];

    if (this.useLeaflet) {
      this._renderLeafletPoints();
      this._renderLeafletSatellites();
      this._renderLeafletResources();
    } else {
      this._renderRiskSVG();
      this._renderSatelliteSVG(satData);
      this._renderResourceSVG(points);
    }
  }

  _riskColor(prob) {
    if (prob > 0.70) return '#cc2200';
    if (prob > 0.40) return '#c97d10';
    return '#1a8c48';
  }

  _renderLeafletPoints() {
    this.riskLayer.clearLayers();
    this.points.forEach(p => {
      const prob = p.risk_prob || 0.5;
      const col  = this._riskColor(prob);
      const radius = Math.min(22000, Math.max(7000, (p.flood_risk_index || 1000) * 1.5));
      const riskLvl = p.risk_level || (prob > 0.7 ? 'HIGH' : prob > 0.4 ? 'MEDIUM' : 'LOW');

      // Outer risk heat circle
      const circle = L.circle([p.latitude, p.longitude], {
        color: col,
        fillColor: col,
        fillOpacity: prob > 0.7 ? 0.35 : 0.22,
        weight: 1.5,
        radius: radius
      });

      // Center marker
      const marker = L.circleMarker([p.latitude, p.longitude], {
        radius: 6 + prob * 5,
        fillColor: col,
        color: '#ffffff',
        weight: 1.5,
        opacity: 1,
        fillOpacity: 0.9
      });

      const popupHtml = `
        <div style="font-family:'DM Sans',sans-serif">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
            <strong style="font-size:0.9rem">${p.land_use_type || 'Monitored Zone'}</strong>
            <span style="font-size:0.68rem;padding:2px 7px;border-radius:12px;background:${col};color:#fff;font-weight:600">${riskLvl}</span>
          </div>
          <div style="font-size:0.75rem;color:#5c5c58;margin-bottom:6px">
            Coords: <b>${(+p.latitude).toFixed(2)}°N, ${(+p.longitude).toFixed(2)}°E</b>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:0.74rem;background:#f7f5f0;padding:6px;border-radius:4px;margin-bottom:8px">
            <div>Rainfall: <b>${p.rainfall} mm</b></div>
            <div>River Level: <b>${(+p.river_level).toFixed(1)} m</b></div>
            <div>Humidity: <b>${p.humidity}%</b></div>
            <div>Flood Index: <b>${Math.round(p.flood_risk_index||0)}</b></div>
          </div>
          <div style="font-size:0.75rem">
            Disaster Probability: <strong style="color:${col}">${((prob)*100).toFixed(1)}%</strong>
          </div>
        </div>`;

      circle.bindPopup(popupHtml);
      marker.bindPopup(popupHtml);

      this.riskLayer.addLayer(circle);
      this.riskLayer.addLayer(marker);
    });
  }

  _renderLeafletSatellites() {
    this.satelliteLayer.clearLayers();
    this.satData.forEach(s => {
      const col = s.risk === 'High' ? '#cc2200' : s.risk === 'Medium' ? '#c97d10' : '#1a8c48';
      
      const customIcon = L.divIcon({
        className: 'custom-sat-icon',
        html: `<div style="background:#1d4e89;color:#fff;padding:3px 6px;border-radius:4px;font-family:'JetBrains Mono',monospace;font-size:0.65rem;border:1px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);white-space:nowrap">🛰 ${s.id}</div>`,
        iconSize: [40, 20],
        iconAnchor: [20, 10]
      });

      const marker = L.marker([s.lat, s.lng], { icon: customIcon });
      const popupHtml = `
        <div style="width:190px">
          <img src="${s.url}" alt="${s.city}" style="width:100%;height:95px;object-fit:cover;border-radius:4px;margin-bottom:6px">
          <div style="font-weight:600;font-size:0.85rem">${s.city} (${s.type})</div>
          <div style="font-size:0.72rem;color:#5c5c58">Use: ${s.use}</div>
          <div style="margin-top:6px;font-size:0.72rem;color:${col};font-weight:600">Damage Classification: ${s.risk} Risk</div>
        </div>`;
      marker.bindPopup(popupHtml);
      this.satelliteLayer.addLayer(marker);
    });
  }

  _renderLeafletResources() {
    this.resourceLayer.clearLayers();
    this.points.slice(0, 35).forEach(p => {
      const vuln = p.vulnerability_index || 0;
      if (vuln > 2500) {
        const marker = L.circleMarker([p.latitude, p.longitude], {
          radius: 5,
          fillColor: '#b5690a',
          color: '#ffffff',
          weight: 1,
          fillOpacity: 0.85
        });
        marker.bindPopup(`
          <div style="font-size:0.75rem">
            <strong>Resource Deficit Region</strong><br>
            Vulnerability Index: <b>${Math.round(vuln)}</b><br>
            Emergency allocation prioritized.
          </div>
        `);
        this.resourceLayer.addLayer(marker);
      }
    });
  }

  /**
   * Fly to a searched area, place a pulsing radar marker, and display the danger radius
   */
  focusArea(lat, lng, name, riskProb = 0.5, details = {}) {
    if (!this.useLeaflet) return;

    this.searchLayer.clearLayers();
    const col = this._riskColor(riskProb);
    const riskLvl = riskProb >= 0.75 ? 'CRITICAL' : riskProb >= 0.5 ? 'HIGH' : riskProb >= 0.3 ? 'MEDIUM' : 'LOW';

    // 1. Radar danger pulse radius
    const radiusMeters = riskProb > 0.5 ? 25000 : 15000;
    const alertCircle = L.circle([lat, lng], {
      radius: radiusMeters,
      color: col,
      fillColor: col,
      fillOpacity: 0.25,
      weight: 2,
      dashArray: '6, 6'
    });
    this.searchLayer.addLayer(alertCircle);

    // 2. Animated Pulse Icon Marker
    const radarIcon = L.divIcon({
      className: 'radar-div-icon',
      html: `<div class="map-pulse-marker" style="background:${col}"></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });

    const marker = L.marker([lat, lng], { icon: radarIcon });
    const popupContent = `
      <div style="min-width:180px;font-family:'DM Sans',sans-serif">
        <div style="font-size:0.7rem;font-weight:600;color:${col};letter-spacing:0.06em;text-transform:uppercase">Assessed Location</div>
        <div style="font-size:1rem;font-weight:600;margin:2px 0 4px">${name}</div>
        <div style="font-size:0.75rem;color:#5c5c58;margin-bottom:8px">${(+lat).toFixed(3)}°N, ${(+lng).toFixed(3)}°E</div>
        <div style="padding:6px 8px;border-radius:4px;background:#f7f5f0;font-size:0.78rem;margin-bottom:6px">
          Disaster Probability: <strong style="color:${col}">${(riskProb*100).toFixed(1)}% (${riskLvl})</strong>
        </div>
        <div style="font-size:0.73rem;color:#5c5c58;line-height:1.4">${details.advisory || 'Live geospatial assessment active.'}</div>
      </div>
    `;

    marker.bindPopup(popupContent);
    this.searchLayer.addLayer(marker);

    // Smooth FlyTo animation
    this.map.flyTo([lat, lng], 10, {
      duration: 1.8,
      easeLinearity: 0.25
    });

    setTimeout(() => {
      marker.openPopup();
    }, 1900);
  }

  /**
   * Render complete disaster hazard zone, dedicated ambulance corridors,
   * civilian evacuation routes, and safe haven shelters on Leaflet map.
   */
  renderDisasterEscapeSystem(assessment) {
    if (!this.useLeaflet || !assessment) return;

    this.evacLayer.clearLayers();
    this.searchLayer.clearLayers();

    const lat = assessment.lat;
    const lng = assessment.lng;
    const col = assessment.risk_color || '#cc2200';
    const allCoords = [[lat, lng]];

    // 1. Hazard Affected Inundation Zone (Danger Perimeter)
    const hz = assessment.hazard_zone || {};
    const radiusMeters = hz.radius_meters || (assessment.disaster_probability > 0.5 ? 20000 : 12000);

    const hazardCircle = L.circle([lat, lng], {
      radius: radiusMeters,
      color: '#ff1744',
      fillColor: '#ff1744',
      fillOpacity: 0.28,
      weight: 3,
      dashArray: '8, 8'
    });

    const hazardPopup = `
      <div style="min-width:230px;font-family:'DM Sans',sans-serif">
        <div style="font-size:0.7rem;font-weight:700;color:#d50000;letter-spacing:0.06em;text-transform:uppercase">
          🚨 HAZARD IMPACT ZONE (AFFECTED AREA)
        </div>
        <div style="font-size:1.05rem;font-weight:700;margin:3px 0;color:#18170f">
          ${assessment.disaster_icon || '⚠️'} ${assessment.disaster_type || 'Disaster Event'}
        </div>
        <div style="font-size:0.75rem;color:#555;margin-bottom:6px">
          <b>Cause:</b> ${assessment.disaster_cause || 'Critical hydrology threshold exceeded.'}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:0.72rem;background:#ffebee;padding:6px;border-radius:4px;margin-bottom:6px;border:1px solid #ffcdd2">
          <div>Radius: <b>${hz.radius_km || 3.5} km</b></div>
          <div>Affected Est: <b>${(hz.affected_population_est || 15000).toLocaleString()}</b></div>
          <div>Intensity: <b style="color:${col}">${assessment.risk_level}</b></div>
          <div>Probability: <b style="color:${col}">${((assessment.disaster_probability||0.8)*100).toFixed(1)}%</b></div>
        </div>
        <div style="font-size:0.72rem;color:#b71c1c;font-weight:700">
          ⚠️ CIVILIAN TRAFFIC RESTRICTED — EVACUATION IN PROGRESS
        </div>
      </div>
    `;
    hazardCircle.bindPopup(hazardPopup);
    this.evacLayer.addLayer(hazardCircle);

    // 2. Epicenter Pulse Marker
    const radarIcon = L.divIcon({
      className: 'radar-div-icon',
      html: `<div class="map-pulse-marker" style="background:#ff1744"></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11]
    });
    const epicenterMarker = L.marker([lat, lng], { icon: radarIcon }).bindPopup(hazardPopup);
    this.evacLayer.addLayer(epicenterMarker);

    // 3. Escape Routes (Polylines + Ambulances)
    if (assessment.escape_routes && assessment.escape_routes.length > 0) {
      assessment.escape_routes.forEach(route => {
        if (!route.waypoints || route.waypoints.length === 0) return;
        route.waypoints.forEach(wp => allCoords.push(wp));

        const isAmbulance = route.type === 'ambulance';
        const line = L.polyline(route.waypoints, {
          color: route.color || (isAmbulance ? '#00e676' : '#00b4d8'),
          weight: isAmbulance ? 6 : 4,
          opacity: 0.95,
          dashArray: isAmbulance ? '12, 10' : '8, 6',
          className: isAmbulance ? 'leaflet-ambulance-corridor' : 'leaflet-evac-corridor'
        });

        const routePopup = `
          <div style="font-family:'DM Sans',sans-serif;min-width:220px">
            <div style="color:${route.color};font-size:0.72rem;font-weight:700;letter-spacing:0.04em;text-transform:uppercase">
              ${isAmbulance ? '🚑 EMERGENCY AMBULANCE CORRIDOR' : '🚶‍♂️ CIVILIAN EVACUATION ROUTE'}
            </div>
            <div style="font-size:0.95rem;font-weight:700;margin:3px 0">${route.name}</div>
            <div style="font-size:0.75rem;color:#555;margin-bottom:6px">${route.purpose}</div>
            <div style="display:flex;justify-content:space-between;background:#f5f4f1;padding:6px;border-radius:4px;font-size:0.72rem">
              <span>Transit: <b>${route.transit_time}</b></span>
              <span>Dist: <b>${route.distance_km} km</b></span>
              <span style="color:#00796b;font-weight:600">${route.status}</span>
            </div>
          </div>
        `;
        line.bindPopup(routePopup);
        this.evacLayer.addLayer(line);

        // Route badge marker near midpoint
        const midIdx = Math.floor(route.waypoints.length / 2);
        const midPt = route.waypoints[midIdx];
        if (midPt) {
          const badgeIcon = L.divIcon({
            className: 'route-badge-icon',
            html: `<div style="background:${route.color};color:#18170f;font-weight:700;font-size:0.68rem;padding:3px 8px;border-radius:12px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);white-space:nowrap;display:flex;align-items:center;gap:4px">
                    ${isAmbulance ? '🚑 AMBULANCE CORRIDOR' : route.type === 'civilian' ? '🚶‍♂️ EVAC ROUTE' : '🚒 RESCUE LINE'}
                   </div>`,
            iconSize: [120, 24],
            iconAnchor: [60, 12]
          });
          const midMarker = L.marker(midPt, { icon: badgeIcon }).bindPopup(routePopup);
          this.evacLayer.addLayer(midMarker);
        }
      });
    }

    // 4. Safe Zones (High-Ground Havens)
    if (assessment.safe_zones && assessment.safe_zones.length > 0) {
      assessment.safe_zones.forEach(sz => {
        allCoords.push([sz.lat, sz.lng]);
        const isHospital = sz.type === 'hospital';
        const isShelter = sz.type === 'shelter';
        const bgCol = isHospital ? '#00e676' : isShelter ? '#00b4d8' : '#ff9f1c';

        const displayName = sz.name.split('(')[0].trim().split(' ').slice(0, 3).join(' ');
        const safeIcon = L.divIcon({
          className: 'safe-zone-icon',
          html: `<div style="background:${bgCol};color:#18170f;font-weight:700;font-size:0.73rem;padding:5px 9px;border-radius:6px;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.4);white-space:nowrap;display:flex;align-items:center;gap:5px">
                  <span style="font-size:1.05rem">${sz.icon}</span>
                  <span style="font-family:'DM Sans',sans-serif;color:#18170f;font-weight:700">${displayName}</span>
                 </div>`,
          iconSize: [160, 30],
          iconAnchor: [80, 15]
        });

        const szPopup = `
          <div style="font-family:'DM Sans',sans-serif;min-width:220px">
            <div style="color:#00796b;font-size:0.72rem;font-weight:700;text-transform:uppercase">
              ✅ INLAND SAFE HAVEN (100% SOLID HIGH GROUND)
            </div>
            <div style="font-size:1rem;font-weight:700;margin:3px 0">${sz.icon} ${sz.name}</div>
            <div style="font-size:0.75rem;color:#00796b;font-weight:700;margin-bottom:4px">
              Elevation: ${sz.elevation_advantage}
            </div>
            <div style="font-size:0.75rem;color:#444;margin-bottom:6px">
              Capacity: <b>${sz.capacity}</b>
            </div>
            <div style="background:#e8f5e9;color:#2e7d32;padding:5px 8px;border-radius:4px;font-size:0.72rem;font-weight:700">
              STATUS: ${sz.status} ${isHospital ? '· AMBULANCE INTAKE READY' : ''}
            </div>
          </div>
        `;
        const szMarker = L.marker([sz.lat, sz.lng], { icon: safeIcon }).bindPopup(szPopup);
        this.evacLayer.addLayer(szMarker);
      });
    }

    // 5. Fit bounds to display disaster zone, safe havens, and all escape routes
    if (allCoords.length > 1) {
      const bounds = L.latLngBounds(allCoords);
      this.map.fitBounds(bounds, { padding: [55, 55], maxZoom: 13, animate: true, duration: 1.5 });
    } else {
      this.map.flyTo([lat, lng], 11, { duration: 1.5 });
    }

    setTimeout(() => {
      epicenterMarker.openPopup();
    }, 1600);
  }

  showLayer(name) {
    this.currentLayer = name;
    if (this.useLeaflet) {
      if (name === 'satellite') {
        this.map.removeLayer(this.tileLayers.streets);
        this.map.removeLayer(this.tileLayers.terrain);
        this.map.addLayer(this.tileLayers.satellite);
      } else if (name === 'streets' || name === 'standard') {
        this.map.removeLayer(this.tileLayers.satellite);
        this.map.removeLayer(this.tileLayers.terrain);
        this.map.addLayer(this.tileLayers.streets);
      } else if (name === 'terrain' || name === 'topo') {
        this.map.removeLayer(this.tileLayers.satellite);
        this.map.removeLayer(this.tileLayers.streets);
        this.map.addLayer(this.tileLayers.terrain);
      } else if (name === 'risk') {
        if (this.map.hasLayer(this.riskLayer)) {
          this.map.removeLayer(this.riskLayer);
        } else {
          this.map.addLayer(this.riskLayer);
        }
      } else if (name === 'resource') {
        if (this.map.hasLayer(this.resourceLayer)) {
          this.map.removeLayer(this.resourceLayer);
        } else {
          this.map.addLayer(this.resourceLayer);
        }
      }
    } else {
      // SVG Fallback toggle
      Object.entries(this.svgLayers || {}).forEach(([k, g]) => {
        g.style.display = k === name ? '' : 'none';
      });
    }
  }

  resetView() {
    if (this.useLeaflet) {
      this.map.flyTo([21.8, 79.5], 5, { duration: 1.2 });
    }
  }

  // ─────────────────────────────────────────────────────────
  //  FALLBACK SVG MAP ENGINE (If Leaflet CDN unreachable)
  // ─────────────────────────────────────────────────────────
  _buildSVG() {
    this.container.style.position = 'relative';
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.svg.setAttribute('viewBox', '0 0 900 420');
    this.svg.setAttribute('width', '100%');
    this.svg.setAttribute('height', '100%');
    this.svg.style.cssText = 'display:block;background:#f0ede7';
    this.container.appendChild(this.svg);

    const defs = this._el('defs');
    defs.innerHTML = `<pattern id="mapGrid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="#ddd9d0" stroke-width="0.6"/></pattern>`;
    this.svg.appendChild(defs);

    this._rect('0 0 900 420', '#f0ede7');
    this._rect('0 0 900 420', 'url(#mapGrid)');

    const outline = this._el('path');
    outline.setAttribute('d', 'M310 55 L360 45 L420 50 L475 62 L510 80 L530 105 L555 125 L580 138 L600 162 L592 192 L610 220 L622 250 L632 280 L622 310 L608 332 L572 352 L542 372 L514 392 L490 408 L470 400 L444 382 L418 358 L392 338 L364 315 L342 292 L325 262 L312 232 L305 200 L296 170 L298 140 L314 118 L310 88 Z');
    outline.setAttribute('fill', 'rgba(200,68,10,0.04)');
    outline.setAttribute('stroke', '#c8c4bb');
    outline.setAttribute('stroke-width', '1.5');
    this.svg.appendChild(outline);

    this.svgLayers = {};
    ['risk','satellite','resource'].forEach(name => {
      const g = this._el('g');
      g.setAttribute('id','layer-'+name);
      if (name !== 'risk') g.style.display = 'none';
      this.svg.appendChild(g);
      this.svgLayers[name] = g;
    });
  }

  _buildTooltip() {
    this.tooltip = document.createElement('div');
    this.tooltip.style.cssText = `position:absolute;pointer-events:none;display:none;z-index:100;background:white;border:1px solid #ddd9d0;border-radius:6px;padding:10px 14px;font-size:0.75rem;font-family:'DM Sans',sans-serif;box-shadow:0 4px 16px rgba(0,0,0,0.1);min-width:160px;line-height:1.6;`;
    this.container.appendChild(this.tooltip);
  }

  _el(tag) { return document.createElementNS('http://www.w3.org/2000/svg', tag); }
  _rect(vb, fill) {
    const [x,y,w,h] = vb.split(' ');
    const r = this._el('rect');
    r.setAttribute('x',x); r.setAttribute('y',y);
    r.setAttribute('width',w); r.setAttribute('height',h);
    r.setAttribute('fill', fill);
    this.svg.appendChild(r);
  }

  _toXY(lat, lng) {
    return [
      ((lng - 68) / 29) * 560 + 220,
      ((37 - lat) / 29) * 340 + 40,
    ];
  }

  _renderRiskSVG() {
    const g = this.svgLayers['risk'];
    if (!g) return;
    g.innerHTML = '';
    this.points.forEach(p => {
      const [x, y] = this._toXY(p.latitude, p.longitude);
      const prob = p.risk_prob || 0.5;
      const col  = this._riskColor(prob);
      const r    = 4 + prob * 6;
      const dot = this._el('circle');
      dot.setAttribute('cx',x); dot.setAttribute('cy',y);
      dot.setAttribute('r',r); dot.setAttribute('fill',col);
      dot.setAttribute('opacity','0.85');
      dot.setAttribute('stroke','white'); dot.setAttribute('stroke-width','1.2');
      dot.style.cursor = 'pointer';
      dot.addEventListener('mousemove', ev => this._showTip(ev, p, col));
      dot.addEventListener('mouseleave', () => { this.tooltip.style.display='none'; });
      g.appendChild(dot);
    });
  }

  _renderSatelliteSVG(sats) {
    const g = this.svgLayers['satellite'];
    if (!g) return;
    g.innerHTML = '';
    (sats||[]).forEach(s => {
      const [x,y] = this._toXY(s.lat, s.lng);
      const sq = this._el('rect');
      sq.setAttribute('x',x-5); sq.setAttribute('y',y-5);
      sq.setAttribute('width',10); sq.setAttribute('height',10);
      sq.setAttribute('rx',2); sq.setAttribute('fill','#1d4e89');
      sq.setAttribute('opacity','0.85'); sq.setAttribute('stroke','white');
      g.appendChild(sq);
    });
  }

  _renderResourceSVG(pts) {
    const g = this.svgLayers['resource'];
    if (!g) return;
    g.innerHTML = '';
    pts.slice(0,40).forEach(p => {
      const [x,y] = this._toXY(p.latitude, p.longitude);
      const tri = this._el('polygon');
      tri.setAttribute('points', `${x},${y-6} ${x-6},${y+6} ${x+6},${y+6}`);
      tri.setAttribute('fill','#b5690a'); tri.setAttribute('opacity','0.8');
      g.appendChild(tri);
    });
  }

  _showTip(ev, p, col) {
    const rect  = this.container.getBoundingClientRect();
    let tx = ev.clientX - rect.left + 14;
    let ty = ev.clientY - rect.top  + 14;
    if (tx + 180 > rect.width)  tx -= 195;
    if (ty + 110 > rect.height) ty -= 120;
    this.tooltip.style.display = 'block';
    this.tooltip.style.left    = tx+'px';
    this.tooltip.style.top     = ty+'px';
    this.tooltip.innerHTML = `<strong>${p.land_use_type || 'Zone'}</strong><br><span style="color:#5c5c58">${(+p.latitude).toFixed(2)}°N, ${(+p.longitude).toFixed(2)}°E</span><br>Rainfall: <b>${p.rainfall}mm</b> · Risk: <b style="color:${col}">${((p.risk_prob||0)*100).toFixed(0)}%</b>`;
  }
}
