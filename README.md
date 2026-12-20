# Bina Harja POS — Frontend Web App (`capstone-fe`)

Antarmuka web kasir (*Point of Sale*) dan manajemen inventaris untuk **Toko Listrik Bina Harja** (Proyek Capstone **A26-CS300**). Aplikasi dibangun terpisah (*decoupled*) dari backend menggunakan **React + Vite**, dirancang responsif untuk perangkat desktop maupun *mobile*, dan terhubung langsung ke REST API produksi menggunakan **Axios**.

- **URL Produksi (Vercel):** `https://bina-harja-kasir.vercel.app/`
- **Backend API:** `https://capstone-be-bina-harja.vercel.app/api/v1`

---

## Fitur Utama

- **Modul Kasir (`Kasir`):** Pencatatan transaksi penjualan harian dengan keranjang interaktif, pilihan metode pembayaran (**Tunai**, **QRIS**, **Transfer**), perhitungan kembalian otomatis, validasi stok, serta notifikasi nomor struk (`invoice_number`).
- **Modul Inventaris (`Inventaris`):** Pengelolaan katalog produk secara *real-time*, pencarian/filter produk, penambahan produk baru, serta pencatatan restok barang masuk.
- **Modul Prioritas Restok (`Prioritas Restok`):** Pemantauan produk berstok tipis/kritis lengkap dengan *badge* penghitung di menu navigasi, label status prioritas (**KRITIS**, **TINGGI**, **SEDANG**, **AMAN**), rekomendasi restok 7 hari dari tim Data Science, *tooltip* panduan, serta tombol restok cepat.
- **Modul Analitik (`Analitik`):** Integrasi tampilan Dasbor Pemantauan Penjualan, Stok, & Restok (Streamlit Cloud) langsung di dalam aplikasi web.
- **Panduan Interaktif & Notifikasi Status:** Dilengkapi *Onboarding Guide* (muncul otomatis saat pertama kali dibuka dan dapat diakses ulang dari navigasi), notifikasi *toast* status transaksi/restok, serta penanganan error koneksi dengan tombol **Coba Lagi**.

---

## Tech Stack

- **Library UI & Bundler:** React, Vite
- **Styling & Ikon:** Tailwind CSS, Lucide React
- **HTTP Client:** Axios
- **Deployment:** Vercel (Static / SPA Hosting — Free Tier)

---

## Struktur Direktori Utama

```text
capstone-fe/
├── src/
│   ├── components/
│   │   ├── Layout.jsx            # Kerangka navigasi responsif & badge restok
│   │   ├── OnboardingGuide.jsx   # Panduan singkat awal (walkthrough UMKM)
│   │   └── Toast.jsx             # Komponen notifikasi status (toast)
│   ├── pages/
│   │   ├── CashierPage.jsx       # Halaman Kasir (POS)
│   │   ├── InventoryPage.jsx     # Halaman Manajemen Inventaris
│   │   ├── RestockPriorityPage.jsx # Halaman Prioritas Restok 7 Hari
│   │   └── AnalyticsPage.jsx     # Halaman Embed Dasbor Analitik Streamlit
│   ├── services/
│   │   └── api.js                # Konfigurasi instance Axios & helper endpoint
│   ├── App.jsx                   # State utama aplikasi & routing halaman
│   └── main.jsx                  # Entry point React
├── vite.config.js
└── package.json
```

---

## Konfigurasi Environment Variables

Buat file `.env` di root proyek (dan tambahkan pada **Vercel → Settings → Environment Variables**, lalu lakukan **Redeploy** karena Vite menyematkan variabel `VITE_*` saat proses *build*):

```env
VITE_API_BASE_URL=https://capstone-be-bina-harja.vercel.app/api/v1
```

*(Sesuaikan nama variabel `VITE_*` di atas dengan yang dibaca pada `src/services/api.js` dan `src/pages/AnalyticsPage.jsx` jika menggunakan variabel tambahan untuk URL Streamlit.)*

---

## Menjalankan Secara Lokal

1. **Clone repositori & instal dependensi:**
   ```bash
   git clone https://github.com/AamPryambadha/capstone-fe.git
   cd capstone-fe
   npm install
   ```
2. **Atur file `.env`** agar mengarah ke backend lokal (`http://localhost:5000/api/v1`) atau backend produksi Vercel.
3. **Jalankan mode pengembangan:**
   ```bash
   npm run dev
   ```
   Aplikasi akan berjalan di `http://localhost:5173`.
4. **Build untuk produksi:**
   ```bash
   npm run build
   npm run preview
   ```

---

## Deployment

Aplikasi di-deploy secara otomatis ke **Vercel** (Framework Preset: **Vite**). Pastikan domain produksi Frontend (`https://bina-harja-kasir.vercel.app`) sudah terdaftar pada variabel `FRONTEND_URL` (CORS whitelist) di proyek `capstone-be`.