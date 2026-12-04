# Hosting Movie House from home

The ftpbd servers only answer inside your ISP's network, so Movie House has to
run on a machine at home. Cloudflare Tunnel then publishes it at
`https://moviehouse.sifatbuilds.dev` with HTTPS, without opening router ports.

```
browser ──https──▶ Cloudflare ──tunnel──▶ cloudflared ─▶ Movie House (Docker, this PC) ─▶ ftpbd
   └───────────────── video streams go straight to ftpbd (ISP network only) ─────────────┘
```

Pages, search, posters and trailers work for anyone who can open the site.
**Playing a video still needs the viewer on your ISP's network** (or connected
through Tailscale, see the end), because the browser streams from ftpbd itself.

---

## 1. Run the app (already done on this PC)

```bash
npm run home:up      # build the image and start it on http://localhost:4000
npm run home:logs    # follow the logs
```

- Uses `.env.local` for the TMDB keys and keeps the catalog, TMDB cache and
  screenshots in `./data`.
- Phones and TVs at home can open `http://<this-PC's-LAN-IP>:4000`.
- After changing code, run `npm run home:up` again to rebuild.

## 2. Move the domain's DNS to Cloudflare (one time, free)

`sifatbuilds.dev` currently uses Spaceship's nameservers. A tunnel can only be
attached to a domain whose DNS is on Cloudflare.

1. Sign up / log in at dash.cloudflare.com → **Add a domain** → `sifatbuilds.dev` → Free plan.
2. Cloudflare imports your existing DNS records. Check they're all there.
   For anything hosted on Vercel (your portfolio, etc.), set the cloud icon to
   **DNS only** (grey) — Vercel recommends that.
3. Delete the old `moviehouse` record that points to Vercel.
4. Cloudflare shows two nameservers. In Spaceship → your domain → **Nameservers**,
   choose custom and paste those two.
5. Wait until Cloudflare says the domain is **Active** (minutes to a few hours).
6. In Vercel → the Movie House project → Settings → Domains, remove
   `moviehouse.sifatbuilds.dev` (you can delete that Vercel project too).

## 3. Create the tunnel

1. Cloudflare dashboard → **Zero Trust** → **Networks → Tunnels** → **Create a tunnel**
   → *Cloudflared* → name it `movie-house`.
2. On the install screen, pick **Docker** and copy the long token from the
   command it shows (the part after `--token`).
3. In this folder:
   ```bash
   cp .env.tunnel.example .env.tunnel   # then paste the token after TUNNEL_TOKEN=
   npm run home:tunnel
   ```
   The dashboard should show the connector as **Healthy**.
4. **Public hostname** tab → Add:
   - Subdomain `moviehouse`, domain `sifatbuilds.dev`
   - Service: **HTTP**, URL: `moviehouse:4000`
5. Open https://moviehouse.sifatbuilds.dev

## 4. Lock it to you and your family (recommended)

The library is your ISP's content for its subscribers, and the site can start
CPU-heavy video conversions, so don't leave it open to the whole internet.

Zero Trust → **Access → Applications** → Add → *Self-hosted* →
domain `moviehouse.sifatbuilds.dev` → policy **Allow** → *Emails* → list the
emails allowed in. Visitors then get a one-time code by email before the site
loads. Free for up to 50 people.

## 5. Keep it running

- Containers restart on their own (`restart: unless-stopped`).
- This PC uses **Docker Desktop**, which runs only while you're logged in. In
  Docker Desktop → Settings → General, turn on **Start Docker Desktop when you
  sign in**.
- To run without anyone logged in, use the native Docker engine instead
  (`sudo usermod -aG docker $USER`, log out and in, then
  `docker context use default` and `npm run home:up`). Membership in the
  `docker` group is effectively root access on this machine.

## Watching away from home

Install **Tailscale** on this PC and your phone/laptop, then on this PC:

```bash
sudo tailscale up --advertise-routes=103.58.73.0/24
```

Approve the route in the Tailscale admin page and enable "use subnet routes"
on your devices. Video then travels from ftpbd through your home connection
(speed limited by your home upload).

## Useful commands

| | |
|---|---|
| `npm run home:up` | rebuild and (re)start the app |
| `npm run home:tunnel` | start the app and the tunnel |
| `npm run home:logs` | follow logs |
| `npm run home:down` | stop everything |
| `curl -X POST localhost:4000/api/catalog/refresh` | re-crawl ftpbd now (blocked from the internet) |
