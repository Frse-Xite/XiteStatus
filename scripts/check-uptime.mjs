import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const CONFIG_PATH = resolve(ROOT, 'config/services.json');
const DATA_PATH = resolve(ROOT, 'data/status.json');

const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
const servicesList = process.env.MONITOR_SERVICES_JSON
  ? JSON.parse(process.env.MONITOR_SERVICES_JSON)
  : config.services;
const HISTORY_LIMIT = config.historyLimit ?? 90;
const DEGRADED_MS = config.degradedThresholdMs ?? 1800;
const TIMEOUT_MS = config.timeoutMs ?? 10000;

async function loadPreviousData() {
  if (!existsSync(DATA_PATH)) {
    return { services: {}, incidents: [] };
  }
  try {
    const parsed = JSON.parse(await readFile(DATA_PATH, 'utf8'));
    const byId = {};
    for (const svc of parsed.services ?? []) {
      byId[svc.id] = svc;
    }
    return {
      services: byId,
      incidents: Array.isArray(parsed.incidents) ? parsed.incidents : []
    };
  } catch {
    return { services: {}, incidents: [] };
  }
}

async function pingService(service) {
  const checkedAt = new Date().toISOString();
  const start = performance.now();

  try {
    const res = await fetch(service.url, {
      method: 'GET',
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        'User-Agent': 'XiteStatus-Monitor/1.0 (+https://github.com/Frse-Xite/XiteStatus)'
      }
    });

    const latencyMs = Math.round(performance.now() - start);
    const httpCode = res.status;

    let status = 'operational';
    let note = 'OK';

    if (httpCode >= 500) {
      status = 'outage';
      note = `Server error HTTP ${httpCode}`;
    } else if (httpCode >= 400) {
      status = 'degraded';
      note = `Client response HTTP ${httpCode}`;
    } else if (latencyMs > DEGRADED_MS) {
      status = 'degraded';
      note = `High latency (${latencyMs}ms)`;
    }

    return {
      checkedAt,
      status,
      httpCode,
      latencyMs,
      https: service.url.startsWith('https://'),
      note
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    const reason = err?.name === 'TimeoutError'
      ? `Request timeout (>${TIMEOUT_MS}ms)`
      : (err?.cause?.code || err?.message || 'Connection failed');

    return {
      checkedAt,
      status: 'outage',
      httpCode: 0,
      latencyMs,
      https: service.url.startsWith('https://'),
      note: String(reason).slice(0, 120)
    };
  }
}

async function sendAlerts(transitions) {
  if (transitions.length === 0) return;

  const lines = transitions.map((t) =>
    `[${t.newStatus.toUpperCase()}] ${t.name} (${t.url}) | HTTP ${t.httpCode || 'ERR'} | ${t.latencyMs}ms | ${t.note}`
  );
  const message = `XiteStatus Alert (${new Date().toISOString()})\n` + lines.join('\n');

  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChat = process.env.TELEGRAM_CHAT_ID;
  if (tgToken && tgChat) {
    try {
      await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: tgChat, text: message })
      });
    } catch (e) {
      console.error('Telegram alert failed:', e.message);
    }
  }

  const discordUrl = process.env.DISCORD_WEBHOOK_URL;
  if (discordUrl) {
    try {
      await fetch(discordUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: '```\n' + message + '\n```' })
      });
    } catch (e) {
      console.error('Discord alert failed:', e.message);
    }
  }
}

function computeStats(history) {
  if (!history.length) {
    return { uptimePct: 100, avgLatencyMs: 0, minLatencyMs: 0, maxLatencyMs: 0 };
  }
  const upCount = history.filter((h) => h.status !== 'outage').length;
  const validLatencies = history.filter((h) => h.latencyMs > 0).map((h) => h.latencyMs);
  const avg = validLatencies.length
    ? Math.round(validLatencies.reduce((a, b) => a + b, 0) / validLatencies.length)
    : 0;

  return {
    uptimePct: Number(((upCount / history.length) * 100).toFixed(2)),
    avgLatencyMs: avg,
    minLatencyMs: validLatencies.length ? Math.min(...validLatencies) : 0,
    maxLatencyMs: validLatencies.length ? Math.max(...validLatencies) : 0
  };
}

const prev = await loadPreviousData();
const results = await Promise.all(servicesList.map((svc) => pingService(svc)));

const incidents = [...prev.incidents];
const transitions = [];
const servicesOutput = [];

for (let i = 0; i < servicesList.length; i++) {
  const svc = servicesList[i];
  const check = results[i];
  const prevSvc = prev.services[svc.id];
  const prevHistory = Array.isArray(prevSvc?.history) ? prevSvc.history : [];
  const prevStatus = prevSvc?.current?.status;

  const history = [...prevHistory, check].slice(-HISTORY_LIMIT);
  const stats = computeStats(history);

  if (prevStatus && prevStatus !== check.status) {
    const incident = {
      id: `${svc.id}-${Date.now()}`,
      serviceId: svc.id,
      serviceName: svc.name,
      previousStatus: prevStatus,
      newStatus: check.status,
      httpCode: check.httpCode,
      latencyMs: check.latencyMs,
      note: check.note,
      timestamp: check.checkedAt
    };
    incidents.unshift(incident);
    transitions.push({
      name: svc.name,
      url: 'hidden',
      newStatus: check.status,
      httpCode: check.httpCode,
      latencyMs: check.latencyMs,
      note: check.note
    });
  }

  // Strip raw URL from public telemetry output to prevent endpoint exposure
  const { url: _hiddenUrl, ...publicServiceMeta } = svc;

  servicesOutput.push({
    ...publicServiceMeta,
    current: check,
    stats,
    history
  });
}

const outageCount = servicesOutput.filter((s) => s.current.status === 'outage').length;
const degradedCount = servicesOutput.filter((s) => s.current.status === 'degraded').length;
const overallStatus = outageCount > 0 ? 'outage' : degradedCount > 0 ? 'degraded' : 'operational';

const avgUptime = Number(
  (servicesOutput.reduce((acc, s) => acc + s.stats.uptimePct, 0) / servicesOutput.length).toFixed(2)
);
const avgLatency = Math.round(
  servicesOutput.reduce((acc, s) => acc + s.current.latencyMs, 0) / servicesOutput.length
);

const payload = {
  brand: config.brand,
  ecosystem: config.ecosystem,
  timezone: config.timezone,
  updatedAt: new Date().toISOString(),
  summary: {
    overallStatus,
    totalServices: servicesOutput.length,
    operationalCount: servicesOutput.length - outageCount - degradedCount,
    degradedCount,
    outageCount,
    avgUptimePct: avgUptime,
    avgLatencyMs: avgLatency
  },
  services: servicesOutput,
  incidents: incidents.slice(0, 40)
};

await mkdir(dirname(DATA_PATH), { recursive: true });
await writeFile(DATA_PATH, JSON.stringify(payload, null, 2) + '\n', 'utf8');
await sendAlerts(transitions);

console.log(`XiteStatus check complete: ${overallStatus.toUpperCase()} (${payload.summary.operationalCount}/${payload.summary.totalServices} operational, avg ${avgLatency}ms)`);
for (const s of servicesOutput) {
  console.log(`  - ${s.name}: ${s.current.status.toUpperCase()} | HTTP ${s.current.httpCode} | ${s.current.latencyMs}ms`);
}
