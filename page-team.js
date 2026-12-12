/**
 * page-team.js  —  Team and about page
 */
export function renderTeam(root) {
  root.innerHTML = `
    <div class="section container">
      <div class="section-head">
        <div>
          <div class="label-tag">Gokaraju Rangaraju Institute of Engineering and Technology &middot; AIML &middot; 2026</div>
          <h2>The Team</h2>
        </div>
      </div>

      <div style="display:flex;gap:16px;margin-bottom:40px;flex-wrap:wrap">
        ${[
          { initials:'MC', name:'Mani Chandra',  role:'Team Lead &middot; AIML', color:'var(--accent)', lead:true  },
          { initials:'AC', name:'Achyuth',       role:'AIML',                    color:'var(--blue)',   lead:false },
          { initials:'RK', name:'Rakshith',      role:'AIML',                    color:'var(--green)',  lead:false },
        ].map(m => `
          <div class="card" style="flex:1;min-width:200px;transition:transform .2s,box-shadow .2s"
               onmouseenter="this.style.transform='translateY(-3px)';this.style.boxShadow='0 8px 24px rgba(0,0,0,0.08)'"
               onmouseleave="this.style.transform='';this.style.boxShadow=''">
            <div style="width:52px;height:52px;border-radius:50%;background:${m.color};display:flex;align-items:center;justify-content:center;font-family:'Lora',serif;font-size:1.1rem;font-weight:600;color:white;margin-bottom:14px">${m.initials}</div>
            <div style="font-size:1rem;font-weight:500;margin-bottom:4px">${m.name}</div>
            <div style="font-size:0.75rem;color:var(--ink-light)">${m.role}</div>
            ${m.lead ? `<div style="margin-top:10px"><span class="pill pill-red">Team Lead</span></div>` : ''}
          </div>`).join('')}
      </div>

      <!-- University -->
      <div class="card" style="background:var(--paper-dark);border-color:var(--border)">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:32px">
          <div>
            <div class="label-tag">Institution</div>
            <h3 style="margin-bottom:8px">Gokaraju Rangaraju Institute of Engineering and Technology</h3>
            <p style="font-size:0.85rem;color:var(--ink-light);line-height:1.7">
              Faculty of Engineering and Technology<br>
              Department of Artificial Intelligence &amp; Machine Learning (AIML)<br>
              Critical Evaluation of Journal Papers · 2026
            </p>
          </div>
          <div>
            <div class="label-tag">Project Summary</div>
            <p style="font-size:0.85rem;color:var(--ink-light);line-height:1.8">
              This system consolidates AI, Geospatial Intelligence, Satellite Image Processing, and
              Optimization Theory into a unified predictive disaster intelligence architecture — moving
              disaster management from reactive to predictive.
            </p>
          </div>
        </div>
      </div>

      <!-- Research papers -->
      <div style="margin-top:32px">
        <h3 style="margin-bottom:16px;font-size:1rem">Research Papers Evaluated</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
          ${[1,2,3,4,5].map(n => `
            <div class="card" style="padding:18px 20px;display:flex;gap:12px;align-items:flex-start">
              <div style="font-family:'Lora',serif;font-size:1.1rem;font-weight:600;color:var(--accent);min-width:24px">0${n}</div>
              <div>
                <div style="font-size:0.85rem;font-weight:500;margin-bottom:4px">Advanced AI &amp; Geospatial Disaster Intelligence Study</div>
                <div style="font-size:0.75rem;color:var(--ink-light);line-height:1.6">
                  Ensemble ML + geospatial risk modeling · Random Forest · CNN satellite assessment · Constraint-based resource optimisation
                </div>
              </div>
            </div>`).join('')}
          <div class="card" style="padding:18px 20px;background:var(--accent-bg);border-color:#f5c5b5;display:flex;align-items:center;justify-content:center">
            <div style="text-align:center;color:var(--ink-light);font-size:0.82rem">
              <div style="font-size:1.5rem;margin-bottom:6px">📄</div>
              Full papers available in<br><strong style="color:var(--ink)">RESEARCH_PAPERS.pdf</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
