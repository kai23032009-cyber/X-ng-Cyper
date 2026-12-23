import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  type Order,
  type RevenueGranularity,
} from '../../types/store';
import { buildRevenueAnalytics } from '../../lib/analytics';
import { formatCompactVND, formatVND } from '../../lib/format';

interface AdminRevenuePanelProps {
  orders: Order[];
  loading: boolean;
}

const PERIOD_OPTIONS: { key: RevenueGranularity; label: string; subtitle: string }[] = [
  { key: 'day', label: 'Theo ngày', subtitle: '7 ngày gần nhất' },
  { key: 'week', label: 'Theo tuần', subtitle: '8 tuần gần nhất' },
  { key: 'month', label: 'Theo tháng', subtitle: '6 tháng gần nhất' },
];

export function AdminRevenuePanel({ orders, loading }: AdminRevenuePanelProps) {
  const [granularity, setGranularity] = useState<RevenueGranularity>('day');

  const analytics = useMemo(
    () => buildRevenueAnalytics(orders, granularity),
    [orders, granularity]
  );

  const activePeriod = PERIOD_OPTIONS.find((p) => p.key === granularity)!;
  const maxProductRev = Math.max(1, ...analytics.topProducts.map((p) => p.revenue));

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl" />
          ))}
        </div>
        <div className="h-80 bg-white border border-slate-200 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Tổng doanh thu</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatVND(analytics.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Không tính đơn đã hủy</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Đơn hàng hợp lệ</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {analytics.validOrderCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {analytics.paidCount} đã thanh toán · {analytics.cancelledCount} đã hủy
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Giá trị TB / đơn</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {formatVND(analytics.avgOrderValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Trung bình toàn kỳ</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Chờ xác nhận</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-amber-700 tabular-nums">
            {analytics.pendingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Cần xử lý đơn sớm</p>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Biểu đồ doanh thu</h2>
            <p className="text-xs text-slate-500 mt-0.5">{activePeriod.subtitle}</p>
          </div>
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
            role="tablist"
            aria-label="Chu kỳ thống kê doanh thu"
          >
            {PERIOD_OPTIONS.map((opt) => {
              const active = granularity === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setGranularity(opt.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={analytics.series}
              margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#64748B' }}
                axisLine={{ stroke: '#E2E8F0' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatCompactVND(Number(v))}
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                width={54}
              />
              <Tooltip
                cursor={{ fill: '#F1F5F9' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
                formatter={(value: unknown, name: unknown) => {
                  if (name === 'revenue') {
                    return [formatVND(Number(value) || 0), 'Doanh thu'];
                  }
                  return [Number(value) || 0, 'Số đơn'];
                }}
              />
              <Bar
                dataKey="revenue"
                fill="#1D4ED8"
                radius={[4, 4, 0, 0]}
                maxBarSize={48}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Summary table matching the chart */}
        <div className="mt-5 pt-4 border-t border-slate-100 overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[420px]">
            <thead>
              <tr className="text-slate-500 border-b border-slate-100">
                <th className="py-2 font-medium">Kỳ thống kê</th>
                <th className="py-2 font-medium text-right">Số đơn hàng</th>
                <th className="py-2 font-medium text-right">Doanh thu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.series.map((pt) => (
                <tr key={pt.key} className="hover:bg-slate-50">
                  <td className="py-2 font-medium text-slate-900">{pt.label}</td>
                  <td className="py-2 text-right font-mono tabular-nums text-slate-700">
                    {pt.orderCount}
                  </td>
                  <td className="py-2 text-right font-mono tabular-nums font-medium text-slate-900">
                    {formatVND(pt.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom split: Top products & Payment/Status breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <h3 className="text-sm font-bold text-slate-900 pb-4 border-b border-slate-100">
            Sản phẩm bán chạy
          </h3>
          {analytics.topProducts.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Chưa có dữ liệu đơn hàng để thống kê sản phẩm bán chạy.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 mt-2">
              {analytics.topProducts.map((item) => (
                <li key={item.productId} className="py-3">
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="font-medium text-slate-900 truncate">{item.name}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                      {formatVND(item.revenue)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-3">
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-700 rounded-full"
                        style={{ width: `${Math.max(4, (item.revenue / maxProductRev) * 100)}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-500 font-mono tabular-nums shrink-0">
                      {item.quantity} đã bán
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
          <div>
            <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">
              Theo phương thức thanh toán
            </h3>
            <ul className="divide-y divide-slate-100 mt-1">
              {analytics.byPaymentMethod.map((entry) => (
                <li key={entry.method} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium text-slate-900">
                      {PAYMENT_METHOD_LABELS[entry.method]}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">{entry.count} đơn hàng</p>
                  </div>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatVND(entry.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">
              Trạng thái xử lý đơn
            </h3>
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
              {analytics.statusCounts.map((s) => (
                <li key={s.status} className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                  <p className="text-xs text-slate-500 truncate">{ORDER_STATUS_LABELS[s.status]}</p>
                  <p className="text-lg font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                    {s.count}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
