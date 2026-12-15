import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Ekstrak pesan & kode error seragam dari kontrak respons capstone-be
export const extractApiError = (error, fallbackMessage = 'Terjadi kesalahan pada server.') => {
  if (error.response?.data) {
    const { message, error_code, details } = error.response.data;
    const detailMsg =
      Array.isArray(details) && details.length > 0 ? details[0].message : null;
    return {
      status: error.response.status,
      errorCode: error_code || 'API_ERROR',
      message: detailMsg || message || fallbackMessage,
      details: details || null,
    };
  }
  return {
    status: 0,
    errorCode: 'NETWORK_ERROR',
    message: 'Tidak dapat terhubung ke server Backend. Pastikan server capstone-be aktif.',
    details: null,
  };
};

export const productApi = {
  getAll: async (params = {}) => {
    const res = await apiClient.get('/products', { params });
    return res.data.data; // { total_items, products }
  },
  create: async (payload) => {
    const res = await apiClient.post('/products', payload);
    return res.data.data;
  },
  restock: async (id, payload) => {
    const res = await apiClient.patch(`/products/${id}/restock`, payload);
    return res.data.data; // { product, restock_summary }
  },
};

export const transactionApi = {
  create: async (payload) => {
    const res = await apiClient.post('/transactions', payload);
    return res.data.data; // { ...transaction, items }
  },
  getAll: async (params = {}) => {
    const res = await apiClient.get('/transactions', { params });
    return res.data.data;
  },
};

export const aiApi = {
  parseTransaction: async (rawText) => {
    const res = await apiClient.post('/ai/parse-transaction', {
      raw_text: rawText,
    });
    return res.data.data;
  },
  askCatalog: async (question) => {
    const res = await apiClient.post('/ai/ask-catalog', {
      question,
    });
    return res.data.data;
  },
  analyzeSentiment: async (reviewText) => {
    const res = await apiClient.post('/ai/analyze-sentiment', {
      review_text: reviewText,
    });
    return res.data.data;
  },
};

export const dashboardApi = {
  getDsEmbed: async () => {
    const res = await apiClient.get('/dashboard/ds-embed');
    return res.data.data;
  },
};