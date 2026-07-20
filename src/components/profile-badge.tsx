import type { Profile } from "@/lib/profiles";
import { cn } from "@/lib/utils";

/** #rrggbb + alpha (0–1) → 8-digit hex. Colors come from <input type="color">. */
function withAlpha(hex: string, alpha: number): string {
  return (
    hex +
    Math.round(alpha * 255)
      .toString(16)
      .padStart(2, "0")
  );
}

const baseClasses =
  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-bold";

/** A member's colored name tag, in whatever color they picked. */
export function ProfileBadge({ profile, className }: { profile: Profile; className?: string }) {
  return (
    <span
      className={cn(baseClasses, className)}
      style={{
        color: profile.color,
        borderColor: withAlpha(profile.color, 0.4),
        backgroundColor: withAlpha(profile.color, 0.15),
      }}
    >
      <span className="size-1.5 rounded-full" style={{ backgroundColor: profile.color }} />
      {profile.display_name}
    </span>
  );
}

/**
 * Clickable member tag. Lit up in the member's color when active, dimmed
 * when not. Used for toggling interest and for the member filter.
 */
export function ProfileChip({
  profile,
  active,
  onClick,
  title,
}: {
  profile: Profile;
  active: boolean;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={cn(
        baseClasses,
        "cursor-pointer transition-all",
        !active && "border-ink-600 text-ink-300 opacity-50 hover:opacity-100",
      )}
      style={
        active
          ? {
              color: profile.color,
              borderColor: withAlpha(profile.color, 0.4),
              backgroundColor: withAlpha(profile.color, 0.15),
            }
          : undefined
      }
    >
      <span
        className={cn("size-1.5 rounded-full", !active && "bg-ink-600")}
        style={active ? { backgroundColor: profile.color } : undefined}
      />
      {profile.display_name}
    </button>
  );
}
