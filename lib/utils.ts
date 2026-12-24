/**
 * Utility to merge class names conditionally, similar to clsx/tailwind-merge.
 * Keeps the project dependency-free.
 */
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
