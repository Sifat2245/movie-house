import { Suspense } from "react";
import WatchView from "./components/WatchView";

export default async function WatchPage({ params }: PageProps<"/watch/[id]">) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="h-dvh bg-black" />}>
      <WatchView id={id} />
    </Suspense>
  );
}
