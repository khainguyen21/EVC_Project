import styles from "./motion.module.css";

interface Props {
  size?: number;
  className?: string;
}

/**
 * A check in a circle that draws itself once, when it first appears.
 * Same shape and line as lucide's CheckCircle2, so the finished picture
 * matches the icon it replaces.
 */
export default function DrawnCheck({ size = 24, className }: Props) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle className={styles.checkCircle} cx="12" cy="12" r="10" pathLength={1} />
      <path className={styles.checkTick} d="m9 12 2 2 4-4" pathLength={1} />
    </svg>
  );
}
