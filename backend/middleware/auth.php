<?php
declare(strict_types=1);

function startAppSession(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_set_cookie_params(['httponly' => true, 'secure' => !empty($_SERVER['HTTPS']), 'samesite' => 'Lax']);
        session_start();
    }
}

function requireRole(array $roles = []): void
{
    startAppSession();
    if (empty($_SESSION['user_id'])) {
        sendJson(['success' => false, 'errors' => ['Authentication required.']], 401);
    }
    if ($roles && !in_array($_SESSION['role'] ?? '', $roles, true)) {
        sendJson(['success' => false, 'errors' => ['Access denied.']], 403);
    }
}

function sendJson(array $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}
