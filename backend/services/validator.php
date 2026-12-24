<?php
declare(strict_types=1);

/**
 * Validate and normalize account fields shared by registration and user management.
 * Returns an empty list when the supplied fields are valid.
 */
function validateAccountInput(array $input, bool $requirePassword = true): array
{
    $errors = [];
    $name = $input['full_name'] ?? null;
    $email = $input['email'] ?? null;

    if (!is_string($name) || trim($name) === '' || mb_strlen(trim($name)) > 100) {
        $errors[] = 'Enter a name of no more than 100 characters.';
    }
    if (!is_string($email) || !filter_var(strtolower(trim($email)), FILTER_VALIDATE_EMAIL) || strlen(trim($email)) > 150) {
        $errors[] = 'Enter a valid email address of no more than 150 characters.';
    }
    if ($requirePassword) {
        $password = $input['password'] ?? null;
        if (!is_string($password) || strlen($password) < 8 || strlen($password) > 4096) {
            $errors[] = 'Password must be between 8 and 4096 characters.';
        }
    }

    return $errors;
}

function normalizeReportInput(array $input): array
{
    $time = is_string($input['incident_time'] ?? null) ? trim($input['incident_time']) : '';
    return [
        'incident_type_id' => (int) ($input['incident_type_id'] ?? 0),
        'incident_date' => is_string($input['incident_date'] ?? null) ? trim($input['incident_date']) : '',
        'incident_time' => $time === '' ? null : (strlen($time) === 5 ? $time . ':00' : $time),
        'location' => is_string($input['location'] ?? null) ? trim($input['location']) : '',
        'description' => is_string($input['description'] ?? null) ? trim($input['description']) : '',
    ];
}

/**
 * Validate citizen report fields for submission and pending-report edits.
 * Returns an empty list when all fields are valid.
 */
function validateReportInput(array $input, ?PDO $pdo = null): array
{
    $errors = [];
    $typeId = filter_var($input['incident_type_id'] ?? null, FILTER_VALIDATE_INT);
    if (!$typeId || $typeId <= 0) {
        $errors[] = 'Choose a valid incident type.';
    } elseif ($pdo instanceof PDO) {
        $check = $pdo->prepare('SELECT id FROM incident_types WHERE id = :id LIMIT 1');
        $check->execute(['id' => $typeId]);
        if (!$check->fetch()) {
            $errors[] = 'Choose a valid incident type.';
        }
    }

    $date = is_string($input['incident_date'] ?? null) ? trim($input['incident_date']) : '';
    $parsedDate = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
    $dateValid = $parsedDate instanceof DateTimeImmutable && $parsedDate->format('Y-m-d') === $date;
    if (!$dateValid) {
        $errors[] = 'Enter a valid incident date.';
    } elseif ($date > date('Y-m-d')) {
        $errors[] = 'Incident date cannot be in the future.';
    }

    $time = is_string($input['incident_time'] ?? null) ? trim($input['incident_time']) : '';
    if ($time !== '') {
        $parsedTime = DateTimeImmutable::createFromFormat('!H:i', $time)
            ?: DateTimeImmutable::createFromFormat('!H:i:s', $time);
        if (!$parsedTime) {
            $errors[] = 'Enter a valid incident time.';
        }
    }

    $location = is_string($input['location'] ?? null) ? trim($input['location']) : '';
    $description = is_string($input['description'] ?? null) ? trim($input['description']) : '';
    if ($location === '' || mb_strlen($location) > 255) {
        $errors[] = 'Enter a location of no more than 255 characters.';
    }
    if (mb_strlen($description) < 20 || mb_strlen($description) > 5000) {
        $errors[] = 'Description must be between 20 and 5000 characters.';
    }

    return $errors;
}
