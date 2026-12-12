interface LungIconProps {
  size?: number;
  title?: string;
}

export default function LungIcon({
  size = 18,
  title = "Respiratory",
}: LungIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      role="img"
      aria-label={title}
    >
      <path d="M12 2v8" />
      <path d="M12 10c-2 0-3 2-3 5v3a2 2 0 0 1-4 0v-6c0-3 2-5 5-5" />
      <path d="M12 10c2 0 3 2 3 5v3a2 2 0 0 0 4 0v-6c0-3-2-5-5-5" />
    </svg>
  );
}
