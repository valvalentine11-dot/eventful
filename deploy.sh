#!/usr/bin/env bash
set -Eeuo pipefail

# Eventful one-command installer for a fresh Ubuntu 22.04/24.04 VPS.
# Run from the extracted project root: sudo bash deploy.sh
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_USER="${SUDO_USER:-$USER}"
DB_NAME="eventful"
DB_USER="eventful"
DB_PASS="$(openssl rand -hex 20)"
JWT_SECRET="$(openssl rand -hex 48)"
SERVER_IP="$(curl -4 -fsS https://api.ipify.org || hostname -I | awk '{print $1}')"

if [[ $EUID -ne 0 ]]; then echo "Please run: sudo bash deploy.sh"; exit 1; fi
if [[ ! -f "$APP_DIR/backend/package.json" || ! -f "$APP_DIR/frontend/package.json" ]]; then echo "Run this script from the extracted Eventful project folder."; exit 1; fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y curl ca-certificates gnupg build-essential nginx mysql-server redis-server openssl

# Node.js 22 LTS
if ! command -v node >/dev/null || [[ "$(node -v | cut -d. -f1)" != "v22" ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
npm install -g pm2
systemctl enable --now mysql redis-server nginx

# Create database and restricted local DB user.
mysql <<SQL
CREATE DATABASE IF NOT EXISTS ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'127.0.0.1' IDENTIFIED BY '${DB_PASS}';
ALTER USER '${DB_USER}'@'127.0.0.1' IDENTIFIED BY '${DB_PASS}';
GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${DB_USER}'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL

cat > "$APP_DIR/backend/.env" <<ENV
NODE_ENV=production
PORT=5000
JWT_SECRET=${JWT_SECRET}
DATABASE_URL=mysql://${DB_USER}:${DB_PASS}@127.0.0.1:3306/${DB_NAME}
REDIS_URL=redis://127.0.0.1:6379
CORS_ORIGIN=http://${SERVER_IP}
PAYSTACK_SECRET_KEY=sk_test_replace_me
PAYSTACK_CALLBACK_URL=http://${SERVER_IP}/payment/callback
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
MAIL_FROM=Eventful <no-reply@localhost>
ENV
chmod 600 "$APP_DIR/backend/.env"

cd "$APP_DIR/backend"
npm install
npx prisma generate
npx prisma db push
npm run build

cd "$APP_DIR/frontend"
npm install
npm run build

# Nginx serves the SPA and proxies /api to the Node service on port 5000.
cat > /etc/nginx/sites-available/eventful <<NGINX
server {
 listen 80 default_server;
 listen [::]:80 default_server;
 server_name _;
 root ${APP_DIR}/frontend/dist;
 index index.html;
 client_max_body_size 10M;
 location /api/ { proxy_pass http://127.0.0.1:5000/api/; proxy_http_version 1.1; proxy_set_header Host \$host; proxy_set_header X-Real-IP \$remote_addr; proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto \$scheme; }
 location / { try_files \$uri \$uri/ /index.html; }
}
NGINX
ln -sf /etc/nginx/sites-available/eventful /etc/nginx/sites-enabled/eventful
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

# Run app as the invoking non-root account where possible.
chown -R "$APP_USER":"$APP_USER" "$APP_DIR"
su - "$APP_USER" -c "cd '$APP_DIR/backend' && pm2 delete eventful-api >/dev/null 2>&1 || true; cd '$APP_DIR/backend' && pm2 start dist/server.js --name eventful-api --update-env"
su - "$APP_USER" -c "pm2 save && pm2 startup systemd -u '$APP_USER' --hp '/home/$APP_USER'" | tail -n 1 | bash || true

cat <<INFO

============================================================
 EVENTFUL DEPLOYMENT COMPLETE
============================================================
 Website:       http://${SERVER_IP}
 API health:    http://${SERVER_IP}/api/health
 Swagger docs:  http://${SERVER_IP}/api/docs
 Node port:     5000 (proxied through Nginx)

 IMPORTANT NEXT STEPS:
 1. Edit ${APP_DIR}/backend/.env and replace PAYSTACK_SECRET_KEY
    with your Paystack TEST secret key (starts with sk_test_).
 2. Restart API: sudo -u ${APP_USER} pm2 restart eventful-api
 3. Open TCP port 80 in your VPS firewall/security group.
 4. For production, point a domain to this server and enable HTTPS
    with: sudo apt install certbot python3-certbot-nginx
    sudo certbot --nginx -d your-domain.com

 Database password: ${DB_PASS}
 Save it securely; it is also stored in backend/.env.
============================================================
INFO
