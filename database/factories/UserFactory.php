<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'role_id' => fn () => $this->resolveRoleId(UserRole::Siswa),
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'is_active' => true,
            'remember_token' => Str::random(10),
        ];
    }

    public function admin(): static
    {
        return $this->state(fn () => [
            'role_id' => $this->resolveRoleId(UserRole::Admin),
        ]);
    }

    public function teacher(): static
    {
        return $this->state(fn () => [
            'role_id' => $this->resolveRoleId(UserRole::Guru),
        ]);
    }

    public function student(): static
    {
        return $this->state(fn () => [
            'role_id' => $this->resolveRoleId(UserRole::Siswa),
        ]);
    }

    public function inactive(): static
    {
        return $this->state(fn () => [
            'is_active' => false,
        ]);
    }

    public function unverified(): static
    {
        return $this->state(fn () => [
            'email_verified_at' => null,
        ]);
    }

    private function resolveRoleId(UserRole $role): int
    {
        return Role::query()->firstOrCreate(
            ['name' => $role->value],
            ['label' => $role->label(), 'description' => $role->label()]
        )->id;
    }
}
