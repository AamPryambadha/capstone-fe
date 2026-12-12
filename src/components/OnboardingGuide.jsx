import { useState } from 'react';
import {
  ShoppingCart,
  Sparkles,
  Package,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  X,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';

const STEPS = [
  {
    badge: 'Langkah 1 dari 4 · Kasir Manual',
    title: 'Catat Penjualan Cepat & Otomatis Potong Stok',
    description:
      'Pilih barang dari katalog atau cari berdasarkan nama/SKU, atur jumlah di keranjang, lalu pilih pembayaran Tunai, QRIS, atau Transfer. Kembalian dihitung otomatis dan stok langsung terpotong aman di database.',
    tip: 'Jika jumlah di keranjang melebihi sisa stok, sistem otomatis menahan transaksi agar tidak terjadi selisih barang.',
    icon: ShoppingCart,
    page: 'kasir',
  },
  {
    badge: 'Langkah 2 dari 4 · Asisten AI',
    title: 'Malas Cari Barang? Ketik Saja di Catat Cepat AI',
    description:
      'Cukup ketik kalimat kasir seperti "jual 2 Philip LED 3W bayar QRIS" lalu tekan Proses AI. Periksa hasil pratinjau, lalu klik Terapkan ke Keranjang.',
    tip: 'Sertakan kata aksi (jual/beli), jumlah, nama barang, dan metode bayar. Jika koneksi AI sedang terganggu, kasir manual tetap berjalan normal.',
    icon: Sparkles,
    page: 'kasir',
  },
  {
    badge: 'Langkah 3 dari 4 · Inventaris & Restok',
    title: 'Pantau Stok Menipis Sebelum Barang Habis',
    description:
      'Kelola seluruh daftar barang dan tambah SKU baru di menu Inventaris. Angka merah pada menu Prioritas Restok menunjukkan barang yang stoknya sudah menyentuh batas minimum toko.',
    tip: 'Di halaman Prioritas Restok, cukup klik satu tombol "Restok" untuk menambah stok sesuai rekomendasi jumlah pesan.',
    icon: Package,
    page: 'restok',
  },
  {
    badge: 'Langkah 4 dari 4 · Analitik Bisnis',
    title: 'Lihat Tren Penjualan di Dashboard Analitik',
    description:
      'Buka menu Analitik untuk memantau grafik penjualan, barang paling laris, dan performa stok dari tim Data Science.',
    tip: 'Tekan tombol "Layar Penuh" agar grafik tampil lega di layar komputer maupun ponsel saat presentasi atau evaluasi harian.',
    icon: BarChart3,
    page: 'analitik',
  },
];

export default function OnboardingGuide({ isOpen, onClose, onNavigate }) {
  const [stepIndex, setStepIndex] = useState(0);

  if (!isOpen) return null;

  const current = STEPS[stepIndex];
  const Icon = current.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === STEPS.length - 1;

  const handleFinish = () => {
    setStepIndex(0);
    onClose();
  };

  const handleTryPage = () => {
    if (onNavigate && current.page) {
      onNavigate(current.page);
    }
    handleFinish();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#142C4C]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#D9E4F2] w-full max-w-lg overflow-hidden shadow-2xl">
        {/* Header Navy */}
        <div className="bg-[#142C4C] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-white/10 text-[#F4CE65] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold">Panduan Kasir Bina Harja</h3>
              <p className="text-[11px] text-white/75">
                Ringkasan cepat cara memakai aplikasi
              </p>
            </div>
          </div>
          <button
            onClick={handleFinish}
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Tutup panduan"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Konten Langkah */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EDF4FD] text-[#245BA8] flex items-center justify-center shrink-0">
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-[#245BA8] bg-[#EDF4FD] px-2.5 py-0.5 rounded-full">
                {current.badge}
              </span>
              <h4 className="text-base font-semibold text-[#142C4C] mt-1 leading-snug">
                {current.title}
              </h4>
            </div>
          </div>

          <p className="text-sm text-[#475569] leading-relaxed">
            {current.description}
          </p>

          <div className="rounded-xl bg-[#FEF6E4] border border-[#F4D99E] p-3.5">
            <p className="text-xs text-[#8C5B13] leading-relaxed">
              <strong className="font-semibold">Tips Toko:</strong> {current.tip}
            </p>
          </div>

          {/* Indikator Step Dots */}
          <div className="flex items-center justify-center gap-2 pt-1">
            {STEPS.map((s, idx) => (
              <button
                key={s.badge}
                onClick={() => setStepIndex(idx)}
                aria-label={`Langkah ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === stepIndex
                    ? 'w-7 bg-[#245BA8]'
                    : 'w-2 bg-[#D9E4F2] hover:bg-[#94A3B8]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Footer Navigasi */}
        <div className="px-5 py-4 bg-[#F3F6FC] border-t border-[#D9E4F2] flex items-center justify-between gap-2">
          {isFirst ? (
            <button
              onClick={handleFinish}
              className="px-3 py-2 text-xs font-semibold text-[#64748B] hover:text-[#142C4C] cursor-pointer"
            >
              Lewati
            </button>
          ) : (
            <button
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              className="px-3.5 py-2 rounded-xl bg-white border border-[#D9E4F2] text-xs font-semibold text-[#142C4C] hover:bg-[#EDF4FD] flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Sebelumnya
            </button>
          )}

          <div className="flex items-center gap-2">
            {!isLast && (
              <button
                onClick={handleTryPage}
                className="hidden sm:inline-flex px-3 py-2 rounded-xl text-xs font-semibold text-[#245BA8] hover:bg-[#EDF4FD] cursor-pointer"
              >
                Buka Halaman Ini
              </button>
            )}

            {isLast ? (
              <button
                onClick={handleFinish}
                className="px-4 py-2 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-[#F4CE65]" />
                Mulai Gunakan
              </button>
            ) : (
              <button
                onClick={() => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1))}
                className="px-4 py-2 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                Selanjutnya
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}