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
            // ponytail: fetch large pool from SECOP for client-side filtering;
            // user-requested limit/offset applied after filter
            '$limit'  => 1000,
            '$offset' => 0,
        ];

        // ponytail: solo estado va como param directo (valores categóricos);
        // entidad se filtra en PHP porque SODA solo hace exact match
        if (!empty($filters['estado'])) {
            $params['estado_del_procedimiento'] = $filters['estado'];
        }

        // ponytail: no pagination metadata — SECOP SODA returns raw arrays,
        // we count client-side. Add $count+$inlinecount if pagination UX demands it

        $response = Http::get($this->baseUrl, $params);

        if ($response->failed()) {
            return ['data' => [], 'total' => 0, 'error' => $response->body()];
        }

        $raw = $response->json() ?? [];

        $data = array_map(fn ($item) => $this->mapItem($item), $raw);

        // ponytail: entidad se filtra en PHP porque SODA solo hace exact match;
        // busca en entidad + municipio para que "Bogotá" / "Cali" funcionen
        if (!empty($filters['entidad'])) {
            $needle = $this->normalize($filters['entidad']);
            $data = array_values(array_filter($data, fn ($item) =>
                str_contains($this->normalize($item['entidad']), $needle)
                || str_contains($this->normalize($item['municipio']), $needle)
                || str_contains($this->normalize($item['ciudad']), $needle)
            ));
        }

        
        // ponytail: slice for client pagination — total is pre-slice count
        $total = count($data);
        $pageSize = max(1, (int) ($filters['limit'] ?? 20));
        $offset = max(0, (int) ($filters['offset'] ?? 0));
        $data = array_slice($data, $offset, $pageSize);

        return ['data' => $data, 'total' => $total];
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
            'id'                  => $raw['id_del_proceso'] ?? $raw['id'] ?? '',
            'titulo'              => $raw['objeto_del_contrato'] ?? $raw['referencia_del_proceso'] ?? $raw['nombre_del_procedimiento'] ?? 'Sin título',
            'entidad'             => $raw['entidad'] ?? $raw['nombre_entidad'] ?? '',
            'estado'              => $raw['estado_del_procedimiento'] ?? $raw['estado'] ?? '',
            'fecha_publicacion'   => $raw['fecha_de_publicacion_del'] ?? $raw['fecha_publicacion'] ?? '',
            'modalidad'           => $raw['modalidad_de_contratacion'] ?? '',
            'valor'               => $raw['precio_base'] ?? $raw['valor_del_contrato'] ?? null,
            'municipio'           => $raw['ciudad_de_la_unidad_de'] ?? $raw['municipio'] ?? '',
            'ciudad'              => $raw['ciudad_entidad'] ?? '',
        ];
    }

    private function normalize(string $str): string
    {
        // ponytail: strip accents + lowercase for accent-insensitive search
        return mb_strtolower(trim(
            iconv('UTF-8', 'ASCII//TRANSLIT', $str) ?: $str
        ));
    }
}
