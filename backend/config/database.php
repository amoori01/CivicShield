<?php
declare(strict_types=1);

$localConfig = __DIR__ . '/config.php';
$config = require is_file($localConfig) ? $localConfig : __DIR__ . '/config.example.php';
$db = $config['db'];
$dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $db['host'], $db['name']);

return new PDO($dsn, $db['user'], $db['password'], [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
]);
