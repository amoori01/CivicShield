<?php
declare(strict_types=1);
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../middleware/csrf.php';
requireMethod(['GET', 'PATCH']);
requireRole(['OFFICER', 'ADMIN']);
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') requireCsrfToken();

sendJson(['success' => false, 'errors' => ['Status endpoint is scaffolded and not implemented yet.']], 501);
