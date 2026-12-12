interface StomachIconProps {
  size?: number;
  title?: string;
}

export default function StomachIcon({
  size = 18,
  title = "Nutrition",
}: StomachIconProps) {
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
      <path d="M8 3v4a3 3 0 0 1-1.5 2.6C5 10.6 4 12.4 4 15a5 5 0 0 0 5 5h6a5 5 0 0 0 5-5v-1" />
      <path d="M16 3v4" />
      <path d="M12 3v4" />
    </svg>
  );
}
