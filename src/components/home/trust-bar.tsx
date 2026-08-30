import { Truck, RefreshCw, ShieldCheck, MessageCircle } from "lucide-react";
import { commerceConfig } from "@/config/site";
import { formatPrice } from "@/lib/utils";

const points = [
  {
    icon: Truck,
    title: "Free delivery",
    body: `On every order over ${formatPrice(commerceConfig.freeShippingThreshold)}, nationwide.`,
  },
  {
    icon: RefreshCw,
    title: "Easy exchange",
    body: "Seven days to exchange anything unworn, with tags attached.",
  },
  {
    icon: ShieldCheck,
    title: "Pay on delivery",
    body: "Cash on delivery available across Pakistan.",
  },
  {
    icon: MessageCircle,
    title: "Here to help",
    body: "Message us on WhatsApp for sizing and fabric questions.",
  },
];

export function TrustBar() {
  return (
    <section aria-label="Why shop with AMSAH" className="border-y border-taupe bg-white">
      <div className="container-amsah grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        {points.map(({ icon: Icon, title, body }) => (
          <div key={title} className="flex gap-3.5">
            <Icon aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-gold" strokeWidth={1.5} />
            <div>
              <h3 className="font-sans text-[13px] font-medium uppercase tracking-[0.1em] text-espresso">
                {title}
              </h3>
              <p className="mt-1 text-[13px] leading-relaxed text-charcoal">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
