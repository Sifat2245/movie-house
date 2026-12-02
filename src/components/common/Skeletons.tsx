import { cn } from "@/utils/cn";

export function PosterSkeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton aspect-[2/3] rounded-md", className)} />;
}

export function RowSkeleton({ wide = false }: { wide?: boolean }) {
  return (
    <section className="px-4 sm:px-8 lg:px-14">
      <div className="skeleton mb-4 h-6 w-48 rounded" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className={cn("skeleton shrink-0 rounded-md", wide ? "aspect-video w-72" : "aspect-[2/3] w-36 sm:w-44")}
          />
        ))}
      </div>
    </section>
  );
}

export function GridSkeleton({ count = 18 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <PosterSkeleton key={i} />
      ))}
    </>
  );
}
