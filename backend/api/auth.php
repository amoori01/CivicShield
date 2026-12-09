<?php
declare(strict_types=1);
require_once __DIR__ . '/../middleware/auth.php';

sendJson(['success' => false, 'errors' => ['Authentication endpoint is scaffolded and not implemented yet.']], 501);
