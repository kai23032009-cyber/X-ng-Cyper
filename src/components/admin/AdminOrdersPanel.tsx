import { useMemo, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type Order,
  type OrderStatus,
  type PaymentStatus,
} from '../../types/store';
import { adminUpdateOrder } from '../../lib/firestoreService';
import { formatDateTimeVN, formatVND } from '../../lib/format';

interface AdminOrdersPanelProps {
  orders: Order[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

const STATUS_OPTIONS: OrderStatus[] = [
  'pending',
  'confirmed',
  'shipping',
  'completed',
  'cancelled',
];

const PAYMENT_OPTIONS: PaymentStatus[] = ['pending', 'paid', 'refunded'];

export function AdminOrdersPanel({ orders, loading, onRefresh }: AdminOrdersPanelProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const handleUpdate = async (
    orderId: string,
    updates: { status?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    setUpdatingId(orderId);
    setErrorMsg(null);
    try {
      await adminUpdateOrder(orderId, updates);
      await onRefresh();
      setSelectedOrder((prev) => (prev && prev.id === orderId ? { ...prev, ...updates } : prev));
    } catch {
      setErrorMsg('Không thể cập nhật trạng thái đơn hàng.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm mã đơn, tên khách, số điện thoại..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white cursor-pointer"
        >
          <option value="all">Tất cả trạng thái</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {ORDER_STATUS_LABELS[st]}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">Chưa có đơn hàng phù hợp</p>
            <p className="text-xs text-slate-500 mt-1">
              Đơn hàng mới từ khách hoặc đơn mẫu sẽ hiển thị tại đây để bạn xử lý.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[820px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-medium">Mã đơn / Ngày</th>
                  <th className="py-3 px-4 font-medium">Khách hàng</th>
                  <th className="py-3 px-4 font-medium text-right">Tổng tiền</th>
                  <th className="py-3 px-4 font-medium">Thanh toán</th>
                  <th className="py-3 px-4 font-medium">Trạng thái đơn</th>
                  <th className="py-3 px-4 font-medium text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((order) => {
                  const busy = updatingId === order.id;
                  return (
                    <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-mono font-semibold text-slate-900">{order.orderCode}</p>
                        <p className="text-xs text-slate-500">
                          {formatDateTimeVN(order.orderDate, order.dateKey)}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{order.customerName}</p>
                        <p className="text-xs text-slate-500 font-mono">{order.customerPhone}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatVND(order.totalAmount)}
                        <p className="text-xs font-sans font-normal text-slate-500">
                          {order.itemCount} sản phẩm
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          disabled={busy}
                          value={order.paymentStatus}
                          onChange={(e) =>
                            void handleUpdate(order.id, {
                              paymentStatus: e.target.value as PaymentStatus,
                            })
                          }
                          aria-label={`Trạng thái thanh toán ${order.orderCode}`}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-md border bg-white cursor-pointer disabled:opacity-50 ${
                            order.paymentStatus === 'paid'
                              ? 'border-emerald-200 text-emerald-700'
                              : order.paymentStatus === 'refunded'
                              ? 'border-red-200 text-red-700'
                              : 'border-slate-300 text-slate-700'
                          }`}
                        >
                          {PAYMENT_OPTIONS.map((p) => (
                            <option key={p} value={p}>
                              {PAYMENT_STATUS_LABELS[p]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          disabled={busy}
                          value={order.status}
                          onChange={(e) =>
                            void handleUpdate(order.id, {
                              status: e.target.value as OrderStatus,
                            })
                          }
                          aria-label={`Trạng thái đơn ${order.orderCode}`}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-md border bg-white cursor-pointer disabled:opacity-50 ${
                            order.status === 'completed'
                              ? 'border-emerald-200 text-emerald-700'
                              : order.status === 'cancelled'
                              ? 'border-red-200 text-red-700'
                              : 'border-amber-200 text-amber-800'
                          }`}
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-blue-700 hover:bg-blue-50 rounded-md cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Xem
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="bg-white w-full max-w-lg max-h-[90vh] rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold font-mono text-slate-900">
                  {selectedOrder.orderCode}
                </h3>
                <p className="text-xs text-slate-500">
                  {formatDateTimeVN(selectedOrder.orderDate, selectedOrder.dateKey)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-5 text-sm">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500">Thông tin người nhận</p>
                <p className="font-semibold text-slate-900">{selectedOrder.customerName}</p>
                <p className="font-mono text-slate-700">{selectedOrder.customerPhone}</p>
                {selectedOrder.customerEmail && (
                  <p className="text-slate-600">{selectedOrder.customerEmail}</p>
                )}
                <p className="text-slate-600">{selectedOrder.shippingAddress}</p>
                {selectedOrder.note && (
                  <p className="text-xs text-slate-500 pt-1 italic">Ghi chú: {selectedOrder.note}</p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200">
                <p className="text-xs font-semibold text-slate-500 mb-2">
                  Sản phẩm ({selectedOrder.itemCount})
                </p>
                <ul className="divide-y divide-slate-100">
                  {selectedOrder.items.map((it, idx) => (
                    <li key={idx} className="py-2 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-slate-900">{it.name}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {formatVND(it.price)} × {it.quantity}
                        </p>
                      </div>
                      <span className="font-mono font-medium text-slate-900 tabular-nums shrink-0">
                        {formatVND(it.price * it.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Phương thức</span>
                  <span className="font-medium text-slate-900">
                    {PAYMENT_METHOD_LABELS[selectedOrder.paymentMethod]}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Phí vận chuyển</span>
                  <span className="font-mono tabular-nums">
                    {selectedOrder.shippingFee === 0
                      ? 'Miễn phí'
                      : formatVND(selectedOrder.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100">
                  <span>Tổng cộng</span>
                  <span className="font-mono text-blue-700 tabular-nums">
                    {formatVND(selectedOrder.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
