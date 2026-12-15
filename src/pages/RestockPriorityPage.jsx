import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
  PackagePlus,
} from 'lucide-react';
import { formatRupiah, getStockStatus } from '../data/mockData';
import { extractApiError } from '../services/api';

const PRIORITY_STYLES = {
  KRITIS: {
    label: 'KRITIS',
    rank: 0,
    className: 'bg-[#FDF2F2] text-[#B3463A] border border-[#F5C6C2]',
  },
  TINGGI: {
    label: 'TINGGI',
    rank: 1,
    className: 'bg-[#FFF3E8] text-[#C2510A] border border-[#F8CCA8]',
  },
  SEDANG: {
    label: 'SEDANG',
    rank: 2,
    className: 'bg-[#FEF6E4] text-[#8C5B13] border border-[#F4D99E]',
  },
  AMAN: {
    label: 'AMAN',
    rank: 3,
    className: 'bg-[#EDF9F1] text-[#1E6B45] border border-[#B8E6CA]',
  },
};

const getPriorityMeta = (priority) => {
  const key = String(priority || '').toUpperCase();
  return PRIORITY_STYLES[key] || null;
};

export default function RestockPriorityPage({ products, onRestockProduct }) {
  const [loadingId, setLoadingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [openTooltipId, setOpenTooltipId] = useState(null);

  const priorityList = [...products]
    .filter((p) => {
      const dsPriority = String(p.restock_priority || '').toUpperCase();
      return (
        p.stock <= p.min_stock ||
        Number(p.recommended_restock_qty_7d || 0) > 0 ||
        ['KRITIS', 'TINGGI', 'SEDANG'].includes(dsPriority)
      );
    })
    .sort((a, b) => {
      const aRank = getPriorityMeta(a.restock_priority)?.rank ?? (a.stock <= 0 ? 0 : 2);
      const bRank = getPriorityMeta(b.restock_priority)?.rank ?? (b.stock <= 0 ? 0 : 2);
      if (aRank !== bRank) return aRank - bRank;

      const aRec = Number(a.recommended_restock_qty_7d || 0);
      const bRec = Number(b.recommended_restock_qty_7d || 0);
      if (aRec !== bRec) return bRec - aRec;

      return a.stock - b.stock;
    });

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
          Daftar barang yang stoknya menipis/habis atau direkomendasikan restok berdasarkan prediksi penjualan 7 hari ke depan.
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
            const dsQty =
              p.recommended_restock_qty_7d !== null &&
              p.recommended_restock_qty_7d !== undefined
                ? Number(p.recommended_restock_qty_7d)
                : null;
            const hasDsRecommendation = dsQty !== null && dsQty > 0;
            const predicted7d =
              p.predicted_units_7d !== null &&
              p.predicted_units_7d !== undefined
                ? Number(p.predicted_units_7d)
                : null;

            const priorityMeta = getPriorityMeta(p.restock_priority);
            const fallbackStatus = getStockStatus(p.stock, p.min_stock);
            const displayBadge = priorityMeta || fallbackStatus;

            const recommendedQty = hasDsRecommendation
              ? dsQty
              : Math.max(p.min_stock * 2 - p.stock, 5);
            const estimatedCost = recommendedQty * p.buy_price;
            const isLoading = loadingId === p.id;
            const isTooltipOpen = openTooltipId === p.id;

            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-[#D9E4F2] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#EDF4FD]/30 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 ${displayBadge.className}`}
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {displayBadge.label}
                    </span>
                    <span className="text-xs font-semibold text-[#64748B]">
                      {p.sku} · {p.category}
                    </span>
                    {predicted7d !== null && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#EDF4FD] text-[#245BA8] border border-[#D9E4F2] tabular-nums">
                        Prediksi laku 7 hari: {predicted7d} {p.unit}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-[#142C4C]">{p.name}</h3>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#64748B] tabular-nums">
                    <span>
                      Sisa stok:{' '}
                      <strong
                        className={
                          p.stock <= 0
                            ? 'text-[#B3463A]'
                            : p.stock <= p.min_stock
                              ? 'text-[#8C5B13]'
                              : 'text-[#142C4C]'
                        }
                      >
                        {p.stock} {p.unit}
                      </strong>{' '}
                      (Batas min: {p.min_stock} {p.unit})
                    </span>

                    <span className="hidden sm:inline text-[#CBD5E1]">·</span>

                    {/* Rekomendasi pesan + Tooltip dinamis (hover desktop & tap mobile) */}
                    <span className="relative inline-flex items-center gap-1 group">
                      <span>
                        Rekomendasi pesan:{' '}
                        <strong className="text-[#142C4C]">
                          +{recommendedQty} {p.unit}
                        </strong>{' '}
                        ({formatRupiah(estimatedCost)})
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenTooltipId((prev) => (prev === p.id ? null : p.id))
                        }
                        onBlur={() => setOpenTooltipId(null)}
                        aria-label="Informasi dasar rekomendasi restok"
                        className="inline-flex items-center justify-center p-0.5 rounded-full text-[#245BA8] hover:bg-[#EDF4FD] focus:outline-none cursor-pointer"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>

                      <span
                        role="tooltip"
                        className={`pointer-events-none absolute bottom-full left-0 sm:left-1/2 sm:-translate-x-1/2 mb-2 z-20 w-60 rounded-xl bg-[#142C4C] text-white text-[11px] font-medium leading-relaxed px-3 py-2 shadow-lg transition-all duration-150 ${
                          isTooltipOpen
                            ? 'opacity-100 visible translate-y-0'
                            : 'opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:translate-y-0'
                        }`}
                      >
                        Berdasarkan prediksi penjualan 7 hari ke depan dan stok aman.
                        <span className="absolute top-full left-6 sm:left-1/2 sm:-translate-x-1/2 -mt-1 w-2 h-2 rotate-45 bg-[#142C4C]" />
                      </span>
                    </span>
                  </div>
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