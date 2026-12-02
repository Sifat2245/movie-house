import type { Metadata } from "next";
import { Suspense } from "react";
import BrowseView from "./components/BrowseView";
import { GridSkeleton } from "@/components/common/Skeletons";
import { GRID_CLASS } from "@/components/shared/TitleGrid";

export const metadata: Metadata = { title: "Browse" };

export default function BrowsePage() {
  return (
    <Suspense
      fallback={
        <div className="px-4 pt-32 sm:px-8 lg:px-14">
          <div className={GRID_CLASS}>
            <GridSkeleton />
          </div>
        </div>
      }
    >
      <BrowseView />
    </Suspense>
  );
}
