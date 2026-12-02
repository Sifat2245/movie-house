"use client";

import { LuRefreshCw } from "react-icons/lu";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/common/Button";

export default function HomeError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="px-4 pt-24">
      <EmptyState
        title="Can't reach the FTP server"
        body="The library lives on your ISP's network (server2.ftpbd.net and friends). Check that you're connected through that ISP, then try again."
        action={
          <Button onClick={onRetry} icon={<LuRefreshCw className="size-4" />}>
            Try again
          </Button>
        }
      />
    </div>
  );
}
