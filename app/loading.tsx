export default function Loading() {
  return (
    <div className="nathlee-shell flex min-h-[60vh] flex-col justify-center gap-8 py-16" aria-busy="true" aria-label="Loading page">
      <div className="flex flex-col gap-4">
        <div className="skeleton-shimmer h-3 w-40 rounded-full bg-light-surface-container dark:bg-surface-container-high" />
        <div className="skeleton-shimmer h-14 w-full max-w-xl rounded-2xl bg-light-surface-container dark:bg-surface-container-high" />
        <div className="skeleton-shimmer h-4 w-full max-w-md rounded-full bg-light-surface-container dark:bg-surface-container-high" />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="skeleton-shimmer aspect-[4/3] rounded-[1.25rem] border border-light-outline-variant bg-light-surface-container dark:border-white/[0.07] dark:bg-surface-container"
          />
        ))}
      </div>
      <span className="sr-only">Loading content</span>
    </div>
  );
}
