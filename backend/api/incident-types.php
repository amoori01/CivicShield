<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../middleware/csrf.php';

requireRole(['ADMIN']);

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

requireMethod(['GET', 'POST', 'PUT', 'DELETE']);

if ($method !== 'GET') {
    requireCsrfToken();
}

$pdo = database();

$id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT) ?: null;


// GET: List all incident types
if ($method === 'GET') {
    $query = $pdo->query(
        'SELECT it.id, it.name, COUNT(r.id) AS report_count
         FROM incident_types it
         LEFT JOIN reports r ON r.incident_type_id = it.id
         GROUP BY it.id, it.name
         ORDER BY it.id'
    );

    $types = $query->fetchAll();

    foreach ($types as &$type) {
        $type['id'] = (int) $type['id'];
        $type['report_count'] = (int) $type['report_count'];
    }

    sendJson(['success' => true, 'data' => $types]);
}


function readIncidentTypeName(): string
{
    $data = requestData();
    $name = $data['name'] ?? null;

    if (!is_string($name)) {
        sendJson([
            'success' => false,
            'errors' => ['Enter a valid incident type name.']
        ], 422);
    }

    $name = trim($name);

    if ($name === '') {
        sendJson([
            'success' => false,
            'errors' => ['Incident type name cannot be empty.']
        ], 422);
    }

    if (strlen($name) > 50) {
        sendJson([
            'success' => false,
            'errors' => ['Incident type name cannot exceed 50 characters.']
        ], 422);
    }

    return $name;
}


// POST: Create a new incident type
if ($method === 'POST') {
    $name = readIncidentTypeName();
    try {
        $query = $pdo->prepare(
            'INSERT INTO incident_types (name) VALUES (:name)'
        );

        $query->execute(['name' => $name]);

    } catch (PDOException $exception) {
        if ($exception->getCode() === '23000') {
            sendJson([
                'success' => false,
                'errors' => ['This incident type already exists.']
            ], 409);
        }

        throw $exception;
    }

    sendJson([
        'success' => true,
        'data' => [
            'id' => (int) $pdo->lastInsertId(),
            'name' => $name,
            'report_count' => 0
        ]
    ], 201);
}


// PUT: Update an existing incident type
if ($method === 'PUT') {
    if (!$id) {
        sendJson([
            'success' => false,
            'errors' => ['Choose an incident type to update.']
        ], 400);
    }

    $name = readIncidentTypeName();

    $find = $pdo->prepare(
        'SELECT id FROM incident_types WHERE id = :id'
    );

    $find->execute(['id' => $id]);

    if (!$find->fetch()) {
        sendJson([
            'success' => false,
            'errors' => ['Incident type not found.']
        ], 404);
    }

    try {
        $query = $pdo->prepare(
            'UPDATE incident_types SET name = :name WHERE id = :id'
        );

        $query->execute([
            'name' => $name,
            'id' => $id
        ]);

    } catch (PDOException $exception) {
        if ($exception->getCode() === '23000') {
            sendJson([
                'success' => false,
                'errors' => ['This incident type already exists.']
            ], 409);
        }

        throw $exception;
    }

    sendJson([
        'success' => true,
        'data' => [
            'id' => $id,
            'name' => $name
        ]
    ]);
}


// DELETE: Delete an incident type
if ($method === 'DELETE') {
    if (!$id) {
        sendJson([
            'success' => false,
            'errors' => ['Choose an incident type to delete.']
        ], 400);
    }

    $find = $pdo->prepare(
        'SELECT id FROM incident_types WHERE id = :id'
    );

    $find->execute(['id' => $id]);

    if (!$find->fetch()) {
        sendJson([
            'success' => false,
            'errors' => ['Incident type not found.']
        ], 404);
    }

    $count = $pdo->prepare(
        'SELECT COUNT(*) FROM reports WHERE incident_type_id = :id'
    );

    $count->execute(['id' => $id]);

    if ((int) $count->fetchColumn() > 0) {
        sendJson([
            'success' => false,
            'errors' => [
                'This incident type is currently used by reports and cannot be deleted.'
            ]
        ], 409);
    }

    try {
        $query = $pdo->prepare(
            'DELETE FROM incident_types WHERE id = :id'
        );

        $query->execute(['id' => $id]);

    } catch (PDOException $exception) {
        if ($exception->getCode() === '23000') {
            sendJson([
                'success' => false,
                'errors' => [
                    'This incident type is linked to reports and cannot be deleted.'
                ]
            ], 409);
        }

        throw $exception;
    }

    sendJson([
        'success' => true,
        'data' => ['deleted' => true]
    ]);
}
