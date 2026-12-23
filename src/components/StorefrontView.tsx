import { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, Search, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import {
  BRAND_OPTIONS,
  CATEGORY_LABELS,
  detectBrand,
  type Product,
  type ProductCategory,
} from '../types/store';
import { formatVND } from '../lib/format';
import { HERO_IMAGE } from '../lib/seedData';
import { SafeImage } from './SafeImage';

interface StorefrontViewProps {
  products: Product[];
  loading: boolean;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

type CategoryFilter = 'all' | ProductCategory;
type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

const FILTER_TABS: { key: CategoryFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'man_hinh', label: 'Màn hình OLED' },
  { key: 'laptop_pc', label: 'Laptop & PC' },
  { key: 'linh_kien', label: 'Linh kiện PC' },
  { key: 'ban_phim', label: 'Bàn phím' },
  { key: 'chuot', label: 'Chuột & Pad' },
  { key: 'am_thanh', label: 'Tai nghe & Audio' },
  { key: 'ghe_ban', label: 'Bàn ghế' },
  { key: 'gia_do', label: 'Giá đỡ' },
  { key: 'luu_tru', label: 'Lưu trữ & Hub' },
  { key: 'mang_wifi', label: 'Mạng & Wi-Fi' },
  { key: 'dung_cu', label: 'Dụng cụ' },
];

interface TournamentSponsor {
  id: string;
  name: string;
  subtitle: string;
  targetCategory: ProductCategory;
  targetLabel: string;
}

const TOURNAMENT_SPONSORS: TournamentSponsor[] = [
  {
    id: 'riot_pacific',
    name: 'Riot VCT Pacific',
    subtitle: 'VALORANT Esports',
    targetCategory: 'man_hinh',
    targetLabel: 'Màn hình OLED',
  },
  {
    id: 'vcs',
    name: 'VCS Championship',
    subtitle: 'Liên Minh Huyền Thoại',
    targetCategory: 'chuot',
    targetLabel: 'Chuột thi đấu',
  },
  {
    id: 'lck',
    name: 'LCK Challengers',
    subtitle: 'Korea Arena Series',
    targetCategory: 'ban_phim',
    targetLabel: 'Bàn phím cơ',
  },
  {
    id: 'esl',
    name: 'ESL Pro League',
    subtitle: 'CS2 Global Circuit',
    targetCategory: 'am_thanh',
    targetLabel: 'Tai nghe & Audio',
  },
  {
    id: 'pgl',
    name: 'PGL Major Series',
    subtitle: 'Pro Stage PC',
    targetCategory: 'laptop_pc',
    targetLabel: 'Laptop & PC',
  },
  {
    id: 'dreamhack',
    name: 'DreamHack Masters',
    subtitle: 'LAN & Creator Expo',
    targetCategory: 'linh_kien',
    targetLabel: 'Linh kiện PC',
  },
];

export function StorefrontView({
  products,
  loading,
  onSelectProduct,
  onQuickAdd,
}: StorefrontViewProps) {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => set.add(detectBrand(p.name)));
    return BRAND_OPTIONS.filter((b) => set.has(b));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      const brand = detectBrand(p.name);
      if (brandFilter !== 'all' && brand !== brandFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name, 'vi');
      return Number(b.featured) - Number(a.featured);
    });
  }, [products, category, brandFilter, searchQuery, sortBy]);

  const scrollToCatalog = () => {
    document.getElementById('san-pham')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* Section 1: Storefront Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 px-4 sm:px-6 lg:px-10 py-12 sm:py-16 lg:py-20 flex flex-col justify-center">
            <p className="text-xs font-semibold text-blue-700 tracking-wide mb-3">
              Cửa hàng phụ kiện &amp; dụng cụ máy tính
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-slate-900 leading-[1.12] text-balance">
              Công cụ chuẩn xác cho bàn làm việc hiện đại
            </h1>
            <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-md">
              Màn hình OLED Gaming 240Hz, Laptop, PC Workstation, linh kiện máy tính, âm thanh,
              bàn ghế công thái học, Wi-Fi 7 và phụ kiện chính hãng từ LG, ASUS, Samsung, Logitech,
              Aula và Apple.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer min-h-[44px]"
              >
                Khám phá sản phẩm
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#cam-ket"
                className="text-sm font-medium text-slate-700 hover:text-slate-900 underline underline-offset-4 decoration-slate-300"
              >
                Chính sách bảo hành
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 bg-slate-100 min-h-[260px] sm:min-h-[360px] lg:min-h-[480px]">
            <SafeImage
              src={HERO_IMAGE}
              alt="Góc bàn làm việc tối giản với bàn phím cơ, chuột không dây, cáp xoắn và giá đỡ laptop"
              fallbackTitle="Xưởng Số Hardware"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Tournament Sponsors & Partners Strip */}
      <section aria-label="Đối tác và tài trợ giải đấu" className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h2 className="text-xs font-semibold text-slate-700">
              Được tài trợ &amp; đồng hành cùng các giải đấu
            </h2>
            <p className="text-xs text-slate-500">
              Chọn giải đấu để xem thiết bị thi đấu tương ứng
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {TOURNAMENT_SPONSORS.map((sponsor) => {
              const active = category === sponsor.targetCategory;
              return (
                <button
                  key={sponsor.id}
                  type="button"
                  onClick={() => {
                    setCategory(sponsor.targetCategory);
                    setBrandFilter('all');
                    scrollToCatalog();
                  }}
                  className={`group text-left px-3.5 py-3 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-white border-blue-700'
                      : 'bg-white/80 border-slate-200 hover:bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <svg
                      viewBox="0 0 16 16"
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-blue-700' : 'text-slate-400 group-hover:text-slate-700'
                      }`}
                      fill="none"
                      aria-hidden="true"
                    >
                      <polygon
                        points="8,1 15,5 15,11 8,15 1,11 1,5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      />
                      <circle cx="8" cy="8" r="2" fill="currentColor" />
                    </svg>
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {sponsor.name}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 truncate pl-[22px]">
                    {sponsor.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2: Featured Product Catalog */}
      <section id="san-pham" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Danh mục sản phẩm
            </h2>
            <p className="text-sm text-slate-600 mt-1 tabular-nums">
              Hiển thị {filteredProducts.length} / {products.length} sản phẩm
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm Logitech, Aula, SKU..."
                className="w-full sm:w-56 pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-700 outline-none min-h-[40px]"
              />
            </div>

            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              aria-label="Lọc theo thương hiệu"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-700 outline-none min-h-[40px] cursor-pointer"
            >
              <option value="all">Tất cả hãng</option>
              {availableBrands.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sắp xếp sản phẩm"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-700 outline-none min-h-[40px] cursor-pointer"
            >
              <option value="featured">Nổi bật nhất</option>
              <option value="price-asc">Giá thấp đến cao</option>
              <option value="price-desc">Giá cao đến thấp</option>
              <option value="name-asc">Tên A–Z</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex items-center gap-1.5 overflow-x-auto lg:flex-wrap lg:overflow-visible pb-2" role="tablist">
          {FILTER_TABS.map((tab) => {
            const active = category === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.key)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[38px] ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-5 w-1/3 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="mt-10 bg-white border border-slate-200 rounded-xl p-12 text-center">
            <h3 className="text-base font-semibold text-slate-900">Không tìm thấy sản phẩm phù hợp</h3>
            <p className="text-sm text-slate-500 mt-1">
              Thử đổi từ khóa tìm kiếm, hãng sản xuất hoặc chọn danh mục khác.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setBrandFilter('all');
                setSearchQuery('');
              }}
              className="mt-5 px-4 py-2 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              Xem tất cả sản phẩm
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
              const brand = detectBrand(product.name);
              return (
                <article
                  key={product.id}
                  className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="block w-full aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer text-left"
                  >
                    <SafeImage
                      src={product.imageUrl}
                      alt={product.name}
                      fallbackTitle={product.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </button>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
                      <span className="font-medium text-slate-700">{brand}</span>
                      <span aria-hidden="true">·</span>
                      <span>{CATEGORY_LABELS[product.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className={outOfStock ? 'text-red-700 font-medium' : product.stock <= 5 ? 'text-amber-700 font-medium' : ''}>
                        {outOfStock
                          ? 'Hết hàng'
                          : product.stock <= 5
                          ? `Còn ${product.stock}`
                          : 'Còn hàng'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="mt-1.5 text-left text-base font-semibold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug line-clamp-2 cursor-pointer"
                    >
                      {product.name}
                    </button>

                    <div className="mt-auto pt-4 flex items-end justify-between gap-3">
                      <div className="flex flex-col">
                        <span className="text-[15px] font-mono font-semibold text-slate-900 tabular-nums">
                          {formatVND(product.price)}
                        </span>
                        {hasDiscount && (
                          <span className="text-xs font-mono text-slate-400 line-through tabular-nums">
                            {formatVND(product.originalPrice!)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => onQuickAdd(product)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px]"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        {outOfStock ? 'Tạm hết' : 'Thêm giỏ'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Commitments Strip */}
      <section id="cam-ket" className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:divide-x md:divide-slate-200">
            <div className="flex items-start gap-4 md:pr-6">
              <ShieldCheck className="w-6 h-6 text-blue-700 shrink-0 mt-0.5 stroke-[1.75]" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">Bảo hành chính hãng 12–36 tháng</h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Tra cứu bảo hành trực tiếp qua mã đơn hàng, hỗ trợ sửa chữa và linh kiện thay thế.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 md:px-6">
              <Truck className="w-6 h-6 text-blue-700 shrink-0 mt-0.5 stroke-[1.75]" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">Miễn phí giao hàng từ 1.000.000₫</h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Đóng gói chống sốc hai lớp, giao nhanh toàn quốc và hỗ trợ kiểm tra ngoại quan.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 md:pl-6">
              <RotateCcw className="w-6 h-6 text-blue-700 shrink-0 mt-0.5 stroke-[1.75]" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">Đổi mới trong 7 ngày đầu</h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Đổi sản phẩm mới tương đương nếu phát sinh lỗi kỹ thuật do nhà sản xuất.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
