import { commerceConfig } from "@/config/site";
import { formatPrice } from "@/lib/utils";

const messages = [
  `Free delivery on orders over ${formatPrice(commerceConfig.freeShippingThreshold)}`,
  "Easy 7 day exchange on unworn pieces",
  "New season arrivals now in store",
];

/** Thin marquee-free announcement strip above the header. */
export function AnnouncementBar() {
  return (
    <div className="bg-espresso text-ivory">
      <div className="container-amsah flex h-9 items-center justify-center gap-8 overflow-hidden">
        {messages.map((message, index) => (
          <p
            key={message}
            className={
              "whitespace-nowrap text-[11px] tracking-[0.14em] uppercase " +
              (index === 0 ? "" : index === 1 ? "hidden md:block" : "hidden xl:block")
            }
          >
            {message}
          </p>
        ))}
      </div>
    </div>
  );
}
