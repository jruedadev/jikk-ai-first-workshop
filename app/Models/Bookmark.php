<?php

namespace App\Models;

use Database\Factories\BookmarkFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Bookmark extends Model
{
    /** @use HasFactory<BookmarkFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'convocatoria_id',
        'convocatoria_title',
        'convocatoria_entidad',
        'convocatoria_estado',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
