/**
 * api.js — All backend API calls for DisasterIQ
 * Base URL: auto-detected from window.location
 */

const BASE = window.location.origin;

async function apiFetch(path, opts = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const API = {
  stats:             ()     => apiFetch('/api/stats'),
  metrics:           ()     => apiFetch('/api/model/metrics'),
  predict:           (body) => apiFetch('/api/model/predict', { method:'POST', body: JSON.stringify(body) }),
  mapPoints:         ()     => apiFetch('/api/map/points'),
  satellite:         ()     => apiFetch('/api/data/satellite'),
  resources:         (p)    => apiFetch('/api/data/resources' + (p ? '?'+new URLSearchParams(p) : '')),
  disasterData:      (p)    => apiFetch('/api/data/disaster'  + (p ? '?'+new URLSearchParams(p) : '')),
  chartRainfall:     ()     => apiFetch('/api/data/chart/rainfall'),
  chartVulnerability:()     => apiFetch('/api/data/chart/vulnerability'),
  searchArea:        (q)    => apiFetch('/api/area/search' + (q ? '?q='+encodeURIComponent(q) : '')),
  assessArea:        (body) => apiFetch('/api/area/assess', { method:'POST', body: JSON.stringify(body) }),
  dispatchAlert:     (body) => apiFetch('/api/alert/dispatch', { method:'POST', body: JSON.stringify(body) }),
  getSmsConfig:      ()     => apiFetch('/api/sms/config'),
  saveSmsConfig:     (body) => apiFetch('/api/sms/config', { method:'POST', body: JSON.stringify(body) }),
  testSms:           (body) => apiFetch('/api/sms/test', { method:'POST', body: JSON.stringify(body) }),
  health:            ()     => apiFetch('/api/health'),
};
