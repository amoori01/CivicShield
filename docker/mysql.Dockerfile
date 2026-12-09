FROM mysql:8.0

COPY database/crime_reporting.sql /docker-entrypoint-initdb.d/001-crime_reporting.sql
