<?php
declare(strict_types=1);
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../middleware/csrf.php';

requireRole(['ADMIN']);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
requireMethod(['GET', 'POST', 'PATCH', 'PUT', 'DELETE']);
if ($method !== 'GET') {
    requireCsrfToken();
}
$pdo = database();
$id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT) ?: null;

if ($method === 'GET') {
    $role = $_GET['role'] ?? null;
    $sql = 'SELECT id, full_name, email, role, is_active, created_at FROM users';
    $params = [];
    if ($role !== null) {
        if (!in_array($role, ['CITIZEN', 'OFFICER', 'ADMIN'], true)) {
            sendJson(['success' => false, 'errors' => ['Choose a valid account role.']], 422);
        }
        $sql .= ' WHERE role = :role';
        $params['role'] = $role;
    }
    $sql .= ' ORDER BY created_at DESC, id DESC';
    $query = $pdo->prepare($sql);
    $query->execute($params);
    $users = $query->fetchAll();
    foreach ($users as &$user) {
        $user['id'] = (int) $user['id'];
        $user['is_active'] = (bool) $user['is_active'];
    }
    sendJson(['success' => true, 'data' => $users]);
}

$data = requestData();
if ($method === 'POST') {
    $name = trim((string) ($data['full_name'] ?? ''));
    $email = strtolower(trim((string) ($data['email'] ?? '')));
    $password = (string) ($data['password'] ?? '');
    if ($name === '' || mb_strlen($name) > 100 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150 || strlen($password) < 8 || strlen($password) > 4096) {
        sendJson(['success' => false, 'errors' => ['Enter a name, valid email address, and password of at least 8 characters.']], 422);
    }
    try {
        $query = $pdo->prepare("INSERT INTO users (full_name, email, password_hash, role) VALUES (:name, :email, :password, 'OFFICER')");
        $query->execute(['name' => $name, 'email' => $email, 'password' => password_hash($password, PASSWORD_DEFAULT)]);
    } catch (PDOException $exception) {
        if ($exception->getCode() === '23000') {
            sendJson(['success' => false, 'errors' => ['An account with that email address already exists.']], 409);
        }
        throw $exception;
    }
    sendJson(['success' => true, 'data' => ['id' => (int) $pdo->lastInsertId()]], 201);
}

if (!$id) {
    sendJson(['success' => false, 'errors' => ['Choose an account to update.']], 400);
}
$find = $pdo->prepare('SELECT id, role FROM users WHERE id = :id');
$find->execute(['id' => $id]);
$target = $find->fetch();
if (!$target) {
    sendJson(['success' => false, 'errors' => ['That account could not be found.']], 404);
}
if ($target['role'] === 'ADMIN') {
    sendJson(['success' => false, 'errors' => ['Administrator accounts cannot be changed here.']], 403);
}

if ($method === 'PATCH') {
    if (!array_key_exists('is_active', $data) || !in_array($data['is_active'], [true, false, 0, 1, '0', '1'], true)) {
        sendJson(['success' => false, 'errors' => ['Choose whether this account should be active.']], 422);
    }
    $query = $pdo->prepare('UPDATE users SET is_active = :active WHERE id = :id');
    $query->execute(['active' => (int) filter_var($data['is_active'], FILTER_VALIDATE_BOOLEAN), 'id' => $id]);
    sendJson(['success' => true, 'data' => ['is_active' => (bool) filter_var($data['is_active'], FILTER_VALIDATE_BOOLEAN)]]);
}

if ($method === 'PUT') {
    $name = trim((string) ($data['full_name'] ?? ''));
    $email = strtolower(trim((string) ($data['email'] ?? '')));
    if ($name === '' || mb_strlen($name) > 100 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
        sendJson(['success' => false, 'errors' => ['Enter a name and valid email address.']], 422);
    }
    try {
        $query = $pdo->prepare('UPDATE users SET full_name = :name, email = :email WHERE id = :id');
        $query->execute(['name' => $name, 'email' => $email, 'id' => $id]);
    } catch (PDOException $exception) {
        if ($exception->getCode() === '23000') {
            sendJson(['success' => false, 'errors' => ['An account with that email address already exists.']], 409);
        }
        throw $exception;
    }
    sendJson(['success' => true, 'data' => ['id' => $id, 'full_name' => $name, 'email' => $email]]);
}

try {
    $query = $pdo->prepare('DELETE FROM users WHERE id = :id');
    $query->execute(['id' => $id]);
} catch (PDOException $exception) {
    if ($exception->getCode() === '23000') {
        sendJson(['success' => false, 'errors' => ['This account is linked to case history and cannot be deleted. Deactivate it instead.']], 409);
    }
    throw $exception;
}
sendJson(['success' => true, 'data' => ['deleted' => true]]);
