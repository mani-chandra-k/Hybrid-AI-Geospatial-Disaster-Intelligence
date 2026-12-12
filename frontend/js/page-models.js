/**
 * page-models.js  —  ML model metrics and details
 */
import { API }  from './api.js';
import { hbar, animateBars, drawBarChart, setupReveal } from './ui.js';

export async function renderModels(root) {
  root.innerHTML = `
    <div class="section container">
      <div class="section-head reveal">
        <div>
          <div class="label-tag">Machine Learning Engine</div>
          <h2>Model Performance</h2>
        </div>
        <span class="section-sub">Random Forest · 5-fold cross-validation</span>
      </div>

      <div id="perf-cards" style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin-bottom:28px">
        <div class="loading" style="grid-column:span 5"><div class="spinner"></div></div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
        <div class="card reveal" id="feat-imp">
          <div style="font-size:0.82rem;font-weight:500;margin-bottom:16px">Feature Importances</div>
          <div class="loading"><div class="spinner"></div></div>
        </div>
        <div class="card reveal" id="conf-matrix">
          <div style="font-size:0.82rem;font-weight:500;margin-bottom:16px">Confusion Matrix</div>
          <div class="loading"><div class="spinner"></div></div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:20px">
        <div class="card reveal">
          <div style="font-size:0.82rem;font-weight:500;margin-bottom:12px">Rainfall Distribution</div>
          <canvas id="rain-chart" width="420" height="160" style="width:100%;height:160px"></canvas>
        </div>
        <div class="card reveal">
          <div style="font-size:0.82rem;font-weight:500;margin-bottom:12px">Vulnerability Index Distribution</div>
          <canvas id="vuln-chart" width="420" height="160" style="width:100%;height:160px"></canvas>
        </div>
      </div>
    </div>

    <hr class="divider" style="margin-top:0">

    <!-- Architecture detail -->
    <div class="section container reveal">
      <div class="section-head"><h2>Architecture Detail</h2></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px">
        <div class="card" style="border-top:3px solid var(--accent)">
          <div class="label-tag" style="color:var(--accent)">Random Forest</div>
          <h3 style="font-size:0.95rem;margin-bottom:10px">Parameters</h3>
          <div style="font-size:0.8rem;color:var(--ink-light);line-height:2">
            n_estimators: <strong style="color:var(--ink)">200</strong><br>
            max_depth: <strong style="color:var(--ink)">12</strong><br>
            min_samples_split: <strong style="color:var(--ink)">5</strong><br>
            min_samples_leaf: <strong style="color:var(--ink)">2</strong><br>
            train/test split: <strong style="color:var(--ink)">80/20</strong>
          </div>
        </div>
        <div class="card" style="border-top:3px solid var(--blue)">
          <div class="label-tag" style="color:var(--blue)">CNN (Satellite)</div>
          <h3 style="font-size:0.95rem;margin-bottom:10px">Architecture</h3>
          <div style="font-size:0.8rem;color:var(--ink-light);line-height:2">
            Input: <strong style="color:var(--ink)">600×400 RGB images</strong><br>
            Conv layers: <strong style="color:var(--ink)">3 (32/64/128 filters)</strong><br>
            Pooling: <strong style="color:var(--ink)">MaxPool 2×2</strong><br>
            FC layers: <strong style="color:var(--ink)">2 (256, 4-class)</strong><br>
            Output: <strong style="color:var(--ink)">Severity class</strong>
          </div>
        </div>
        <div class="card" style="border-top:3px solid var(--green)">
          <div class="label-tag" style="color:var(--green)">Optimizer</div>
          <h3 style="font-size:0.95rem;margin-bottom:10px">Constraints</h3>
          <div style="font-size:0.8rem;color:var(--ink-light);line-height:2">
            Objective: <strong style="color:var(--ink)">Minimise unmet demand</strong><br>
            Priority: <strong style="color:var(--ink)">Severity × Population</strong><br>
            Constraint 1: <strong style="color:var(--ink)">Supply ≤ available</strong><br>
            Constraint 2: <strong style="color:var(--ink)">Logistic distance</strong><br>
            Solver: <strong style="color:var(--ink)">Greedy + LP relaxation</strong>
          </div>
        </div>
      </div>
    </div>
  `;

  setupReveal();

  try {
    const [m, rain, vuln] = await Promise.all([
      API.metrics(), API.chartRainfall(), API.chartVulnerability()
    ]);

    // Perf cards
    document.getElementById('perf-cards').innerHTML = [
      ['Accuracy',   (m.accuracy *100).toFixed(1)+'%', 'var(--accent)'],
      ['Precision',  m.precision.toFixed(3),            'var(--ink)'  ],
      ['Recall',     m.recall.toFixed(3),               'var(--ink)'  ],
      ['F1 Score',   m.f1.toFixed(3),                   'var(--amber)'],
      ['ROC-AUC',    m.roc_auc.toFixed(3),              'var(--green)'],
    ].map(([l,v,c]) => {
      const pct = v.endsWith('%') ? parseFloat(v) : (parseFloat(v) * 100).toFixed(1);
      return `
      <div class="card" style="text-align:center">
        <div style="font-size:0.7rem;color:var(--ink-light);text-transform:uppercase;letter-spacing:.06em;font-weight:500;margin-bottom:8px">${l}</div>
        <div style="font-family:'Lora',serif;font-size:1.8rem;font-weight:600;color:${c};line-height:1">${v}</div>
        <div style="height:3px;background:var(--paper-dark);border-radius:2px;margin-top:10px;overflow:hidden">
          <div style="height:100%;width:${pct}%;background:${c};transition:width 1s ease"></div>
        </div>
      </div>`;
    }).join('');

    // Feature importance
    const fi = document.getElementById('feat-imp');
    fi.querySelector('.loading')?.remove();
    const max = Math.max(...Object.values(m.feature_importances));
    const fiDiv = document.createElement('div');
    fiDiv.innerHTML = Object.entries(m.feature_importances)
      .map(([k,v]) => hbar(k.replace(/_/g,' '), v.toFixed(3), (v/max*100).toFixed(1), 'var(--accent)'))
      .join('');
    fi.appendChild(fiDiv);
    animateBars(fi);

    // Confusion matrix
    const cm = m.confusion_matrix;
    document.getElementById('conf-matrix').innerHTML = `
      <div style="font-size:0.82rem;font-weight:500;margin-bottom:16px">Confusion Matrix</div>
      <div style="display:grid;grid-template-columns:auto 1fr 1fr;gap:4px;align-items:center;font-size:0.75rem">
        <div></div>
        <div style="text-align:center;color:var(--ink-light);padding:4px;font-weight:500">Pred: No</div>
        <div style="text-align:center;color:var(--ink-light);padding:4px;font-weight:500">Pred: Yes</div>
        <div style="color:var(--ink-light);font-weight:500;writing-mode:vertical-rl;text-align:center;padding:4px">Actual: No</div>
        <div style="background:var(--green-bg);color:var(--green);text-align:center;padding:16px 8px;border-radius:4px;font-family:'Lora',serif;font-size:1.4rem;font-weight:600">${cm[0][0]}</div>
        <div style="background:var(--red-bg);color:var(--accent);text-align:center;padding:16px 8px;border-radius:4px;font-family:'Lora',serif;font-size:1.4rem;font-weight:600">${cm[0][1]}</div>
        <div style="color:var(--ink-light);font-weight:500;writing-mode:vertical-rl;text-align:center;padding:4px">Actual: Yes</div>
        <div style="background:var(--red-bg);color:var(--accent);text-align:center;padding:16px 8px;border-radius:4px;font-family:'Lora',serif;font-size:1.4rem;font-weight:600">${cm[1][0]}</div>
        <div style="background:var(--green-bg);color:var(--green);text-align:center;padding:16px 8px;border-radius:4px;font-family:'Lora',serif;font-size:1.4rem;font-weight:600">${cm[1][1]}</div>
      </div>
      <div style="margin-top:14px;font-size:0.75rem;color:var(--ink-light)">
        Train: ${m.n_train} · Test: ${m.n_test} · CV: ${(m.cv_mean*100).toFixed(1)}% ± ${(m.cv_std*100).toFixed(1)}%
      </div>`;

    // Charts
    setTimeout(() => {
      drawBarChart(document.getElementById('rain-chart'), rain.labels, rain.values, '#c8440a');
      drawBarChart(document.getElementById('vuln-chart'), vuln.labels, vuln.values, '#2d6a4f');
    }, 100);

  } catch(e) { console.error(e); }
}
