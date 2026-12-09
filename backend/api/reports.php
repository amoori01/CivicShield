<?php
declare(strict_types=1);
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../middleware/csrf.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') {
    requireRole(['CITIZEN', 'OFFICER', 'ADMIN']);
} elseif ($method === 'POST') {
    requireRole(['CITIZEN']);
    requireCsrfToken();
} elseif (in_array($method, ['PUT', 'PATCH', 'DELETE'], true)) {
    requireRole(['CITIZEN', 'ADMIN']);
    requireCsrfToken();
} else {
    requireMethod(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
}

sendJson(['success' => false, 'errors' => ['Reports endpoint is scaffolded and not implemented yet.']], 501);
