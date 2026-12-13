interface SearchIconProps {
  size?: number;
  title?: string;
}

export default function SearchIcon({ size = 16, title }: SearchIconProps) {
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
      {title && <title>{title}</title>}
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </svg>
  );
}
