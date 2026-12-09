<?php
declare(strict_types=1);

function requireCsrfToken(): void
{
    startAppSession();
    $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (empty($_SESSION['csrf_token']) || !hash_equals($_SESSION['csrf_token'], $provided)) {
        sendJson(['success' => false, 'errors' => ['Invalid security token.']], 403);
    }
}
