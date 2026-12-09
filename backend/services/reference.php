<?php
declare(strict_types=1);

function formatReferenceNumber(int $year, int $id): string
{
    return sprintf('CR-%04d-%04d', $year, $id);
}
