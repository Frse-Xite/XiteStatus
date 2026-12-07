const DATA_URL = './data/status.json';
const REFRESH_INTERVAL_SEC = 60;

let state = {
  payload: null,
  activeCategory: 'All',
  searchQuery: '',
  countdown: REFRESH_INTERVAL_SEC
};

const els = {
  heroBanner: document.getElementById('heroBanner'),
  overallTitle: document.getElementById('overallTitle'),
  overallMeta: document.getElementById('overallMeta'),
  lastCheckedTag: document.getElementById('lastCheckedTag'),
  kpiOperational: document.getElementById('kpiOperational'),
  kpiUptime: document.getElementById('kpiUptime'),
  kpiLatency: document.getElementById('kpiLatency'),
  kpiIncidents: document.getElementById('kpiIncidents'),
  categoryFilters: document.getElementById('categoryFilters'),
  searchInput: document.getElementById('searchInput'),
  servicesGrid: document.getElementById('servicesGrid'),
  latencyChart: document.getElementById('latencyChart'),
  incidentList: document.getElementById('incidentList'),
  refreshCountdown: document.getElementById('refreshCountdown'),
  btnRefresh: document.getElementById('btnRefresh'),
  btnExport: document.getElementById('btnExport'),
  btnCopyBadge: document.getElementById('btnCopyBadge'),
  badgeSnippet: document.getElementById('badgeSnippet'),
  modal: document.getElementById('serviceModal'),
  modalCategory: document.getElementById('modalCategory'),
  modalTitle: document.getElementById('modalTitle'),
  modalUrl: document.getElementById('modalUrl'),
  modalDesc: document.getElementById('modalDesc'),
  modalStatus: document.getElementById('modalStatus'),
  modalUptime: document.getElementById('modalUptime'),
  modalLatencyTriplet: document.getElementById('modalLatencyTriplet'),
  modalHttp: document.getElementById('modalHttp'),
  modalProbeRows: document.getElementById('modalProbeRows'),
  tickTooltip: document.getElementById('tickTooltip')
};

const wibFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false
});

