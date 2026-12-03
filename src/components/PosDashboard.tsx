import type { SessionUser } from "@/lib/session";

const METRICS = [
  { label: "Today's Sales", value: "₱18,420.00", detail: "+12.4% vs yesterday" },
  { label: "Orders Completed", value: "142", detail: "Avg prep 4m 10s" },
  { label: "Average Ticket", value: "₱129.72", detail: "1.8 items / order" },
  { label: "Pending Queue", value: "6", detail: "2 dine-in · 4 takeout" },
];

const RECENT_ORDERS = [
  {
    id: "ORD-1048",
    customer: "J. Santos (HR)",
    items: "Pork Sisig Meal, Iced Tea",
    payment: "Employee Charge",
    total: "₱145.00",
    status: "Preparing",
  },
  {
    id: "ORD-1047",
    customer: "Walk-in #14",
    items: "Chicken Adobo, Extra Rice",
    payment: "Cash",
    total: "₱120.00",
    status: "Completed",
  },
  {
    id: "ORD-1046",
    customer: "M. Reyes (IT)",
    items: "Brewed Coffee, Ensaymada",
    payment: "GCash",
    total: "₱95.00",
    status: "Completed",
  },
  {
    id: "ORD-1045",
    customer: "A. Cruz (Finance)",
    items: "Beef Tapa Silog, Bottled Water",
    payment: "Employee Charge",
    total: "₱155.00",
    status: "Completed",
  },
  {
    id: "ORD-1044",
    customer: "Walk-in #13",
    items: "Pancit Canton, Turon (2)",
    payment: "Cash",
    total: "₱110.00",
    status: "Completed",
  },
];

const LOW_STOCK = [
  { item: "Brewed Coffee Beans", remaining: "4 servings", threshold: "Min 15" },
  { item: "Bottled Water (500ml)", remaining: "9 pcs", threshold: "Min 24" },
  { item: "Pork Sisig Tray", remaining: "3 orders", threshold: "Min 10" },
];

const SHIFT_BREAKDOWN = [
  { method: "Cash", amount: "₱7,840.00", count: "68 orders" },
  { method: "Employee Charge", amount: "₱6,910.00", count: "49 orders" },
  { method: "GCash / QR", amount: "₱3,670.00", count: "25 orders" },
];

export default function PosDashboard({ user }: { user: SessionUser }) {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#6E6C66]">
            Overview · Terminal 01
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141413]">
            Dashboard
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 rounded-md border border-[#E4E2DC] bg-white px-3 py-1.5 font-mono text-xs text-[#6E6C66]">
            <span>Operator:</span>
            <span className="text-[#141413] font-medium">{user.fullName}</span>
          </div>
          <button
            type="button"
            className="rounded-md bg-[#141413] px-4 py-2 text-sm font-medium text-white hover:bg-[#2B2B28] transition-colors cursor-pointer"
          >
            New Order
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section
        aria-label="Daily metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-[#E4E2DC] rounded-lg bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#E4E2DC] overflow-hidden"
      >
        {METRICS.map((metric) => (
          <div key={metric.label} className="p-5">
            <p className="text-xs font-medium text-[#6E6C66]">{metric.label}</p>
            <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-[#141413]">
              {metric.value}
            </p>
            <p className="mt-1.5 text-xs text-[#6E6C66]">{metric.detail}</p>
          </div>
        ))}
      </section>

      {/* Main Operational Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Orders Table */}
        <section className="xl:col-span-8 rounded-lg border border-[#E4E2DC] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E4E2DC] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#141413]">
              Recent Orders
            </h2>
            <span className="font-mono text-[11px] text-[#6E6C66]">
              LATEST 5
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E2DC] bg-[#FAF9F6] text-[11px] font-mono uppercase tracking-wider text-[#6E6C66]">
                  <th className="py-2.5 pl-5 pr-3 font-medium">Order</th>
                  <th className="py-2.5 px-3 font-medium">Customer</th>
                  <th className="py-2.5 px-3 font-medium">Items</th>
                  <th className="py-2.5 px-3 font-medium">Payment</th>
                  <th className="py-2.5 px-3 font-medium text-right">Total</th>
                  <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE6] text-sm">
                {RECENT_ORDERS.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-[#FAF9F6] transition-colors"
                  >
                    <td className="py-3 pl-5 pr-3 font-mono text-xs font-medium text-[#141413] whitespace-nowrap">
                      {order.id}
                    </td>
                    <td className="py-3 px-3 text-[#141413] whitespace-nowrap">
                      {order.customer}
                    </td>
                    <td className="py-3 px-3 text-[#6E6C66] max-w-[220px] truncate">
                      {order.items}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#6E6C66] whitespace-nowrap">
                      {order.payment}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs font-medium text-[#141413] text-right whitespace-nowrap">
                      {order.total}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                      <span
                        className={`inline-block rounded px-2 py-0.5 font-mono text-[11px] font-medium ${
                          order.status === "Preparing"
                            ? "bg-[#FDF2EE] text-[#B8411D] border border-[#F2CFC2]"
                            : "bg-[#F3F2EE] text-[#4E4C47] border border-[#E4E2DC]"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Operational Rail */}
        <div className="xl:col-span-4 space-y-6">
          {/* Payment Breakdown */}
          <section className="rounded-lg border border-[#E4E2DC] bg-white overflow-hidden">
            <div className="border-b border-[#E4E2DC] px-5 py-3.5 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#141413]">
                Shift Tender Summary
              </h2>
              <span className="font-mono text-[11px] text-[#6E6C66]">
                OPEN
              </span>
            </div>
            <div className="divide-y divide-[#EFECE6]">
              {SHIFT_BREAKDOWN.map((row) => (
                <div
                  key={row.method}
                  className="px-5 py-3 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-[#141413]">
                      {row.method}
                    </p>
                    <p className="text-xs text-[#6E6C66]">{row.count}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#141413]">
                    {row.amount}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Low Stock Alerts */}
          <section className="rounded-lg border border-[#E4E2DC] bg-white overflow-hidden">
            <div className="border-b border-[#E4E2DC] px-5 py-3.5 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#141413]">
                Low Stock
              </h2>
              <span className="font-mono text-[11px] text-[#C84B24]">
                {LOW_STOCK.length} ITEMS
              </span>
            </div>
            <div className="divide-y divide-[#EFECE6]">
              {LOW_STOCK.map((entry) => (
                <div
                  key={entry.item}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#141413]">
                      {entry.item}
                    </p>
                    <p className="text-xs text-[#6E6C66]">{entry.threshold}</p>
                  </div>
                  <span className="font-mono text-xs font-medium text-[#B8411D] whitespace-nowrap">
                    {entry.remaining}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
