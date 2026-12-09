<?php
declare(strict_types=1);

return [
    'db' => [
        'host' => getenv('DB_HOST') ?: 'db',
        'name' => getenv('DB_NAME') ?: 'crime_reporting',
        'user' => getenv('DB_USER') ?: 'civicshield',
        'password' => getenv('DB_PASSWORD') ?: '',
    ],
    'ai' => [
        'mode' => getenv('AI_MODE') ?: 'mock',
        'api_key' => getenv('AI_API_KEY') ?: '',
    ],
];
