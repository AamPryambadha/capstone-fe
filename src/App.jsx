import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, RefreshCw, WifiOff } from 'lucide-react';
import Layout from './components/Layout';
import ToastContainer from './components/Toast';
import OnboardingGuide from './components/OnboardingGuide';
import CashierPage from './pages/CashierPage';
import InventoryPage from './pages/InventoryPage';
import RestockPriorityPage from './pages/RestockPriorityPage';
import AnalyticsPage from './pages/AnalyticsPage';
import { productApi, transactionApi, extractApiError } from './services/api';

const GUIDE_STORAGE_KEY = 'bina_harja_onboarding_done';

export default function App() {
  const [activePage, setActivePage] = useState('kasir');
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadError, setLoadError] = useState('');

  // State Toast Notification
  const [toasts, setToasts] = useState([]);

  // State Walkthrough UMKM (muncul otomatis saat pertama kali dibuka)
  const [showGuide, setShowGuide] = useState(() => {
    try {
      return !localStorage.getItem(GUIDE_STORAGE_KEY);
    } catch {
      return false;
    }
  });

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type, title, message = '', duration = 3500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, title, message }]);
      setTimeout(() => {
        dismissToast(id);
      }, duration);
    },
    [dismissToast]
  );

  const handleCloseGuide = () => {
    setShowGuide(false);
    try {
      localStorage.setItem(GUIDE_STORAGE_KEY, 'true');
    } catch {
      // Abaikan jika browser memblokir localStorage
    }
  };

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    setLoadError('');
    try {
      const data = await productApi.getAll();
      setProducts(data.products || []);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal memuat daftar produk.');
      setLoadError(parsed.message);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const restockCount = useMemo(
    () =>
      products.filter((p) => {
        const dsPriority = String(p.restock_priority || '').toUpperCase();
        return (
          p.stock <= p.min_stock ||
          Number(p.recommended_restock_qty_7d || 0) > 0 ||
          ['KRITIS', 'TINGGI', 'SEDANG'].includes(dsPriority)
        );
      }).length,
    [products]
  );

  const handleCompleteTransaction = async (payload) => {
    const body = {
      payment_method: payload.payment_method,
      input_source: payload.input_source || 'manual',
      notes: payload.notes || undefined,
      items: payload.items.map((i) => ({
        product_id: i.product_id,
        quantity: i.quantity,
      })),
    };

    if (payload.payment_method === 'cash') {
      body.amount_paid = payload.amount_paid;
    }

    const receipt = await transactionApi.create(body);

    setProducts((prev) =>
      prev.map((p) => {
        const sold = receipt.items?.find((i) => i.product_id === p.id);
        return sold ? { ...p, stock: sold.remaining_stock } : p;
      })
    );

    showToast(
      'success',
      'Transaksi Tersimpan',
      `Struk ${receipt.invoice_number} berhasil dicatat dan stok diperbarui.`
    );

    return receipt;
  };

  const handleAddProduct = async (newProduct) => {
    const created = await productApi.create(newProduct);
    setProducts((prev) =>
      [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
    );
    showToast(
      'success',
      'Produk Ditambahkan',
      `${created.name} (${created.sku}) berhasil masuk ke katalog.`
    );
    return created;
  };

  const handleRestockProduct = async (productId, qtyAdded, notes = '') => {
    const result = await productApi.restock(productId, {
      quantity_added: qtyAdded,
      notes: notes || undefined,
    });
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? result.product : p))
    );
    showToast(
      'success',
      'Restok Berhasil',
      `${result.product.name} bertambah +${qtyAdded} ${result.product.unit} (stok kini ${result.product.stock}).`
    );
    return result;
  };

  return (
    <>
      <Layout
        activePage={activePage}
        onNavigate={setActivePage}
        restockCount={restockCount}
        onOpenGuide={() => setShowGuide(true)}
      >
        {loadingProducts && products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#D9E4F2] p-12 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-7 h-7 text-[#245BA8] animate-spin" />
            <p className="text-sm font-semibold text-[#142C4C]">
              Memuat data inventaris dari server...
            </p>
          </div>
        ) : loadError && products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#F5C6C2] p-8 flex flex-col items-center justify-center gap-3 text-center">
            <WifiOff className="w-8 h-8 text-[#B3463A]" />
            <h3 className="text-base font-semibold text-[#142C4C]">
              Gagal Terhubung ke Backend
            </h3>
            <p className="text-sm text-[#64748B] max-w-md">{loadError}</p>
            <button
              onClick={fetchProducts}
              className="px-4 py-2 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Coba Lagi
            </button>
          </div>
        ) : (
          <>
            {activePage === 'kasir' && (
              <CashierPage
                products={products}
                onCompleteTransaction={handleCompleteTransaction}
              />
            )}
            {activePage === 'inventaris' && (
              <InventoryPage
                products={products}
                onAddProduct={handleAddProduct}
                onRestockProduct={handleRestockProduct}
                onNotify={showToast}
              />
            )}
            {activePage === 'restok' && (
              <RestockPriorityPage
                products={products}
                onRestockProduct={handleRestockProduct}
              />
            )}
            {activePage === 'analitik' && <AnalyticsPage />}
          </>
        )}
      </Layout>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <OnboardingGuide
        isOpen={showGuide}
        onClose={handleCloseGuide}
        onNavigate={setActivePage}
      />
    </>
  );
}