"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { partyEventsUrl, partyService } from "@/services/party.service";
import { createLocalStore } from "./useLocalStore";

export interface PartyMember {
  id: string;
  name: string;
}
export interface PartyMessage {
  id: string;
  memberId: string;
  name: string;
  text: string;
  at: number;
}
interface PlaybackState {
  fileKey: string;
  playing: boolean;
  position: number;
  at: number;
  by: string;
}

/** What the player exposes so the party can drive it. */
export interface PartyControls {
  fileKey: string;
  getTime: () => number;
  isPlaying: () => boolean;
  play: () => void;
  pause: () => void;
  seek: (t: number) => void;
}

const nameStore = createLocalStore<string>("reelhouse:party-name", "");

function memberId() {
  let id = sessionStorage.getItem("reelhouse:member");
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem("reelhouse:member", id);
  }
  return id;
}

export function useWatchParty(code: string | null, onEpisode: (fileKey: string) => void, notify: (msg: string) => void) {
  const storedName = nameStore.useValue();
  const [me] = useState(() => (typeof window === "undefined" ? "" : memberId()));
  const name = storedName || `Guest ${me.slice(0, 4).toUpperCase()}`;
  const [members, setMembers] = useState<PartyMember[]>([]);
  const [messages, setMessages] = useState<PartyMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const [gone, setGone] = useState(false);

  const controls = useRef<PartyControls | null>(null);
  const suppressUntil = useRef(0);
  const skew = useRef(0);
  const pending = useRef<PlaybackState | null>(null);
  const onEpisodeRef = useRef(onEpisode);
  const notifyRef = useRef(notify);
  useEffect(() => {
    onEpisodeRef.current = onEpisode;
    notifyRef.current = notify;
  });

  const apply = useCallback((s: PlaybackState) => {
    const c = controls.current;
    if (!c) {
      pending.current = s;
      return;
    }
    if (s.fileKey !== c.fileKey) {
      onEpisodeRef.current(s.fileKey);
      return;
    }
    const elapsed = s.playing ? (Date.now() - skew.current - s.at) / 1000 : 0;
    const expected = s.position + elapsed;
    suppressUntil.current = Date.now() + 1200;
    if (Math.abs(c.getTime() - expected) > 1.5) c.seek(expected);
    if (s.playing && !c.isPlaying()) c.play();
    if (!s.playing && c.isPlaying()) c.pause();
  }, []);

  useEffect(() => {
    if (!code) return;
    const es = new EventSource(partyEventsUrl(code, me, name));
    let knownMembers = new Set<string>();
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.addEventListener("gone", () => {
      setGone(true);
      es.close();
    });
    es.onmessage = (ev) => {
      const e = JSON.parse(ev.data);
      if (e.type === "snapshot") {
        skew.current = Date.now() - e.now;
        setMembers(e.members);
        knownMembers = new Set(e.members.map((m: PartyMember) => m.id));
        setMessages(e.messages);
        if (e.state.by && e.state.by !== me) apply(e.state);
      } else if (e.type === "state") {
        skew.current = Date.now() - e.now;
        if (e.state.by !== me) apply(e.state);
      } else if (e.type === "members") {
        for (const m of e.members as PartyMember[]) if (!knownMembers.has(m.id) && m.id !== me) notifyRef.current(`${m.name} joined the party`);
        knownMembers = new Set(e.members.map((m: PartyMember) => m.id));
        setMembers(e.members);
      } else if (e.type === "chat") {
        setMessages((prev) => [...prev.slice(-199), e.message]);
        if (e.message.memberId !== me) notifyRef.current(`${e.message.name}: ${e.message.text}`);
      }
    };
    return () => {
      es.close();
      setConnected(false);
    };
    // Reconnecting on rename isn't worth a dropped stream; the new name applies next join.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, me, apply]);

  /** The player calls this once it's ready to be driven. */
  const bind = useCallback(
    (c: PartyControls | null) => {
      controls.current = c;
      if (c && pending.current) {
        const s = pending.current;
        pending.current = null;
        apply(s);
      }
    },
    [apply],
  );

  /** Tell the room about a play/pause/seek the local user just made. */
  const broadcast = useCallback(
    (override?: Partial<{ fileKey: string; playing: boolean; position: number }>) => {
      const c = controls.current;
      if (!code || !c || Date.now() < suppressUntil.current) return;
      void partyService
        .sendState(code, {
          memberId: me,
          fileKey: override?.fileKey ?? c.fileKey,
          playing: override?.playing ?? c.isPlaying(),
          position: override?.position ?? c.getTime(),
        })
        .catch(() => {});
    },
    [code, me],
  );

  const chat = useCallback(
    (text: string) => {
      if (code && text.trim()) void partyService.sendChat(code, { memberId: me, name, text }).catch(() => {});
    },
    [code, me, name],
  );

  return { code, me, name, setName: nameStore.write, members, messages, connected, gone, bind, broadcast, chat };
}

export type WatchParty = ReturnType<typeof useWatchParty>;
