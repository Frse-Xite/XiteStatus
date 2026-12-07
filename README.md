<div align="center">

# XiteStatus

**Dark Neon Uptime & Ecosystem Telemetry Monitor for FRSEXITE, Luminous Foto, XiteLabs, SaveX & SaSave**

![HTML5](https://img.shields.io/badge/HTML5-060608?style=for-the-badge&logo=html5&logoColor=E34F26)
![CSS3](https://img.shields.io/badge/CSS3-060608?style=for-the-badge&logo=css&logoColor=1572B6)
![JavaScript](https://img.shields.io/badge/ES_JavaScript-060608?style=for-the-badge&logo=javascript&logoColor=F7DF1E)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-060608?style=for-the-badge&logo=nodedotjs&logoColor=339933)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-Auto_Probe-d8ff2e?style=for-the-badge&logo=githubactions&logoColor=d8ff2e&labelColor=060608)

*Zero-cost, self-hosted uptime dashboard powered by GitHub Actions & GitHub Pages*

</div>

---

## Overview

**XiteStatus** adalah dashboard monitoring uptime dan latensi bergaya **Dark Neon** yang memantau seluruh layanan dalam ekosistem **FRSEXITE & Nakuma Digital Studio** secara otomatis setiap 10 menit menggunakan **GitHub Actions**, tanpa membutuhkan server VPS tambahan.

### Monitored Endpoints (`config/services.json`)

| Service | Endpoint | Category |
| :--- | :--- | :--- |
| FRSEXITE Portfolio | `https://frsexite.web.id` | Core Web |
| Luminous Foto Studio | `https://luminousfoto.web.id` | Studio Platform |
| XiteLabs SaaS | `https://xitelabs.web.id` | SaaS Platform |
| SaveX Backend & Admin | `https://savex.xitelabs.web.id` | FinTech Backend |
| SaSave API Server | `https://sasave.luminousfoto.web.id` | FinTech Backend |
| GitHub Profile | `https://github.com/Frse-Xite` | Developer Hub |

---

## Key Features

- **Automated 10-Minute Probes** — GitHub Actions menjalankan `scripts/check-uptime.mjs` setiap 10 menit, mengukur HTTP status code dan response latency (ms), lalu menyimpan riwayat 90 probe terakhir di `data/status.json`.
- **Dark Neon Telemetry UI** — Global status radar ring, 4 KPI cards, 45-tick interactive uptime bar dengan hover tooltip, filter kategori, pencarian real-time, dan grafik perbandingan latensi berbasis HTML5 `<canvas>`.
- **Deep Telemetry Modal (`<dialog>`)** — Klik kartu layanan mana pun untuk melihat statistik Min/Avg/Max latency serta tabel log probe terbaru dalam zona waktu WIB (`Asia/Jakarta`).
- **Instant Incident Alerts (Telegram & Discord)** — Mengirim notifikasi otomatis hanya saat terjadi perubahan status (`OPERATIONAL -> OUTAGE` atau sebaliknya) melalui GitHub Secrets.
- **JSON Export & Profile Badge** — Ekspor laporan status ke JSON dan salin badge Markdown langsung untuk profil GitHub.

---

## Local Testing

```bash
# 1. Jalankan probe uptime secara lokal (menghasilkan data/status.json)
npm run check

# 2. Jalankan server statis lokal untuk membuka dashboard
npm run dev
```

---

## Optional Alert Secrets (GitHub Repository Settings)

Tambahkan secret berikut di **Settings -> Secrets and variables -> Actions** jika ingin mengaktifkan notifikasi otomatis:

- `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` — Notifikasi instan ke Telegram.
- `DISCORD_WEBHOOK_URL` — Notifikasi instan ke channel Discord.

---

<div align="center">
  <sub>Built by <a href="https://github.com/Frse-Xite">Frse-Xite</a> // FRSEXITE & Nakuma Digital Studio</sub>
</div>
