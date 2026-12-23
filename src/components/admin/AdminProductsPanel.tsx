import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  type Product,
  type ProductCategory,
  type ProductFormInput,
} from '../../types/store';
import { formatVND } from '../../lib/format';
import { PRODUCT_IMAGES } from '../../lib/seedData';
import { createProduct, deleteProduct, updateProduct } from '../../lib/firestoreService';
import { SafeImage } from '../SafeImage';

interface AdminProductsPanelProps {
  products: Product[];
  onRefresh: () => Promise<void>;
}

const IMAGE_PRESETS = [
  { label: 'Đèn kẹp màn hình', url: PRODUCT_IMAGES.lightBar },
  { label: 'Ổ cắm sạc GaN 65W', url: PRODUCT_IMAGES.ganPowerstrip },
  { label: 'Máy thổi bụi điện', url: PRODUCT_IMAGES.airDuster },
  { label: 'Khay đi dây gầm bàn', url: PRODUCT_IMAGES.cableOrganizer },
  { label: 'Bộ vệ sinh 7-in-1', url: PRODUCT_IMAGES.cleaningKit7in1 },
  { label: 'Thảm sửa PC từ tính', url: PRODUCT_IMAGES.repairMat },
  { label: 'RAM DDR3 / DDR4', url: PRODUCT_IMAGES.ramDdr34 },
  { label: 'RAM DDR5 Kit', url: PRODUCT_IMAGES.ramDdr5 },
  { label: 'SSD M.2 NVMe', url: PRODUCT_IMAGES.ssdNvme },
  { label: 'Tản nhiệt khí tháp đôi', url: PRODUCT_IMAGES.airCooler },
  { label: 'Tản nhiệt nước AIO 360', url: PRODUCT_IMAGES.aioCooler },
  { label: 'Vỏ case Mid-Tower', url: PRODUCT_IMAGES.pcCaseEmpty },
  { label: 'PC Gaming Trắng', url: PRODUCT_IMAGES.pcWhite },
  { label: 'PC Flagship 4090', url: PRODUCT_IMAGES.pcFlagship },
  { label: 'PC Mini-ITX SFF', url: PRODUCT_IMAGES.pcSff },
  { label: 'PC Văn phòng gọn', url: PRODUCT_IMAGES.pcOffice },
  { label: 'PC All-in-One 27"', url: PRODUCT_IMAGES.pcAllInOne },
  { label: 'Mini PC Studio Pro', url: PRODUCT_IMAGES.pcStudioMini },
  { label: 'Màn hình OLED phẳng 27"', url: PRODUCT_IMAGES.oledFlat },
  { label: 'Màn hình OLED cong 34"', url: PRODUCT_IMAGES.oledCurved },
  { label: 'Tai nghe không dây', url: PRODUCT_IMAGES.gamingHeadset },
  { label: 'Micro & Loa Studio', url: PRODUCT_IMAGES.micSpeakers },
  { label: 'Ghế công thái học', url: PRODUCT_IMAGES.ergoChair },
  { label: 'Router Wi-Fi 7', url: PRODUCT_IMAGES.wifi7Router },
  { label: 'Laptop Ultrabook', url: PRODUCT_IMAGES.laptopUltrabook },
  { label: 'Laptop Gaming', url: PRODUCT_IMAGES.laptopGaming },
  { label: 'PC Workstation', url: PRODUCT_IMAGES.pcTower },
  { label: 'Card đồ họa (GPU)', url: PRODUCT_IMAGES.gpuCard },
  { label: 'Mainboard & CPU', url: PRODUCT_IMAGES.cpuMobo },
  { label: 'RAM DDR5 & Nguồn', url: PRODUCT_IMAGES.ramPsu },
  { label: 'Aula F75 (Xanh băng)', url: PRODUCT_IMAGES.aulaF75 },
  { label: 'Keychron Q1 (Navy)', url: PRODUCT_IMAGES.keychronNavy },
  { label: 'Bàn phím K75 (Xám)', url: PRODUCT_IMAGES.keyboard },
  { label: 'Logitech MX Master', url: PRODUCT_IMAGES.ergoMaster },
  { label: 'Logitech Superlight (Trắng)', url: PRODUCT_IMAGES.whiteEsports },
  { label: 'Chuột gaming đen', url: PRODUCT_IMAGES.blackGamingMouse },
  { label: 'Chuột M4 Dock', url: PRODUCT_IMAGES.mouse },
  { label: 'Giá đỡ & Arm', url: PRODUCT_IMAGES.monitorStand },
  { label: 'Hub USB-C & SSD', url: PRODUCT_IMAGES.ssdHub },
  { label: 'SSD Samsung & Tua vít điện', url: PRODUCT_IMAGES.portableSsdTool },
  { label: 'Bộ tua vít 32 mũi', url: PRODUCT_IMAGES.toolkit },
  { label: 'Setup bàn làm việc', url: PRODUCT_IMAGES.hero },
];

const EMPTY_FORM: ProductFormInput = {
  name: '',
  sku: '',
  category: 'ban_phim',
  price: 500000,
  originalPrice: undefined,
  stock: 10,
  imageUrl: PRODUCT_IMAGES.keyboard,
  description: '',
  specs: [],
  featured: false,
  warrantyMonths: 12,
};

