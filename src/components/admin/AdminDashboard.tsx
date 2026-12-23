import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Box,
  Database,
  Lock,
  LogIn,
  RefreshCw,
  ShoppingCart,
} from 'lucide-react';
import type { Order, Product } from '../../types/store';
import {
  checkSeedMeta,
  fetchAllOrders,
  seedDemoOrders,
  syncMissingSeedProducts,
} from '../../lib/firestoreService';
import { SEED_PRODUCTS } from '../../lib/seedData';
import { useAuth } from '../AuthContext';
import { AdminOrdersPanel } from './AdminOrdersPanel';
import { AdminProductsPanel } from './AdminProductsPanel';
import { AdminRevenuePanel } from './AdminRevenuePanel';

interface AdminDashboardProps {
  products: Product[];
  usingPreviewCatalog: boolean;
  onRefreshProducts: () => Promise<void>;
  onBackToStore: () => void;
}

type AdminTab = 'revenue' | 'products' | 'orders';

export function AdminDashboard({
  products,
  usingPreviewCatalog,
  onRefreshProducts,
  onBackToStore,
}: AdminDashboardProps) {
  const { user, authReady, isAdmin, signingIn, signInWithGoogle, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('revenue');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [seedState, setSeedState] = useState({ productsSeeded: false, ordersSeeded: false });
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    if (!user || !isAdmin) return;
    setOrdersLoading(true);
    setErrorMsg(null);
    try {
      const [allOrders, meta] = await Promise.all([fetchAllOrders(), checkSeedMeta()]);
      setOrders(allOrders);
      setSeedState(meta);
    } catch {
      setErrorMsg('Không thể tải dữ liệu đơn hàng quản trị.');
    } finally {
      setOrdersLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void loadAdminData();
    }
  }, [authReady, user, isAdmin, loadAdminData]);

  const missingSeedCount = SEED_PRODUCTS.filter(
    (sp) => !products.some((lp) => lp.id === sp.id)
  ).length;

  const handleSeedProducts = async () => {
    if (!user) return;
    setSeeding(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      const existingIds = new Set(products.map((p) => p.id));
      const added = await syncMissingSeedProducts(user.uid, existingIds);
      await onRefreshProducts();
      setSeedState((s) => ({ ...s, productsSeeded: true }));
      setFeedback(`Đã thêm ${added} sản phẩm (Logitech, Aula, Keychron, Razer, Samsung...) vào kho.`);
    } catch {
      setErrorMsg('Không thể đồng bộ sản phẩm mẫu.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSeedOrders = async () => {
    if (!user) return;
    setSeeding(true);
    setErrorMsg(null);
    setFeedback(null);
    try {
      await seedDemoOrders(user.uid);
      await loadAdminData();
      setSeedState((s) => ({ ...s, ordersSeeded: true }));
      setFeedback('Đã tạo 9 đơn hàng mẫu để xem biểu đồ ngày, tuần và tháng.');
    } catch {
      setErrorMsg('Không thể tạo đơn hàng mẫu.');
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
        Đang kiểm tra quyền quản trị...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6 stroke-[1.5]" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Đăng nhập quản trị viên</h1>
          <p className="text-sm text-slate-600 mt-2 mb-6">
            Khu vực quản lý sản phẩm, đơn hàng và thống kê doanh thu được bảo vệ bằng xác thực
            Google.
          </p>
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'Đang mở đăng nhập...' : 'Đăng nhập bằng Google'}
          </button>
          <button
            type="button"
            onClick={onBackToStore}
            className="mt-4 text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
          >
            Quay lại cửa hàng
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6 stroke-[1.5]" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">Tài khoản chưa có quyền quản trị</h1>
          <p className="text-sm text-slate-600 mt-2">
            Bạn đang đăng nhập bằng{' '}
            <span className="font-mono font-medium text-slate-900">{user.email}</span>. Chỉ quản
            trị viên cửa hàng mới có thể chỉnh sửa sản phẩm và xem thống kê doanh thu.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="w-full py-2.5 px-4 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 cursor-pointer"
            >
              Về trang bán hàng
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="w-full py-2.5 px-4 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
            >
              Đăng xuất &amp; đổi tài khoản
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { key: AdminTab; label: string; icon: typeof BarChart3 }[] = [
    { key: 'revenue', label: 'Doanh thu', icon: BarChart3 },
    { key: 'products', label: 'Sản phẩm', icon: Box },
    { key: 'orders', label: 'Đơn hàng', icon: ShoppingCart },
  ];

  const showSeedProductsBtn = usingPreviewCatalog || missingSeedCount > 0;
  const showSeedOrdersBtn = orders.length === 0 && !seedState.ordersSeeded && !ordersLoading;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar (desktop) / Top segmented nav (mobile) */}
        <aside className="lg:w-56 shrink-0">
          <div className="bg-white border border-slate-200 rounded-xl p-3 lg:sticky lg:top-24">
            <div className="px-3 pb-3 mb-2 border-b border-slate-100 hidden lg:block">
              <p className="text-xs font-semibold text-slate-900">Quản trị cửa hàng</p>
              <p className="text-xs text-slate-500 truncate mt-0.5">{user.email}</p>
            </div>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveTab(item.key)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="hidden lg:block pt-3 mt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full text-left px-3 py-2 text-xs text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Đăng xuất
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 space-y-5">
          {/* Header toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {activeTab === 'revenue'
                  ? 'Thống kê doanh thu'
                  : activeTab === 'products'
                  ? 'Quản lý sản phẩm'
                  : 'Quản lý đơn hàng'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {activeTab === 'products'
                  ? `${usingPreviewCatalog ? '0 sản phẩm đã lưu (đang xem trước)' : `${products.length} sản phẩm trong kho`}`
                  : `${orders.length} đơn hàng đã ghi nhận`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void onRefreshProducts();
                  void loadAdminData();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Làm mới
              </button>
            </div>
          </div>

          {/* One-time guided demo data controls */}
          {(showSeedProductsBtn || showSeedOrdersBtn) && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <Database className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {usingPreviewCatalog ? 'Khởi tạo dữ liệu mẫu' : 'Cập nhật danh mục sản phẩm mới'}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {showSeedProductsBtn
                      ? `Có ${missingSeedCount} sản phẩm mới gồm bộ dụng cụ & tiện ích (đèn màn hình, ổ cắm GaN, máy thổi bụi, khay đi dây, thảm sửa PC, keo tản nhiệt...), linh kiện PC và các dòng PC mới chưa có trong kho.`
                      : 'Cơ sở dữ liệu hiện chưa có đơn hàng để dựng biểu đồ ngày, tuần, tháng.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {showSeedProductsBtn && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeedProducts()}
                    className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    {seeding
                      ? 'Đang nạp...'
                      : usingPreviewCatalog
                      ? `Nạp ${SEED_PRODUCTS.length} sản phẩm mẫu`
                      : `Thêm ${missingSeedCount} sản phẩm mới`}
                  </button>
                )}
                {showSeedOrdersBtn && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={() => void handleSeedOrders()}
                    className="px-3.5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    Tạo 9 đơn mẫu thống kê
                  </button>
                )}
              </div>
            </div>
          )}

          {feedback && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-800">
              {feedback}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          {activeTab === 'revenue' && (
            <AdminRevenuePanel orders={orders} loading={ordersLoading} />
          )}

          {activeTab === 'products' && (
            <AdminProductsPanel
              products={usingPreviewCatalog ? [] : products}
              onRefresh={onRefreshProducts}
            />
          )}

          {activeTab === 'orders' && (
            <AdminOrdersPanel
              orders={orders}
              loading={ordersLoading}
              onRefresh={loadAdminData}
            />
          )}
        </main>
      </div>
    </div>
  );
}
