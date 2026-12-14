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

function validateReportInput(array $input): array
{
    $errors = [];
    $location = $input['location'] ?? null;
    $description = $input['description'] ?? null;
    if (!is_string($location)) {
        $location = '';
    }
    if (!is_string($description)) {
        $description = '';
    }
    $location = trim($location);
    $description = trim($description);
    if ($location === '' || mb_strlen($location) > 255) {
        $errors[] = 'Enter a location of no more than 255 characters.';
    }
    if (mb_strlen($description) < 20) {
        $errors[] = 'Description must be at least 20 characters.';
    }
    return $errors;
}
