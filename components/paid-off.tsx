import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

type PaidEntry = {
  name: string;
  kind: string;
  line: string;
  url: string;
};

/**
 * Things that went beyond a portfolio piece: a client paid for the work, or
 * strangers paid to keep using it. Deliberately light on numbers — the point is
 * that people found these useful enough to pay for, not a revenue dashboard.
 */
const ENTRIES: PaidEntry[] = [
  {
    name: "Chauhan Sports",
    kind: "Paid client work",
    line: "A brand and storefront for a family sports retailer.",
    url: "https://www.chauhansports.com",
  },
  {
    name: "The Resolute Mind",
    kind: "Paid client work",
    line: "A site that turns curious visitors into bookings.",
    url: "https://www.theresolutemind.in",
  },
  {
    name: "SubPIP",
    kind: "Paying customers",
    line: "Premium captions, bought by people who use them every day.",
    url: "https://subpip.online",
  },
  {
    name: "StillBlock",
    kind: "Paid plans",
    line: "An optional Pro tier on a free privacy tool.",
    url: "https://stillblock.vercel.app",
  },
];

export function PaidOff() {
  return (
    <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2">
      {ENTRIES.map((entry) => (
        <Link
          key={entry.name}
          href={entry.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex min-h-52 flex-col justify-between gap-12 bg-background p-7 transition-colors duration-500 hover:bg-brand/5 md:min-h-60 md:p-9"
        >
          <div className="flex items-start justify-between gap-4">
            <p className="text-xs uppercase tracking-[0.22em] text-brand">{entry.kind}</p>
            <ArrowUpRight className="size-5 shrink-0 text-muted-foreground transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-brand" />
          </div>
          <div>
            <h3 className="text-3xl font-bold leading-none transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 md:text-4xl">
              {entry.name}
            </h3>
            <p className="mt-4 text-lg leading-snug text-muted-foreground">{entry.line}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
