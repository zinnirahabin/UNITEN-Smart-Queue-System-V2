<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use NotificationChannels\WebPush\HasPushSubscriptions;

#[Fillable([
    'name',
    'student_id',
    'email',
    'password',
    'role',
    'counter_id',
    'station_code',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable, HasPushSubscriptions;

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'counter_id' => 'integer',
        ];
    }

    public function queues(): HasMany
    {
        return $this->hasMany(Queue::class);
    }

    public function weeklySchedules(): HasMany
    {
        return $this->hasMany(StaffWeeklySchedule::class);
    }

    public function dailyOverrides(): HasMany
    {
        return $this->hasMany(StaffDailyOverride::class);
    }

    public function getStationLabelAttribute(): ?string
    {
        if (!$this->counter_id || !$this->station_code) {
            return null;
        }

        return $this->counter_id . $this->station_code;
    }
}
