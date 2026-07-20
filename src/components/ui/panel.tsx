import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * The Newgrounds-style "portal box": a dark panel with a bold colored header
 * bar. Everything on the site lives inside one of these.
 */
export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "border-ink-700 bg-ink-900 overflow-hidden rounded-lg border shadow-lg shadow-black/30",
        className,
      )}
    >
      {title !== undefined && (
        <header className="border-ink-700 from-brand-700 to-brand-800 flex items-center justify-between gap-3 border-b bg-gradient-to-b px-4 py-2">
          <h2 className="text-brand-100 text-sm font-bold tracking-wide uppercase">{title}</h2>
          {action}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}
