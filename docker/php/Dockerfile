FROM php:8.3-fpm-alpine

RUN apk add --no-cache \
    postgresql-client \
    git \
    curl \
    zip \
    unzip

RUN docker-php-ext-install \
    pdo \
    pdo_pgsql \
    opcache

RUN curl -sS https://getcomposer.org/installer | php -- --install-dir=/usr/local/bin --filename=composer

WORKDIR /var/www

COPY --chown=www-data:www-data . .

RUN composer install --no-interaction --prefer-dist --no-dev

RUN php artisan config:cache && php artisan route:cache

CMD ["php-fpm"]
