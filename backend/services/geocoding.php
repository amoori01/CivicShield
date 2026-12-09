<?php
declare(strict_types=1);

function geocodeLocation(string $location): ?array
{
    // External geocoding is intentionally deferred; a failed lookup must leave the report saveable.
    return null;
}
