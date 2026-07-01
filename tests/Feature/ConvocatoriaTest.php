<?php

namespace Tests\Feature;

use Tests\TestCase;

class ConvocatoriaTest extends TestCase
{
    public function test_searches_convocatorias_without_auth(): void
    {
        $response = $this->getJson('/api/convocatorias?entidad=Alcaldía&limit=3');

        $response->assertStatus(200)
            ->assertJsonStructure(['data', 'total']);
    }

    public function test_gets_single_convocatoria(): void
    {
        // ponytail: searching by a non-existent ID should return 404
        $response = $this->getJson('/api/convocatorias/NONEXISTENT-TEST-999');

        $response->assertStatus(404);
    }
}
