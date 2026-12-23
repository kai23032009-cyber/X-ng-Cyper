import type { Order, PaymentMethod, RevenueGranularity } from '../types/store';
import { formatDateShortVN, getStartOfWeek, parseDateKey, toDateKey } from './format';

export interface RevenuePoint {
  key: string;
  label: string;
  revenue: number;
  orderCount: number;
}

export interface TopProductStat {
  productId: string;
  name: string;
  quantity: number;
  revenue: number;
}

export interface AnalyticsSummary {
  totalRevenue: number;
  validOrderCount: number;
  cancelledCount: number;
  pendingCount: number;
  paidCount: number;
  avgOrderValue: number;
  series: RevenuePoint[];
  topProducts: TopProductStat[];
  byPaymentMethod: { method: PaymentMethod; count: number; revenue: number }[];
  statusCounts: { status: Order['status']; count: number }[];
}

function getOrderDateObj(order: Order): Date {
  if (order.orderDate && typeof order.orderDate.toDate === 'function') {
    return order.orderDate.toDate();
  }
  if (order.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(order.dateKey)) {
    return parseDateKey(order.dateKey);
  }
  if (order.createdAt && typeof order.createdAt.toDate === 'function') {
    return order.createdAt.toDate();
  }
  return new Date();
}

export function buildRevenueAnalytics(
  orders: Order[],
  granularity: RevenueGranularity
): AnalyticsSummary {
  const validOrders = orders.filter((o) => o.status !== 'cancelled');
  const cancelledCount = orders.filter((o) => o.status === 'cancelled').length;
  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const paidCount = validOrders.filter((o) => o.paymentStatus === 'paid').length;
  const totalRevenue = validOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
  const avgOrderValue = validOrders.length > 0 ? totalRevenue / validOrders.length : 0;

  const now = new Date();
  const buckets = new Map<string, RevenuePoint>();

  if (granularity === 'day') {
    // 7 recent calendar days
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = toDateKey(d);
      buckets.set(key, {
        key,
        label: formatDateShortVN(key),
        revenue: 0,
        orderCount: 0,
      });
    }
    for (const order of validOrders) {
      const d = getOrderDateObj(order);
      const key = toDateKey(d);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.revenue += order.totalAmount || 0;
        bucket.orderCount += 1;
      }
    }
  } else if (granularity === 'week') {
    // 8 recent ISO weeks (starting Monday)
    const currentWeekStart = getStartOfWeek(now);
    for (let i = 7; i >= 0; i--) {
      const ws = new Date(
        currentWeekStart.getFullYear(),
        currentWeekStart.getMonth(),
        currentWeekStart.getDate() - i * 7
      );
      const key = toDateKey(ws);
      buckets.set(key, {
        key,
        label: `Tuần ${formatDateShortVN(key)}`,
        revenue: 0,
        orderCount: 0,
      });
    }
    for (const order of validOrders) {
      const ws = getStartOfWeek(getOrderDateObj(order));
      const key = toDateKey(ws);
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.revenue += order.totalAmount || 0;
        bucket.orderCount += 1;
      }
    }
  } else {
    // 6 recent calendar months
    for (let i = 5; i >= 0; i--) {
      const md = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${md.getFullYear()}-${String(md.getMonth() + 1).padStart(2, '0')}`;
      buckets.set(key, {
        key,
        label: `T${md.getMonth() + 1}/${String(md.getFullYear()).slice(-2)}`,
        revenue: 0,
        orderCount: 0,
      });
    }
    for (const order of validOrders) {
      const d = getOrderDateObj(order);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const bucket = buckets.get(key);
      if (bucket) {
        bucket.revenue += order.totalAmount || 0;
        bucket.orderCount += 1;
      }
    }
  }

  // Top products
  const prodMap = new Map<string, TopProductStat>();
  for (const order of validOrders) {
    for (const item of order.items || []) {
      const existing = prodMap.get(item.productId) || {
        productId: item.productId,
        name: item.name,
        quantity: 0,
        revenue: 0,
      };
      existing.quantity += item.quantity || 0;
      existing.revenue += (item.price || 0) * (item.quantity || 0);
      prodMap.set(item.productId, existing);
    }
  }
  const topProducts = Array.from(prodMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  // Payment breakdown
  const methodMap = new Map<PaymentMethod, { count: number; revenue: number }>([
    ['vietqr', { count: 0, revenue: 0 }],
    ['card', { count: 0, revenue: 0 }],
    ['cod', { count: 0, revenue: 0 }],
  ]);
  for (const order of validOrders) {
    const entry = methodMap.get(order.paymentMethod);
    if (entry) {
      entry.count += 1;
      entry.revenue += order.totalAmount || 0;
    }
  }
  const byPaymentMethod = Array.from(methodMap.entries()).map(([method, val]) => ({
    method,
    ...val,
  }));

  // Status counts
  const statusOrder: Order['status'][] = [
    'pending',
    'confirmed',
    'shipping',
    'completed',
    'cancelled',
  ];
  const statusCounts = statusOrder.map((status) => ({
    status,
    count: orders.filter((o) => o.status === status).length,
  }));

  return {
    totalRevenue,
    validOrderCount: validOrders.length,
    cancelledCount,
    pendingCount,
    paidCount,
    avgOrderValue,
    series: Array.from(buckets.values()),
    topProducts,
    byPaymentMethod,
    statusCounts,
  };
}
