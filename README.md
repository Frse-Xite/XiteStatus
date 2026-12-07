<div align="center">

# XiteStatus

**Dark Neon Uptime & Ecosystem Telemetry Monitor for FRSEXITE & Nakuma Digital Studio**

![HTML5](https://img.shields.io/badge/HTML5-060608?style=for-the-badge&logo=html5&logoColor=E34F26)
![CSS3](https://img.shields.io/badge/CSS3-060608?style=for-the-badge&logo=css&logoColor=1572B6)
![JavaScript](https://img.shields.io/badge/ES_JavaScript-060608?style=for-the-badge&logo=javascript&logoColor=F7DF1E)
![Node.js](https://img.shields.io/badge/Node.js-20%2B-060608?style=for-the-badge&logo=nodedotjs&logoColor=339933)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-Auto_Probe-d8ff2e?style=for-the-badge&logo=githubactions&logoColor=d8ff2e&labelColor=060608)

*Zero-cost, self-hosted uptime dashboard with masked endpoints powered by GitHub Actions & GitHub Pages*

</div>

---

## Overview

**XiteStatus** adalah dashboard monitoring uptime dan latensi bergaya **Dark Neon** yang memantau layanan dalam ekosistem **FRSEXITE & Nakuma Digital Studio** secara otomatis setiap 10 menit menggunakan **GitHub Actions**, tanpa mengekspos alamat domain atau endpoint internal di tampilan publik maupun di file output `data/status.json`.

---

## Key Features

- **Masked Endpoint Telemetry** — URL/domain target tidak ditampilkan pada dashboard publik, modal detail, maupun output `data/status.json` untuk menjaga keamanan infrastruktur.
- **Private Secret Target Support** — Mendukung konfigurasi daftar endpoint privat melalui GitHub Actions Secret (`MONITOR_SERVICES_JSON`) sehingga URL backend internal tidak perlu disimpan di repositori.
- **Automated 10-Minute Probes** — GitHub Actions menjalankan `scripts/check-uptime.mjs` setiap 10 menit, mengukur HTTP status code dan response latency (ms), lalu menyimpan riwayat 90 probe terakhir.
- **Dark Neon Telemetry UI** — Global status radar ring, 4 KPI cards, 45-tick interactive uptime bar dengan hover tooltip, filter kategori, pencarian real-time, grafik latensi `<canvas>`, dan modal inspeksi `<dialog>`.
- **Instant Incident Alerts (Telegram & Discord)** — Mengirim notifikasi otomatis hanya saat terjadi perubahan status melalui GitHub Secrets.

---

## Local Testing

```bash
# 1. Jalankan probe uptime secara lokal (menghasilkan data/status.json tanpa URL)
npm run check

# 2. Jalankan server statis lokal untuk membuka dashboard
npm run dev
```

---

## GitHub Secrets Configuration

Tambahkan secret berikut di **Settings -> Secrets and variables -> Actions**:

- `MONITOR_SERVICES_JSON` *(opsional, disarankan untuk backend privat)* — Array JSON daftar layanan yang dipantau.
- `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` *(opsional)* — Notifikasi instan ke Telegram.
- `DISCORD_WEBHOOK_URL` *(opsional)* — Notifikasi instan ke channel Discord.

---

<div align="center">
  <sub>Built by <a href="https://github.com/Frse-Xite">Frse-Xite</a> // FRSEXITE & Nakuma Digital Studio</sub>
</div>
