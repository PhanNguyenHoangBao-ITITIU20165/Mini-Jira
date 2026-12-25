interface AvatarProps {
  name: string;
  src?: string | null;
  size?: "xs" | "sm" | "md";
}

const SIZE_MAP = {
  xs: "h-5 w-5 text-[10px]",
  sm: "h-6 w-6 text-[11px]",
  md: "h-8 w-8 text-xs",
} as const;

export function Avatar({ name, src, size = "sm" }: AvatarProps) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        title={name}
        className={`${SIZE_MAP[size]} rounded-full object-cover ring-1 ring-black/10 dark:ring-white/10 shrink-0`}
      />
    );
  }

  return (
    <div
      title={name}
      className={`${SIZE_MAP[size]} rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/20 font-medium flex items-center justify-center shrink-0`}
    >
      {initials || "?"}
    </div>
  );
}
