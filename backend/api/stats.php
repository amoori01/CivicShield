<?php
declare(strict_types=1);
require_once __DIR__ . '/../middleware/auth.php';
requireMethod(['GET']);
requireRole(['OFFICER', 'ADMIN']);

sendJson(['success' => false, 'errors' => ['Statistics endpoint is scaffolded and not implemented yet.']], 501);
