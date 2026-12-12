/**
 * ui.js — Shared UI helpers
 */

/** Show a spinner inside an element */
export function showLoading(el) {
  el.innerHTML = `<div class="loading"><div class="spinner"></div> Loading…</div>`;
}

/** Animate horizontal bars once visible */
export function animateBars(container) {
  container.querySelectorAll('.hbar-fill[data-w]').forEach(fill => {
    fill.style.width = '0%';
    requestAnimationFrame(() => {
      setTimeout(() => { fill.style.width = fill.dataset.w + '%'; }, 60);
    });
  });
}

/** Intersection-observer based reveal */
export function setupReveal() {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}

/** Build a simple horizontal bar */
export function hbar(label, value, pct, color = 'var(--accent)') {
  return `
    <div class="hbar">
      <div class="hbar-top"><span class="hbar-name">${label}</span><span class="hbar-val">${value}</span></div>
      <div class="hbar-track"><div class="hbar-fill" style="width:0%;background:${color}" data-w="${pct}"></div></div>
    </div>`;
}

/** Pill badge helper */
export function pill(text, type = 'amber') {
  return `<span class="pill pill-${type}">${text}</span>`;
}

/** Format large numbers */
export function fmt(n, decimals = 0) {
  if (n === null || n === undefined) return '—';
  return (+n).toLocaleString('en-IN', { maximumFractionDigits: decimals });
}

/** Risk level pill */
export function riskPill(level) {
  const map = { HIGH: 'red', MEDIUM: 'amber', LOW: 'green', Critical: 'red', Deficit: 'amber', OK: 'green' };
  return pill(level, map[level] || 'blue');
}

/** Simple canvas bar chart */
export function drawBarChart(canvas, labels, values, color = '#c8440a') {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const max = Math.max(...values) || 1;
  const padL = 34, padB = 24, padT = 10, padR = 8;
  const barW = (W - padL - padR) / values.length;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#f7f5f0';
  ctx.fillRect(0, 0, W, H);

  // Gridlines
  ctx.strokeStyle = '#ddd9d0'; ctx.lineWidth = 0.5;
  [0.25, 0.5, 0.75, 1].forEach(r => {
    const y = padT + (1 - r) * (H - padT - padB);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
  });

  // Bars
  values.forEach((v, i) => {
    const bh = (v / max) * (H - padT - padB);
    const x  = padL + i * barW + barW * 0.1;
    const bw = barW * 0.8;
    const y  = padT + (H - padT - padB) - bh;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, [3, 3, 0, 0]);
    ctx.fill();
    ctx.globalAlpha = 1;

    // X label
    ctx.fillStyle = '#5c5c58';
    ctx.font = '9px DM Sans';
    ctx.textAlign = 'center';
    if (i % Math.ceil(values.length / 10) === 0) {
      ctx.fillText(labels[i], x + bw / 2, H - 6);
    }
  });

  // Y axis
  ctx.strokeStyle = '#ddd9d0'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, H - padB); ctx.stroke();
}

/** Show a toast notification */
export function toast(msg, type = 'info') {
  const colors = { info:'#1d4e89', error:'#c8440a', success:'#2d6a4f' };
  const t = document.createElement('div');
  t.style.cssText = `
    position:fixed;bottom:24px;right:24px;z-index:9999;
    background:${colors[type]};color:white;
    padding:10px 18px;border-radius:6px;font-size:0.82rem;
    box-shadow:0 4px 16px rgba(0,0,0,0.15);
    animation:fadeUp .3s ease;
  `;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}
