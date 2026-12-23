import type { AppView } from '../types/store';

export function Footer({ onNavigate }: { onNavigate: (view: AppView, anchorId?: string) => void }) {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">Xưởng Số</p>
            <p className="text-xs text-slate-500 mt-1">
              Dụng cụ &amp; thiết bị máy tính · Đồng hành cùng Riot VCT Pacific &amp; các giải đấu esports
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate('store', 'san-pham')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Sản phẩm
            </button>
            <button
              type="button"
              onClick={() => onNavigate('store', 'cam-ket')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Bảo hành &amp; Đổi trả
            </button>
            <button
              type="button"
              onClick={() => onNavigate('my-orders')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Tra cứu đơn hàng
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Quản trị
            </button>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Xưởng Số. Bản quyền thuộc về cửa hàng.</p>
          <p>Thanh toán hỗ trợ: VietQR · Thẻ ATM / Quốc tế · COD</p>
        </div>
      </div>
    </footer>
  );
}
