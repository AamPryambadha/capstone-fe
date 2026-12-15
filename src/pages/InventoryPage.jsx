import { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  PackagePlus,
  X,
  AlertTriangle,
  Package,
  Info,
} from 'lucide-react';
import { CATEGORIES, formatRupiah, getStockStatus } from '../data/mockData';
import { extractApiError } from '../services/api';

const EMPTY_FORM = {
  sku: '',
  name: '',
  category: 'Lampu',
  unit: 'pcs',
  buy_price: '',
  sell_price: '',
  stock: '',
  min_stock: '5',
};

const PREDICTION_TOOLTIP_TEXT =
  'Berdasarkan prediksi penjualan 7 hari ke depan dan stok aman.';

const PRIORITY_BADGE = {
  KRITIS: 'bg-[#FDF2F2] text-[#B3463A] border border-[#F5C6C2]',
  TINGGI: 'bg-[#FFF3E8] text-[#C2510A] border border-[#F8CCA8]',
  SEDANG: 'bg-[#FEF6E4] text-[#8C5B13] border border-[#F4D99E]',
  AMAN: 'bg-[#EDF9F1] text-[#1E6B45] border border-[#B8E6CA]',
};

export default function InventoryPage({
  products,
  onAddProduct,
  onRestockProduct,
  onNotify,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const [restockTarget, setRestockTarget] = useState(null);
  const [restockQty, setRestockQty] = useState('10');
  const [restockNotes, setRestockNotes] = useState('');

  const [showHeaderTooltip, setShowHeaderTooltip] = useState(false);
  const [openMobileTooltipId, setOpenMobileTooltipId] = useState(null);

  const [submitting, setSubmitting] = useState(false);

  const summary = useMemo(() => {
    const empty = products.filter((p) => p.stock <= 0).length;
    const low = products.filter((p) => p.stock > 0 && p.stock <= p.min_stock).length;
    return {
      total: products.length,
      safe: products.length - empty - low,
      low,
      empty,
    };
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchCat = category === 'Semua' || p.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      const matchLow = !onlyLowStock || p.stock <= p.min_stock;
      return matchCat && matchSearch && matchLow;
    });
  }, [products, category, search, onlyLowStock]);

  const openRestockModal = (product) => {
    const dsQty = Number(product.recommended_restock_qty_7d || 0);
    setRestockTarget(product);
    setRestockQty(String(dsQty > 0 ? dsQty : 10));
    setRestockNotes('');
  };

  const handleSubmitProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await onAddProduct({
        sku: form.sku.trim().toUpperCase(),
        name: form.name.trim(),
        category: form.category,
        unit: form.unit.trim() || 'pcs',
        buy_price: Number(form.buy_price),
        sell_price: Number(form.sell_price),
        stock: Number(form.stock),
        min_stock: Number(form.min_stock || 5),
      });
      setForm(EMPTY_FORM);
      setShowAddModal(false);
    } catch (err) {
      setFormError(extractApiError(err, 'Gagal menambahkan produk.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitRestock = async (e) => {
    e.preventDefault();
    const qty = Number(restockQty);
    if (!restockTarget || qty < 1) return;
    setSubmitting(true);
    try {
      await onRestockProduct(restockTarget.id, qty, restockNotes.trim());
      setRestockTarget(null);
      setRestockQty('10');
      setRestockNotes('');
    } catch (err) {
      const msg = extractApiError(err, 'Gagal memperbarui stok.').message;
      if (onNotify) {
        onNotify('error', 'Restok Gagal', msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const renderRecommendationValue = (p) => {
    const hasPrediction =
      p.recommended_restock_qty_7d !== null &&
      p.recommended_restock_qty_7d !== undefined;

    if (!hasPrediction) {
      return <span className="text-xs text-[#94A3B8]">—</span>;
    }

    const qty = Number(p.recommended_restock_qty_7d);
    const predicted7d =
      p.predicted_units_7d !== null && p.predicted_units_7d !== undefined
        ? Number(p.predicted_units_7d)
        : null;
    const priorityKey = String(p.restock_priority || '').toUpperCase();
    const badgeClass =
      PRIORITY_BADGE[priorityKey] ||
      'bg-[#EDF4FD] text-[#245BA8] border border-[#D9E4F2]';

    return (
      <div className="inline-flex flex-col items-center gap-0.5 tabular-nums">
        <div className="inline-flex items-center gap-1.5">
          <span className="text-xs font-semibold text-[#142C4C]">
            {qty > 0 ? `+${qty} ${p.unit}` : `0 ${p.unit}`}
          </span>
          {priorityKey && (
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${badgeClass}`}
            >
              {priorityKey}
            </span>
          )}
        </div>
        {predicted7d !== null && (
          <span className="text-[10px] text-[#64748B]">
            Est. laku 7h: {predicted7d}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#142C4C]">
            Inventaris Produk
          </h2>
          <p className="text-sm text-[#64748B]">
            Kelola katalog barang listrik, pantau ambang stok, dan lihat rekomendasi restok berbasis prediksi 7 hari.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2.5 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk
        </button>
      </div>

      {/* Ringkasan KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-[#D9E4F2] p-4">
          <p className="text-xs font-semibold text-[#64748B]">Total SKU</p>
          <p className="text-2xl font-semibold text-[#142C4C] mt-1 tabular-nums">
            {summary.total}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#D9E4F2] p-4">
          <p className="text-xs font-semibold text-[#64748B]">Stok Aman</p>
          <p className="text-2xl font-semibold text-[#1E6B45] mt-1 tabular-nums">
            {summary.safe}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#D9E4F2] p-4">
          <p className="text-xs font-semibold text-[#8C5B13]">Stok Menipis</p>
          <p className="text-2xl font-semibold text-[#8C5B13] mt-1 tabular-nums">
            {summary.low}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#D9E4F2] p-4">
          <p className="text-xs font-semibold text-[#B3463A]">Stok Habis</p>
          <p className="text-2xl font-semibold text-[#B3463A] mt-1 tabular-nums">
            {summary.empty}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#D9E4F2] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk atau SKU..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white"
            />
          </div>
          <button
            onClick={() => setOnlyLowStock((v) => !v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              onlyLowStock
                ? 'bg-[#FEF6E4] text-[#8C5B13] border-[#F4D99E]'
                : 'bg-[#F3F6FC] text-[#142C4C] border-[#D9E4F2] hover:bg-[#EDF4FD]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Stok Menipis / Habis
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#245BA8] text-white border-[#245BA8]'
                  : 'bg-[#F3F6FC] text-[#142C4C] border-[#D9E4F2] hover:bg-[#EDF4FD]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-[#D9E4F2]">
        <div className="overflow-x-auto rounded-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F3F6FC] border-b border-[#D9E4F2] text-xs font-semibold text-[#64748B]">
                <th className="py-3.5 px-4">SKU</th>
                <th className="py-3.5 px-4">Nama Produk</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4 text-right">Harga Beli</th>
                <th className="py-3.5 px-4 text-right">Harga Jual</th>
                <th className="py-3.5 px-4 text-center">Stok</th>
                <th className="py-3.5 px-4 text-center">
                  <span className="relative inline-flex items-center justify-center gap-1 group">
                    <span>Rekomendasi Restok (7 Hari)</span>
                    <button
                      type="button"
                      onClick={() => setShowHeaderTooltip((v) => !v)}
                      onBlur={() => setShowHeaderTooltip(false)}
                      title={PREDICTION_TOOLTIP_TEXT}
                      aria-label={PREDICTION_TOOLTIP_TEXT}
                      className="inline-flex items-center justify-center p-0.5 rounded-full text-[#245BA8] hover:bg-[#EDF4FD] focus:outline-none cursor-pointer"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                    <span
                      role="tooltip"
                      className={`pointer-events-none absolute top-full right-0 mt-2 z-30 w-60 rounded-xl bg-[#142C4C] text-white text-[11px] font-medium text-left leading-relaxed px-3 py-2 shadow-lg transition-all duration-150 ${
                        showHeaderTooltip
                          ? 'opacity-100 visible translate-y-0'
                          : 'opacity-0 invisible -translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:translate-y-0'
                      }`}
                    >
                      {PREDICTION_TOOLTIP_TEXT}
                      <span className="absolute bottom-full right-3 -mb-1 w-2 h-2 rotate-45 bg-[#142C4C]" />
                    </span>
                  </span>
                </th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F6FC] text-sm">
              {filtered.map((p) => {
                const status = getStockStatus(p.stock, p.min_stock);
                return (
                  <tr key={p.id} className="hover:bg-[#EDF4FD]/50 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-xs text-[#64748B]">
                      {p.sku}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#142C4C]">
                      {p.name}
                    </td>
                    <td className="py-3.5 px-4 text-[#64748B] text-xs">{p.category}</td>
                    <td className="py-3.5 px-4 text-right text-[#64748B] tabular-nums">
                      {formatRupiah(p.buy_price)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-[#142C4C] tabular-nums">
                      {formatRupiah(p.sell_price)}
                    </td>
                    <td className="py-3.5 px-4 text-center font-semibold tabular-nums">
                      {p.stock}{' '}
                      <span className="text-xs font-normal text-[#64748B]">{p.unit}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {renderRecommendationValue(p)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openRestockModal(p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EDF4FD] hover:bg-[#245BA8] text-[#245BA8] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <PackagePlus className="w-3.5 h-3.5" />
                        Restok
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filtered.map((p) => {
          const status = getStockStatus(p.stock, p.min_stock);
          const hasPrediction =
            p.recommended_restock_qty_7d !== null &&
            p.recommended_restock_qty_7d !== undefined;
          const recQty = hasPrediction ? Number(p.recommended_restock_qty_7d) : null;
          const priorityKey = String(p.restock_priority || '').toUpperCase();
          const badgeClass =
            PRIORITY_BADGE[priorityKey] ||
            'bg-[#EDF4FD] text-[#245BA8] border border-[#D9E4F2]';
          const isTooltipOpen = openMobileTooltipId === p.id;

          return (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-[#D9E4F2] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold text-[#64748B]">
                    {p.sku} · {p.category}
                  </span>
                  <h4 className="text-sm font-semibold text-[#142C4C] mt-0.5">
                    {p.name}
                  </h4>
                </div>
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${status.className}`}
                >
                  {status.label}
                </span>
              </div>

              <div className="rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="relative inline-flex items-center gap-1 text-[#64748B]">
                  <span>Rekomendasi 7 Hari</span>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMobileTooltipId((prev) => (prev === p.id ? null : p.id))
                    }
                    onBlur={() => setOpenMobileTooltipId(null)}
                    aria-label={PREDICTION_TOOLTIP_TEXT}
                    className="p-0.5 rounded-full text-[#245BA8]"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>
                  {isTooltipOpen && (
                    <span
                      role="tooltip"
                      className="absolute bottom-full left-0 mb-2 z-20 w-56 rounded-xl bg-[#142C4C] text-white text-[11px] font-medium leading-relaxed px-3 py-2 shadow-lg"
                    >
                      {PREDICTION_TOOLTIP_TEXT}
                    </span>
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-[#142C4C]">
                  {!hasPrediction ? (
                    <span className="text-[#94A3B8]">—</span>
                  ) : (
                    <>
                      <span>{recQty > 0 ? `+${recQty} ${p.unit}` : `0 ${p.unit}`}</span>
                      {priorityKey && (
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${badgeClass}`}
                        >
                          {priorityKey}
                        </span>
                      )}
                    </>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F3F6FC] text-xs">
                <div>
                  <p className="text-[#64748B]">Harga Jual</p>
                  <p className="font-semibold text-[#142C4C] tabular-nums">
                    {formatRupiah(p.sell_price)}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Stok</p>
                  <p className="font-semibold text-[#142C4C] tabular-nums">
                    {p.stock} {p.unit}
                  </p>
                </div>
                <div className="flex items-end justify-end">
                  <button
                    onClick={() => openRestockModal(p)}
                    className="px-3 py-1.5 rounded-lg bg-[#245BA8] text-white font-semibold flex items-center gap-1"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    Restok
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-[#D9E4F2] p-10 text-center">
          <Package className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#64748B]">
            Tidak ada produk yang cocok dengan filter.
          </p>
        </div>
      )}

      {/* Modal Tambah Produk (05 · Tambah produk) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#142C4C]/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E4F2] w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F3F6FC] pb-3">
              <h3 className="text-base font-semibold text-[#142C4C]">
                Tambah Produk Baru
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-[#64748B] hover:text-[#142C4C] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-[#FDF2F2] border border-[#F5C6C2] text-xs font-semibold text-[#B3463A]">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitProduct} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">
                    SKU Produk *
                  </label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="Contoh: P0021"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">
                    Kategori *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white"
                  >
                    {CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">
                  Nama Produk *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Lampu Philip LED 12W Putih"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">
                    Harga Beli (Rp) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.buy_price}
                    onChange={(e) => setForm({ ...form, buy_price: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">
                    Harga Jual (Rp) *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.sell_price}
                    onChange={(e) => setForm({ ...form, sell_price: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">
                    Stok Awal *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">
                    Stok Min.
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.min_stock}
                    onChange={(e) => setForm({ ...form, min_stock: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">
                    Satuan
                  </label>
                  <input
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="pcs"
                    className="w-full px-3 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#F3F6FC]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] text-sm font-semibold text-[#142C4C] hover:bg-[#EDF4FD] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Restok Cepat */}
      {restockTarget && (
        <div className="fixed inset-0 z-50 bg-[#142C4C]/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D9E4F2] w-full max-w-md p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F3F6FC] pb-3">
              <div>
                <h3 className="text-base font-semibold text-[#142C4C]">
                  Restok Produk
                </h3>
                <p className="text-xs text-[#64748B]">
                  {restockTarget.name} ({restockTarget.sku}) · Stok saat ini: {restockTarget.stock}
                </p>
              </div>
              <button
                onClick={() => setRestockTarget(null)}
                className="p-1 text-[#64748B] hover:text-[#142C4C] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {Number(restockTarget.recommended_restock_qty_7d || 0) > 0 && (
              <div className="rounded-xl bg-[#EDF4FD] border border-[#D9E4F2] p-3 text-xs text-[#142C4C] tabular-nums">
                Rekomendasi prediksi 7 hari:{' '}
                <strong>
                  +{restockTarget.recommended_restock_qty_7d} {restockTarget.unit}
                </strong>
                {restockTarget.predicted_units_7d !== null &&
                  restockTarget.predicted_units_7d !== undefined && (
                    <span className="text-[#64748B]">
                      {' '}
                      (est. penjualan {restockTarget.predicted_units_7d}{' '}
                      {restockTarget.unit})
                    </span>
                  )}
              </div>
            )}

            <form onSubmit={handleSubmitRestock} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">
                  Jumlah Penambahan ({restockTarget.unit}) *
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={restockNotes}
                  onChange={(e) => setRestockNotes(e.target.value)}
                  placeholder="Contoh: Restok supplier mingguan"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRestockTarget(null)}
                  className="px-4 py-2 rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] text-xs font-semibold text-[#142C4C] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                >
                  Tambah Stok
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}