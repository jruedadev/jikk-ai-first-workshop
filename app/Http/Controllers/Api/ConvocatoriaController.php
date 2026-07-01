<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\SecopService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ConvocatoriaController extends Controller
{
    public function __construct(
        private readonly SecopService $secopService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['entidad', 'fecha_desde', 'fecha_hasta', 'estado', 'limit', 'offset']);
        $results = $this->secopService->search($filters);

        return response()->json($results);
    }

    public function show(string $id): JsonResponse
    {
        $result = $this->secopService->findById($id);

        if (!$result) {
            return response()->json(['error' => 'Not found'], 404);
        }

        return response()->json($result);
    }
}
