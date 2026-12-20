<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;

class QueueStatusNotification extends Notification
{
    use Queueable;

    public function __construct(
        public string $title,
        public string $message,
        public ?int $queueId = null,
        public ?string $stationLabel = null
    ) {
        //
    }

    public function via(object $notifiable): array
    {
        return ['database', WebPushChannel::class];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'title' => $this->title,
            'message' => $this->message,
            'queue_id' => $this->queueId,
            'station_label' => $this->stationLabel,
        ];
    }

    public function toWebPush(object $notifiable, object $notification): WebPushMessage
    {
        return (new WebPushMessage)
            ->title($this->title)
            ->body($this->message)
            ->icon('/favicon.ico')
            ->badge('/favicon.ico')
            ->tag('queue-' . ($this->queueId ?? 'update'))
            ->data([
                'url' => '/',
                'queue_id' => $this->queueId,
                'station_label' => $this->stationLabel,
            ]);
    }
}
