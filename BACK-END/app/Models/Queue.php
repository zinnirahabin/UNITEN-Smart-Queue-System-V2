<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Queue extends Model
{
    protected $fillable = [
    'user_id',
    'counter_id',
    'called_by_staff_id',
    'queue_number',
    'service_type',
    'status',
    'called_at',
    'completed_at',
    'estimated_wait_minutes',
    'almost_turn_notified_at',
    'delay_alert_sent_at',
];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function calledByStaff(): BelongsTo
    {
        return $this->belongsTo(User::class, 'called_by_staff_id');
    }
}
