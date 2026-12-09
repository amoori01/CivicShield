<?php
declare(strict_types=1);
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../middleware/csrf.php';

$action = $_GET['action'] ?? '';
if ($action === 'csrf') {
    requireMethod(['GET']);
    sendJson(['success' => true, 'data' => ['csrf_token' => csrfToken()]]);
}
if (!in_array($action, ['register', 'login', 'logout'], true)) {
    sendJson(['success' => false, 'errors' => ['That account action is not available.']], 404);
}
requireMethod(['POST']);
requireCsrfToken();
$data = requestData();

if ($action === 'register') {
    $name = trim((string) ($data['full_name'] ?? ''));
    $email = strtolower(trim((string) ($data['email'] ?? '')));
    $password = (string) ($data['password'] ?? '');
    if ($name === '' || mb_strlen($name) > 100 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150 || strlen($password) < 8 || strlen($password) > 4096) {
        sendJson(['success' => false, 'errors' => ['Enter your name, a valid email address, and a password of at least 8 characters.']], 422);
    }
    $query = database()->prepare('INSERT INTO users (full_name, email, password_hash, role) VALUES (:name, :email, :password, \'CITIZEN\')');
    try {
        $query->execute(['name' => $name, 'email' => $email, 'password' => password_hash($password, PASSWORD_DEFAULT)]);
    } catch (PDOException $exception) {
        if ($exception->getCode() === '23000') {
            sendJson(['success' => false, 'errors' => ['An account with that email address already exists.']], 409);
        }
        throw $exception;
    }
    sendJson(['success' => true, 'data' => ['id' => (int) database()->lastInsertId()]], 201);
}

if ($action === 'login') {
    $email = strtolower(trim((string) ($data['email'] ?? '')));
    $password = (string) ($data['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) > 4096) {
        sendJson(['success' => false, 'errors' => ['Email or password is incorrect.']], 401);
    }
    $query = database()->prepare('SELECT id, full_name, email, password_hash, role, is_active FROM users WHERE email = :email LIMIT 1');
    $query->execute(['email' => $email]);
    $user = $query->fetch();
    if (!$user || !(bool) $user['is_active'] || !password_verify($password, $user['password_hash'])) {
        sendJson(['success' => false, 'errors' => ['Email or password is incorrect.']], 401);
    }
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $user['id'];
    unset($_SESSION['user']);
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    $safeUser = ['id' => (int) $user['id'], 'full_name' => $user['full_name'], 'email' => $user['email'], 'role' => $user['role']];
    $_SESSION['user'] = $safeUser + ['is_active' => true];
    sendJson(['success' => true, 'data' => $safeUser + ['csrf_token' => $_SESSION['csrf_token']]]);
}

requireRole();
clearAppSession();
sendJson(['success' => true, 'data' => ['message' => 'Signed out.']]);
