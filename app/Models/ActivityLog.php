<?php

namespace App\Models;

use Database\Factories\ActivityLogFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

#[Fillable([
    'user_id',
    'user_name',
    'subject_type',
    'subject_id',
    'action',
    'description',
    'properties',
    'ip_address',
])]
class ActivityLog extends Model
{
    /** @use HasFactory<ActivityLogFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'properties' => 'array',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function subject(): MorphTo
    {
        return $this->morphTo();
    }

    /**
     * Safely record an activity log without logging sensitive data.
     */
    public static function record(
        string $action,
        string $description,
        ?User $user = null,
        ?string $ipAddress = null,
        ?Model $subject = null,
        array $properties = []
    ): static {
        $user = $user ?? auth()->user();

        // Never log sensitive fields
        unset($properties['password'], $properties['two_factor_secret'], $properties['two_factor_recovery_codes'], $properties['remember_token']);

        return static::create([
            'user_id' => $user?->id,
            'user_name' => $user?->name ?? 'System',
            'subject_type' => $subject ? get_class($subject) : null,
            'subject_id' => $subject?->getKey(),
            'action' => $action,
            'description' => $description,
            'properties' => ! empty($properties) ? $properties : null,
            'ip_address' => $ipAddress ?? request()?->ip(),
        ]);
    }
}
