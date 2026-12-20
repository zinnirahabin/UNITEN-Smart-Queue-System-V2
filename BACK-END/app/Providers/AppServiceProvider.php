<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Event;
use Illuminate\Notifications\Events\NotificationSent;
use Illuminate\Notifications\Events\NotificationFailed;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Event::listen(NotificationSent::class, function (NotificationSent $event) {
            if (str_contains((string) $event->channel, 'WebPush')) {
                Log::info('WEB PUSH SENT', [
                    'user_id' => $event->notifiable->id ?? null,
                    'notification' => get_class($event->notification),
                    'channel' => $event->channel,
                ]);
            }
        });

        Event::listen(NotificationFailed::class, function (NotificationFailed $event) {
            if (str_contains((string) $event->channel, 'WebPush')) {
                Log::error('WEB PUSH FAILED', [
                    'user_id' => $event->notifiable->id ?? null,
                    'notification' => get_class($event->notification),
                    'channel' => $event->channel,
                    'error' => $event->data['exception'] ?? 'Unknown error',
                ]);
            }
        });
    }
}
