<?php
declare(strict_types=1);

function validateReportInput(array $input): array
{
    $errors = [];
    if (empty($input['location']) || mb_strlen((string) $input['location']) > 255) {
        $errors[] = 'Enter a location of no more than 255 characters.';
    }
    if (mb_strlen(trim((string) ($input['description'] ?? ''))) < 20) {
        $errors[] = 'Description must be at least 20 characters.';
    }
    return $errors;
}
