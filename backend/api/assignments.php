<?php
declare(strict_types=1);

require_once __DIR__ . '/../middleware/auth.php';
require_once __DIR__ . '/../middleware/csrf.php';

requireMethod(['POST', 'PUT']);
requireRole(['ADMIN']);
requireCsrfToken();

$admin = currentUser();
$input = requestData();

$reportId = filter_var($input['report_id'] ?? null, FILTER_VALIDATE_INT);
$officerId = filter_var($input['officer_id'] ?? null, FILTER_VALIDATE_INT);

if (!$reportId || $reportId <= 0 || !$officerId || $officerId <= 0) {
    sendJson([
        'success' => false,
        'errors' => ['Choose a valid report and officer.'],
    ], 422);
}

$pdo = database();
$method = $_SERVER['REQUEST_METHOD'];

try {
    $pdo->beginTransaction();

    // Lock the report so simultaneous assignment requests cannot conflict.
    $reportQuery = $pdo->prepare(
        'SELECT id FROM reports WHERE id = :id FOR UPDATE'
    );
    $reportQuery->execute(['id' => $reportId]);

    if (!$reportQuery->fetch()) {
        $pdo->rollBack();
        sendJson([
            'success' => false,
            'errors' => ['That report could not be found.'],
        ], 404);
    }

    // Only active officer accounts can receive assignments.
    $officerQuery = $pdo->prepare(
        "SELECT id FROM users
         WHERE id = :id AND role = 'OFFICER' AND is_active = 1
         FOR UPDATE"
    );
    $officerQuery->execute(['id' => $officerId]);

    if (!$officerQuery->fetch()) {
        $pdo->rollBack();
        sendJson([
            'success' => false,
            'errors' => ['Choose an active officer account.'],
        ], 422);
    }

    $assignmentQuery = $pdo->prepare(
        'SELECT id FROM case_assignments
         WHERE report_id = :report_id
         LIMIT 1'
    );
    $assignmentQuery->execute(['report_id' => $reportId]);
    $existingAssignment = $assignmentQuery->fetch();

    if ($method === 'POST') {
        if ($existingAssignment) {
            $pdo->rollBack();
            sendJson([
                'success' => false,
                'errors' => ['This report is already assigned. Use reassignment instead.'],
            ], 409);
        }

        $insert = $pdo->prepare(
            'INSERT INTO case_assignments
                (report_id, officer_id, assigned_by)
             VALUES
                (:report_id, :officer_id, :assigned_by)'
        );
        $insert->execute([
            'report_id' => $reportId,
            'officer_id' => $officerId,
            'assigned_by' => $admin['id'],
        ]);
    } else {
        if (!$existingAssignment) {
            $pdo->rollBack();
            sendJson([
                'success' => false,
                'errors' => ['This report has no assignment to reassign.'],
            ], 409);
        }

        $update = $pdo->prepare(
            'UPDATE case_assignments
             SET officer_id = :officer_id,
                 assigned_by = :assigned_by,
                 assigned_at = CURRENT_TIMESTAMP
             WHERE report_id = :report_id'
        );
        $update->execute([
            'report_id' => $reportId,
            'officer_id' => $officerId,
            'assigned_by' => $admin['id'],
        ]);
    }

    $pdo->commit();

    sendJson([
        'success' => true,
        'data' => [
            'report_id' => $reportId,
            'officer_id' => $officerId,
            'message' => $method === 'POST'
                ? 'Report assigned successfully.'
                : 'Report reassigned successfully.',
        ],
    ], $method === 'POST' ? 201 : 200);

} catch (Throwable $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    throw $error;
}