function formatWib(iso) {
  if (!iso) return '--';
  try {
    return `${wibFormatter.format(new Date(iso))} WIB`;
  } catch {
    return iso;
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function statusLabel(status) {
  if (status === 'operational') return 'OPERATIONAL';
  if (status === 'degraded') return 'DEGRADED';
  return 'OUTAGE';
}

function overallHeadline(status) {
  if (status === 'operational') return 'ALL SYSTEMS OPERATIONAL';
  if (status === 'degraded') return 'PARTIAL PERFORMANCE DEGRADATION';
  return 'SERVICE DISRUPTION DETECTED';
}

async function fetchStatus() {
  try {
    const res = await fetch(`${DATA_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.payload = await res.json();
    state.countdown = REFRESH_INTERVAL_SEC;
    renderAll();
  } catch (err) {
    els.heroBanner.dataset.status = 'outage';
    els.overallTitle.textContent = 'TELEMETRY DATA UNAVAILABLE';
    els.overallMeta.textContent = `Run "npm run check" or GitHub Actions monitor workflow to generate data/status.json (${err.message}).`;
  }
}

function renderHeroAndKpis() {
  const { summary, updatedAt, incidents } = state.payload;
  els.heroBanner.dataset.status = summary.overallStatus;
  els.overallTitle.textContent = overallHeadline(summary.overallStatus);
  els.overallMeta.textContent =
    `${summary.operationalCount} of ${summary.totalServices} endpoints operational • Avg response ${summary.avgLatencyMs}ms • Rolling uptime ${summary.avgUptimePct}%`;
  els.lastCheckedTag.textContent = `LAST PROBE: ${formatWib(updatedAt)}`;

  els.kpiOperational.textContent = `${summary.operationalCount} / ${summary.totalServices}`;
  els.kpiUptime.textContent = `${summary.avgUptimePct}%`;
  els.kpiLatency.textContent = `${summary.avgLatencyMs} ms`;
  els.kpiIncidents.textContent = String(incidents.length);
}

function renderCategories() {
  const categories = ['All', ...new Set(state.payload.services.map((s) => s.category))];
  els.categoryFilters.innerHTML = '';

  for (const cat of categories) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pill';
    btn.role = 'tab';
    btn.setAttribute('aria-selected', String(cat === state.activeCategory));
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      state.activeCategory = cat;
      renderCategories();
      renderServices();
    });
    els.categoryFilters.appendChild(btn);
  }
}

function getFilteredServices() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.payload.services.filter((svc) => {
    const catOk = state.activeCategory === 'All' || svc.category === state.activeCategory;
    const qOk =
      !q ||
      svc.name.toLowerCase().includes(q) ||
      svc.url.toLowerCase().includes(q) ||
      svc.category.toLowerCase().includes(q);
    return catOk && qOk;
  });
}

function renderServices() {
  const services = getFilteredServices();
  els.servicesGrid.innerHTML = '';

  if (!services.length) {
    els.servicesGrid.innerHTML = `<div class="incident-empty">No monitored endpoints match your current filter.</div>`;
    return;
  }

  for (const svc of services) {
    const card = document.createElement('article');
    card.className = 'service-card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Inspect ${svc.name} telemetry`);

    const totalTicks = 45;
    const recentHistory = svc.history.slice(-totalTicks);
    const padCount = Math.max(0, totalTicks - recentHistory.length);

    let ticksHtml = '';
    for (let i = 0; i < padCount; i++) {
      ticksHtml += `<span class="tick" data-empty="1"></span>`;
    }
    for (const h of recentHistory) {
      ticksHtml += `<span class="tick tick--${escapeHtml(h.status)}" data-time="${escapeHtml(formatWib(h.checkedAt))}" data-status="${escapeHtml(statusLabel(h.status))}" data-latency="${escapeHtml(h.latencyMs)}" data-http="${escapeHtml(h.httpCode)}"></span>`;
    }

    card.innerHTML = `
      <div class="service-card__top">
        <div>
          <h3 class="service-card__title">${escapeHtml(svc.name)}</h3>
          <div class="service-card__url">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--volt)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
            </svg>
            <span>${escapeHtml(svc.url.replace(/^https?:\/\//, ''))}</span>
          </div>
        </div>
        <span class="status-badge status-badge--${escapeHtml(svc.current.status)}">${escapeHtml(statusLabel(svc.current.status))}</span>
      </div>

      <div class="tick-bar" aria-label="Recent probe history">${ticksHtml}</div>

      <div class="tick-legend">
        <span>${escapeHtml(svc.category)}</span>
        <span>Uptime <strong>${escapeHtml(svc.stats.uptimePct)}%</strong></span>
      </div>

      <div class="service-card__metrics">
        <span>HTTP <strong>${escapeHtml(svc.current.httpCode || 'ERR')}</strong></span>
        <span>Current <strong>${escapeHtml(svc.current.latencyMs)} ms</strong></span>
        <span>Avg <strong>${escapeHtml(svc.stats.avgLatencyMs)} ms</strong></span>
      </div>
    `;

    card.addEventListener('click', () => openServiceModal(svc));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openServiceModal(svc);
      }
    });

    card.querySelectorAll('.tick[data-time]').forEach((tick) => {
      tick.addEventListener('mouseenter', (e) => {
        const el = e.currentTarget;
        els.tickTooltip.textContent = `${el.dataset.status} | HTTP ${el.dataset.http || 'ERR'} | ${el.dataset.latency}ms | ${el.dataset.time}`;
        els.tickTooltip.hidden = false;
      });
      tick.addEventListener('mousemove', (e) => {
        els.tickTooltip.style.left = `${Math.min(window.innerWidth - 280, e.clientX + 12)}px`;
        els.tickTooltip.style.top = `${Math.max(12, e.clientY - 36)}px`;
      });
      tick.addEventListener('mouseleave', () => {
        els.tickTooltip.hidden = true;
      });
    });

    els.servicesGrid.appendChild(card);
  }
}

function renderLatencyChart() {
  const canvas = els.latencyChart;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(300, Math.round(rect.width * dpr));
  canvas.height = Math.max(200, Math.round(rect.height * dpr));
  ctx.scale(dpr, dpr);

  const w = rect.width;
  const h = rect.height;
  ctx.clearRect(0, 0, w, h);

  const services = state.payload.services;
  const maxVal = Math.max(200, ...services.map((s) => s.current.latencyMs));
  const pad = { top: 20, right: 16, bottom: 48, left: 46 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.fillStyle = '#92919c';
  ctx.font = '11px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (plotH / 4) * i;
    const val = Math.round(maxVal - (maxVal / 4) * i);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();
    ctx.fillText(`${val}`, pad.left - 8, y + 4);
  }

  const slotW = plotW / services.length;
  const barW = Math.min(44, slotW * 0.56);

  services.forEach((svc, idx) => {
    const val = svc.current.latencyMs;
    const barH = Math.max(4, (val / maxVal) * plotH);
    const x = pad.left + slotW * idx + (slotW - barW) / 2;
    const y = pad.top + plotH - barH;

    const color =
      svc.current.status === 'operational'
        ? '#d8ff2e'
        : svc.current.status === 'degraded'
          ? '#38bdf8'
          : '#ff4d2d';

    const grad = ctx.createLinearGradient(0, y, 0, pad.top + plotH);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(20, 20, 28, 0.2)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, [6, 6, 0, 0]);
    ctx.fill();

    // Value label
    ctx.fillStyle = '#f5f4f0';
    ctx.textAlign = 'center';
    ctx.fillText(`${val}ms`, x + barW / 2, y - 6);

    // X label
    ctx.fillStyle = '#92919c';
    const shortName = svc.name.split(' ')[0].slice(0, 10);
    ctx.fillText(shortName, x + barW / 2, pad.top + plotH + 20);
  });
}

