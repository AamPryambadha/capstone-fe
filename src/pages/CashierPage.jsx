import { useMemo, useState } from 'react';
import {
  Search,
  Sparkles,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  WifiOff,
  Loader2,
  Receipt,
  ShoppingCart,
} from 'lucide-react';
import { CATEGORIES, formatRupiah, getStockStatus } from '../data/mockData';
import { aiApi, extractApiError } from '../services/api';

export default function CashierPage({ products, onCompleteTransaction }) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [notes, setNotes] = useState('');
  const [inputSource, setInputSource] = useState('manual');

  // State interaksi AI (idle | loading | preview | warning | offline)
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiState, setAiState] = useState('idle');
  const [aiPreview, setAiPreview] = useState(null);
  const [aiMessage, setAiMessage] = useState('');

  // State checkout & struk
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [savedReceipt, setSavedReceipt] = useState(null);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCategory =
        selectedCategory === 'Semua' || p.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [products, search, selectedCategory]);

  const addToCart = (product) => {
    setSavedReceipt(null);
    setCheckoutError('');
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product_id: product.id, quantity: 1 }];
    });
  };

  const updateCartQty = (productId, delta) => {
    setCheckoutError('');
    setCart((prev) => {
      const next = prev
        .map((i) =>
          i.product_id === productId
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0);
      if (next.length === 0) setInputSource('manual');
      return next;
    });
  };

  const removeCartItem = (productId) => {
    setCheckoutError('');
    setCart((prev) => {
      const next = prev.filter((i) => i.product_id !== productId);
      if (next.length === 0) setInputSource('manual');
      return next;
    });
  };

  const enrichedCart = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.product_id);
        if (!product) return null;
        const stockInsufficient = item.quantity > product.stock;
        return {
          ...item,
          product,
          subtotal: product.sell_price * item.quantity,
          stockInsufficient,
        };
      })
      .filter(Boolean);
  }, [cart, products]);

  const totalAmount = enrichedCart.reduce((sum, i) => sum + i.subtotal, 0);
  const hasStockError = enrichedCart.some((i) => i.stockInsufficient);
  const numericAmountPaid =
    paymentMethod === 'cash' ? Number(amountPaid || 0) : totalAmount;
  const isPaymentShort =
    paymentMethod === 'cash' &&
    enrichedCart.length > 0 &&
    numericAmountPaid < totalAmount;
  const changeAmount = Math.max(0, numericAmountPaid - totalAmount);

  // Memanggil POST /api/v1/ai/parse-transaction
  const handleAiParse = async (e) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setSavedReceipt(null);
    setCheckoutError('');
    setAiState('loading');
    setAiPreview(null);
    setAiMessage('');

    try {
      const res = await aiApi.parseTransaction(aiPrompt.trim());
      const parsedData = res?.data;
      const items = parsedData?.items || [];

      if (res?.fallback_to_manual || items.length === 0) {
        setAiMessage(
          res?.message ||
            'AI tidak menemukan item transaksi yang cocok. Silakan lanjutkan secara manual.'
        );
        setAiState('warning');
        return;
      }

      setAiPreview({
        message: res.message,
        payment_method: parsedData.payment_method || 'cash',
        total_amount: parsedData.total_amount || 0,
        items: items.map((item) => {
          const dbProduct = products.find((p) => p.id === item.product_id);
          return {
            product_id: item.product_id,
            sku: item.sku,
            name: item.canonical_product_name || item.raw_item_text,
            quantity: item.quantity,
            unit_price: item.unit_price,
            subtotal: item.subtotal,
            available_stock: dbProduct ? dbProduct.stock : item.available_stock ?? 0,
            is_registered: item.is_registered_in_db !== false && Boolean(dbProduct),
            stock_sufficient: item.stock_sufficient !== false,
            warning_message: item.warning_message,
          };
        }),
      });
      setAiState('preview');
    } catch (err) {
      const parsed = extractApiError(err, 'Layanan AI sedang tidak tersedia.');
      if (
        parsed.status === 503 ||
        parsed.errorCode === 'AI_SERVICE_UNAVAILABLE' ||
        parsed.status === 0
      ) {
        setAiMessage(parsed.message);
        setAiState('offline');
      } else {
        setAiMessage(parsed.message);
        setAiState('warning');
      }
    }
  };

  const applyAiPreviewToCart = () => {
    if (!aiPreview) return;
    const validItems = aiPreview.items.filter((i) => i.is_registered);
    if (validItems.length === 0) {
      setAiMessage('Produk hasil ekstraksi belum terdaftar di database lokal.');
      setAiState('warning');
      return;
    }

    setCart(
      validItems.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
      }))
    );
    const validMethods = ['cash', 'qris', 'transfer'];
    const method = validMethods.includes(aiPreview.payment_method)
      ? aiPreview.payment_method
      : 'cash';
    setPaymentMethod(method);
    setInputSource('ai_text');

    if (method === 'cash') {
      setAmountPaid(String(aiPreview.total_amount));
    }

    setAiState('idle');
    setAiPreview(null);
    setAiPrompt('');
  };

  const handleCheckout = async () => {
    if (enrichedCart.length === 0 || hasStockError || isPaymentShort || isSubmitting) return;

    setIsSubmitting(true);
    setCheckoutError('');
    try {
      const receipt = await onCompleteTransaction({
        items: enrichedCart.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
        })),
        payment_method: paymentMethod,
        input_source: inputSource,
        amount_paid: numericAmountPaid,
        notes: notes.trim() || null,
      });

      setSavedReceipt(receipt);
      setCart([]);
      setAmountPaid('');
      setNotes('');
      setInputSource('manual');
    } catch (err) {
      const parsed = extractApiError(err, 'Transaksi gagal disimpan.');
      setCheckoutError(parsed.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-semibold text-[#142C4C]">
          Kasir Penjualan
        </h2>
        <p className="text-sm text-[#64748B]">
          Catat transaksi manual atau gunakan asisten teks AI untuk ekstraksi cepat.
        </p>
      </div>

      {/* Kotak Catat Cepat AI */}
      <section className="bg-white rounded-2xl border border-[#D9E4F2] p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#EDF4FD] text-[#245BA8] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <h3 className="text-sm font-semibold text-[#142C4C]">
              Catat Cepat dengan AI
            </h3>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F3F6FC] text-[#245BA8] border border-[#D9E4F2]">
            Terhubung ke AI Service
          </span>
        </div>

        <form onSubmit={handleAiParse} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder='Contoh: "jual 2 Philip LED 3W bayar QRIS" atau "beli 1 Broco Plafon tunai"'
            className="flex-1 px-3.5 py-2.5 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white transition-colors"
          />
          <button
            type="submit"
            disabled={aiState === 'loading' || !aiPrompt.trim()}
            className="px-5 py-2.5 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] disabled:opacity-50 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {aiState === 'loading' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#F4CE65]" />
                Proses AI
              </>
            )}
          </button>
        </form>

        {/* Contoh cepat ramah UMKM */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] text-[#64748B] font-medium mr-1">
            Coba contoh:
          </span>
          {[
            'jual 2 Philip LED 3W bayar QRIS',
            'beli 3 saklar tanam bright-g bayar qris',
            'beli 5 Broco Plafon tunai',
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setAiPrompt(sample)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-[#F3F6FC] hover:bg-[#EDF4FD] text-[#245BA8] border border-[#D9E4F2] transition-colors cursor-pointer"
            >
              “{sample}”
            </button>
          ))}
        </div>

        {/* State: AI Memproses */}
        {aiState === 'loading' && (
          <div className="rounded-xl bg-[#EDF4FD] border border-[#D9E4F2] p-3.5 flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-[#245BA8] animate-spin shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#142C4C]">
                AI sedang memproses teks transaksi...
              </p>
              <p className="text-xs text-[#64748B]">
                Mencocokkan nama produk dengan katalog dan memverifikasi stok PostgreSQL.
              </p>
            </div>
          </div>
        )}

        {/* State: Peringatan AI (out_of_scope / tidak lengkap) */}
        {aiState === 'warning' && (
          <div className="rounded-xl bg-[#FEF6E4] border border-[#F4D99E] p-3.5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-[#8C5B13] shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-[#8C5B13]">{aiMessage}</p>
            </div>
            <button
              onClick={() => setAiState('idle')}
              className="text-xs font-semibold text-[#8C5B13] hover:underline shrink-0 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {/* State: AI Tidak Tersedia (503 Fallback) */}
        {aiState === 'offline' && (
          <div className="rounded-xl bg-[#FEF6E4] border border-[#F4D99E] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <WifiOff className="w-5 h-5 text-[#8C5B13] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-[#8C5B13]">
                  Layanan AI sedang tidak tersedia
                </p>
                <p className="text-xs text-[#8C5B13]/90 mt-0.5">
                  {aiMessage ||
                    'Transaksi tetap bisa dilanjutkan menggunakan katalog kasir manual di bawah.'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setAiState('idle')}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#F4D99E] text-xs font-semibold text-[#8C5B13] hover:bg-[#FEF6E4] self-start sm:self-auto cursor-pointer"
            >
              Lanjut Manual
            </button>
          </div>
        )}

        {/* State: Pratinjau Transaksi AI */}
        {aiState === 'preview' && aiPreview && (
          <div className="rounded-xl bg-[#EDF4FD] border border-[#245BA8]/30 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#245BA8] text-white text-[11px] font-semibold">
                  Pratinjau AI
                </span>
                <span className="text-xs text-[#64748B]">
                  Metode:{' '}
                  <strong className="uppercase text-[#142C4C]">
                    {aiPreview.payment_method}
                  </strong>
                </span>
              </div>
              <span className="text-sm font-semibold text-[#142C4C] tabular-nums">
                Total: {formatRupiah(aiPreview.total_amount)}
              </span>
            </div>

            <div className="space-y-2">
              {aiPreview.items.map((item, idx) => (
                <div
                  key={`${item.product_id || item.sku || idx}`}
                  className={`rounded-xl bg-white p-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    item.stock_sufficient && item.is_registered
                      ? 'border-[#D9E4F2]'
                      : 'border-[#B3463A]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#142C4C]">
                      {item.name}{' '}
                      {item.sku && (
                        <span className="text-xs font-normal text-[#64748B]">
                          ({item.sku})
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#64748B] tabular-nums">
                      {item.quantity} × {formatRupiah(item.unit_price)} · Stok tersedia:{' '}
                      {item.available_stock}
                    </p>
                    {(!item.stock_sufficient ||
                      !item.is_registered ||
                      item.warning_message) && (
                      <p className="text-xs font-semibold text-[#B3463A] mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        {item.warning_message ||
                          (!item.is_registered
                            ? 'Produk belum terdaftar di inventaris database.'
                            : `Stok tidak mencukupi (tersedia ${item.available_stock}, diminta ${item.quantity}).`)}
                      </p>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#142C4C] tabular-nums">
                    {formatRupiah(item.subtotal)}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                onClick={() => {
                  setAiState('idle');
                  setAiPreview(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#D9E4F2] text-xs font-semibold text-[#142C4C] hover:bg-[#F3F6FC] cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={applyAiPreviewToCart}
                className="px-4 py-2 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] text-white text-xs font-semibold cursor-pointer"
              >
                Terapkan ke Keranjang
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Banner Transaksi Tersimpan */}
      {savedReceipt && (
        <section className="bg-[#EDF9F1] border border-[#B8E6CA] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#1E6B45] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-[#1E6B45]">
                  Transaksi Berhasil Disimpan
                </h3>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-white text-[#142C4C] border border-[#B8E6CA] tabular-nums">
                  {savedReceipt.invoice_number}
                </span>
              </div>
              <p className="text-xs text-[#1E6B45]/90 tabular-nums">
                Total {formatRupiah(savedReceipt.total_amount)} (
                {String(savedReceipt.payment_method).toUpperCase()})
                {savedReceipt.payment_method === 'cash' &&
                  ` · Dibayar ${formatRupiah(savedReceipt.amount_paid)} · Kembalian ${formatRupiah(
                    savedReceipt.change_amount
                  )}`}
              </p>
              <p className="text-xs text-[#1E6B45]/80">
                Stok database dan log inventaris telah otomatis diperbarui.
              </p>
            </div>
          </div>
          <button
            onClick={() => setSavedReceipt(null)}
            className="px-4 py-2 rounded-xl bg-white border border-[#B8E6CA] text-xs font-semibold text-[#1E6B45] hover:bg-[#E1F5E8] self-start sm:self-auto cursor-pointer"
          >
            Tutup Struk
          </button>
        </section>
      )}

      {/* Workspace 2 Kolom */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Katalog Produk Manual */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="bg-white rounded-2xl border border-[#D9E4F2] p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama barang atau SKU (misal: Philip, P0001)..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white transition-colors"
              />
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#245BA8] text-white border-[#245BA8]'
                        : 'bg-[#F3F6FC] text-[#142C4C] border-[#D9E4F2] hover:bg-[#EDF4FD]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredProducts.map((product) => {
              const status = getStockStatus(product.stock, product.min_stock);
              const inCart = cart.find((i) => i.product_id === product.id);
              const isEmpty = product.stock <= 0;

              return (
                <div
                  key={product.id}
                  className={`bg-white rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    inCart
                      ? 'border-[#245BA8] ring-1 ring-[#245BA8]/15'
                      : 'border-[#D9E4F2] hover:bg-[#EDF4FD]/40'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#64748B] bg-[#F3F6FC] px-2 py-0.5 rounded-md border border-[#D9E4F2]">
                        {product.sku}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${status.className}`}
                      >
                        {isEmpty
                          ? 'Habis'
                          : `Stok ${product.stock} ${product.unit}`}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-[#142C4C] leading-snug">
                      {product.name}
                    </h4>
                    <p className="text-xs text-[#64748B]">{product.category}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#F3F6FC]">
                    <p className="text-base font-semibold text-[#142C4C] tabular-nums">
                      {formatRupiah(product.sell_price)}
                    </p>
                    <button
                      onClick={() => addToCart(product)}
                      disabled={isEmpty}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors ${
                        isEmpty
                          ? 'bg-[#F3F6FC] text-[#94A3B8] border border-[#D9E4F2] cursor-not-allowed'
                          : 'bg-[#245BA8] hover:bg-[#1D4B8C] text-white cursor-pointer'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {inCart ? `Tambah (${inCart.quantity})` : 'Tambah'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Panel Keranjang & Pembayaran */}
        <aside className="lg:col-span-5 xl:col-span-4 bg-white rounded-2xl border border-[#D9E4F2] p-4 sm:p-5 space-y-4 lg:sticky lg:top-6">
          <div className="flex items-center justify-between border-b border-[#F3F6FC] pb-3">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#245BA8]" />
              <h3 className="text-base font-semibold text-[#142C4C]">
                Ringkasan Transaksi
              </h3>
            </div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EDF4FD] text-[#245BA8]">
              {enrichedCart.reduce((s, i) => s + i.quantity, 0)} item
            </span>
          </div>

          {hasStockError && (
            <div className="rounded-xl bg-[#FDF2F2] border border-[#F5C6C2] p-3 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#B3463A] shrink-0 mt-0.5" />
              <p className="text-xs font-semibold text-[#B3463A]">
                Sebagian item melebihi stok tersedia. Kurangi jumlah sebelum menyimpan transaksi.
              </p>
            </div>
          )}

          {checkoutError && (
            <div className="rounded-xl bg-[#FDF2F2] border border-[#F5C6C2] p-3 text-xs font-semibold text-[#B3463A]">
              {checkoutError}
            </div>
          )}

          {enrichedCart.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-[#D9E4F2] rounded-xl bg-[#F3F6FC]/60">
              <Receipt className="w-7 h-7 text-[#94A3B8] mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#64748B]">
                Keranjang masih kosong
              </p>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Pilih barang dari katalog atau gunakan Catat Cepat AI.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {enrichedCart.map((item) => (
                <div
                  key={item.product_id}
                  className={`p-3 rounded-xl border space-y-2 ${
                    item.stockInsufficient
                      ? 'bg-[#FDF2F2]/60 border-[#B3463A]'
                      : 'bg-[#F3F6FC] border-[#D9E4F2]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#142C4C] leading-snug">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-[#64748B] tabular-nums">
                        {formatRupiah(item.product.sell_price)} · Stok: {item.product.stock}
                      </p>
                    </div>
                    <button
                      onClick={() => removeCartItem(item.product_id)}
                      className="text-[#94A3B8] hover:text-[#B3463A] p-1 cursor-pointer"
                      aria-label="Hapus item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {item.stockInsufficient && (
                    <p className="text-[11px] font-semibold text-[#B3463A]">
                      Melebihi stok (tersedia {item.product.stock}, diminta {item.quantity})
                    </p>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center bg-white border border-[#D9E4F2] rounded-lg">
                      <button
                        onClick={() => updateCartQty(item.product_id, -1)}
                        className="p-1.5 hover:bg-[#EDF4FD] text-[#142C4C] rounded-l-lg cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateCartQty(item.product_id, 1)}
                        className="p-1.5 hover:bg-[#EDF4FD] text-[#142C4C] rounded-r-lg cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-sm font-semibold text-[#142C4C] tabular-nums">
                      {formatRupiah(item.subtotal)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Metode Pembayaran */}
          <div className="space-y-2 pt-2 border-t border-[#F3F6FC]">
            <label className="text-xs font-semibold text-[#64748B]">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'cash', label: 'Tunai' },
                { id: 'qris', label: 'QRIS' },
                { id: 'transfer', label: 'Transfer' },
              ].map((m) => {
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#245BA8] text-white border-[#245BA8]'
                        : 'bg-[#F3F6FC] text-[#142C4C] border-[#D9E4F2] hover:bg-[#EDF4FD]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {paymentMethod === 'cash' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#64748B]">
                  Nominal Dibayar (Rp)
                </label>
                {totalAmount > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmountPaid(String(totalAmount))}
                    className="text-[11px] font-semibold text-[#245BA8] hover:underline cursor-pointer"
                  >
                    Uang Pas
                  </button>
                )}
              </div>
              <input
                type="number"
                min="0"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                placeholder="Masukkan nominal bayar..."
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white tabular-nums"
              />
              {isPaymentShort && (
                <p className="text-xs font-semibold text-[#B3463A]">
                  Nominal kurang {formatRupiah(totalAmount - numericAmountPaid)}.
                </p>
              )}
            </div>
          )}

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan transaksi (opsional)..."
            className="w-full px-3.5 py-2 text-xs rounded-xl bg-[#F3F6FC] border border-[#D9E4F2] focus:outline-none focus:border-[#245BA8] focus:bg-white"
          />

          <div className="pt-3 border-t border-[#D9E4F2] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#64748B]">Total Bayar</span>
              <span className="text-xl font-semibold text-[#142C4C] tabular-nums">
                {formatRupiah(totalAmount)}
              </span>
            </div>
            {paymentMethod === 'cash' && totalAmount > 0 && !isPaymentShort && (
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Kembalian</span>
                <span className="font-semibold text-[#1E6B45] tabular-nums">
                  {formatRupiah(changeAmount)}
                </span>
              </div>
            )}

            <button
              onClick={handleCheckout}
              disabled={
                enrichedCart.length === 0 ||
                hasStockError ||
                isPaymentShort ||
                isSubmitting
              }
              className="w-full py-3 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] disabled:bg-[#CBD5E1] disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors cursor-pointer mt-2 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                'Simpan Transaksi'
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}