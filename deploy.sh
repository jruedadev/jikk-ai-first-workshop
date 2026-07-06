#!/bin/bash
set -e

echo "📦 Building production image..."
docker build -f docker/php/Dockerfile -t jikk-app:latest .

echo "🚀 Starting services..."
docker-compose -f docker-compose.prod.yml up -d

echo "⏳ Waiting for services..."
sleep 10

echo "🔧 Running migrations..."
docker-compose -f docker-compose.prod.yml exec -T php-fpm php artisan migrate --force

echo "✨ Caching config & routes..."
docker-compose -f docker-compose.prod.yml exec -T php-fpm php artisan config:cache
docker-compose -f docker-compose.prod.yml exec -T php-fpm php artisan route:cache

echo "✅ Deployment complete!"
echo "📍 Frontend: http://localhost"
echo "📍 API: http://localhost/api"
echo "📍 Health: http://localhost/health"
