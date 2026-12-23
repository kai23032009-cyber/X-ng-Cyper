import { useCallback, useEffect, useState } from 'react';
import { LogIn, Package, RefreshCw } from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type Order,
} from '../types/store';
import { cancelOwnOrder, fetchUserOrders } from '../lib/firestoreService';
import { formatDateTimeVN, formatVND } from '../lib/format';
import { useAuth } from './AuthContext';

export function MyOrdersView({ onBackToStore }: { onBackToStore: () => void }) {
  const { user, authReady, signingIn, signInWithGoogle, logout } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchUserOrders(user.uid);
      setOrders(data);
    } catch {
      setErrorMsg('Không thể tải lịch sử đơn hàng lúc này.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authReady && user) {
      void loadOrders();
    } else {
      setOrders([]);
    }
  }, [authReady, user, loadOrders]);

  const handleCancel = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      await cancelOwnOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o))
      );
    } catch {
      setErrorMsg('Không thể hủy đơn hàng này. Vui lòng thử lại.');
    } finally {
      setCancellingId(null);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-slate-500">
        Đang kiểm tra trạng thái đăng nhập...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-20 text-center">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4">
            <Package className="w-6 h-6 stroke-[1.5]" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Theo dõi đơn hàng của bạn</h1>
          <p className="text-sm text-slate-600 mt-2 mb-6">
            Đăng nhập tài khoản Google để xem lịch sử mua sắm, trạng thái thanh toán và tiến độ giao hàng.
          </p>
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'Đang mở đăng nhập...' : 'Đăng nhập bằng Google'}
          </button>
        </div>
      </div>
    );
  }

  const statusTone = (status: Order['status']) => {
    if (status === 'completed') return 'text-emerald-700';
    if (status === 'cancelled') return 'text-red-700';
    return 'text-amber-700';
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Đơn hàng của tôi</h1>
          <p className="text-sm text-slate-600 mt-1">
            Tài khoản: <span className="font-medium text-slate-900">{user.email}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void loadOrders()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Làm mới
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            Đăng xuất
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-4 p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-10 bg-white border border-slate-200 rounded-xl p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900">Bạn chưa có đơn hàng nào</h2>
          <p className="text-sm text-slate-500 mt-1 mb-6">
            Khi hoàn tất thanh toán, thông tin đơn hàng sẽ hiển thị đầy đủ tại đây.
          </p>
          <button
            type="button"
            onClick={onBackToStore}
            className="px-5 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            Khám phá sản phẩm
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                  <span className="font-mono font-semibold text-slate-900">{order.orderCode}</span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-xs text-slate-500">
                    {formatDateTimeVN(order.createdAt, order.dateKey)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium">
                  <span className={statusTone(order.status)}>
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className={order.paymentStatus === 'paid' ? 'text-emerald-700' : 'text-slate-600'}>
                    {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-slate-100 py-2">
                {order.items.map((item, idx) => (
                  <li key={`${order.id}-${idx}`} className="py-2 flex items-center justify-between gap-4 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{item.name}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {formatVND(item.price)} × {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono font-medium text-slate-900 tabular-nums shrink-0">
                      {formatVND(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-slate-600 space-y-0.5">
                  <p>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
                  <p className="truncate max-w-md">{order.shippingAddress}</p>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Tổng thanh toán</p>
                    <p className="text-base font-mono font-bold text-blue-700 tabular-nums">
                      {formatVND(order.totalAmount)}
                    </p>
                  </div>
                  {order.status === 'pending' && (
                    <button
                      type="button"
                      disabled={cancellingId === order.id}
                      onClick={() => void handleCancel(order.id)}
                      className="px-3.5 py-2 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {cancellingId === order.id ? 'Đang hủy...' : 'Hủy đơn'}
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
