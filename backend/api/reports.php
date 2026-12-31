<?php
declare(strict_types=1);
require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../middleware/csrf.php';
require_once __DIR__ . '/../services/validator.php';
require_once __DIR__ . '/../services/geocoding.php';
require_once __DIR__ . '/../services/reference.php';

const ALLOWED_REPORT_STATUSES = ['Pending', 'Under Review', 'Under Investigation', 'Resolved', 'Closed'];
const MAX_REPORT_SEARCH_LENGTH = 100;

function fetchReportById(PDO $pdo, int $id): ?array
{
    $query = $pdo->prepare(
        'SELECT r.id, r.reference_number, r.user_id, r.incident_type_id, it.name AS incident_type,
        r.location, r.latitude, r.longitude, r.incident_date, r.incident_time,
        r.description, r.status, r.priority, r.ai_summary, r.ai_assisted,
        r.created_at, r.updated_at,
        ca.officer_id AS assigned_officer_id,
        assigned_officer.full_name AS officer_name
 FROM reports r
 INNER JOIN incident_types it ON it.id = r.incident_type_id
 LEFT JOIN case_assignments ca ON ca.report_id = r.id
 LEFT JOIN users assigned_officer ON assigned_officer.id = ca.officer_id
 WHERE r.id = :id
 LIMIT 1'
    );
    $query->execute(['id' => $id]);
    $row = $query->fetch();
    return $row ?: null;
}

function formatReportRow(array $row, array $user): array
{
    $isOwner = (int) $row['user_id'] === $user['id'];
    $isPending = $row['status'] === 'Pending';

    return [
        'id' => (int) $row['id'],
        'reference_number' => $row['reference_number'],
        'user_id' => (int) $row['user_id'],
        'incident_type_id' => (int) $row['incident_type_id'],

        'incident_type' => $row['incident_type'],
        'assigned_officer_id' => $row['assigned_officer_id'] !== null
    ? (int) $row['assigned_officer_id']
    : null,
'officer_id' => $row['assigned_officer_id'] !== null
    ? (int) $row['assigned_officer_id']
    : null,
'officer_name' => $row['officer_name'],
        'location' => $row['location'],
        'latitude' => $row['latitude'] !== null ? (float) $row['latitude'] : null,
        'longitude' => $row['longitude'] !== null ? (float) $row['longitude'] : null,
        'incident_date' => $row['incident_date'],
        'incident_time' => $row['incident_time'] !== null ? substr((string) $row['incident_time'], 0, 5) : null,
        'description' => $row['description'],
        'status' => $row['status'],
        'priority' => $row['priority'],
        'ai_summary' => $row['ai_summary'],
        'ai_assisted' => (bool) $row['ai_assisted'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
        'can_edit' => $user['role'] === 'CITIZEN' && $isOwner && $isPending,
        'can_delete' => ($user['role'] === 'CITIZEN' && $isOwner && $isPending) || $user['role'] === 'ADMIN',
        'can_update_status' => in_array($user['role'], ['OFFICER', 'ADMIN'], true),
    ];
}

function requireValidReportId(): int
{
    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
    if (!$id || $id <= 0) {
        sendJson(['success' => false, 'errors' => ['Choose a valid report ID.']], 400);
    }
    return $id;
}

function handleCreateReport(PDO $pdo, array $user): void
{
    $data = requestData();
    $errors = validateReportInput($data, $pdo);
    if ($errors) {
        sendJson(['success' => false, 'errors' => $errors], 422);
    }

    $normalized = normalizeReportInput($data);
    $coords = geocodeLocation($normalized['location']);
    $latitude = is_array($coords) && isset($coords['latitude']) ? $coords['latitude'] : null;
    $longitude = is_array($coords) && isset($coords['longitude']) ? $coords['longitude'] : null;
    $aiAssistedInput = $data['ai_assisted'] ?? false;
    $aiAssisted = in_array($aiAssistedInput, [true, 1, '1', 'true'], true) ? 1 : 0;

    try {
        $pdo->beginTransaction();

        $insert = $pdo->prepare(
            'INSERT INTO reports
                (user_id, incident_type_id, location, latitude, longitude, incident_date, incident_time, description, ai_assisted)
             VALUES
                (:user_id, :incident_type_id, :location, :latitude, :longitude, :incident_date, :incident_time, :description, :ai_assisted)'
        );
        $insert->execute([
            'user_id' => $user['id'],
            'incident_type_id' => $normalized['incident_type_id'],
            'location' => $normalized['location'],
            'latitude' => $latitude,
            'longitude' => $longitude,
            'incident_date' => $normalized['incident_date'],
            'incident_time' => $normalized['incident_time'],
            'description' => $normalized['description'],
            'ai_assisted' => $aiAssisted,
        ]);
        $reportId = (int) $pdo->lastInsertId();

        $yearQuery = $pdo->prepare('SELECT YEAR(created_at) FROM reports WHERE id = :id');
        $yearQuery->execute(['id' => $reportId]);
        $year = (int) $yearQuery->fetchColumn();
        $reference = formatReferenceNumber($year, $reportId);

        $updateReference = $pdo->prepare('UPDATE reports SET reference_number = :reference WHERE id = :id');
        $updateReference->execute(['reference' => $reference, 'id' => $reportId]);

        $history = $pdo->prepare(
            "INSERT INTO report_updates (report_id, officer_id, old_status, new_status, note)
             VALUES (:report_id, NULL, NULL, 'Pending', NULL)"
        );
        $history->execute(['report_id' => $reportId]);

        $pdo->commit();
    } catch (Throwable $exception) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $exception;
    }

    $report = fetchReportById($pdo, $reportId);
    if (!$report) {
        throw new RuntimeException('The created report could not be loaded.');
    }
    sendJson(['success' => true, 'data' => formatReportRow($report, $user)], 201);
}

