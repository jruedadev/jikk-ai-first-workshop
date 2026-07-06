# Deploy to Hostinger VPS

## Requisitos
- SSH access a tu VPS Hostinger
- Docker + Docker Compose instalados
- Dominio apuntado a la IP del VPS

## Pasos

### 1. SSH al VPS
```bash
ssh root@tuIP
```

### 2. Clonar repo
```bash
cd /opt
git clone https://github.com/jruedadev/jikk-ai-first-workshop.git
cd jikk-ai-first-workshop
```

### 3. Configurar env
```bash
cp .env.prod .env
# Edita .env con tu dominio, contraseña DB, etc:
nano .env
```

### 4. Build frontend (local, luego sincroniza o en VPS)
```bash
# LOCAL:
cd client && npm run build
# Resultado: client/dist/

# Sube a VPS:
scp -r client/dist root@tuIP:/opt/jikk-ai-first-workshop/
```

### 5. Deploy
```bash
chmod +x deploy.sh
./deploy.sh
```

### 6. Verificar
```bash
curl http://localhost/health  # ✓ OK
docker-compose -f docker-compose.prod.yml ps
```

### 7. HTTPS (Let's Encrypt, recomendado)
```bash
docker run --rm -v /opt/jikk-ai-first-workshop/docker/ssl:/etc/letsencrypt \
  -p 80:80 certbot/certbot certonly --standalone -d tudominio.com

# Luego habilita HTTPS en nginx/conf.d/default.conf:
# listen 443 ssl http2;
# ssl_certificate /etc/nginx/ssl/live/tudominio.com/fullchain.pem;
# ssl_certificate_key /etc/nginx/ssl/live/tudominio.com/privkey.pem;
```

### 8. Backup & cron
```bash
# Backup diario de DB
0 2 * * * docker-compose -f /opt/jikk-ai-first-workshop/docker-compose.prod.yml exec -T postgres pg_dump -U jikk_user jikk_prod > /mnt/backups/db-$(date +\%Y\%m\%d).sql
```

## Troubleshooting

**Error: `nginx: [emerg] socket() to [php-fpm:9000] failed`**
→ Espera a que php-fpm esté listo, aumenta `depends_on` delay

**Error: `DB connection refused`**
→ Verifica `docker-compose -f docker-compose.prod.yml logs postgres`

**Error: `migrations failed`**
→ Chequea `docker-compose -f docker-compose.prod.yml logs php-fpm`

---

**Ver logs:**
```bash
docker-compose -f docker-compose.prod.yml logs -f php-fpm
docker-compose -f docker-compose.prod.yml logs -f nginx
```

**Parar todo:**
```bash
docker-compose -f docker-compose.prod.yml down
```
