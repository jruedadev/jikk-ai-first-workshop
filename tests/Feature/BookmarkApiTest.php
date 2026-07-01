<?php

namespace Tests\Feature;

use App\Models\Bookmark;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookmarkApiTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private string $token;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->token = auth()->login($this->user);
    }

    private function authHeaders(): array
    {
        return ["Authorization" => "Bearer " . $this->token];
    }

    public function test_lists_user_bookmarks(): void
    {
        Bookmark::factory()->count(3)->create(["user_id" => $this->user->id]);

        $response = $this->withHeaders($this->authHeaders())
            ->getJson("/api/bookmarks");

        $response->assertStatus(200)
            ->assertJsonCount(3);
    }

    public function test_creates_a_bookmark(): void
    {
        $response = $this->withHeaders($this->authHeaders())
            ->postJson("/api/bookmarks", [
                "convocatoria_id" => "SECOP-456",
                "convocatoria_titulo" => "Test contract",
                "convocatoria_entidad" => "Test entity",
            ]);

        $response->assertStatus(201)
            ->assertJsonFragment(["convocatoria_id" => "SECOP-456"]);
    }

    public function test_deletes_a_bookmark(): void
    {
        Bookmark::factory()->create([
            "user_id" => $this->user->id,
            "convocatoria_id" => "SECOP-789",
        ]);

        $response = $this->withHeaders($this->authHeaders())
            ->deleteJson("/api/bookmarks/SECOP-789");

        $response->assertStatus(204);
        $this->assertEquals(0, Bookmark::where("convocatoria_id", "SECOP-789")->count());
    }

    public function test_checks_bookmark_status(): void
    {
        Bookmark::factory()->create([
            "user_id" => $this->user->id,
            "convocatoria_id" => "SECOP-EXISTS",
        ]);

        $response = $this->withHeaders($this->authHeaders())
            ->getJson("/api/bookmarks/check/SECOP-EXISTS");

        $response->assertStatus(200)->assertJson(["bookmarked" => true]);
    }

    public function test_requires_auth_for_bookmarks(): void
    {
        $this->getJson("/api/bookmarks")->assertStatus(401);
    }
}