function renderIncidents() {
  const incidents = state.payload.incidents;
  if (!incidents.length) {
    els.incidentList.innerHTML =
      `<div class="incident-empty">No outages or degradation transitions detected across monitored endpoints.</div>`;
    return;
  }

  els.incidentList.innerHTML = incidents
    .slice(0, 15)
    .map(
      (inc) => `
      <div class="incident-item incident-item--${escapeHtml(inc.newStatus)}">
        <div class="incident-item__head">
          <span>${escapeHtml(inc.previousStatus.toUpperCase())} -&gt; ${escapeHtml(inc.newStatus.toUpperCase())}</span>
          <span>${escapeHtml(formatWib(inc.timestamp))}</span>
        </div>
        <div class="incident-item__title">${escapeHtml(inc.serviceName)} — ${escapeHtml(inc.note)}</div>
      </div>`
    )
    .join('');
}

function openServiceModal(svc) {
  els.modalCategory.textContent = svc.category;
  els.modalTitle.textContent = svc.name;
  els.modalUrl.textContent = svc.url;
  els.modalUrl.href = svc.url;
  els.modalDesc.textContent = svc.description;
  els.modalStatus.textContent = statusLabel(svc.current.status);
  els.modalUptime.textContent = `${svc.stats.uptimePct}%`;
  els.modalLatencyTriplet.textContent = `${svc.stats.minLatencyMs} / ${svc.stats.avgLatencyMs} / ${svc.stats.maxLatencyMs} ms`;
  els.modalHttp.textContent = String(svc.current.httpCode || 'ERR');

  const recent = [...svc.history].reverse().slice(0, 12);
  els.modalProbeRows.innerHTML = recent
    .map(
      (h) => `
      <tr>
        <td>${escapeHtml(formatWib(h.checkedAt))}</td>
        <td><span class="status-badge status-badge--${escapeHtml(h.status)}">${escapeHtml(statusLabel(h.status))}</span></td>
        <td>${escapeHtml(h.httpCode || 'ERR')}</td>
        <td>${escapeHtml(h.latencyMs)} ms</td>
        <td>${escapeHtml(h.note)}</td>
      </tr>`
    )
    .join('');

  els.modal.showModal();
}

function renderAll() {
  if (!state.payload) return;
  renderHeroAndKpis();
  renderCategories();
  renderServices();
  renderLatencyChart();
  renderIncidents();
}

// Mandatory Safari fallback for <dialog closedby="any">
if (!('closedBy' in HTMLDialogElement.prototype)) {
  els.modal.addEventListener('click', (event) => {
    if (event.target !== els.modal) return;
    const rect = els.modal.getBoundingClientRect();
    const isInside =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!isInside) els.modal.close();
  });
}

els.searchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  renderServices();
});

els.btnRefresh.addEventListener('click', () => fetchStatus());

els.btnExport.addEventListener('click', () => {
  if (!state.payload) return;
  const blob = new Blob([JSON.stringify(state.payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `xitestatus-report-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

els.btnCopyBadge.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(els.badgeSnippet.textContent);
    els.btnCopyBadge.textContent = 'Copied';
    setTimeout(() => {
      els.btnCopyBadge.textContent = 'Copy Markdown';
    }, 1800);
  } catch {
    els.btnCopyBadge.textContent = 'Copy Failed';
  }
});

window.addEventListener('resize', () => {
  if (state.payload) renderLatencyChart();
});

setInterval(() => {
  state.countdown -= 1;
  if (state.countdown <= 0) {
    fetchStatus();
    state.countdown = REFRESH_INTERVAL_SEC;
  }
  els.refreshCountdown.textContent = `SYNC IN ${state.countdown}s`;
}, 1000);

fetchStatus();
