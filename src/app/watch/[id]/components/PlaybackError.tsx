"use client";

import { LuArrowLeft, LuDownload, LuListVideo } from "react-icons/lu";
import type { MediaFile, TitleCard } from "@/types/catalog";
import CopyLinkButton from "@/components/shared/CopyLinkButton";
import { displayName } from "@/utils/format";

/** Shown when the browser can't decode the file (MKV, HEVC, AC3 audio...). */
export default function PlaybackError({ title, file, onBack }: { title: TitleCard; file: MediaFile; onBack: () => void }) {
  const openInVlc = () => {
    const m3u = `#EXTM3U\n#EXTINF:-1,${displayName(title)} ${file.label}\n${file.url}\n`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([m3u], { type: "audio/x-mpegurl" }));
    a.download = `${displayName(title).replace(/[^\w\- ]+/g, "")}.m3u`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-black/90 px-6">
      <div className="max-w-lg text-center">
        <h2 className="font-display text-4xl font-black uppercase">Your browser can&apos;t play this file</h2>
        <p className="mt-3 text-cream/70">
          <span className="font-mono text-sm text-cream/50">{file.name}</span>
          <br />
          {file.playable
            ? "It uses a codec (often HEVC video or AC3 audio) that browsers don't decode, or the server is unreachable from this network."
            : "MKV/AVI files usually need a desktop player."}{" "}
          Open it in VLC or MPV instead. The stream comes straight from the FTP server.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          <button onClick={openInVlc} className="inline-flex h-11 items-center gap-2 rounded-md bg-gold px-5 text-sm font-bold text-ink hover:bg-[#ffc657]">
            <LuListVideo className="size-5" /> Open in VLC
          </button>
          <a href={file.url} download className="inline-flex h-11 items-center gap-2 rounded-md bg-white/12 px-5 text-sm font-bold hover:bg-white/20">
            <LuDownload className="size-5" /> Download
          </a>
          <CopyLinkButton url={file.url} />
        </div>
        <button onClick={onBack} className="mt-6 inline-flex items-center gap-2 text-sm text-cream/60 hover:text-cream">
          <LuArrowLeft className="size-4" /> Go back
        </button>
      </div>
    </div>
  );
}
