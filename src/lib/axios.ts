import axios from "axios";

/** Talks to this app's own Next.js API routes. */
export const api = axios.create({ baseURL: "/api", timeout: 60_000 });
