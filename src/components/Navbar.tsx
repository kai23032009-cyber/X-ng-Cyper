import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import type { AppView } from '../types/store';

interface NavbarProps {
  currentView: AppView;
  cartCount: number;
  onNavigate: (view: AppView, anchorId?: string) => void;
  onOpenCart: () => void;
}

export function Navbar({ currentView, cartCount, onNavigate, onOpenCart }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLink = (view: AppView, anchorId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(view, anchorId);
  };

  const linkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
      active
        ? 'text-slate-900 border-b-2 border-blue-700'
        : 'text-slate-600 hover:text-slate-900 border-b-2 border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleLink('store')}
          className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Xưởng Số
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Điều hướng chính">
          <button
            type="button"
            onClick={() => handleLink('store', 'san-pham')}
            className={linkClass(currentView === 'store')}
          >
            Sản phẩm
          </button>
          <button
            type="button"
            onClick={() => handleLink('store', 'cam-ket')}
            className={linkClass(false)}
          >
            Cam kết
          </button>
          <button
            type="button"
            onClick={() => handleLink('my-orders')}
            className={linkClass(currentView === 'my-orders')}
          >
            Đơn của tôi
          </button>
          <button
            type="button"
            onClick={() => handleLink('admin')}
            className={linkClass(currentView === 'admin')}
          >
            Quản trị
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            aria-label={`Mở giỏ hàng có ${cartCount} sản phẩm`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">
              Giỏ hàng{cartCount > 0 ? ` (${cartCount})` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileMenuOpen && (
        <nav
          className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1"
          aria-label="Điều hướng di động"
        >
          <button
            type="button"
            onClick={() => handleLink('store', 'san-pham')}
            className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
              currentView === 'store' ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Sản phẩm
          </button>
          <button
            type="button"
            onClick={() => handleLink('store', 'cam-ket')}
            className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cam kết
          </button>
          <button
            type="button"
            onClick={() => handleLink('my-orders')}
            className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
              currentView === 'my-orders' ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Đơn của tôi
          </button>
          <button
            type="button"
            onClick={() => handleLink('admin')}
            className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
              currentView === 'admin' ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Quản trị
          </button>
        </nav>
      )}
    </header>
  );
}
