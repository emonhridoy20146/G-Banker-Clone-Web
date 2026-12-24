// PM2 process file for a VPS: `pm2 start ecosystem.config.cjs` after `npm run build` (see docs/deploy/vps.md).
module.exports = {
  apps: [
    {
      name: "microfin-web",
      cwd: ".next/standalone",
      script: "server.js",
      env: { NODE_ENV: "production", PORT: "3000", HOSTNAME: "127.0.0.1" },
      max_memory_restart: "400M",
    },
  ],
};
