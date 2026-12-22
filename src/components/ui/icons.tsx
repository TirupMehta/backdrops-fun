const PATHS = {
  copy: "M9 9h10v10H9zM5 15V5h10",
  check: "M5 12.5l4.5 4.5L19 7.5",
  alert: "M12 6v7M12 17v.5",
  close: "M7 7l10 10M17 7L7 17",
  left: "M14.5 6l-6 6 6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  right: "M9.5 6l6 6-6 6",
  arrow: "M8 16L16 8M9.5 8H16v6.5",
  external: "M13 5h6v6M19 5l-9 9M9 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-3",
  expand: "M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6",
  plus: "M12 6v12M6 12h12",
  library: "M5 4h6v7H5zM15 4h4v4h-4zM15 12h4v8h-4zM5 15h6v5H5z",
  heart: "M12 19.5S4.5 15 4.5 9.6A4 4 0 0 1 12 7.6a4 4 0 0 1 7.5 2C19.5 15 12 19.5 12 19.5z",
  search: "M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15.5 15.5L20 20",
  tag: "M4 12V5a1 1 0 0 1 1-1h7l8 8-8 8zM8.5 8.5h.01",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z",
  download: "M12 4v11M7 11l5 5 5-5M5 20h14",
  menu: "M5 9h14M5 15h14",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