function handleGetReports(PDO $pdo, array $user): void
{
    if (isset($_GET['id']) && $_GET['id'] !== '') {
        $id = requireValidReportId();
        $report = fetchReportById($pdo, $id);
        if (!$report) {
            sendJson(['success' => false, 'errors' => ['That report could not be found.']], 404);
        }
        if ($user['role'] === 'CITIZEN' && (int) $report['user_id'] !== $user['id']) {
            sendJson(['success' => false, 'errors' => ['You do not have access to this report.']], 403);
        }

        $updatesQuery = $pdo->prepare(
            'SELECT ru.id, ru.officer_id, u.full_name AS officer_name,
                    ru.old_status, ru.new_status, ru.note, ru.created_at
             FROM report_updates ru
             LEFT JOIN users u ON u.id = ru.officer_id
             WHERE ru.report_id = :report_id
             ORDER BY ru.created_at ASC, ru.id ASC'
        );
        $updatesQuery->execute(['report_id' => $id]);
        $updates = $updatesQuery->fetchAll();
        foreach ($updates as &$update) {
            $update['id'] = (int) $update['id'];
            $update['officer_id'] = $update['officer_id'] !== null ? (int) $update['officer_id'] : null;
        }
        unset($update);

        $payload = formatReportRow($report, $user);
        $payload['updates'] = $updates;
        sendJson(['success' => true, 'data' => $payload]);
    }

    $where = [];
    $params = [];

    if ($user['role'] === 'CITIZEN') {
        $where[] = 'r.user_id = :user_id';
        $params['user_id'] = $user['id'];
    }

    $statusInput = $_GET['status'] ?? '';
    if (!is_string($statusInput)) {
        sendJson(['success' => false, 'errors' => ['Choose a valid report status.']], 422);
    }
    $status = trim($statusInput);
    if ($status !== '') {
        if (!in_array($status, ALLOWED_REPORT_STATUSES, true)) {
            sendJson(['success' => false, 'errors' => ['Choose a valid report status.']], 422);
        }
        $where[] = 'r.status = :status';
        $params['status'] = $status;
    }

    $typeId = filter_input(INPUT_GET, 'type', FILTER_VALIDATE_INT);
    if ($typeId && $typeId > 0) {
        $where[] = 'r.incident_type_id = :type_id';
        $params['type_id'] = $typeId;
    }

    $searchInput = $_GET['search'] ?? '';
    if (!is_string($searchInput)) {
        sendJson(['success' => false, 'errors' => ['Search must be 100 characters or fewer.']], 422);
    }
    $search = trim($searchInput);
    if (mb_strlen($search) > MAX_REPORT_SEARCH_LENGTH) {
        sendJson(['success' => false, 'errors' => ['Search must be 100 characters or fewer.']], 422);
    }
    if ($search !== '') {
        $where[] = '(r.reference_number LIKE :search_ref OR r.location LIKE :search_loc OR it.name LIKE :search_type)';
        $like = '%' . $search . '%';
        $params['search_ref'] = $like;
        $params['search_loc'] = $like;
        $params['search_type'] = $like;
    }
$sql = 'SELECT r.id, r.reference_number, r.user_id, r.incident_type_id, it.name AS incident_type,
               r.location, r.latitude, r.longitude, r.incident_date, r.incident_time,
               r.description, r.status, r.priority, r.ai_summary, r.ai_assisted,
               r.created_at, r.updated_at,
               ca.officer_id AS assigned_officer_id,
               assigned_officer.full_name AS officer_name
        FROM reports r
        INNER JOIN incident_types it ON it.id = r.incident_type_id
        LEFT JOIN case_assignments ca ON ca.report_id = r.id
        LEFT JOIN users assigned_officer ON assigned_officer.id = ca.officer_id';
    if ($where) {
        $sql .= ' WHERE ' . implode(' AND ', $where);
    }
    $sql .= ' ORDER BY r.created_at DESC, r.id DESC';

    $query = $pdo->prepare($sql);
    $query->execute($params);
    $rows = $query->fetchAll();

    $formatted = array_map(static fn (array $row): array => formatReportRow($row, $user), $rows);
    sendJson(['success' => true, 'data' => $formatted]);
}

