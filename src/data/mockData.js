export const CATEGORIES = [
  'Semua',
  'Lampu',
  'Kabel',
  'Saklar',
  'MCB',
  'Solder',
  'Baterai',
  'Stop Kontak',
  'Steker',
  'Antenna',
  'Fitting Lampu',
  'Remote',
];

export const INITIAL_PRODUCTS = [
  {
    id: 1,
    sku: 'P0001',
    name: 'Philip LED 3W',
    category: 'Lampu',
    unit: 'pcs',
    buy_price: 25000,
    sell_price: 32500,
    stock: 24,
    min_stock: 8,
  },
  {
    id: 2,
    sku: 'P0002',
    name: 'Philip LED 9W Putih',
    category: 'Lampu',
    unit: 'pcs',
    buy_price: 36000,
    sell_price: 45000,
    stock: 4,
    min_stock: 10,
  },
  {
    id: 3,
    sku: 'P0005',
    name: 'Kabel NYM 2x1.5mm Eterna',
    category: 'Kabel',
    unit: 'meter',
    buy_price: 7500,
    sell_price: 10500,
    stock: 60,
    min_stock: 20,
  },
  {
    id: 4,
    sku: 'P0009',
    name: 'Saklar Tunggal Broco Galleo',
    category: 'Saklar & Stop Kontak',
    unit: 'pcs',
    buy_price: 13500,
    sell_price: 18500,
    stock: 0,
    min_stock: 6,
  },
  {
    id: 5,
    sku: 'P0012',
    name: 'Stop Kontak 4 Lubang Uticon',
    category: 'Saklar & Stop Kontak',
    unit: 'pcs',
    buy_price: 42000,
    sell_price: 55000,
    stock: 3,
    min_stock: 5,
  },
  {
    id: 6,
    sku: 'P0016',
    name: 'MCB 6A Schneider Domae',
    category: 'MCB & Pengaman',
    unit: 'pcs',
    buy_price: 52000,
    sell_price: 68000,
    stock: 0,
    min_stock: 5,
  },
  {
    id: 7,
    sku: 'P0019',
    name: 'Broco Plafon E27',
    category: 'Fitting Lampu',
    unit: 'pcs',
    buy_price: 10500,
    sell_price: 15000,
    stock: 5,
    min_stock: 8,
  },
  {
    id: 8,
    sku: 'P0020',
    name: 'Isolasi Listrik National Hitam',
    category: 'Kabel',
    unit: 'pcs',
    buy_price: 6000,
    sell_price: 9000,
    stock: 18,
    min_stock: 6,
  },
];

export const formatRupiah = (amount) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount || 0);

export const getStockStatus = (stock, minStock) => {
  if (stock <= 0) {
    return {
      key: 'empty',
      label: 'Stok Habis',
      className: 'bg-[#FDF2F2] text-[#B3463A] border border-[#F5C6C2]',
    };
  }
  if (stock <= minStock) {
    return {
      key: 'low',
      label: 'Menipis',
      className: 'bg-[#FEF6E4] text-[#8C5B13] border border-[#F4D99E]',
    };
  }
  return {
    key: 'safe',
    label: 'Aman',
    className: 'bg-[#EDF9F1] text-[#1E6B45] border border-[#B8E6CA]',
  };
};