import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  type CartItem,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type PaymentStatus,
  type Product,
  type ProductFormInput,
} from '../types/store';
import { db, handleFirestoreError, OperationType } from './firebase';
import { generateOrderCode, generateSafeDocId, sanitizeImageUrl, toDateKey } from './format';
import { SEED_ORDERS, SEED_PRODUCTS } from './seedData';

const PRODUCTS_COL = 'products';
const ORDERS_COL = 'orders';
const STORE_META_COL = 'storeMeta';

export async function fetchProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, PRODUCTS_COL), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Product, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PRODUCTS_COL);
  }
}

export async function createProduct(input: ProductFormInput): Promise<Product> {
  const productId = generateSafeDocId('prod');
  const cleanSpecs = input.specs
    .map((s) => s.trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, 8);
  const sku = input.sku.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40) || 'XS-NEW';
  const payload: Record<string, unknown> = {
    name: input.name.trim().slice(0, 120),
    sku,
    category: input.category,
    price: Math.max(1000, Math.min(500_000_000, Math.round(Number(input.price) || 1000))),
    stock: Math.max(0, Math.min(10000, Math.round(Number(input.stock) || 0))),
    imageUrl: sanitizeImageUrl(input.imageUrl).slice(0, 500),
    description: input.description.trim().slice(0, 1500),
    specs: cleanSpecs,
    featured: Boolean(input.featured),
    warrantyMonths: Math.max(0, Math.min(60, Math.round(Number(input.warrantyMonths) || 12))),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.originalPrice && input.originalPrice > 0) {
    payload.originalPrice = Math.max(0, Math.min(500_000_000, Math.round(input.originalPrice)));
  }

  try {
    await setDoc(doc(db, PRODUCTS_COL, productId), payload);
    return {
      id: productId,
      name: payload.name as string,
      sku: payload.sku as string,
      category: input.category,
      price: payload.price as number,
      originalPrice: payload.originalPrice as number | undefined,
      stock: payload.stock as number,
      imageUrl: payload.imageUrl as string,
      description: payload.description as string,
      specs: cleanSpecs,
      featured: payload.featured as boolean,
      warrantyMonths: payload.warrantyMonths as number,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${PRODUCTS_COL}/${productId}`);
  }
}

export async function updateProduct(productId: string, input: ProductFormInput): Promise<void> {
  const cleanSpecs = input.specs
    .map((s) => s.trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, 8);
  const sku = input.sku.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40) || 'XS-ITEM';
  const payload: Record<string, unknown> = {
    name: input.name.trim().slice(0, 120),
    sku,
    category: input.category,
    price: Math.max(1000, Math.min(500_000_000, Math.round(Number(input.price) || 1000))),
    stock: Math.max(0, Math.min(10000, Math.round(Number(input.stock) || 0))),
    imageUrl: sanitizeImageUrl(input.imageUrl).slice(0, 500),
    description: input.description.trim().slice(0, 1500),
    specs: cleanSpecs,
    featured: Boolean(input.featured),
    warrantyMonths: Math.max(0, Math.min(60, Math.round(Number(input.warrantyMonths) || 12))),
    updatedAt: serverTimestamp(),
  };
  if (input.originalPrice && input.originalPrice > 0) {
    payload.originalPrice = Math.max(0, Math.min(500_000_000, Math.round(input.originalPrice)));
  }

  try {
    await updateDoc(doc(db, PRODUCTS_COL, productId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${PRODUCTS_COL}/${productId}`);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, PRODUCTS_COL, productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${PRODUCTS_COL}/${productId}`);
  }
}

export interface PlaceOrderInput {
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  note: string;
  paymentMethod: PaymentMethod;
  cartItems: CartItem[];
  liveProducts: Product[];
}

export async function placeOrder(input: PlaceOrderInput): Promise<Order> {
  const orderId = generateSafeDocId('ord');
  const orderCode = generateOrderCode();
  const cappedItems = input.cartItems.slice(0, 20);
  const items = cappedItems.map((item) => ({
    productId: item.productId,
    name: item.name.slice(0, 140),
    price: Math.max(0, Math.round(item.price)),
    quantity: Math.max(1, Math.min(99, Math.round(item.quantity))),
    imageUrl: sanitizeImageUrl(item.imageUrl).slice(0, 500),
  }));

  const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const totalAmount = subtotal + shippingFee;
  const itemCount = items.reduce((sum, it) => sum + it.quantity, 0);
  const dateKey = toDateKey(new Date());

  const batch = writeBatch(db);
  const orderRef = doc(db, ORDERS_COL, orderId);

  batch.set(orderRef, {
    orderCode,
    userId: input.userId,
    customerName: input.customerName.trim().slice(0, 100),
    customerPhone: input.customerPhone.trim().slice(0, 20),
    customerEmail: input.customerEmail.trim().slice(0, 120),
    shippingAddress: input.shippingAddress.trim().slice(0, 300),
    note: input.note.trim().slice(0, 500),
    paymentMethod: input.paymentMethod,
    paymentStatus: 'pending' as PaymentStatus,
    status: 'pending' as OrderStatus,
    subtotal,
    shippingFee,
    totalAmount,
    itemCount,
    primaryItemName: items[0].name.slice(0, 140),
    items,
    dateKey,
    orderDate: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Decrement stock for matching live products atomically in the same batch
  for (const item of items) {
    const live = input.liveProducts.find((p) => p.id === item.productId);
    if (live && live.stock >= item.quantity) {
      const productRef = doc(db, PRODUCTS_COL, item.productId);
      batch.update(productRef, {
        stock: live.stock - item.quantity,
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
    return {
      id: orderId,
      orderCode,
      userId: input.userId,
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      customerEmail: input.customerEmail.trim(),
      shippingAddress: input.shippingAddress.trim(),
      note: input.note.trim(),
      paymentMethod: input.paymentMethod,
      paymentStatus: 'pending',
      status: 'pending',
      subtotal,
      shippingFee,
      totalAmount,
      itemCount,
      primaryItemName: items[0].name,
      items,
      dateKey,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ORDERS_COL}/${orderId}`);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(
      collection(db, ORDERS_COL),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Order, 'id'>),
    }));
  } catch (error) {
    // Fallback without orderBy if composite index is still building
    try {
      const fallbackQ = query(collection(db, ORDERS_COL), where('userId', '==', uid), limit(50));
      const snap = await getDocs(fallbackQ);
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Order, 'id'>),
      }));
      return list.sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || ''));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, ORDERS_COL);
    }
  }
}

