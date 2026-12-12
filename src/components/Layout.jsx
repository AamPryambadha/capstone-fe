import {
  ShoppingCart,
  Package,
  AlertTriangle,
  BarChart3,
  Zap,
  HelpCircle,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'kasir', label: 'Kasir', icon: ShoppingCart },
  { id: 'inventaris', label: 'Inventaris', icon: Package },
  { id: 'restok', label: 'Prioritas Restok', shortLabel: 'Restok', icon: AlertTriangle },
  { id: 'analitik', label: 'Analitik', icon: BarChart3 },
];

export default function Layout({
  activePage,
  onNavigate,
  restockCount,
  onOpenGuide,
  children,
}) {
  return (
    <div className="min-h-screen bg-[#F3F6FC] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#142C4C] text-white border-r border-[#1F3F6B]">
        <div className="px-6 py-5 border-b border-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#F4CE65] text-[#142C4C] flex items-center justify-center shadow-sm">
            <Zap className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight leading-tight">
              Bina Harja
            </h1>
            <p className="text-xs text-white/65">Kasir & Inventaris</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#245BA8] text-white shadow-sm'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${isActive ? 'text-[#F4CE65]' : 'text-white/70'}`}
                  />
                  {item.label}
                </span>
                {item.id === 'restok' && restockCount > 0 && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      isActive
                        ? 'bg-[#F4CE65] text-[#142C4C]'
                        : 'bg-[#B3463A] text-white'
                    }`}
                  >
                    {restockCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 space-y-2.5">
          <button
            onClick={onOpenGuide}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#F4CE65]" />
            Panduan Penggunaan
          </button>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#F4CE65]" />
              <span className="text-xs font-semibold text-white">
                Toko Listrik Bina Harja
              </span>
            </div>
            <p className="text-[11px] text-white/60 mt-1">
              Mode UI Responsif · POS v1.0
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#142C4C] text-white px-4 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#F4CE65] text-[#142C4C] flex items-center justify-center">
            <Zap className="w-4 h-4 fill-current" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">Bina Harja</p>
            <p className="text-[11px] text-white/70">Kasir & Inventaris</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 text-[#F4CE65]">
            {NAV_ITEMS.find((n) => n.id === activePage)?.label}
          </span>
          <button
            onClick={onOpenGuide}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#F4CE65]" />
            Panduan
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#D9E4F2] px-2 py-1.5 grid grid-cols-4 gap-1 shadow-[0_-2px_10px_rgba(20,44,76,0.06)]">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'text-[#245BA8] bg-[#EDF4FD]'
                  : 'text-[#64748B] hover:bg-[#F3F6FC]'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span>{item.shortLabel || item.label}</span>
              {item.id === 'restok' && restockCount > 0 && (
                <span className="absolute top-1 right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B3463A] text-white text-[10px] flex items-center justify-center">
                  {restockCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}