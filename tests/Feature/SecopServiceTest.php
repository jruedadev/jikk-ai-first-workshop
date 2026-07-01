<?php

namespace Tests\Feature;

use App\Services\SecopService;
use Tests\TestCase;

class SecopServiceTest extends TestCase
{
    public function test_searches_convocatorias_by_entity(): void
    {
        $service = app(SecopService::class);
        $results = $service->search(['entidad' => 'Alcaldía', 'limit' => 5]);

        $this->assertArrayHasKey('data', $results);
        $this->assertArrayHasKey('total', $results);
        $this->assertIsArray($results['data']);
    }

    public function test_returns_empty_array_for_nonexistent_id(): void
    {
        $service = app(SecopService::class);
        $result = $service->findById('NONEXISTENT-99999');

        $this->assertNull($result);
    }

    public function test_parses_secop_fields_correctly(): void
    {
        $service = app(SecopService::class);
        $results = $service->search(['limit' => 1]);

        if (count($results['data']) > 0) {
            $item = $results['data'][0];
            foreach (['id', 'titulo', 'entidad', 'estado', 'fecha_publicacion'] as $field) {
                $this->assertArrayHasKey($field, $item);
            }
        }
    }
}
