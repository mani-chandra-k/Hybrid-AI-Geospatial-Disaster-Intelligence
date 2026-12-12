/**
 * main.js  —  SPA router and app bootstrap
 */
import { renderHome }    from './page-home.js';
import { renderMap }     from './page-map.js';
import { renderPredict } from './page-predict.js';
import { renderData }    from './page-data.js';
import { renderModels }  from './page-models.js';
import { renderTeam }    from './page-team.js';
import { API }           from './api.js';

const ROUTES = {
  home:    { label: 'Home',       render: renderHome    },
  map:     { label: 'Map',        render: renderMap     },
  predict: { label: 'Predictor',  render: renderPredict },
  data:    { label: 'Data',       render: renderData    },
  models:  { label: 'Models',     render: renderModels  },
  team:    { label: 'Team',       render: renderTeam    },
};

let currentRoute = 'home';
const root = document.getElementById('page-root');

// ── Build nav ──────────────────────────────────────────────────────────────
function buildNav() {
  const ul = document.getElementById('nav-links');
  Object.entries(ROUTES).forEach(([key, { label }]) => {
    const li = document.createElement('li');
    const a  = document.createElement('a');
    a.href = '#' + key;
    a.textContent = label;
    a.dataset.page = key;
    a.addEventListener('click', e => { e.preventDefault(); navigate(key); });
    li.appendChild(a);
    ul.appendChild(li);
  });

  // Hand-Drawn Architecture Diagram Link
  const archLi = document.createElement('li');
  const archA  = document.createElement('a');
  archA.href   = 'architecture_diagram.html';
  archA.target = '_blank';
  archA.textContent = '✏️ Architecture';
  archA.title  = 'Open Hand-Drawn Architecture Blueprint';
  archLi.appendChild(archA);
  ul.appendChild(archLi);
}

// ── Navigate ───────────────────────────────────────────────────────────────
async function navigate(page) {
  if (!ROUTES[page]) page = 'home';
  currentRoute = page;

  // Update nav active state
  document.querySelectorAll('#nav-links a').forEach(a => {
    a.classList.toggle('active', a.dataset.page === page);
  });

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Render page
  root.style.opacity = '0';
  root.style.transform = 'translateY(8px)';
  root.style.transition = 'opacity .25s ease, transform .25s ease';

  await ROUTES[page].render(root);

  setTimeout(() => {
    root.style.opacity = '1';
    root.style.transform = 'none';
  }, 30);

  // Update hash without scroll
  history.replaceState(null, '', '#' + page);
}

// ── Init ───────────────────────────────────────────────────────────────────
async function init() {
  buildNav();

  // Health check
  try {
    await API.health();
    document.getElementById('api-status').textContent = 'API Connected';
    document.getElementById('api-status').style.color = 'var(--green)';
  } catch {
    document.getElementById('api-status').textContent = 'API Offline';
    document.getElementById('api-status').style.color = 'var(--accent)';
  }

  // Route from hash
  const hash = window.location.hash.replace('#', '') || 'home';
  await navigate(hash in ROUTES ? hash : 'home');

  document.getElementById('page-wrap').classList.add('ready');
}

// ── External navigation events ─────────────────────────────────────────────
document.addEventListener('navigate', e => navigate(e.detail));

// ── Handle hash changes ────────────────────────────────────────────────────
window.addEventListener('hashchange', () => {
  const page = window.location.hash.replace('#', '');
  if (page !== currentRoute && ROUTES[page]) navigate(page);
});

// ── Start ──────────────────────────────────────────────────────────────────
init();
