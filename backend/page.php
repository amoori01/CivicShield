<?php
declare(strict_types=1);
require_once __DIR__ . '/middleware/auth.php';

$page = basename((string) ($_GET['path'] ?? ''));
$rules = [
    'report-crime.html' => ['CITIZEN'],
    'my-reports.html' => ['CITIZEN'],
    'report-assistant.html' => ['CITIZEN'],
    'case-details.html' => ['CITIZEN', 'OFFICER', 'ADMIN'],
    'officer-dashboard.html' => ['OFFICER', 'ADMIN'],
    'admin-dashboard.html' => ['ADMIN'],
];
if (!isset($rules[$page])) {
    http_response_code(404);
    exit('Page not found.');
}
$user = currentUser(true);
if (!$user) {
    header('Location: /login.html', true, 302);
    exit;
}
if (!in_array($user['role'], $rules[$page], true)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    exit('You do not have access to this page.');
}
$roots = [
    dirname(__DIR__) . '/frontend',
    dirname(__DIR__) . '/html',
];
$file = null;
foreach ($roots as $root) {
    $candidate = $root . '/' . $page;
    if (is_file($candidate)) {
        $file = $candidate;
        break;
    }
}
if ($file === null) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Page not found.');
}
header('Content-Type: text/html; charset=utf-8');
readfile($file);
