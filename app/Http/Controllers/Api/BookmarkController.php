<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Bookmark;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BookmarkController extends Controller
{
    public function __construct()
    {
    }

    public function index(): JsonResponse
    {
        $bookmarks = auth()->user()->bookmarks()->latest()->get();
        return response()->json($bookmarks);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'convocatoria_id' => 'required|string',
            'convocatoria_titulo' => 'required|string|max:255',
            'convocatoria_entidad' => 'nullable|string|max:255',
            'convocatoria_estado' => 'nullable|string|max:255',
        ]);

        $data = [
            'convocatoria_id' => $validated['convocatoria_id'],
            'convocatoria_title' => $validated['convocatoria_titulo'],
            'convocatoria_entidad' => $validated['convocatoria_entidad'] ?? null,
            'convocatoria_estado' => $validated['convocatoria_estado'] ?? null,
        ];

        $bookmark = auth()->user()->bookmarks()->create($data);

        return response()->json($bookmark, 201);
    }

    public function destroy(string $convocatoriaId): JsonResponse
    {
        $deleted = auth()->user()->bookmarks()
            ->where('convocatoria_id', $convocatoriaId)
            ->delete();

        if ($deleted === 0) {
            return response()->json(['error' => 'Not found'], 404);
        }

        return response()->json(null, 204);
    }

    public function check(string $convocatoriaId): JsonResponse
    {
        $exists = auth()->user()->bookmarks()
            ->where('convocatoria_id', $convocatoriaId)
            ->exists();

        return response()->json(['bookmarked' => $exists]);
    }
}
