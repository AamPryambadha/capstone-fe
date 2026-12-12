import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, PackagePlus } from 'lucide-react';
import { formatRupiah, getStockStatus } from '../data/mockData';
import { extractApiError } from '../services/api';

export default function RestockPriorityPage({ products, onRestockProduct }) {
  const [loadingId, setLoadingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const priorityList = [...products]
    .filter((p) => p.stock <= p.min_stock)
    .sort((a, b) => a.stock - b.stock);

  const handleQuickRestock = async (product, qty) => {
    setLoadingId(product.id);
    setErrorMsg('');
    try {
      await onRestockProduct(product.id, qty, 'Restok cepat dari halaman prioritas');
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Gagal melakukan restok.').message);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-semibold text-[#142C4C]">
          Prioritas Restok
        </h2>
        <p className="text-sm text-[#64748B]">
          Daftar barang yang stoknya habis atau berada di bawah batas minimum toko.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#FDF2F2] border border-[#F5C6C2] p-3 text-xs font-semibold text-[#B3463A]">
          {errorMsg}
        </div>
      )}

      {priorityList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#D9E4F2] p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-[#1E6B45] mx-auto" />
          <h3 className="text-base font-semibold text-[#142C4C]">
            Semua Stok Dalam Kondisi Aman
          </h3>
          <p className="text-sm text-[#64748B]">
            Tidak ada produk yang membutuhkan restok mendesak saat ini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {priorityList.map((p) => {
            const status = getStockStatus(p.stock, p.min_stock);
            const recommendedQty = Math.max(p.min_stock * 2 - p.stock, 5);
            const estimatedCost = recommendedQty * p.buy_price;
            const isLoading = loadingId === p.id;

            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-[#D9E4F2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#EDF4FD]/30 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 ${status.className}`}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {status.label}
                    </span>
                    <span className="text-xs font-semibold text-[#64748B]">
                      {p.sku} · {p.category}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#142C4C]">{p.name}</h3>
                  <p className="text-xs text-[#64748B] tabular-nums">
                    Sisa stok:{' '}
                    <strong
                      className={
                        p.stock <= 0 ? 'text-[#B3463A]' : 'text-[#8C5B13]'
                      }
                    >
                      {p.stock} {p.unit}
                    </strong>{' '}
                    (Batas min: {p.min_stock} {p.unit}) · Rekomendasi pesan:{' '}
                    <strong className="text-[#142C4C]">
                      +{recommendedQty} {p.unit}
                    </strong>{' '}
                    ({formatRupiah(estimatedCost)})
                  </p>
                </div>

                <button
                  onClick={() => handleQuickRestock(p, recommendedQty)}
                  disabled={isLoading}
                  className="px-4 py-2.5 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <PackagePlus className="w-4 h-4" />
                  )}
                  Restok +{recommendedQty} {p.unit}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}