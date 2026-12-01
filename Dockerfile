# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1: PHP Composer & Node/Vite (Wayfinder-aware) Asset Builder
# ==============================================================================
FROM php:8.3-cli AS builder

WORKDIR /app

# Install system utilities & Node.js 22 (required for Vite + @laravel/vite-plugin-wayfinder)
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    git \
    unzip \
    libzip-dev \
    libicu-dev \
    libpng-dev \
    libjpeg62-turbo-dev \
    libfreetype6-dev \
    libpq-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) pdo_mysql pdo_pgsql mbstring bcmath intl zip gd \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# 1. Install PHP production dependencies
COPY composer.json composer.lock ./
RUN composer install \
    --no-dev \
    --no-interaction \
    --prefer-dist \
    --optimize-autoloader \
    --no-scripts

# 2. Install JS dependencies cleanly
COPY package.json package-lock.json ./
RUN npm ci

# 3. Copy project source and run package discovery + Vite build (with Wayfinder route generation)
COPY . .
RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views bootstrap/cache \
    && php artisan package:discover --ansi \
    && npm run build

# ==============================================================================
# Stage 2: Lightweight Production Runtime (PHP 8.3 + Apache)
# ==============================================================================
FROM php:8.3-apache AS runtime

WORKDIR /var/www/html

# Install required runtime libraries & PHP extensions
RUN apt-get update && apt-get install -y --no-install-recommends \
    libzip-dev \
    libicu-dev \
    libpng-dev \
    libjpeg62-turbo-dev \
    libfreetype6-dev \
    libonig-dev \
    libpq-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j$(nproc) \
        pdo_mysql \
        pdo_pgsql \
        mbstring \
        exif \
        pcntl \
        bcmath \
        gd \
        zip \
        intl \
        opcache \
    && a2enmod rewrite headers \
    && rm -rf /var/lib/apt/lists/*

# Configure PHP production defaults & OPcache for low-memory containers
RUN { \
    echo "opcache.enable=1"; \
    echo "opcache.memory_consumption=64"; \
    echo "opcache.interned_strings_buffer=8"; \
    echo "opcache.max_accelerated_files=10000"; \
    echo "opcache.validate_timestamps=0"; \
    echo "upload_max_filesize=10M"; \
    echo "post_max_size=12M"; \
    echo "memory_limit=192M"; \
} > /usr/local/etc/php/conf.d/fitforge-prod.ini

# Point Apache DocumentRoot to Laravel's /public directory & enable .htaccess rewrites
ENV APACHE_DOCUMENT_ROOT=/var/www/html/public
RUN sed -ri -e 's!/var/www/html!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/sites-available/*.conf \
    && sed -ri -e 's!/var/www/!${APACHE_DOCUMENT_ROOT}!g' /etc/apache2/apache2.conf /etc/apache2/conf-available/*.conf \
    && sed -ri -e 's/AllowOverride None/AllowOverride All/g' /etc/apache2/apache2.conf \
    && echo "ServerName localhost" >> /etc/apache2/apache2.conf

# Copy application code, Composer vendor/, and compiled Vite public/build assets (excluding node_modules)
COPY --from=builder /app/app ./app
COPY --from=builder /app/bootstrap ./bootstrap
COPY --from=builder /app/config ./config
COPY --from=builder /app/database ./database
COPY --from=builder /app/public ./public
COPY --from=builder /app/resources ./resources
COPY --from=builder /app/routes ./routes
COPY --from=builder /app/storage ./storage
COPY --from=builder /app/vendor ./vendor
COPY --from=builder /app/artisan ./artisan
COPY --from=builder /app/composer.json ./composer.json
COPY --from=builder /app/composer.lock ./composer.lock
COPY docker/entrypoint.sh /usr/local/bin/fitforge-entrypoint

RUN chmod +x /usr/local/bin/fitforge-entrypoint \
    && mkdir -p storage/app/public storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache

ENV PORT=8000
EXPOSE 8000

ENTRYPOINT ["/usr/local/bin/fitforge-entrypoint"]
CMD ["apache2-foreground"]
