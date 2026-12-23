/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import type { AppView, CartItem, Product } from './types/store';
import { fetchProducts } from './lib/firestoreService';
import { SEED_PRODUCTS } from './lib/seedData';
import { AuthProvider } from './components/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { StorefrontView } from './components/StorefrontView';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { MyOrdersView } from './components/MyOrdersView';
import { AdminDashboard } from './components/admin/AdminDashboard';

const CART_STORAGE_KEY = 'xuongso_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function StoreApp() {
  const [view, setView] = useState<AppView>('store');
  const [liveProducts, setLiveProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const list = await fetchProducts();
      setLiveProducts(list);
    } catch {
      setLiveProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  const usingPreviewCatalog = !loadingProducts && liveProducts.length === 0;
  const displayProducts: Product[] = usingPreviewCatalog
    ? SEED_PRODUCTS.map((p) => ({ ...p }))
    : liveProducts;

  const cartCount = cart.reduce((sum, it) => sum + it.quantity, 0);

  const handleNavigate = (nextView: AppView, anchorId?: string) => {
    setView(nextView);
    if (anchorId) {
      setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddToCart = (product: Product, quantity = 1, openCheckout = false) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((it) => it.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((it) =>
          it.productId === product.id ? { ...it, quantity: nextQty, maxStock: product.stock } : it
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          category: product.category,
          price: product.price,
          imageUrl: product.imageUrl,
          quantity: Math.min(product.stock, quantity),
          maxStock: product.stock,
        },
      ];
    });

    if (openCheckout) {
      setCheckoutOpen(true);
    } else {
      showToast(`Đã thêm "${product.name}" vào giỏ hàng`);
    }
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) => {
          if (it.productId !== productId) return it;
          const nextQty = it.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...it, quantity: Math.min(it.maxStock, nextQty) };
        })
        .filter((it): it is CartItem => it !== null)
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCart((prev) => prev.filter((it) => it.productId !== productId));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  const handleOrderSuccess = () => {
    setCart([]);
    void loadProducts();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        currentView={view}
        cartCount={cartCount}
        onNavigate={handleNavigate}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {view === 'store' && (
          <StorefrontView
            products={displayProducts}
            loading={loadingProducts}
            onSelectProduct={setSelectedProduct}
            onQuickAdd={(p) => handleAddToCart(p, 1, false)}
          />
        )}

        {view === 'my-orders' && (
          <MyOrdersView onBackToStore={() => handleNavigate('store', 'san-pham')} />
        )}

        {view === 'admin' && (
          <AdminDashboard
            products={liveProducts}
            usingPreviewCatalog={usingPreviewCatalog}
            onRefreshProducts={loadProducts}
            onBackToStore={() => handleNavigate('store')}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        liveProducts={liveProducts}
        usingPreviewCatalog={usingPreviewCatalog}
        onClose={() => setCheckoutOpen(false)}
        onOrderSuccess={handleOrderSuccess}
        onOpenAdmin={() => handleNavigate('admin')}
      />

      {/* Non-blocking cart feedback toast */}
      {toast && (
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0 z-50 bg-slate-900 text-white text-xs sm:text-sm font-medium px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 max-w-[92vw]"
          role="status"
          aria-live="polite"
        >
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StoreApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