function handleUpdateReport(PDO $pdo, array $user): void
{
    if ($user['role'] !== 'CITIZEN') {
        sendJson(['success' => false, 'errors' => ['Only the report owner can edit a pending report.']], 403);
    }

    $id = requireValidReportId();
    $report = fetchReportById($pdo, $id);
    if (!$report) {
        sendJson(['success' => false, 'errors' => ['That report could not be found.']], 404);
    }
    if ((int) $report['user_id'] !== $user['id']) {
        sendJson(['success' => false, 'errors' => ['You can only edit your own reports.']], 403);
    }
    if ($report['status'] !== 'Pending') {
        sendJson(['success' => false, 'errors' => ['Only pending reports can be edited.']], 422);
    }

    $data = requestData();
    $errors = validateReportInput($data, $pdo);
    if ($errors) {
        sendJson(['success' => false, 'errors' => $errors], 422);
    }

    $normalized = normalizeReportInput($data);
    $coords = geocodeLocation($normalized['location']);
    $latitude = is_array($coords) && isset($coords['latitude']) ? $coords['latitude'] : null;
    $longitude = is_array($coords) && isset($coords['longitude']) ? $coords['longitude'] : null;

    $update = $pdo->prepare(
        "UPDATE reports
         SET incident_type_id = :incident_type_id,
             location = :location,
             latitude = :latitude,
             longitude = :longitude,
             incident_date = :incident_date,
             incident_time = :incident_time,
             description = :description
         WHERE id = :id AND user_id = :user_id AND status = 'Pending'"
    );
    $update->execute([
        'incident_type_id' => $normalized['incident_type_id'],
        'location' => $normalized['location'],
        'latitude' => $latitude,
        'longitude' => $longitude,
        'incident_date' => $normalized['incident_date'],
        'incident_time' => $normalized['incident_time'],
        'description' => $normalized['description'],
        'id' => $id,
        'user_id' => $user['id'],
    ]);

    if ($update->rowCount() === 0) {
        $latest = fetchReportById($pdo, $id);
        if (!$latest || $latest['status'] !== 'Pending') {
            sendJson(['success' => false, 'errors' => ['Only pending reports can be edited.']], 409);
        }
    }

    $updated = fetchReportById($pdo, $id);
    sendJson(['success' => true, 'data' => formatReportRow($updated, $user)]);
}

function handleDeleteReport(PDO $pdo, array $user): void
{
    $id = requireValidReportId();
    $report = fetchReportById($pdo, $id);
    if (!$report) {
        sendJson(['success' => false, 'errors' => ['That report could not be found.']], 404);
    }

    if ($user['role'] !== 'ADMIN') {
        if ((int) $report['user_id'] !== $user['id']) {
            sendJson(['success' => false, 'errors' => ['You can only delete your own reports.']], 403);
        }
        if ($report['status'] !== 'Pending') {
            sendJson(['success' => false, 'errors' => ['Only pending reports can be deleted.']], 422);
        }
        $delete = $pdo->prepare("DELETE FROM reports WHERE id = :id AND user_id = :user_id AND status = 'Pending'");
        $delete->execute(['id' => $id, 'user_id' => $user['id']]);
    } else {
        $delete = $pdo->prepare('DELETE FROM reports WHERE id = :id');
        $delete->execute(['id' => $id]);
    }

    if ($delete->rowCount() === 0) {
        sendJson(['success' => false, 'errors' => ['This report can no longer be deleted because its status changed.']], 409);
    }

    sendJson(['success' => true, 'data' => ['deleted' => true, 'id' => $id]]);
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') {
    requireRole(['CITIZEN', 'OFFICER', 'ADMIN']);
    handleGetReports(database(), currentUser());
} elseif ($method === 'POST') {
    requireRole(['CITIZEN']);
    requireCsrfToken();
    handleCreateReport(database(), currentUser());
} elseif (in_array($method, ['PUT', 'PATCH'], true)) {
    requireRole(['CITIZEN', 'ADMIN']);
    requireCsrfToken();
    handleUpdateReport(database(), currentUser());
} elseif ($method === 'DELETE') {
    requireRole(['CITIZEN', 'ADMIN']);
    requireCsrfToken();
    handleDeleteReport(database(), currentUser());
} else {
    requireMethod(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
}
