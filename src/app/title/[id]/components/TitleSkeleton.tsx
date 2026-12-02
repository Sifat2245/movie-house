export default function TitleSkeleton() {
  return (
    <div className="relative h-[70vh] min-h-[520px]">
      <div className="skeleton absolute inset-0 opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-transparent" />
      <div className="absolute bottom-16 left-4 flex gap-8 sm:left-8 lg:left-14">
        <div className="skeleton hidden aspect-[2/3] w-52 rounded-lg md:block" />
        <div className="flex flex-col justify-end gap-4">
          <div className="skeleton h-14 w-80 rounded" />
          <div className="skeleton h-4 w-64 rounded" />
          <div className="skeleton h-4 w-96 max-w-[80vw] rounded" />
          <div className="skeleton h-12 w-48 rounded" />
        </div>
      </div>
    </div>
  );
}