export function AdminProductsPanel({ products, onRefresh }: AdminProductsPanelProps) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | ProductCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormInput>(EMPTY_FORM);
  const [specsText, setSpecsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
  }, [products, search, catFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setSpecsText('');
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      price: p.price,
      originalPrice: p.originalPrice,
      stock: p.stock,
      imageUrl: p.imageUrl,
      description: p.description,
      specs: p.specs,
      featured: p.featured,
      warrantyMonths: p.warrantyMonths,
    });
    setSpecsText(p.specs.join('\n'));
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (form.name.trim().length < 2) {
      setErrorMsg('Tên sản phẩm phải có ít nhất 2 ký tự.');
      return;
    }
    if (!/^[A-Za-z0-9_-]{2,40}$/.test(form.sku.trim())) {
      setErrorMsg('Mã SKU chỉ gồm chữ, số, gạch nối (-) hoặc gạch dưới (_).');
      return;
    }
    if (form.price < 1000) {
      setErrorMsg('Giá bán phải từ 1.000₫ trở lên.');
      return;
    }

    const input: ProductFormInput = {
      ...form,
      specs: specsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 8),
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateProduct(editingId, input);
      } else {
        await createProduct(input);
      }
      await onRefresh();
      setModalOpen(false);
    } catch {
      setErrorMsg('Không thể lưu sản phẩm. Vui lòng kiểm tra thông tin và quyền quản trị.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteProduct(confirmDelete.id);
      await onRefresh();
      setConfirmDelete(null);
    } catch {
      setErrorMsg('Không thể xóa sản phẩm lúc này.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên sản phẩm hoặc mã SKU..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'all' | ProductCategory)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none bg-white cursor-pointer"
          >
            <option value="all">Tất cả danh mục</option>
            {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
        >
          <Plus className="w-4 h-4" />
          Thêm sản phẩm
        </button>
      </div>

      {/* Product table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900">Chưa có sản phẩm nào phù hợp</p>
            <p className="text-xs text-slate-500 mt-1">
              Thêm sản phẩm mới hoặc nạp dữ liệu mẫu từ thanh công cụ phía trên.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[700px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-medium">Sản phẩm</th>
                  <th className="py-3 px-4 font-medium">Danh mục</th>
                  <th className="py-3 px-4 font-medium text-right">Giá bán</th>
                  <th className="py-3 px-4 font-medium text-right">Tồn kho</th>
                  <th className="py-3 px-4 font-medium text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={p.imageUrl}
                          alt={p.name}
                          fallbackTitle={p.sku}
                          className="w-12 h-10 rounded-md object-cover bg-slate-100 border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate max-w-[280px]">
                            {p.name}
                          </p>
                          <p className="text-xs text-slate-500 font-mono">
                            {p.sku}
                            {p.featured ? ' · Nổi bật' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{CATEGORY_LABELS[p.category]}</td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-slate-900 tabular-nums">
                      {formatVND(p.price)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      <span
                        className={
                          p.stock === 0
                            ? 'text-red-700 font-semibold'
                            : p.stock <= 5
                            ? 'text-amber-700 font-semibold'
                            : 'text-slate-900'
                        }
                      >
                        {p.stock}
                        {p.stock === 0 ? ' (Hết)' : p.stock <= 5 ? ' (Ít)' : ''}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-2 rounded-md text-slate-600 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                          aria-label={`Sửa ${p.name}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(p)}
                          className="p-2 rounded-md text-slate-600 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                          aria-label={`Xóa ${p.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white w-full max-w-2xl max-h-[92vh] rounded-xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm mới'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-4">
              {errorMsg && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {errorMsg}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tên sản phẩm *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mã SKU *</label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    placeholder="XS-KB-001"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:border-blue-700 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Danh mục</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ProductCategory })
                    }
                    className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Giá bán (₫) *
                  </label>
                  <input
                    type="number"
                    min={1000}
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Giá gốc (₫)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.originalPrice ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        originalPrice: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tồn kho *</label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bảo hành (tháng)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={form.warrantyMonths}
                    onChange={(e) => setForm({ ...form, warrantyMonths: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2 pt-4">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                      className="w-4 h-4 accent-blue-700"
                    />
                    Đánh dấu là sản phẩm nổi bật
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Ảnh sản phẩm (chọn mẫu hoặc dán URL HTTPS)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setForm({ ...form, imageUrl: preset.url })}
                      className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                        form.imageUrl === preset.url
                          ? 'border-blue-700 bg-blue-50 text-blue-800 font-medium'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  maxLength={500}
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="/src/assets/images/... hoặc https://..."
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mô tả sản phẩm
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Thông số kỹ thuật (mỗi dòng 1 mục, tối đa 8 dòng)
                </label>
                <textarea
                  rows={4}
                  value={specsText}
                  onChange={(e) => setSpecsText(e.target.value)}
                  placeholder={'Kết nối: USB-C / Bluetooth 5.1\nBảo hành: 24 tháng'}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg resize-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="bg-white max-w-sm w-full rounded-xl border border-slate-200 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900">Xác nhận xóa sản phẩm</h3>
            <p className="text-sm text-slate-600 mt-2">
              Bạn có chắc chắn muốn xóa{' '}
              <span className="font-semibold text-slate-900">{confirmDelete.name}</span> khỏi danh
              mục?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'Đang xóa...' : 'Xóa sản phẩm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
