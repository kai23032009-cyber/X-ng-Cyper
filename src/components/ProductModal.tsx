import { useEffect, useState } from 'react';
import { Minus, Plus, ShieldCheck, ShoppingBag, Truck, X } from 'lucide-react';
import { CATEGORY_LABELS, detectBrand, type Product } from '../types/store';
import { formatVND } from '../lib/format';
import { SafeImage } from './SafeImage';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number, openCheckout?: boolean) => void;
}

export function ProductModal({ product, onClose, onAddToCart }: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const outOfStock = product.stock <= 0;
  const maxQty = Math.max(1, Math.min(product.stock, 99));
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-4xl max-h-[92vh] sm:rounded-xl rounded-t-2xl overflow-hidden flex flex-col border border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{detectBrand(product.name)}</span>
            <span aria-hidden="true">·</span>
            <span>{CATEGORY_LABELS[product.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{product.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Đóng chi tiết sản phẩm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-6 bg-slate-100 flex items-center justify-center">
            <SafeImage
              src={product.imageUrl}
              alt={product.name}
              fallbackTitle={product.name}
              className="w-full h-64 sm:h-80 md:h-full object-cover"
            />
          </div>

          <div className="md:col-span-6 p-5 sm:p-7 flex flex-col">
            <h2 id="pdp-title" className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {product.name}
            </h2>

            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-2xl font-semibold text-blue-700 font-mono tabular-nums">
                {formatVND(product.price)}
              </span>
              {hasDiscount && (
                <span className="text-sm text-slate-400 line-through font-mono tabular-nums">
                  {formatVND(product.originalPrice!)}
                </span>
              )}
            </div>

            <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
              <span className={outOfStock ? 'text-red-700 font-medium' : 'text-emerald-700 font-medium'}>
                {outOfStock ? 'Hết hàng' : `Còn ${product.stock} sản phẩm`}
              </span>
              <span aria-hidden="true">·</span>
              <span>Bảo hành {product.warrantyMonths} tháng</span>
            </div>

            <p className="mt-4 text-sm text-slate-600 leading-relaxed">{product.description}</p>

            {product.specs.length > 0 && (
              <div className="mt-5 pt-5 border-t border-slate-200">
                <h3 className="text-xs font-semibold text-slate-900 mb-3">Thông số kỹ thuật</h3>
                <ul className="space-y-2">
                  {product.specs.map((spec, idx) => (
                    <li
                      key={idx}
                      className="text-sm text-slate-600 flex items-start gap-2 leading-snug"
                    >
                      <span className="text-slate-400 select-none">–</span>
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-slate-200 space-y-2.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Miễn phí vận chuyển cho đơn từ 1.000.000₫</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Đổi mới trong 7 ngày nếu có lỗi kỹ thuật từ nhà sản xuất</span>
              </div>
            </div>

            {/* Purchase actions */}
            <div className="mt-6 pt-5 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-slate-700">Số lượng</span>
                <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white">
                  <button
                    type="button"
                    disabled={outOfStock || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    aria-label="Giảm số lượng"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-11 text-center text-sm font-mono font-medium tabular-nums">
                    {outOfStock ? 0 : quantity}
                  </span>
                  <button
                    type="button"
                    disabled={outOfStock || quantity >= maxQty}
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="w-10 h-10 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    aria-label="Tăng số lượng"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    onAddToCart(product, quantity, false);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-slate-900 text-slate-900 text-sm font-semibold hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[44px]"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Thêm vào giỏ
                </button>
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    onAddToCart(product, quantity, true);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center px-5 py-3 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer min-h-[44px]"
                >
                  Mua ngay
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
