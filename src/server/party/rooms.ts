import { randomBytes } from "node:crypto";
import { networkInterfaces } from "node:os";

/**
 * Watch parties: tiny in-memory rooms. Everyone in a room streams the same
 * file from the FTP server; we only relay play/pause/seek, who's here, and chat.
 */
export interface PlaybackState {
  fileKey: string;
  playing: boolean;
  position: number;
  /** Server time (ms) when `position` was true. */
  at: number;
  by: string;
}

export interface PartyMember {
  id: string;
  name: string;
  joinedAt: number;
}

export interface PartyMessage {
  id: string;
  memberId: string;
  name: string;
  text: string;
  at: number;
}

export type PartyEvent =
  | { type: "snapshot"; titleId: string; state: PlaybackState; members: PartyMember[]; messages: PartyMessage[]; now: number }
  | { type: "state"; state: PlaybackState; now: number }
  | { type: "members"; members: PartyMember[] }
  | { type: "chat"; message: PartyMessage };

interface Room {
  code: string;
  titleId: string;
  state: PlaybackState;
  members: Map<string, PartyMember & { connections: number }>;
  messages: PartyMessage[];
  listeners: Set<(e: PartyEvent) => void>;
  touched: number;
}

const g = globalThis as unknown as { __rooms?: Map<string, Room> };
const rooms = (g.__rooms ??= new Map());
const IDLE_MS = 6 * 60 * 60_000;

function sweep() {
  const now = Date.now();
  for (const [code, r] of rooms) if (now - r.touched > IDLE_MS && r.listeners.size === 0) rooms.delete(code);
}

const memberList = (r: Room) => [...r.members.values()].map(({ id, name, joinedAt }) => ({ id, name, joinedAt }));

function emit(r: Room, e: PartyEvent) {
  r.touched = Date.now();
  for (const l of r.listeners) l(e);
}

export function createRoom(titleId: string, fileKey: string, position: number, by: string) {
  sweep();
  let code: string;
  do code = randomBytes(4).toString("base64url").replace(/[-_]/g, "x").slice(0, 6).toUpperCase();
  while (rooms.has(code));
  rooms.set(code, {
    code,
    titleId,
    state: { fileKey, playing: false, position, at: Date.now(), by },
    members: new Map(),
    messages: [],
    listeners: new Set(),
    touched: Date.now(),
  });
  return code;
}

export const getRoom = (code: string) => rooms.get(code.toUpperCase());

export function subscribe(code: string, member: { id: string; name: string }, send: (e: PartyEvent) => void) {
  const r = getRoom(code);
  if (!r) return null;
  const existing = r.members.get(member.id);
  if (existing) existing.connections++;
  else r.members.set(member.id, { ...member, joinedAt: Date.now(), connections: 1 });
  r.listeners.add(send);
  send({ type: "snapshot", titleId: r.titleId, state: r.state, members: memberList(r), messages: r.messages.slice(-50), now: Date.now() });
  emit(r, { type: "members", members: memberList(r) });

  return () => {
    r.listeners.delete(send);
    const m = r.members.get(member.id);
    if (m && --m.connections <= 0) r.members.delete(member.id);
    emit(r, { type: "members", members: memberList(r) });
  };
}

export function updateState(code: string, state: Omit<PlaybackState, "at">) {
  const r = getRoom(code);
  if (!r) return false;
  r.state = { ...state, at: Date.now() };
  emit(r, { type: "state", state: r.state, now: Date.now() });
  return true;
}

export function postMessage(code: string, memberId: string, name: string, text: string) {
  const r = getRoom(code);
  if (!r) return false;
  const message = { id: randomBytes(6).toString("hex"), memberId, name: name.slice(0, 32), text: text.slice(0, 500), at: Date.now() };
  r.messages.push(message);
  if (r.messages.length > 200) r.messages.splice(0, r.messages.length - 200);
  emit(r, { type: "chat", message });
  return true;
}

/** LAN addresses, so a party link opened on "localhost" still works for friends. */
export function lanAddresses() {
  return Object.values(networkInterfaces())
    .flat()
    .filter((n) => n && n.family === "IPv4" && !n.internal)
    .map((n) => n!.address);
}
