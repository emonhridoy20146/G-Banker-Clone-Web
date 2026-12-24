# Deploying on a VPS (API and web app on separate domains)

The web app and the API are two separate programs. The browser loads the web app from one domain
(for example `app.example.com`) and the web app calls the API on another (for example `api.example.com`).
Both can run on the same VPS behind Nginx, or on different servers.

```
browser ──► https://app.example.com ──► Nginx ──► web app  (Node, port 3000)
        └─► https://api.example.com ──► Nginx ──► API      (Node, port 4000) ──► PostgreSQL
```

Deploy the API first (G-Banker-Clone-API, `docs/06-deploy.md`). In its `.env` set
`CORS_ORIGINS=https://app.example.com` so the browser may call it, and `PUBLIC_URL=https://api.example.com`.

## 1. Server packages (Ubuntu 22.04 / 24.04)

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs nginx git
sudo npm install -g pm2
sudo apt-get install -y postgresql          # only if PostgreSQL runs on this same VPS
```

## 2. Build the web app

```bash
git clone https://github.com/<you>/G-Banker-Clone-Web.git /opt/microfin-web
cd /opt/microfin-web
cat > .env.production <<'ENV'
NEXT_PUBLIC_API_URL=https://api.example.com
NEXT_PUBLIC_APP_NAME=MicroFin Banker
ENV
npm ci
npm run build                    # also copies the static files into .next/standalone
pm2 start ecosystem.config.cjs
pm2 save && pm2 startup          # start again after a reboot
```

`NEXT_PUBLIC_API_URL` is written into the browser code **at build time**. After changing it, run
`npm run build` again, then `pm2 restart microfin-web`.

## 3. Nginx and HTTPS

`/etc/nginx/sites-available/microfin-web`:

```nginx
server {
    server_name app.example.com;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/microfin-web /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d app.example.com      # and -d api.example.com for the API's server block
```

The API's server block is the same with `server_name api.example.com` and `proxy_pass http://127.0.0.1:4000`;
add `client_max_body_size 5m;` there so member photos can be uploaded.

## 4. Updating

```bash
cd /opt/microfin-web && git pull && npm ci && npm run build \
  && pm2 restart microfin-web
```

## 5. With Docker instead of PM2

```bash
docker build --build-arg NEXT_PUBLIC_API_URL=https://api.example.com -t microfin-web .
docker run -d --restart unless-stopped -p 127.0.0.1:3000:3000 --name microfin-web microfin-web
```

Nginx stays the same.

## 6. Several organisations (multi-tenant)

One installation serves any number of NGOs. Each has its own offices, members, accounts and users.
The platform administrator (the admin of the first organisation) opens **user menu › Organizations (all NGOs)**
to create one: organisation code, name, head office and its first admin user. That admin signs in with
**Sign in with an organization code** on the login page; the code is remembered on that browser.

## 7. Checklist

- [ ] API reachable at `https://api.example.com/api/v1/openapi.json`
- [ ] `CORS_ORIGINS` on the API is the web app's exact URL
- [ ] Web app built with the right `NEXT_PUBLIC_API_URL`
- [ ] Both domains have certificates (`certbot certificates`)
- [ ] PostgreSQL backups scheduled (`pg_dump` cron or the host's snapshots)
- [ ] Default admin password changed after the first login
