import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { dashboardApi, extractApiError } from '../services/api';

// Tinggi bilah bawah bawaan Streamlit Cloud (watermark + tombol fullscreen) yang dipotong
const STREAMLIT_FOOTER_CROP_PX = 56;

const buildEmbedUrl = (rawUrl) => {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.set('embed', 'true');
    return parsed.toString();
  } catch {
    return rawUrl.includes('embed=true')
      ? rawUrl
      : `${rawUrl}${rawUrl.includes('?') ? '&' : '?'}embed=true`;
  }
};

const buildDirectUrl = (rawUrl) => {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete('embed');
    parsed.searchParams.delete('embed_options');
    return parsed.toString();
  } catch {
    return rawUrl.replace(/[?&]embed=true/g, '');
  }
};

export default function AnalyticsPage() {
  const [dsInfo, setDsInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Hybrid Fullscreen state (native Fullscreen API + fallback CSS untuk iOS Safari)
  const containerRef = useRef(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isPseudoFullscreen, setIsPseudoFullscreen] = useState(false);

  const isFullscreen = isNativeFullscreen || isPseudoFullscreen;

  const embedUrl = useMemo(
    () => buildEmbedUrl(dsInfo?.embed_url),
    [dsInfo?.embed_url]
  );
  const directUrl = useMemo(
    () => buildDirectUrl(dsInfo?.embed_url),
    [dsInfo?.embed_url]
  );

  const loadEmbedConfig = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await dashboardApi.getDsEmbed();
      setDsInfo(data);
    } catch (err) {
      setDsInfo(null);
      setErrorMsg(
        extractApiError(
          err,
          'Layanan Dashboard Analitik (Streamlit) sedang tidak tersedia.'
        ).message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEmbedConfig();
  }, [loadEmbedConfig]);

  // Sinkronkan state saat user keluar fullscreen lewat tombol Esc / gesture Android
  useEffect(() => {
    const handleFullscreenChange = () => {
      const activeEl =
        document.fullscreenElement || document.webkitFullscreenElement;
      setIsNativeFullscreen(Boolean(activeEl));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener(
        'webkitfullscreenchange',
        handleFullscreenChange
      );
    };
  }, []);

  // Kunci scroll halaman utama saat mode fallback CSS fullscreen aktif (iOS)
  useEffect(() => {
    if (!isPseudoFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsPseudoFullscreen(false);
    };
    window.addEventListener('keydown', handleEsc);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isPseudoFullscreen]);

  const enterFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;

    const requestFn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (requestFn) {
      try {
        await requestFn.call(el);
        return;
      } catch {
        // Jika browser menolak native fullscreen (misal iOS Safari), gunakan fallback CSS
      }
    }
    setIsPseudoFullscreen(true);
  };

  const exitFullscreen = async () => {
    if (isNativeFullscreen) {
      const exitFn = document.exitFullscreen || document.webkitExitFullscreen;
      if (exitFn) {
        try {
          await exitFn.call(document);
        } catch {
          // Abaikan jika sudah keluar
        }
      }
    }
    setIsPseudoFullscreen(false);
  };

  const toggleFullscreen = () => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  };

  const handleReload = () => {
    setReloadKey((k) => k + 1);
    loadEmbedConfig();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#142C4C]">
            Dashboard Analitik
          </h2>
          <p className="text-sm text-[#64748B]">
            Visualisasi tren penjualan dan performa stok dari layanan Data Science (Streamlit).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleReload}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#D9E4F2] hover:bg-[#EDF4FD] text-xs font-semibold text-[#142C4C] flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Muat Ulang
          </button>

          {embedUrl && (
            <>
              <button
                onClick={toggleFullscreen}
                className="px-3.5 py-2 rounded-xl bg-[#245BA8] hover:bg-[#1D4B8C] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Layar Penuh
              </button>

              <a
                href={directUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-white border border-[#D9E4F2] hover:bg-[#EDF4FD] text-xs font-semibold text-[#142C4C] flex items-center gap-1.5"
              >
                Tab Baru
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </>
          )}
        </div>
      </div>

      {dsInfo?.requires_auth && dsInfo?.warning && (
        <div className="rounded-xl bg-[#FEF6E4] border border-[#F4D99E] p-3.5 flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-[#8C5B13] shrink-0 mt-0.5" />
          <p className="text-xs font-semibold text-[#8C5B13]">{dsInfo.warning}</p>
        </div>
      )}

      {/* Container khusus Streamlit yang masuk ke mode Fullscreen */}
      <div
        ref={containerRef}
        className={`bg-white flex flex-col overflow-hidden ${
          isPseudoFullscreen
            ? 'fixed inset-0 z-50 w-screen h-dvh rounded-none border-0'
            : isNativeFullscreen
            ? 'w-screen h-screen rounded-none border-0'
            : 'rounded-2xl border border-[#D9E4F2] h-[75vh] min-h-[540px]'
        }`}
      >
        {/* Bilah kontrol tipis saat Fullscreen aktif agar mudah keluar di Desktop & Mobile */}
        {isFullscreen && (
          <div className="bg-[#142C4C] text-white px-4 py-2.5 flex items-center justify-between shrink-0">
            <span className="text-xs font-semibold">
              Dashboard Analitik — Mode Layar Penuh
            </span>
            <button
              onClick={exitFullscreen}
              className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Keluar Layar Penuh
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 gap-3">
            <Loader2 className="w-7 h-7 text-[#245BA8] animate-spin" />
            <p className="text-sm font-semibold text-[#64748B]">
              Memeriksa koneksi ke Dashboard Streamlit...
            </p>
          </div>
        ) : embedUrl ? (
          /* Wrapper overflow-hidden untuk memotong watermark & link fullscreen bawah Streamlit */
          <div className="relative flex-1 min-h-0 w-full overflow-hidden">
            <iframe
              key={reloadKey}
              src={embedUrl}
              title="Dashboard Analitik Bina Harja"
              allowFullScreen
              style={{ height: `calc(100% + ${STREAMLIT_FOOTER_CROP_PX}px)` }}
              className="absolute inset-x-0 top-0 w-full border-0"
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <WifiOff className="w-9 h-9 text-[#8C5B13]" />
            <h3 className="text-base font-semibold text-[#142C4C]">
              Dashboard Analitik Tidak Terjangkau
            </h3>
            <p className="text-sm text-[#64748B] max-w-md">{errorMsg}</p>
          </div>
        )}
      </div>
    </div>
  );
}