/* =========================================
   Appointment Reminder System
   Cureon Intelligence Systems © 2026
   Reads bookings saved by booking.js
   ========================================= */
const AppointmentSystem = (() => {

  const STORAGE_KEY = 'cureon_appointments';
  const REMINDERS_KEY = 'cureon_reminders_shown';

  let countdownInterval = null;
  let currentFilter = 'upcoming';

  /* ---- localStorage ---- */
  function getAll() { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  function saveAll(a) { localStorage.setItem(STORAGE_KEY, JSON.stringify(a)); }
  function getRemindersShown() { return JSON.parse(localStorage.getItem(REMINDERS_KEY) || '{}'); }
  function markReminderShown(id, level) {
    const s = getRemindersShown(); if (!s[id]) s[id] = {};
    s[id][level] = true; localStorage.setItem(REMINDERS_KEY, JSON.stringify(s));
  }

  /* ---- Helpers ---- */
  function parseDateTime(a) { return new Date(a.datetime).getTime(); }
  function formatDateDisplay(d) {
    return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday:'short', month:'short', day:'numeric', year:'numeric' });
  }
  function getUrgencyClass(ms) {
    if (ms <= 0) return 'appt-card--past';
    if (ms <= 15*60000) return 'appt-card--imminent';
    if (ms <= 60*60000) return 'appt-card--approaching';
    if (ms <= 24*3600000) return 'appt-card--soon';
    return '';
  }
  function getStatusInfo(a) {
    if (a.status === 'completed') return { t:'Completed', c:'status--completed' };
    if (a.status === 'cancelled') return { t:'Cancelled', c:'status--cancelled' };
    const d = parseDateTime(a) - Date.now();
    if (d <= 0) return { t:'In Progress', c:'status--imminent' };
    if (d <= 15*60000) return { t:'Imminent', c:'status--imminent' };
    if (a.date === new Date().toISOString().split('T')[0]) return { t:'Today', c:'status--today' };
    return { t:'Upcoming', c:'status--upcoming' };
  }
  function seg(v, u) {
    return `<div class="appt-countdown__seg"><span class="appt-countdown__num">${String(v).padStart(2,'0')}</span><span class="appt-countdown__unit">${u}</span></div>`;
  }
  function buildCountdown(ms) {
    if (ms <= 0) return `<div class="appt-countdown__text">⏱️ Starting now!</div>`;
    const dy = Math.floor(ms/86400000), h = Math.floor((ms%86400000)/3600000),
          m = Math.floor((ms%3600000)/60000), s = Math.floor((ms%60000)/1000);
    let o = ''; if (dy > 0) o += seg(dy,'days');
    o += seg(h,'hrs') + seg(m,'min') + seg(s,'sec');
    return `<span class="appt-countdown__label">⏱️ Starts in</span><div class="appt-countdown__segments">${o}</div>`;
  }
  function shortCountdown(ms) {
    const h = Math.floor(ms/3600000), m = Math.floor((ms%3600000)/60000);
    if (h > 24) return `${Math.floor(h/24)}d ${h%24}h`;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  }

  /* ---- Toast ---- */
  function showToast(title, message, type, duration) {
    type = type || 'info'; duration = duration || 6000;
    const c = document.getElementById('toastContainer'); if (!c) return;
    const icons = { info:'🔔', warning:'⚠️', success:'✅', urgent:'🚨' };
    const el = document.createElement('div');
    el.className = 'toast toast--' + type;
    el.innerHTML = `<span class="toast__icon">${icons[type]||'🔔'}</span>
      <div class="toast__content"><div class="toast__title">${title}</div><div class="toast__message">${message}</div></div>
      <button class="toast__close">&times;</button>
      <div class="toast__progress" style="animation-duration:${duration}ms"></div>`;
    el.querySelector('.toast__close').onclick = () => dismiss(el);
    c.appendChild(el);
    setTimeout(() => dismiss(el), duration);
  }
  function dismiss(el) {
    if (!el || el.classList.contains('toast--exiting')) return;
    el.classList.add('toast--exiting'); setTimeout(() => el.remove(), 300);
  }

  /* ---- Browser Notifications ---- */
  function reqPermission() { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }
  function sendNotif(title, body) { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body }); }

  /* ---- Reminder Engine ---- */
  function checkReminders() {
    const appts = getAll().filter(a => a.status === 'upcoming');
    const shown = getRemindersShown();
    const now = Date.now();
    const levels = [
      { key:'1h',  ms:60*60000, title:'1 Hour Reminder', type:'warning' },
      { key:'15m', ms:15*60000, title:'15 Minute Reminder', type:'urgent' },
      { key:'now', ms:1*60000,  title:'Appointment Starting', type:'urgent' },
    ];
    for (const a of appts) {
      const diff = parseDateTime(a) - now;
      if (diff < 0 || diff > 24*3600000) continue;
      for (const l of levels) {
        if (diff <= l.ms && !(shown[a.id] && shown[a.id][l.key])) {
          showToast(l.title, `Your appointment with ${a.doctorName} is ${l.key==='now'?'starting now!':'in '+l.key+'.'}`, l.type, 8000);
          sendNotif('Cureon — ' + l.title, `Appointment with ${a.doctorName}`);
          markReminderShown(a.id, l.key);
        }
      }
    }
  }

  /* ---- Card HTML ---- */
  function buildCard(a, i) {
    const diff = parseDateTime(a) - Date.now();
    const isPast = a.status==='completed' || a.status==='cancelled' || diff < -3600000;
    const urg = isPast ? 'appt-card--past' : getUrgencyClass(diff);
    const st = getStatusInfo(a);
    const cd = (!isPast && diff > -60000) ? `<div class="appt-card__countdown" data-datetime="${a.datetime}">${buildCountdown(diff)}</div>` : '';
    const initials = a.doctorName.replace('Dr. ','').split(' ').map(w=>w[0]).join('');
    const gradients = ['gradient-1','gradient-2','gradient-3','gradient-4'];
    const grad = gradients[i % gradients.length];
    return `
      <div class="appt-card ${urg}" style="animation-delay:${i*0.08}s" data-id="${a.id}">
        <div class="appt-card__header">
          <div class="appt-card__avatar ${grad}">${initials}</div>
          <div class="appt-card__doctor-info">
            <div class="appt-card__doctor-name">${a.doctorName}</div>
            <div class="appt-card__specialty">${a.specialty}</div>
          </div>
          <span class="appt-card__status ${st.c}">${st.t}</span>
        </div>
        <div class="appt-card__details">
          <div class="appt-card__detail"><span>📅</span><span class="appt-card__detail-val">${formatDateDisplay(a.date)}</span></div>
          <div class="appt-card__detail"><span>🕐</span><span class="appt-card__detail-val">${a.time}</span></div>
          <div class="appt-card__detail"><span>💰</span><span class="appt-card__detail-val">₹${a.fee}</span></div>
        </div>
        ${a.reason ? `<div class="appt-card__reason">📋 ${a.reason}</div>` : ''}
        ${cd}
        ${!isPast ? `<div class="appt-card__actions">
          <button class="btn btn--outline btn--small" onclick="AppointmentSystem.cancel('${a.id}')">Cancel</button>
          <a href="booking.html?doc=${encodeURIComponent(a.doctorName)}&spec=${encodeURIComponent(a.specialty)}&fee=${a.fee}" class="btn btn--primary btn--small" style="text-decoration:none;">Reschedule</a>
        </div>` : ''}
      </div>`;
  }

  /* ---- Render ---- */
  function render(filter) {
    filter = filter || 'upcoming';
    const all = getAll(), now = Date.now();
    const today = new Date().toISOString().split('T')[0];
    const weekEnd = new Date(now + 7*86400000).toISOString().split('T')[0];

    let upcoming = all.filter(a => a.status==='upcoming' && parseDateTime(a) > now - 3600000);
    let past = all.filter(a => a.status!=='upcoming' || parseDateTime(a) <= now - 3600000);

    if (filter==='today') upcoming = upcoming.filter(a => a.date===today);
    else if (filter==='week') upcoming = upcoming.filter(a => a.date<=weekEnd);
    else if (filter==='all') { upcoming = [...upcoming, ...past]; past = []; }

    upcoming.sort((a,b) => parseDateTime(a) - parseDateTime(b));

    const grid = document.getElementById('apptGrid');
    const empty = document.getElementById('apptEmpty');
    if (upcoming.length === 0) { grid.innerHTML = ''; empty.style.display = 'block'; }
    else { empty.style.display = 'none'; grid.innerHTML = upcoming.map((a,i) => buildCard(a,i)).join(''); }

    const ps = document.getElementById('pastSection');
    const pg = document.getElementById('pastGrid');
    if (past.length > 0 && filter!=='all') { ps.style.display = 'block'; pg.innerHTML = past.map((a,i) => buildCard(a,i)).join(''); }
    else { ps.style.display = 'none'; }

    updateStats();
  }

  function updateStats() {
    const all = getAll(), now = Date.now(), today = new Date().toISOString().split('T')[0];
    const up = all.filter(a => a.status==='upcoming' && parseDateTime(a)>now);
    const td = up.filter(a => a.date===today);
    setText('stat-total', all.length); setText('stat-upcoming', up.length); setText('stat-today', td.length);
    if (up.length > 0) { up.sort((a,b) => parseDateTime(a)-parseDateTime(b)); const d = parseDateTime(up[0])-now; setText('stat-next', d>0?shortCountdown(d):'Now!'); }
    else { setText('stat-next', '—'); }
  }
  function setText(id, v) { const e = document.getElementById(id); if (e) e.textContent = v; }

  /* ---- Countdown Ticker ---- */
  function startCountdowns() {
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
      document.querySelectorAll('.appt-card__countdown[data-datetime]').forEach(el => {
        const d = new Date(el.dataset.datetime).getTime() - Date.now();
        el.innerHTML = buildCountdown(d);
        const card = el.closest('.appt-card');
        if (card) { card.classList.remove('appt-card--soon','appt-card--approaching','appt-card--imminent','appt-card--past'); const c = getUrgencyClass(d); if (c) card.classList.add(c); }
      });
      updateStats();
    }, 1000);
  }

  /* ---- Actions ---- */
  function cancel(id) {
    const all = getAll(), a = all.find(x => x.id===id); if (!a) return;
    if (!confirm('Cancel appointment with ' + a.doctorName + '?')) return;
    a.status = 'cancelled'; saveAll(all); render(currentFilter);
    showToast('Cancelled', 'Appointment with ' + a.doctorName + ' cancelled.', 'warning');
  }

  /* ---- Events ---- */
  function bindEvents() {
    document.querySelectorAll('.appt-filter').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.appt-filter').forEach(b => b.classList.remove('active'));
        btn.classList.add('active'); currentFilter = btn.dataset.filter; render(currentFilter);
      });
    });
    document.getElementById('pastToggle').addEventListener('click', () => {
      document.getElementById('pastGrid').classList.toggle('open');
      document.getElementById('pastChevron').classList.toggle('open');
    });
  }

  /* ---- Init ---- */
  function init() {
    bindEvents(); render('upcoming'); startCountdowns(); reqPermission();
    setInterval(checkReminders, 30000); setTimeout(checkReminders, 2000);
  }

  return { init, cancel };
})();

document.addEventListener('DOMContentLoaded', () => AppointmentSystem.init());
