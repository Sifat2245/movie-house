import { api } from "@/lib/axios";

export const partyService = {
  create: (body: { titleId: string; fileKey: string; position: number; memberId: string }) =>
    api.post<{ code: string; lanOrigins: string[] }>("/party", body).then((r) => r.data),
  origins: () => api.get<{ lanOrigins: string[] }>("/party").then((r) => r.data.lanOrigins),
  sendState: (code: string, body: { memberId: string; fileKey: string; playing: boolean; position: number }) =>
    api.post(`/party/${code}`, { type: "state", ...body }),
  sendChat: (code: string, body: { memberId: string; name: string; text: string }) =>
    api.post(`/party/${code}`, { type: "chat", ...body }),
};

export const partyEventsUrl = (code: string, member: string, name: string) =>
  `/api/party/${code}/events?member=${encodeURIComponent(member)}&name=${encodeURIComponent(name)}`;
