"use client";

import { usePathname } from "next/navigation";
import Logo from "./Logo";
import { useCatalogStatus } from "@/hooks/api/useCatalog";
import { timeAgo } from "@/utils/format";

export default function Footer() {
  const pathname = usePathname();
  const { data } = useCatalogStatus();
  if (pathname.startsWith("/watch")) return null;

  return (
    <footer className="mt-20 border-t border-line px-4 py-10 text-sm text-muted sm:px-8 lg:px-14">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="max-w-md text-faint">
            A friendlier front door to your ISP&apos;s FTP library. Streams play straight from the server on your network.
          </p>
        </div>
        {data?.ready && (
          <p className="text-faint">
            {data.totalTitles.toLocaleString()} titles indexed {timeAgo(data.generatedAt)}
            {data.tmdbEnabled && data.enrichment.running && (
              <> · fetching artwork {data.enrichment.done.toLocaleString()}/{data.enrichment.total.toLocaleString()}</>
            )}
          </p>
        )}
      </div>
    </footer>
  );
}
