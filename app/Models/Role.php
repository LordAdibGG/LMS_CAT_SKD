<?php

namespace App\Models;

use App\Enums\UserRole;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Role extends Model
{
    protected $fillable = [
        'name',
        'label',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'name' => UserRole::class,
        ];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public static function findByEnum(UserRole $role): ?self
    {
        return static::query()->where('name', $role->value)->first();
    }
}
