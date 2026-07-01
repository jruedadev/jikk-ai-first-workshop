<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Bookmark>
 */
class BookmarkFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'convocatoria_id' => 'SECOP-' . fake()->unique()->randomNumber(6),
            'convocatoria_title' => fake()->sentence(6),
            'convocatoria_entidad' => fake()->company(),
            'convocatoria_estado' => fake()->randomElement(['Convocado', 'Adjudicado', 'Evaluacion', 'Cerrado']),
        ];
    }
}