export async function fetchAllOrders(): Promise<Order[]> {
  try {
    const q = query(collection(db, ORDERS_COL), orderBy('orderDate', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Order, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ORDERS_COL);
  }
}

export async function cancelOwnOrder(orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, ORDERS_COL, orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COL}/${orderId}`);
  }
}

export async function adminUpdateOrder(
  orderId: string,
  updates: { status?: OrderStatus; paymentStatus?: PaymentStatus; note?: string }
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.paymentStatus !== undefined) payload.paymentStatus = updates.paymentStatus;
  if (updates.note !== undefined) payload.note = updates.note.trim().slice(0, 500);

  try {
    await updateDoc(doc(db, ORDERS_COL, orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${ORDERS_COL}/${orderId}`);
  }
}

export async function checkSeedMeta(): Promise<{ productsSeeded: boolean; ordersSeeded: boolean }> {
  try {
    const [pSnap, oSnap] = await Promise.all([
      getDoc(doc(db, STORE_META_COL, 'seed_products')),
      getDoc(doc(db, STORE_META_COL, 'seed_orders')),
    ]);
    return {
      productsSeeded: pSnap.exists() && Boolean(pSnap.data()?.seeded),
      ordersSeeded: oSnap.exists() && Boolean(oSnap.data()?.seeded),
    };
  } catch (error) {
    return { productsSeeded: false, ordersSeeded: false };
  }
}

export async function seedDemoProducts(adminUid: string): Promise<void> {
  await syncMissingSeedProducts(adminUid, new Set());
}

export async function syncMissingSeedProducts(
  adminUid: string,
  existingIds: Set<string>
): Promise<number> {
  const missing = SEED_PRODUCTS.filter((p) => !existingIds.has(p.id));
  if (missing.length === 0) return 0;

  const batch = writeBatch(db);
  for (const prod of missing) {
    const ref = doc(db, PRODUCTS_COL, prod.id);
    const data: Record<string, unknown> = {
      name: prod.name,
      sku: prod.sku,
      category: prod.category,
      price: prod.price,
      stock: prod.stock,
      imageUrl: prod.imageUrl,
      description: prod.description,
      specs: prod.specs,
      featured: prod.featured,
      warrantyMonths: prod.warrantyMonths,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (prod.originalPrice) {
      data.originalPrice = prod.originalPrice;
    }
    batch.set(ref, data);
  }
  batch.set(doc(db, STORE_META_COL, 'seed_products'), {
    seeded: true,
    seededBy: adminUid,
    seededAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${PRODUCTS_COL} (seed)`);
  }
}

export async function seedDemoOrders(adminUid: string): Promise<void> {
  const batch = writeBatch(db);
  const now = new Date();
  SEED_ORDERS.forEach((def, idx) => {
    const orderId = `seed_ord_${String(idx + 1).padStart(2, '0')}`;
    const orderDate = new Date(now.getTime() - def.daysAgo * 24 * 60 * 60 * 1000);
    const dateKey = toDateKey(orderDate);
    const subtotal = def.items.reduce((sum, it) => sum + it.price * it.quantity, 0);
    const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const totalAmount = subtotal + shippingFee;
    const itemCount = def.items.reduce((sum, it) => sum + it.quantity, 0);
    const codeDay = dateKey.replace(/-/g, '').slice(2);

    batch.set(doc(db, ORDERS_COL, orderId), {
      orderCode: `XS${codeDay}-M${idx + 1}A`,
      userId: adminUid,
      customerName: def.customerName,
      customerPhone: def.customerPhone,
      customerEmail: def.customerEmail,
      shippingAddress: def.shippingAddress,
      note: def.note,
      paymentMethod: def.paymentMethod,
      paymentStatus: def.paymentStatus,
      status: def.status,
      subtotal,
      shippingFee,
      totalAmount,
      itemCount,
      primaryItemName: def.items[0].name,
      items: def.items,
      dateKey,
      orderDate: Timestamp.fromDate(orderDate),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  batch.set(doc(db, STORE_META_COL, 'seed_orders'), {
    seeded: true,
    seededBy: adminUid,
    seededAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${ORDERS_COL} (seed)`);
  }
}

export async function checkIsAdminInFirestore(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}
