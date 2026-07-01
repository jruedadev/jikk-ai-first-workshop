<?php

namespace Tests\Feature;

use App\Models\Bookmark;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookmarkTest extends TestCase
{
    use RefreshDatabase;

    public function test_can_create_bookmark(): void
    {
        $user = User::factory()->create();

        $bookmark = Bookmark::create([
            'user_id' => $user->id,
            'convocatoria_id' => 'TEST-001',
            'convocatoria_title' => 'Test Convocatoria',
            'convocatoria_entidad' => 'Test Entity',
            'convocatoria_estado' => 'Convocado',
        ]);

        $this->assertDatabaseHas('bookmarks', [
            'user_id' => $user->id,
            'convocatoria_id' => 'TEST-001',
        ]);

        $this->assertTrue($bookmark->user->is($user));
        $this->assertTrue($user->bookmarks->contains($bookmark));
    }

    public function test_bookmark_unique_per_user_and_convocatoria(): void
    {
        $user = User::factory()->create();

        Bookmark::create([
            'user_id' => $user->id,
            'convocatoria_id' => 'TEST-001',
            'convocatoria_title' => 'Test A',
            'convocatoria_entidad' => 'Entity A',
            'convocatoria_estado' => 'Convocado',
        ]);

        $this->expectException(\Illuminate\Database\UniqueConstraintViolationException::class);

        Bookmark::create([
            'user_id' => $user->id,
            'convocatoria_id' => 'TEST-001',
            'convocatoria_title' => 'Test B',
            'convocatoria_entidad' => 'Entity B',
            'convocatoria_estado' => 'Adjudicado',
        ]);
    }

    public function test_factory_works(): void
    {
        $bookmark = Bookmark::factory()->create();

        $this->assertNotNull($bookmark->user);
        $this->assertNotEmpty($bookmark->convocatoria_id);
        $this->assertNotEmpty($bookmark->convocatoria_title);
    }

    public function test_bookmark_cascade_deletes_with_user(): void
    {
        $user = User::factory()->create();
        Bookmark::factory()->count(3)->for($user)->create();

        $this->assertEquals(3, $user->bookmarks()->count());

        $user->delete();

        $this->assertEquals(0, Bookmark::count());
    }
}
