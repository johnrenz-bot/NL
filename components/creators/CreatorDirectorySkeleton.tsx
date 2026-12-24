export function CreatorDirectorySkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading creators"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="nathlee-card flex flex-col overflow-hidden">
          <div className="p-2.5 pb-0">
            <div className="aspect-[4/5] rounded-[1.15rem] bg-light-surface-container skeleton-shimmer dark:bg-surface-container-low" />
          </div>
          <div className="flex flex-col gap-2.5 p-4">
            <div className="h-6 w-2/3 rounded-md bg-light-surface-container skeleton-shimmer dark:bg-surface-container-high" />
            <div className="h-3 w-1/2 rounded-full bg-light-surface-container skeleton-shimmer dark:bg-surface-container-low" />
            <div className="h-3 w-full rounded-full bg-light-surface-container skeleton-shimmer dark:bg-surface-container-low" />
            <div className="mt-2 flex items-center gap-2 border-t border-light-outline-variant pt-3 dark:border-outline-variant">
              <div className="h-8 flex-1 rounded-full bg-light-surface-container skeleton-shimmer dark:bg-surface-container-high" />
              <div className="h-8 w-10 rounded-full bg-light-surface-container skeleton-shimmer dark:bg-surface-container-high" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
