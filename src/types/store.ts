import type { Timestamp } from 'firebase/firestore';

export type ProductCategory =
  | 'man_hinh'
  | 'laptop_pc'
  | 'linh_kien'
  | 'ban_phim'
  | 'chuot'
  | 'am_thanh'
  | 'ghe_ban'
  | 'gia_do'
  | 'luu_tru'
  | 'mang_wifi'
  | 'dung_cu';

export type PaymentMethod = 'vietqr' | 'card' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'refunded';
export type OrderStatus = 'pending' | 'confirmed' | 'shipping' | 'completed' | 'cancelled';

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  stock: number;
  imageUrl: string;
  description: string;
  specs: string[];
  featured: boolean;
  warrantyMonths: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProductFormInput {
  name: string;
  sku: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  stock: number;
  imageUrl: string;
  description: string;
  specs: string[];
  featured: boolean;
  warrantyMonths: number;
}

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  category: ProductCategory;
  price: number;
  imageUrl: string;
  quantity: number;
  maxStock: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderCode: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: string;
  note: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  itemCount: number;
  primaryItemName: string;
  items: OrderItem[];
  dateKey: string;
  orderDate?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type RevenueGranularity = 'day' | 'week' | 'month';
export type AppView = 'store' | 'my-orders' | 'admin';

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  man_hinh: 'Màn hình OLED',
  laptop_pc: 'Laptop & PC',
  linh_kien: 'Linh kiện PC',
  ban_phim: 'Bàn phím',
  chuot: 'Chuột & Pad',
  am_thanh: 'Tai nghe & Audio',
  ghe_ban: 'Bàn ghế ergonomic',
  gia_do: 'Giá đỡ màn hình',
  luu_tru: 'Lưu trữ & Hub',
  mang_wifi: 'Mạng & Wi-Fi',
  dung_cu: 'Dụng cụ & Tiện ích',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  vietqr: 'Chuyển khoản QR',
  card: 'Thẻ ATM / Quốc tế',
  cod: 'Thanh toán khi nhận hàng',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Chờ thanh toán',
  paid: 'Đã thanh toán',
  refunded: 'Đã hoàn tiền',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao hàng',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

export const FREE_SHIPPING_THRESHOLD = 1_000_000;
export const STANDARD_SHIPPING_FEE = 30_000;
export const ADMIN_BOOTSTRAP_EMAIL = 'kai23032009@gmail.com';

export const BRAND_OPTIONS = [
  'LG',
  'Dell',
  'Apple',
  'ASUS',
  'Lenovo',
  'Logitech',
  'Aula',
  'Keychron',
  'Akko',
  'Razer',
  'AMD',
  'Intel',
  'MSI',
  'Corsair',
  'Kingston',
  'G.Skill',
  'Samsung',
  'WD',
  'Noctua',
  'NZXT',
  'HyperX',
  'Sony',
  'Shure',
  'Sihoo',
  'Epione',
  'TP-Link',
  'UGREEN',
  'Arctic',
  'Xiaomi',
  'Human Motion',
  'Xưởng Số',
] as const;

export function detectBrand(name: string): string {
  const lower = name.toLowerCase();
  for (const brand of BRAND_OPTIONS) {
    if (brand === 'Xưởng Số') continue;
    if (lower.includes(brand.toLowerCase())) {
      return brand;
    }
  }
  return 'Xưởng Số';
}
