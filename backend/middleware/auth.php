<?php
declare(strict_types=1);

function startAppSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    ini_set('session.use_strict_mode', '1');
    session_name('civicshield_session');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off'),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function database(): PDO
{
    static $connection = null;
    if (!$connection instanceof PDO) {
        $connection = require __DIR__ . '/../config/database.php';
    }
    return $connection;
}

function currentUser(bool $refresh = false): ?array
{
    startAppSession();
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    if (!$refresh && isset($_SESSION['user']) && is_array($_SESSION['user'])) {
        return $_SESSION['user'];
    }
    $query = database()->prepare('SELECT id, full_name, email, role, is_active FROM users WHERE id = :id');
    $query->execute(['id' => $_SESSION['user_id']]);
    $user = $query->fetch();
    if (!$user || !(bool) $user['is_active']) {
        clearAppSession();
        return null;
    }
    $user['id'] = (int) $user['id'];
    $user['is_active'] = (bool) $user['is_active'];
    $_SESSION['user'] = $user;
    $_SESSION['role'] = $user['role'];
    return $user;
}

function requireRole(array $roles = []): void
{
    $user = currentUser(true);
    if (!$user) {
        sendJson(['success' => false, 'errors' => ['Authentication required.']], 401);
    }
    if ($roles && !in_array($user['role'], $roles, true)) {
        sendJson(['success' => false, 'errors' => ['Access denied.']], 403);
    }
}

function clearAppSession(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        startAppSession();
    }
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 42000,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => $params['samesite'] ?? 'Lax',
        ]);
    }
    session_destroy();
}

function requestData(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) {
        return $_POST;
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        sendJson(['success' => false, 'errors' => ['Please provide valid request data.']], 400);
    }
    return $decoded;
}

function requireMethod(array $methods): void
{
    if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', $methods, true)) {
        header('Allow: ' . implode(', ', $methods));
        sendJson(['success' => false, 'errors' => ['This request method is not supported.']], 405);
    }
}

function sendJson(array $payload, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}
