/* =========================================
   Real-Time AI Healthcare Reliability Engine
   Cureon Intelligence Systems © 2026
========================================= */

const ReliabilityEngine = (() => {
  /* ------- CONFIG ------- */
  const GEMINI_API_KEY = ''; // paste key here for live demo
  const GEMINI_MODEL  = 'gemini-2.5-flash';
  const GEMINI_URL    = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=`;
  const REFRESH_RATE  = 6000; // 6 seconds live tick

  let liveHospitals = [];
  let sortConfig = { by: 'score', dir: 'desc' };
  let filterConfig = 'all';

  /* ------- INIT ------- */
  async function init() {
    try {
      const res = await fetch('data/hospitals.json');
      const baseData = await res.json();
      
      // Initialize live metrics from base
      liveHospitals = baseData.map(h => {
        h.waitTime = h.baseWait;
        h.crowdDensity = h.baseCrowd;
        h.ambulanceAvailability = h.baseAmbulance;
        h.emergencyBeds = h.baseBeds;
        h.lastUpdated = new Date().toISOString();
        h.score = calcScore(h);
        h.aiInsight = ''; 
        h.fetchingAI = false;
        return h;
      });

      renderDashboard();
      bindControls();
      startLiveSimulation();

    } catch (e) {
      console.error("Failed to load hospital data", e);
    }
  }

  /* ------- LIVE SIMULATION ------- */
  function startLiveSimulation() {
    setInterval(() => {
      let changed = false;
      liveHospitals.forEach(h => {
        // Random walk for live metrics
        h.waitTime = Math.max(0, Math.min(120, h.waitTime + getRandomInt(-5, 6)));
        h.crowdDensity = Math.max(0, Math.min(100, h.crowdDensity + getRandomInt(-8, 9)));
        h.ambulanceAvailability = Math.max(0, Math.min(30, h.ambulanceAvailability + getRandomInt(-2, 3)));
        h.emergencyBeds = Math.max(0, Math.min(50, h.emergencyBeds + getRandomInt(-2, 3)));
        h.lastUpdated = new Date().toISOString();
        
        const oldScoreClass = scoreClass(h.score);
        h.score = calcScore(h);
        const newScoreClass = scoreClass(h.score);

        // If score tier changes, flag to re-fetch AI insight
        if (oldScoreClass !== newScoreClass) {
          h.aiInsight = ''; 
        }
        changed = true;
      });

      if (changed) {
        updateDashboard();
      }
    }, REFRESH_RATE);
  }

  function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min) + min);
  }

  /* ------- RELIABILITY FORMULA ------- */
  function calcScore(h) {
    return Math.round(
      ((100 - h.waitTime) * 0.25) +
      (h.cleanliness * 0.20) +
      (h.emergencyResponse * 0.25) +
      (h.reviews * 0.15) +
      ((100 - h.crowdDensity) * 0.10) +
      (h.ambulanceAvailability * 0.05)
    );
  }

  /* ------- HELPERS ------- */
  function scoreClass(s) {
    if (s >= 85) return 'score--high';
    if (s >= 70) return 'score--mid';
    return 'score--low';
  }

  function getCongestionClass(cd) {
    if (cd > 80) return 'text-critical';
    if (cd > 50) return 'text-warning';
    return 'text-optimal';
  }

  function getEmergencyAlerts(h) {
    let alerts = [];
    if (h.waitTime > 45 || h.crowdDensity > 80) {
      alerts.push({ text: 'High congestion detected.', cls: 'alert--critical' });
    }
    if (h.emergencyBeds < 5) {
      alerts.push({ text: 'Limited emergency capacity.', cls: 'alert--critical' });
    }
    if (h.score >= 85) {
      alerts.push({ text: 'Recommended for emergencies.', cls: 'alert--optimal' });
    }
    if (alerts.length === 0) {
      alerts.push({ text: 'Standard operational capacity.', cls: 'alert--neutral' });
    }
    return alerts;
  }

  /* ------- AI INSIGHTS (GEMINI) ------- */
  async function fetchAIInsight(h) {
    if (h.fetchingAI) return;
    h.fetchingAI = true;

    const prompt = `You are an emergency healthcare AI analyst.\nAnalyze this hospital:\nName: ${h.name}\nWait Time: ${h.waitTime} mins\nCrowd Density: ${h.crowdDensity}%\nEmergency Beds Available: ${h.emergencyBeds}\nEmergency Response: ${h.emergencyResponse}\nPatient Reviews: ${h.reviews}\nCleanliness: ${h.cleanliness}\nReliability Score: ${h.score}/100\n\nGenerate:\n- reliability insight\n- emergency recommendation\n- risk warning if needed\n\nKeep response concise, intelligent, and formatting as bullet points with simple plain text (no bold/markdown).`;

    if (!GEMINI_API_KEY) {
      h.aiInsight = fallbackInsight(h);
      h.fetchingAI = false;
      renderAIInsight(h);
      return;
    }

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
      h.aiInsight = data.candidates?.[0]?.content?.parts?.[0]?.text || fallbackInsight(h);
    } catch {
      h.aiInsight = fallbackInsight(h);
    }
    h.fetchingAI = false;
    renderAIInsight(h);
  }

  function fallbackInsight(h) {
    const lines = [];
    if (h.score >= 85) {
      lines.push(`• Live telemetry confirms optimal routing status. Highly reliable operations.`);
      lines.push(`• Immediate dispatch recommended for critical trauma.`);
    } else if (h.score >= 70) {
      lines.push(`• Moderate load detected. Facility is operating within acceptable parameters.`);
      lines.push(`• Conditional routing advised based on patient acuity.`);
      if (h.crowdDensity > 60) lines.push(`• Warning: Crowd density trending upwards.`);
    } else {
      lines.push(`• System flags multiple operational bottlenecks. Reliability is compromised.`);
      lines.push(`• Reroute emergency cases to alternative facilities if possible.`);
      lines.push(`• Critical Warning: Elevated risk of care delay.`);
    }
    return lines.join('\n');
  }

  function renderAIInsight(h) {
    const el = document.getElementById(`ai-body-${h.id}`);
    if (el) {
      const formatted = h.aiInsight.split('\\n').join('<br>').replace(/•/g, '<span class="bullet">•</span>');
      el.innerHTML = `<div class="ai-text fade-in">${formatted}</div>`;
      const card = document.getElementById(`re-card-${h.id}`);
      if (card) card.querySelector('.re-card__ai').classList.add('ai-loaded');
    }
  }

  /* ------- DOM UPDATES ------- */
  function getFilteredAndSorted() {
    let list = [...liveHospitals];

    if (filterConfig === 'high')  list = list.filter(r => r.score >= 85);
    if (filterConfig === 'mid')   list = list.filter(r => r.score >= 70 && r.score < 85);
    if (filterConfig === 'low')   list = list.filter(r => r.score < 70);

    list.sort((a, b) => {
      let valA = a[sortConfig.by];
      let valB = b[sortConfig.by];
      if (typeof valA === 'string') return valA.localeCompare(valB);
      return sortConfig.dir === 'desc' ? valB - valA : valA - valB;
    });

    return list;
  }

  function updateDashboard() {
    const list = getFilteredAndSorted();
    
    // Update Top Stats
    if(list.length > 0) {
      const avg = Math.round(list.reduce((s, r) => s + r.score, 0) / list.length);
      document.getElementById('re-stat-count').textContent = list.length;
      document.getElementById('re-stat-avg').textContent = avg;
      document.getElementById('re-stat-safe').textContent = list.filter(r => r.score >= 85).length;
      document.getElementById('re-stat-top').textContent = list[0].name;
    }

    // Instead of full re-render, update existing DOM elements to preserve CSS transitions
    const grid = document.getElementById('re-grid');
    
    list.forEach((h, idx) => {
      const rank = idx + 1;
      let card = document.getElementById(`re-card-${h.id}`);
      
      if (!card) {
        // If card doesn't exist (e.g. was filtered out), re-render full grid
        renderDashboard();
        return;
      }

      // Update Order for sorting animation
      card.style.order = rank;
      
      // Update Rank Badge
      card.querySelector('.re-card__rank').textContent = `#${rank}`;
      
      // Update Score Ring
      const R = 54, C = 2 * Math.PI * R;
      const offset = C - (h.score / 100) * C;
      const ringFg = card.querySelector('.ring-fg');
      ringFg.style.strokeDashoffset = offset;
      card.querySelector('.re-score-num').textContent = h.score;
      
      // Update Score Classes
      const ringContainer = card.querySelector('.re-score-ring');
      ringContainer.className = \`re-score-ring \${scoreClass(h.score)}\`;

      // Update Live Metrics
      card.querySelector('.metric-wait').textContent = \`\${h.waitTime} min\`;
      card.querySelector('.metric-crowd').textContent = \`\${h.crowdDensity}%\`;
      card.querySelector('.metric-crowd').className = \`re-metric__val metric-crowd \${getCongestionClass(h.crowdDensity)}\`;
      card.querySelector('.metric-amb').textContent = h.ambulanceAvailability;
      card.querySelector('.metric-beds').textContent = h.emergencyBeds;

      // Update Alerts
      const alerts = getEmergencyAlerts(h);
      const alertHtml = alerts.map(a => \`<div class="live-alert \${a.cls}"><span class="pulse-dot"></span>\${a.text}</div>\`).join('');
      card.querySelector('.re-card__alerts').innerHTML = alertHtml;

      // Pulse animation on update
      card.classList.remove('update-pulse');
      void card.offsetWidth; // trigger reflow
      card.classList.add('update-pulse');

      // Update AI Insight if needed
      if (!h.aiInsight && !h.fetchingAI) {
        card.querySelector(\`#ai-body-\${h.id}\`).innerHTML = \`
          <div class="ai-loading">
            <div class="ai-dot"></div><div class="ai-dot"></div><div class="ai-dot"></div>
            <span>Recalculating intelligence...</span>
          </div>\`;
        fetchAIInsight(h);
      }
    });
  }

  function renderDashboard() {
    const list = getFilteredAndSorted();
    const grid = document.getElementById('re-grid');
    if (!grid) return;

    grid.innerHTML = list.map((h, i) => buildCard(h, i + 1)).join('');

    // Re-bind observers for entrance
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('re-card--visible');
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.re-card').forEach(c => observer.observe(c));

    // Initial animations
    requestAnimationFrame(() => {
      list.forEach(h => {
        const C = 2 * Math.PI * 54;
        const ringFg = document.querySelector(\`#re-card-\${h.id} .ring-fg\`);
        if(ringFg) ringFg.style.strokeDashoffset = C - (h.score / 100) * C;
        
        if (!h.aiInsight) {
          fetchAIInsight(h);
        } else {
          renderAIInsight(h);
        }
      });
    });
    
    updateDashboard(); // sync stats
  }

  function buildCard(h, rank) {
    const R = 54, C = 2 * Math.PI * R;
    const offset = C; // start empty for animation
    const sClass = scoreClass(h.score);
    const alerts = getEmergencyAlerts(h);
    const alertHtml = alerts.map(a => \`<div class="live-alert \${a.cls}"><span class="pulse-dot"></span>\${a.text}</div>\`).join('');

    return \`
      <article class="re-card glass-panel" data-id="\${h.id}" id="re-card-\${h.id}" style="order: \${rank}">
        <div class="live-indicator">
          <span class="live-dot"></span> LIVE
        </div>
        <div class="re-card__rank">#\${rank}</div>
        
        <div class="re-card__header">
          <div class="re-card__info">
            <h3 class="re-card__name">\${h.name}</h3>
            <p class="re-card__location">📍 \${h.location}</p>
            <div class="re-card__tags">
              <span class="re-tag">\${h.type}</span>
              <span class="re-tag">\${h.accreditation}</span>
            </div>
          </div>
          <div class="re-score-ring \${sClass}">
            <svg viewBox="0 0 120 120">
              <circle class="ring-bg" cx="60" cy="60" r="\${R}" />
              <circle class="ring-fg" cx="60" cy="60" r="\${R}" stroke-dasharray="\${C}" stroke-dashoffset="\${offset}" />
            </svg>
            <div class="re-score-value">
              <span class="re-score-num">\${h.score}</span>
              <span class="re-score-label">RELIABILITY</span>
            </div>
          </div>
        </div>

        <div class="re-card__alerts">
          \${alertHtml}
        </div>

        <div class="re-card__metrics live-metrics-grid">
          <div class="re-metric">
            <span class="re-metric__icon">⏱️</span>
            <div class="re-metric__body">
              <span class="re-metric__val metric-wait">\${h.waitTime} min</span>
              <span class="re-metric__lbl">Wait Time</span>
            </div>
          </div>
          <div class="re-metric">
            <span class="re-metric__icon">👥</span>
            <div class="re-metric__body">
              <span class="re-metric__val metric-crowd \${getCongestionClass(h.crowdDensity)}">\${h.crowdDensity}%</span>
              <span class="re-metric__lbl">Crowd Density</span>
            </div>
          </div>
          <div class="re-metric">
            <span class="re-metric__icon">🚑</span>
            <div class="re-metric__body">
              <span class="re-metric__val metric-amb">\${h.ambulanceAvailability}</span>
              <span class="re-metric__lbl">Ambulances</span>
            </div>
          </div>
          <div class="re-metric">
            <span class="re-metric__icon">🛏️</span>
            <div class="re-metric__body">
              <span class="re-metric__val metric-beds">\${h.emergencyBeds}</span>
              <span class="re-metric__lbl">ER Beds</span>
            </div>
          </div>
        </div>

        <div class="re-card__ai" id="ai-\${h.id}">
          <div class="ai-header">
            <span class="ai-icon">🧠</span>
            <span class="ai-title">AI Operational Insight</span>
            <span class="ai-model">Gemini \${GEMINI_API_KEY ? '2.5' : 'Local'}</span>
          </div>
          <div class="ai-body" id="ai-body-\${h.id}">
            <div class="ai-loading">
              <div class="ai-dot"></div><div class="ai-dot"></div><div class="ai-dot"></div>
              <span>Analyzing live telemetry…</span>
            </div>
          </div>
        </div>
      </article>\`;
  }

  /* ------- CONTROLS ------- */
  function bindControls() {
    const sortSel = document.getElementById('re-sort');
    const filterSel = document.getElementById('re-filter');
    if (sortSel) sortSel.addEventListener('change', (e) => {
      sortConfig.by = e.target.value;
      if (e.target.value === 'name') sortConfig.dir = 'asc';
      else sortConfig.dir = 'desc';
      renderDashboard();
    });
    if (filterSel) filterSel.addEventListener('change', (e) => {
      filterConfig = e.target.value;
      renderDashboard();
    });
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', () => {
  ReliabilityEngine.init();
});
