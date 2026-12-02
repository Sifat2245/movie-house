"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { LuCheck, LuCopy, LuSend, LuUsers, LuX } from "react-icons/lu";
import type { WatchParty } from "@/hooks/useWatchParty";
import { partyService } from "@/services/party.service";
import { cn } from "@/utils/cn";

interface Props {
  party: WatchParty;
  onStart: () => Promise<void>;
  onLeave: () => void;
  onClose: () => void;
}

/** Start a party, share the link, see who's watching, and chat. */
export default function PartyPanel({ party, onStart, onLeave, onClose }: Props) {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const [origins, setOrigins] = useState<string[]>([]);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void partyService.origins().then(setOrigins).catch(() => {});
  }, []);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [party.messages.length]);

  // Friends can't open "localhost" — prefer this machine's LAN address.
  const origin = typeof window !== "undefined" && /^(localhost|127\.)/.test(location.hostname) && origins[0] ? origins[0] : typeof window !== "undefined" ? location.origin : "";
  const link = party.code && typeof window !== "undefined" ? `${origin}${location.pathname}${location.search}` : "";

  const copy = async () => {
    await navigator.clipboard.writeText(link).catch(() => window.prompt("Copy the party link", link));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <motion.aside
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", stiffness: 320, damping: 34 }}
      className="absolute inset-y-0 right-0 z-20 flex w-full max-w-sm flex-col bg-ink/95 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b border-line p-5">
        <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold uppercase">
          <LuUsers className="size-5 text-gold" /> Watch party
        </h2>
        <button onClick={onClose} className="grid size-10 place-items-center rounded-full hover:bg-white/10" aria-label="Close">
          <LuX className="size-5" />
        </button>
      </div>

      {!party.code ? (
        <div className="flex flex-1 flex-col justify-center p-6 text-center">
          <p className="font-display text-3xl font-black uppercase">Watch together</p>
          <p className="mt-2 text-sm text-muted">
            Everyone streams from the FTP server on their own device. Play, pause and seek stay in sync, and there&apos;s a chat.
          </p>
          <label className="mt-6 block text-left text-xs font-semibold text-faint">
            Your name
            <input
              defaultValue={party.name}
              onBlur={(e) => party.setName(e.target.value.trim().slice(0, 32))}
              className="mt-1 h-10 w-full rounded-md bg-white/8 px-3 text-sm text-cream outline-none ring-1 ring-white/10 focus:ring-gold"
            />
          </label>
          <button
            disabled={starting}
            onClick={async () => {
              setStarting(true);
              await onStart().finally(() => setStarting(false));
            }}
            className="mt-4 h-11 rounded-md bg-gold text-sm font-bold text-ink hover:bg-[#ffc657] disabled:opacity-60"
          >
            {starting ? "Starting…" : "Start a party"}
          </button>
        </div>
      ) : (
        <>
          <div className="space-y-3 border-b border-line p-5">
            <p className="text-xs font-semibold text-faint">
              Party <span className="font-mono text-gold">{party.code}</span>{" "}
              <span className={cn("ml-1 inline-block size-2 rounded-full", party.connected ? "bg-emerald-400" : "bg-red-400")} />
            </p>
            <div className="flex gap-2">
              <input readOnly value={link} className="h-9 min-w-0 flex-1 rounded-md bg-white/8 px-2 text-xs text-cream/80 outline-none" onFocus={(e) => e.target.select()} />
              <button onClick={copy} className="flex h-9 items-center gap-1.5 rounded-md bg-white/10 px-3 text-xs font-bold hover:bg-white/20">
                {copied ? <LuCheck className="size-4 text-gold" /> : <LuCopy className="size-4" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="text-[11px] text-faint">Friends need to be on the same network and ISP.</p>
            <div className="flex flex-wrap gap-1.5">
              {party.members.map((m) => (
                <span key={m.id} className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", m.id === party.me ? "bg-gold/20 text-gold" : "bg-white/8")}>
                  {m.name}
                  {m.id === party.me && " (you)"}
                </span>
              ))}
            </div>
          </div>

          <div ref={list} className="flex-1 space-y-3 overflow-y-auto p-5">
            {party.messages.length === 0 && <p className="text-center text-sm text-faint">No messages yet. Say hi.</p>}
            {party.messages.map((m) => (
              <div key={m.id} className={cn("max-w-[85%]", m.memberId === party.me && "ml-auto text-right")}>
                <p className="text-[11px] font-semibold text-faint">{m.name}</p>
                <p className={cn("inline-block rounded-lg px-3 py-2 text-sm", m.memberId === party.me ? "bg-gold text-ink" : "bg-white/8")}>{m.text}</p>
              </div>
            ))}
          </div>

          <form
            className="flex gap-2 border-t border-line p-4"
            onSubmit={(e) => {
              e.preventDefault();
              party.chat(text);
              setText("");
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Message the room…"
              className="h-10 min-w-0 flex-1 rounded-md bg-white/8 px-3 text-sm outline-none ring-1 ring-white/10 focus:ring-gold"
            />
            <button className="grid size-10 place-items-center rounded-md bg-gold text-ink" aria-label="Send">
              <LuSend className="size-4" />
            </button>
          </form>
          <button onClick={onLeave} className="border-t border-line py-3 text-sm font-semibold text-cream/60 hover:text-red-300">
            Leave party
          </button>
        </>
      )}
    </motion.aside>
  );
}
