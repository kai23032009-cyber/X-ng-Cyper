import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  LogIn,
  QrCode,
  Truck,
  X,
} from 'lucide-react';
import {
  FREE_SHIPPING_THRESHOLD,
  PAYMENT_METHOD_LABELS,
  STANDARD_SHIPPING_FEE,
  type CartItem,
  type Order,
  type PaymentMethod,
  type Product,
} from '../types/store';
import { formatVND } from '../lib/format';
import { placeOrder } from '../lib/firestoreService';
import { useAuth } from './AuthContext';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  liveProducts: Product[];
  usingPreviewCatalog: boolean;
  onClose: () => void;
  onOrderSuccess: (order: Order) => void;
  onOpenAdmin: () => void;
}

/** Deterministic SVG matrix mimicking a clean payment QR block without external hosts */
function PaymentQrSvg({ seed }: { seed: string }) {
  const size = 21;
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || center;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= size - 8;
        const inBottomLeft = r >= size - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash >>> 0) % 2 === 0;
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-36 h-36 bg-white p-2 rounded-lg border border-slate-200 mx-auto"
      role="img"
      aria-label="Mã QR thanh toán chuyển khoản"
    >
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0F172A" /> : null
        )
      )}
    </svg>
  );
}

export function CheckoutModal({
  open,
  items,
  liveProducts,
  usingPreviewCatalog,
  onClose,
  onOrderSuccess,
  onOpenAdmin,
}: CheckoutModalProps) {
  const { user, isAdmin, signInWithGoogle, signingIn } = useAuth();
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('vietqr');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const totalAmount = subtotal + shippingFee;

  if (!open) return null;

  const copyText = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleClose = () => {
    setErrorMsg(null);
    setCreatedOrder(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      setErrorMsg('Vui lòng đăng nhập Google trước khi xác nhận đặt hàng.');
      return;
    }

    if (!customerName.trim() || customerName.trim().length < 2) {
      setErrorMsg('Vui lòng nhập họ và tên người nhận (tối thiểu 2 ký tự).');
      return;
    }

    const phoneClean = customerPhone.trim();
    if (!/^[0-9+\-\s()]{8,20}$/.test(phoneClean)) {
      setErrorMsg('Số điện thoại chưa hợp lệ (8–20 ký tự số).');
      return;
    }

    if (!shippingAddress.trim() || shippingAddress.trim().length < 5) {
      setErrorMsg('Vui lòng nhập đầy đủ địa chỉ giao hàng.');
      return;
    }

    if (items.length === 0) {
      setErrorMsg('Giỏ hàng đang trống.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeOrder({
        userId: user.uid,
        customerName: customerName.trim(),
        customerPhone: phoneClean,
        customerEmail: customerEmail.trim() || user.email || '',
        shippingAddress: shippingAddress.trim(),
        note: note.trim(),
        paymentMethod,
        cartItems: items,
        liveProducts,
      });
      setCreatedOrder(order);
      onOrderSuccess(order);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message.includes('insufficient permissions')
          ? 'Chưa có quyền ghi đơn hàng. Vui lòng kiểm tra tài khoản đăng nhập.'
          : 'Không thể tạo đơn hàng lúc này. Vui lòng thử lại.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
      onClick={handleClose}
    >
      <div
        className="bg-white w-full sm:max-w-3xl max-h-[94vh] sm:rounded-xl rounded-t-2xl overflow-hidden flex flex-col border border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 shrink-0">
          <h2 id="checkout-title" className="text-base sm:text-lg font-bold text-slate-900">
            {createdOrder ? 'Đặt hàng thành công' : 'Thanh toán đơn hàng'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            aria-label="Đóng thanh toán"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 sm:p-6">
          {createdOrder ? (
            <div className="max-w-lg mx-auto text-center space-y-5 py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">Cảm ơn bạn đã đặt hàng</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Mã đơn hàng{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {createdOrder.orderCode}
                  </span>{' '}
                  đã được ghi nhận vào hệ thống và đang chờ xác nhận.
                </p>
              </div>

              {createdOrder.paymentMethod === 'vietqr' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-left space-y-3">
                  <div className="text-center">
                    <p className="text-xs font-semibold text-slate-700 mb-3">
                      Quét mã chuyển khoản ngân hàng (Minh họa thanh toán trực tuyến)
                    </p>
                    <PaymentQrSvg seed={`${createdOrder.orderCode}-${createdOrder.totalAmount}`} />
                  </div>
                  <div className="space-y-2 text-xs pt-2 border-t border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Ngân hàng</span>
                      <span className="font-medium text-slate-900">VCB · Vietcombank</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Chủ tài khoản</span>
                      <span className="font-medium text-slate-900">CONG TY XUONG SO</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Số tài khoản</span>
                      <button
                        type="button"
                        onClick={() => copyText('stk', '102468689999')}
                        className="inline-flex items-center gap-1.5 font-mono font-semibold text-slate-900 hover:text-blue-700 cursor-pointer"
                      >
                        102468689999
                        <Copy className="w-3.5 h-3.5" />
                        {copiedKey === 'stk' && <span className="text-emerald-700">Đã chép</span>}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Nội dung CK</span>
                      <button
                        type="button"
                        onClick={() => copyText('memo', createdOrder.orderCode)}
                        className="inline-flex items-center gap-1.5 font-mono font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        {createdOrder.orderCode}
                        <Copy className="w-3.5 h-3.5" />
                        {copiedKey === 'memo' && <span className="text-emerald-700">Đã chép</span>}
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Số tiền</span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {formatVND(createdOrder.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left text-sm space-y-1.5">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Người nhận</span>
                  <span className="font-medium text-slate-900 text-right">
                    {createdOrder.customerName} · {createdOrder.customerPhone}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Phương thức</span>
                  <span className="font-medium text-slate-900">
                    {PAYMENT_METHOD_LABELS[createdOrder.paymentMethod]}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Tổng thanh toán</span>
                  <span className="font-mono font-bold text-blue-700 tabular-nums">
                    {formatVND(createdOrder.totalAmount)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-full sm:w-auto px-8 py-3 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Quay lại cửa hàng
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 space-y-5">
                {!user && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Đăng nhập Google để đặt hàng
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Giúp bảo mật thông tin người nhận và theo dõi đơn hàng của bạn.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={async () => {
                        const loggedIn = await signInWithGoogle();
                        if (loggedIn) {
                          if (!customerName) setCustomerName(loggedIn.displayName || '');
                          if (!customerEmail) setCustomerEmail(loggedIn.email || '');
                        }
                      }}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      {signingIn ? 'Đang mở...' : 'Đăng nhập Google'}
                    </button>
                  </div>
                )}

                {usingPreviewCatalog && (
                  <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center justify-between gap-3">
                    <span>
                      Sản phẩm hiện ở chế độ xem trước. Đơn hàng vẫn được lưu thật vào hệ thống.
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          handleClose();
                          onOpenAdmin();
                        }}
                        className="underline font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Nạp dữ liệu mẫu
                      </button>
                    )}
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Thông tin giao hàng</h3>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Họ và tên người nhận *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Ví dụ: Nguyễn Minh Quân"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-700 outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Số điện thoại *
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={20}
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="0912 345 678"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:border-blue-700 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Email nhận biên nhận
                        </label>
                        <input
                          type="email"
                          maxLength={120}
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          placeholder="ban@example.com"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-700 outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Địa chỉ giao hàng chi tiết *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={300}
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-blue-700 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Ghi chú đơn hàng
                      </label>
                      <textarea
                        rows={2}
                        maxLength={500}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Khung giờ giao hàng, xuất hóa đơn..."
                        className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:border-blue-700 outline-none resize-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-3">Phương thức thanh toán</h3>
                  <div className="space-y-2">
                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                        paymentMethod === 'vietqr'
                          ? 'border-blue-700 bg-blue-50/40'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="vietqr"
                        checked={paymentMethod === 'vietqr'}
                        onChange={() => setPaymentMethod('vietqr')}
                        className="mt-1 accent-blue-700"
                      />
                      <QrCode className="w-5 h-5 text-slate-700 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Chuyển khoản QR Ngân hàng (VietQR)
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Hiển thị mã QR và nội dung chuyển khoản ngay sau khi đặt đơn.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                        paymentMethod === 'card'
                          ? 'border-blue-700 bg-blue-50/40'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="card"
                        checked={paymentMethod === 'card'}
                        onChange={() => setPaymentMethod('card')}
                        className="mt-1 accent-blue-700"
                      />
                      <CreditCard className="w-5 h-5 text-slate-700 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Thẻ ATM / Quốc tế (Trực tuyến)
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Ghi nhận phương thức thẻ mô phỏng, quản trị viên sẽ đối soát xác nhận.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                        paymentMethod === 'cod'
                          ? 'border-blue-700 bg-blue-50/40'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="mt-1 accent-blue-700"
                      />
                      <Truck className="w-5 h-5 text-slate-700 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Thanh toán khi nhận hàng (COD)
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Kiểm tra ngoại quan hàng hóa trước khi thanh toán cho đơn vị giao hàng.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Order Summary column */}
              <div className="md:col-span-5">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 md:sticky md:top-0">
                  <h3 className="text-sm font-bold text-slate-900">Tóm tắt đơn hàng</h3>
                  <ul className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    {items.map((item) => (
                      <li key={item.productId} className="flex items-start justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 leading-snug line-clamp-2">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {formatVND(item.price)} × {item.quantity}
                          </p>
                        </div>
                        <span className="font-mono font-medium text-slate-900 tabular-nums shrink-0">
                          {formatVND(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-slate-200 space-y-1.5 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Tạm tính</span>
                      <span className="font-mono tabular-nums">{formatVND(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Phí vận chuyển</span>
                      <span className="font-mono tabular-nums">
                        {shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}
                      </span>
                    </div>
                    <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                      <span>Tổng thanh toán</span>
                      <span className="font-mono tabular-nums text-blue-700">
                        {formatVND(totalAmount)}
                      </span>
                    </div>
                  </div>

                  {errorMsg && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !user}
                    className="w-full py-3 px-5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[44px]"
                  >
                    {submitting
                      ? 'Đang xử lý đơn hàng...'
                      : `Xác nhận đặt hàng · ${formatVND(totalAmount)}`}
                  </button>
                  <p className="text-xs text-slate-500 text-center">
                    Bằng việc đặt hàng, đơn sẽ được lưu an toàn và chờ cửa hàng xác nhận.
                  </p>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
