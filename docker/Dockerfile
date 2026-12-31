FROM php:8.2-apache
RUN docker-php-ext-install pdo_mysql && a2enmod rewrite
COPY docker/apache-vhost.conf /etc/apache2/sites-available/000-default.conf
COPY frontend/ /var/www/html/
COPY backend/ /var/www/backend/
WORKDIR /var/www/html
