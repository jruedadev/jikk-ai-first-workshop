<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class SecopService
{
    private string $baseUrl = 'https://www.datos.gov.co/resource/p6dx-8zbt.json';

    // ponytail: SODA query built with raw SoQL rather than a query builder
    // — the API surface is small enough that abstraction adds complexity, not removes it

    public function search(array $filters = []): array
    {
        $params = [
            '$limit' => $filters['limit'] ?? 50,
            '$offset' => $filters['offset'] ?? 0,
        ];

        // Build SoQL $where clause for filters
        $conditions = [];
        if (!empty($filters['entidad'])) {
            $conditions[] = "upper(entidad) like upper('%{$filters['entidad']}%')";
        }
        if (!empty($filters['fecha_desde'])) {
            $conditions[] = "fecha_publicacion >= '{$filters['fecha_desde']}'";
        }
        if (!empty($filters['fecha_hasta'])) {
            $conditions[] = "fecha_publicacion <= '{$filters['fecha_hasta']}'";
        }
        if (!empty($filters['estado'])) {
            $conditions[] = "upper(estado) = upper('{$filters['estado']}')";
        }

        if (!empty($conditions)) {
            $params['\$where'] = implode(' AND ', $conditions);
        }

        // ponytail: no pagination metadata — SECOP SODA returns raw arrays,
        // we count client-side. Add $count+$inlinecount if pagination UX demands it

        $response = Http::get($this->baseUrl, $params);

        if ($response->failed()) {
            return ['data' => [], 'total' => 0, 'error' => $response->body()];
        }

        $raw = $response->json() ?? [];

        $data = array_map(fn ($item) => $this->mapItem($item), $raw);

        return ['data' => $data, 'total' => count($data)];
    }

    public function findById(string $id): ?array
    {
        $response = Http::get($this->baseUrl, [
            'id' => $id,
            '$limit' => 1,
        ]);

        if ($response->failed() || empty($response->json())) {
            return null;
        }

        return $this->mapItem($response->json()[0]);
    }

    private function mapItem(array $raw): array
    {
        return [
            'id' => $raw['id'] ?? '',
            'titulo' => $raw['objeto_del_contrato'] ?? $raw['nombre_del_proceso'] ?? 'Sin título',
            'entidad' => $raw['entidad'] ?? '',
            'estado' => $raw['estado'] ?? '',
            'fecha_publicacion' => $raw['fecha_publicacion'] ?? '',
            'modalidad' => $raw['modalidad_de_contratacion'] ?? '',
            'valor' => $raw['valor_del_contrato'] ?? null,
            'municipio' => $raw['municipio'] ?? '',
        ];
    }
}
