import { formatPrice } from "@/lib/utils";

/**
 * A small server-rendered bar chart. No charting library — it is a handful of
 * divs, which keeps the admin bundle small.
 */
export function RevenueChart({
  data,
}: {
  data: { date: string; revenue: number; orders: number }[];
}) {
  const max = Math.max(1, ...data.map((point) => point.revenue));
  const total = data.reduce((sum, point) => sum + point.revenue, 0);

  return (
    <div className="border border-taupe bg-white p-5">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[16px]">Revenue, last {data.length} days</h2>
        <p className="text-[13px] text-charcoal">
          Total <span className="font-medium text-espresso">{formatPrice(total)}</span>
        </p>
      </div>

      <div className="flex h-40 items-end gap-1.5" role="img" aria-label={`Daily revenue for the last ${data.length} days`}>
        {data.map((point) => {
          const height = point.revenue === 0 ? 2 : Math.max(4, (point.revenue / max) * 100);
          return (
            <div key={point.date} className="group relative flex flex-1 flex-col items-center justify-end">
              <div
                className="w-full bg-espresso/85 transition-colors group-hover:bg-espresso"
                style={{ height: `${height}%` }}
              />
              <span className="pointer-events-none absolute bottom-full mb-1.5 hidden whitespace-nowrap border border-taupe bg-white px-2 py-1 text-[11px] text-espresso shadow-[var(--shadow-soft)] group-hover:block">
                {new Date(point.date).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}
                {" · "}
                {formatPrice(point.revenue)}
                {" · "}
                {point.orders} order{point.orders === 1 ? "" : "s"}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex justify-between text-[11px] text-charcoal-light">
        <span>{new Date(data[0]?.date ?? Date.now()).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}</span>
        <span>{new Date(data[data.length - 1]?.date ?? Date.now()).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}</span>
      </div>
    </div>
  );
}
