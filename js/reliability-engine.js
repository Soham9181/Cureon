/* =========================================
   AI Healthcare Reliability Engine
   Cureon Intelligence Systems © 2026
========================================= */

const ReliabilityEngine = (() => {

  /* ------- CONFIG ------- */
  const GEMINI_API_KEY = ''; // paste key here for live demo
  const GEMINI_MODEL  = 'gemini-2.5-flash';
  const GEMINI_URL    = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=`;

  /* ------- HOSPITAL DATA ------- */
  const hospitals = [
    { id:"h001", name:"Apollo Hospital",           location:"Bannerghatta Road",   distance:4.2,  type:"Multi-Specialty",  beds:250,  wait:15, cleanliness:92, response:88, reviews:90, specialties:["Cardiology","Neurology","Oncology"],             accreditation:"NABH, JCI" },
    { id:"h002", name:"Manipal Hospital",          location:"HAL Airport Road",    distance:6.5,  type:"Super-Specialty",  beds:600,  wait:12, cleanliness:95, response:91, reviews:93, specialties:["Transplant","Orthopedics","Cardiology"],         accreditation:"NABH, JCI" },
    { id:"h003", name:"Fortis Hospital",           location:"Rajajinagar",         distance:3.1,  type:"Multi-Specialty",  beds:180,  wait:22, cleanliness:85, response:82, reviews:84, specialties:["Gastroenterology","Urology","ENT"],              accreditation:"NABH"      },
    { id:"h004", name:"Narayana Health",           location:"Bommasandra",         distance:12.4, type:"Super-Specialty",  beds:800,  wait:18, cleanliness:88, response:94, reviews:87, specialties:["Cardiac Surgery","Nephrology","Pediatrics"],     accreditation:"NABH, JCI" },
    { id:"h005", name:"Columbia Asia",             location:"Hebbal",              distance:8.7,  type:"Multi-Specialty",  beds:150,  wait:10, cleanliness:90, response:86, reviews:88, specialties:["Orthopedics","Dermatology","General Surgery"],    accreditation:"NABH"      },
    { id:"h006", name:"Sakra World Hospital",      location:"Bellandur",           distance:5.0,  type:"Multi-Specialty",  beds:300,  wait:8,  cleanliness:96, response:90, reviews:92, specialties:["Spine Surgery","Neuroscience","Robotic Surgery"], accreditation:"NABH, JCI" },
    { id:"h007", name:"BGS Gleneagles",            location:"Kengeri",             distance:15.2, type:"Multi-Specialty",  beds:200,  wait:30, cleanliness:78, response:75, reviews:76, specialties:["General Medicine","Pulmonology","Dialysis"],     accreditation:"NABH"      },
    { id:"h008", name:"Sparsh Hospital",           location:"Infantry Road",       distance:2.5,  type:"Specialty",        beds:100,  wait:35, cleanliness:72, response:68, reviews:70, specialties:["Orthopedics","Trauma Care"],                    accreditation:"NABH"      },
    { id:"h009", name:"Aster CMI Hospital",        location:"Sahakara Nagar",      distance:10.1, type:"Multi-Specialty",  beds:500,  wait:14, cleanliness:91, response:89, reviews:88, specialties:["Oncology","Nephrology","Gastroenterology"],      accreditation:"NABH, JCI" },
    { id:"h010", name:"MS Ramaiah Memorial",       location:"New BEL Road",        distance:9.3,  type:"Teaching Hospital", beds:1200, wait:25, cleanliness:82, response:80, reviews:78, specialties:["General Medicine","Trauma","Pediatrics"],        accreditation:"NABH"      },
    { id:"h011", name:"St. John's Medical College",location:"Koramangala",         distance:4.8,  type:"Teaching Hospital", beds:1100, wait:20, cleanliness:87, response:85, reviews:86, specialties:["Cardiology","Neurosurgery","Oncology"],          accreditation:"NABH"      },
    { id:"h012", name:"Vikram Hospital",           location:"Millers Road",        distance:1.5,  type:"Multi-Specialty",  beds:200,  wait:11, cleanliness:93, response:87, reviews:91, specialties:["Orthopedics","Urology","Critical Care"],         accreditation:"NABH"      },
    { id:"h013", name:"Sagar Hospital",            location:"Jayanagar",           distance:3.6,  type:"Multi-Specialty",  beds:160,  wait:19, cleanliness:84, response:81, reviews:83, specialties:["General Surgery","Gynecology","ENT"],            accreditation:"NABH"      },
    { id:"h014", name:"Cloudnine Hospital",        location:"Jayanagar",           distance:3.8,  type:"Specialty",        beds:80,   wait:7,  cleanliness:97, response:85, reviews:94, specialties:["Maternity","Neonatology","Fertility"],           accreditation:"NABH"      },
    { id:"h015", name:"Bangalore Baptist Hospital",location:"Bellary Road",        distance:11.2, type:"Multi-Specialty",  beds:350,  wait:28, cleanliness:80, response:77, reviews:79, specialties:["Ophthalmology","Orthopedics","Internal Medicine"],accreditation:"NABH"      },
    { id:"h016", name:"Hosmat Hospital",           location:"Richmond Road",       distance:2.1,  type:"Specialty",        beds:120,  wait:16, cleanliness:89, response:92, reviews:85, specialties:["Trauma","Orthopedics","Joint Replacement"],      accreditation:"NABH"      },
    { id:"h017", name:"Nimhans",                   location:"Hosur Road",          distance:6.8,  type:"Super-Specialty",  beds:900,  wait:40, cleanliness:76, response:70, reviews:72, specialties:["Psychiatry","Neurology","Neurosurgery"],          accreditation:"NABH"      },
    { id:"h018", name:"Mallige Medical Centre",    location:"Rajajinagar",         distance:4.5,  type:"Multi-Specialty",  beds:140,  wait:32, cleanliness:74, response:71, reviews:73, specialties:["Cardiology","Pulmonology","Dialysis"],            accreditation:"NABH"      },
    { id:"h019", name:"Mazumdar Shaw Medical",     location:"Narayana Health City",distance:18.0, type:"Super-Specialty",  beds:450,  wait:13, cleanliness:94, response:93, reviews:91, specialties:["Cancer Care","Bone Marrow Transplant","Genomics"],accreditation:"NABH, JCI" },
    { id:"h020", name:"Kauvery Hospital",          location:"Electronic City",     distance:16.5, type:"Multi-Specialty",  beds:220,  wait:9,  cleanliness:91, response:88, reviews:89, specialties:["Cardiology","Neurology","Interventional Radiology"], accreditation:"NABH" }
  ];

  /* ------- RELIABILITY SCORE ------- */
  function calcScore(h) {
    return Math.round(
      ((100 - h.wait) * 0.3) +
      (h.cleanliness  * 0.3) +
      (h.response     * 0.2) +
      (h.reviews      * 0.2)
    );
  }

  function scoreClass(s) {
    if (s >= 85) return 'score--high';
    if (s >= 70) return 'score--mid';
    return 'score--low';
  }

  function scoreLabel(s) {
    if (s >= 85) return 'Highly Reliable';
    if (s >= 70) return 'Moderate';
    return 'Risky';
  }

  function emergencyBadge(s) {
    if (s >= 85) return { text: 'Recommended for emergency situations.', cls: 'badge--emergency-yes' };
    if (s >= 70) return { text: 'Conditional Emergency Use',   cls: 'badge--emergency-mid' };
    return              { text: 'Not recommended during emergencies.', cls: 'badge--emergency-no' };
  }

  /* ------- AI INSIGHTS (GEMINI) ------- */
  async function fetchAIInsight(h, score) {
    const prompt = `You are a healthcare AI assistant.\n\nAnalyze this hospital:\n\nName: ${h.name}\nWait Time: ${h.wait} mins\nCleanliness: ${h.cleanliness}\nEmergency Response: ${h.response}\nPatient Reviews: ${h.reviews}\n\nGenerate:\n1. Reliability summary\n2. Emergency suitability\n3. Risk warning if needed\n\nKeep response concise and professional.`;

    if (!GEMINI_API_KEY) return fallbackInsight(h, score);

    try {
      const res = await fetch(GEMINI_URL + GEMINI_API_KEY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 200 }
        })
      });
      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || fallbackInsight(h, score);
    } catch {
      return fallbackInsight(h, score);
    }
  }

  function fallbackInsight(h, score) {
    const lines = [];
    if (score >= 85) {
      lines.push(`1. **Reliability summary**: ${h.name} demonstrates excellent reliability with strong cleanliness standards and rapid emergency response.`);
      lines.push(`2. **Emergency suitability**: Highly suitable for emergency situations — consistently low wait times and well-equipped infrastructure.`);
    } else if (score >= 70) {
      lines.push(`1. **Reliability summary**: ${h.name} maintains moderate reliability. Performance is adequate but has room for improvement in key metrics.`);
      lines.push(`2. **Emergency suitability**: Conditionally suitable for emergencies — recommend verifying real-time ER capacity before routing critical cases.`);
      lines.push(`3. **Risk warning**: Wait times and emergency response metrics should be monitored closely.`);
    } else {
      lines.push(`1. **Reliability summary**: ${h.name} indicates significant reliability concerns across multiple metrics.`);
      lines.push(`2. **Emergency suitability**: Not recommended for emergency routing — elevated wait times and below-threshold emergency preparedness.`);
      lines.push(`3. **Risk warning**: Consider alternative facilities for time-critical medical situations.`);
    }
    return lines.join('\n');
  }

  /* ------- SVG RING ------- */
  function buildRing(score) {
    const R = 54, C = 2 * Math.PI * R;
    const offset = C - (score / 100) * C;
    const cls = scoreClass(score);
    return `
      <div class="re-score-ring ${cls}">
        <svg viewBox="0 0 120 120">
          <circle class="ring-bg" cx="60" cy="60" r="${R}" />
          <circle class="ring-fg" cx="60" cy="60" r="${R}"
            stroke-dasharray="${C}"
            stroke-dashoffset="${C}"
            data-target="${offset}" />
        </svg>
        <div class="re-score-value">
          <span class="re-score-num" data-target="${score}">0</span>
          <span class="re-score-label">${scoreLabel(score)}</span>
        </div>
      </div>`;
  }

  /* ------- CARD HTML ------- */
  function buildCard(h, rank) {
    const score = calcScore(h);
    const badge = emergencyBadge(score);
    return `
      <article class="re-card glass-panel" data-rank="${rank}" data-score="${score}" id="re-card-${h.id}">
        <div class="re-card__rank">#${rank}</div>
        <div class="re-card__header">
          <div class="re-card__info">
            <h3 class="re-card__name">${h.name}</h3>
            <p class="re-card__location">📍 ${h.location} <span style="opacity:0.7; margin-left:8px;">• ${h.distance} km away</span></p>
            <div class="re-card__tags">
              <span class="re-tag">${h.type}</span>
              <span class="re-tag">${h.beds} Beds</span>
              <span class="re-tag">${h.accreditation}</span>
            </div>
          </div>
          ${buildRing(score)}
        </div>

        <div class="re-card__metrics">
          <div class="re-metric">
            <span class="re-metric__icon">⏱️</span>
            <div class="re-metric__body">
              <span class="re-metric__val">${h.wait} min</span>
              <span class="re-metric__lbl">Wait Time</span>
            </div>
          </div>
          <div class="re-metric">
            <span class="re-metric__icon">✨</span>
            <div class="re-metric__body">
              <span class="re-metric__val">${h.cleanliness}/100</span>
              <span class="re-metric__lbl">Cleanliness</span>
            </div>
          </div>
          <div class="re-metric">
            <span class="re-metric__icon">🚑</span>
            <div class="re-metric__body">
              <span class="re-metric__val">${h.response}/100</span>
              <span class="re-metric__lbl">Emergency Response</span>
            </div>
          </div>
          <div class="re-metric">
            <span class="re-metric__icon">⭐</span>
            <div class="re-metric__body">
              <span class="re-metric__val">${h.reviews}/100</span>
              <span class="re-metric__lbl">Patient Reviews</span>
            </div>
          </div>
        </div>

        <div class="re-card__badge ${badge.cls}">
          <span class="badge-dot"></span>
          ${badge.text}
        </div>

        <div class="re-card__ai" id="ai-${h.id}">
          <div class="ai-header">
            <span class="ai-icon">🧠</span>
            <span class="ai-title">AI Healthcare Insight</span>
            <span class="ai-model">Gemini ${GEMINI_API_KEY ? '2.5' : 'Local'}</span>
          </div>
          <div class="ai-body">
            <div class="ai-loading">
              <div class="ai-dot"></div><div class="ai-dot"></div><div class="ai-dot"></div>
              <span>Analyzing hospital metrics…</span>
            </div>
          </div>
        </div>

        <div class="re-card__specialties">
          ${h.specialties.map(s => `<span class="re-spec">${s}</span>`).join('')}
        </div>

        <div class="re-card__actions" style="margin-top: 1.25rem; border-top: 1px solid rgba(226,232,240,0.5); padding-top: 1rem; display: flex; gap: 0.75rem;">
          <a href="map.html?target=${encodeURIComponent(h.name)}" class="btn btn--outline" style="flex: 1; display:flex; justify-content:center; align-items:center; gap: 0.5rem; text-decoration: none; padding: 0.875rem 0.5rem;">
            <span>🗺️</span> Map
          </a>
          <a href="booking.html?doc=${encodeURIComponent(h.name)}&spec=${encodeURIComponent(h.type)}&fee=1500" class="btn btn--primary" style="flex: 2; display:flex; justify-content:center; align-items:center; gap: 0.5rem; text-decoration: none;">
            <span>📅</span> Book Consult / Bed
          </a>
        </div>
      </article>`;
  }

  /* ------- ANIMATE RINGS ------- */
  function animateRings() {
    document.querySelectorAll('.ring-fg').forEach(circle => {
      const target = parseFloat(circle.dataset.target);
      setTimeout(() => { circle.style.strokeDashoffset = target; }, 300);
    });
    document.querySelectorAll('.re-score-num').forEach(el => {
      const target = parseInt(el.dataset.target);
      let current = 0;
      const step = Math.ceil(target / 40);
      const timer = setInterval(() => {
        current += step;
        if (current >= target) { current = target; clearInterval(timer); }
        el.textContent = current;
      }, 25);
    });
  }

  /* ------- FILL AI INSIGHTS ------- */
  async function loadInsights(rankedHospitals) {
    for (const { hospital, score } of rankedHospitals) {
      const container = document.querySelector(`#ai-${hospital.id} .ai-body`);
      if (!container) continue;
      const text = await fetchAIInsight(hospital, score);
      // Format markdown-like bold text **text** into <strong>
      const formatted = text.replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>');
      container.innerHTML = `<p class="ai-text">${formatted.replace(/\\n/g, '<br>')}</p>`;
      container.closest('.re-card__ai').classList.add('ai-loaded');
    }
  }

  /* ------- RENDER ------- */
  function render(containerId = 're-grid') {
    const ranked = hospitals
      .map(h => ({ hospital: h, score: calcScore(h) }))
      .sort((a, b) => b.score - a.score);

    const grid = document.getElementById(containerId);
    if (!grid) return;

    grid.innerHTML = ranked
      .map((r, i) => buildCard(r.hospital, i + 1))
      .join('');

    /* summary stats */
    const avg = Math.round(ranked.reduce((s, r) => s + r.score, 0) / ranked.length);
    const top = ranked[0];
    document.getElementById('re-stat-avg')  && (document.getElementById('re-stat-avg').textContent  = avg);
    document.getElementById('re-stat-top')  && (document.getElementById('re-stat-top').textContent  = top.hospital.name);
    document.getElementById('re-stat-count')&& (document.getElementById('re-stat-count').textContent= ranked.length);
    document.getElementById('re-stat-safe') && (document.getElementById('re-stat-safe').textContent = ranked.filter(r => r.score >= 85).length);

    /* intersection observer for card entrance */
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('re-card--visible');
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.re-card').forEach(c => observer.observe(c));

    requestAnimationFrame(() => {
      animateRings();
      loadInsights(ranked);
    });
  }

  /* ------- FILTER / SORT CONTROLS ------- */
  function bindControls() {
    const sortSel = document.getElementById('re-sort');
    if (sortSel) sortSel.addEventListener('change', () => applyFilters());
  }

  function applyFilters() {
    const sortVal = document.getElementById('re-sort')?.value || 'score';
    let list = hospitals.map(h => ({ hospital: h, score: calcScore(h) }));

    if (sortVal === 'score')      list.sort((a, b) => b.score - a.score);
    if (sortVal === 'wait')       list.sort((a, b) => a.hospital.wait - b.hospital.wait);
    if (sortVal === 'distance')   list.sort((a, b) => a.hospital.distance - b.hospital.distance);
    if (sortVal === 'cleanliness')list.sort((a, b) => b.hospital.cleanliness - a.hospital.cleanliness);
    if (sortVal === 'name')       list.sort((a, b) => a.hospital.name.localeCompare(b.hospital.name));

    const grid = document.getElementById('re-grid');
    if (!grid) return;
    grid.innerHTML = list.map((r, i) => buildCard(r.hospital, i + 1)).join('');

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('re-card--visible');
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.re-card').forEach(c => observer.observe(c));

    requestAnimationFrame(() => {
      animateRings();
    });
  }

  return {
    init: () => {
      render();
      bindControls();
    }
  };

})();

document.addEventListener('DOMContentLoaded', () => {
  ReliabilityEngine.init();
});
