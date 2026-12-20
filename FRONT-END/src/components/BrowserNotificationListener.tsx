import { API_URL } from "../lib/api";
import { useEffect, useRef, useState } from "react";

const API_URL = API_URL;

type NotificationRecord = {
  id: string;
  data?: {
    title?: string;
    message?: string;
    queue_id?: number | null;
  };
};

type NotificationResponse = {
  data?: NotificationRecord[];
};

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const output = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; i++) {
    output[i] = rawData.charCodeAt(i);
  }

  return output;
}

export function BrowserNotificationListener() {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] =
    useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);

  // Keeps track of notifications already seen by this browser tab.
  const knownIds = useRef<Set<string> | null>(null);

  // Check browser support and register the service worker for Web Push.
  useEffect(() => {
    let active = true;

    const checkSupport = async () => {
      const isSupported =
        "Notification" in window &&
        "serviceWorker" in navigator &&
        "PushManager" in window;

      if (!active) return;
      setSupported(isSupported);

      if (!isSupported) return;

      setPermission(Notification.permission);

      try {
        const registration =
          await navigator.serviceWorker.register("/sw.js");

        const existingSubscription =
          await registration.pushManager.getSubscription();

        if (active && existingSubscription) {
          setSubscribed(true);
        }
      } catch (error) {
        console.error("Service worker registration error:", error);
      }
    };

    checkSupport();

    return () => {
      active = false;
    };
  }, []);

  // Restore the previous browser-popup mechanism.
  // This checks Laravel's database notifications every 5 seconds.
  useEffect(() => {
    let active = true;

    const checkNotifications = async () => {
      const token = localStorage.getItem("authToken");

      if (!token) {
        knownIds.current = null;
        return;
      }

      try {
        const response = await fetch(`${API_URL}/notifications`, {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          return;
        }

        const result: NotificationResponse = await response.json();

        if (!active) return;

        const notifications = result.data ?? [];

        // Do not show old notifications as popups when the page first loads.
        if (knownIds.current === null) {
          knownIds.current = new Set(
            notifications.map((notification) => String(notification.id))
          );
          return;
        }

        const newNotifications = notifications.filter(
          (notification) =>
            !knownIds.current?.has(String(notification.id))
        );

        notifications.forEach((notification) => {
          knownIds.current?.add(String(notification.id));
        });

        if (
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          newNotifications.forEach((notification) => {
            new Notification(
              notification.data?.title ?? "UNITEN Smart Queue",
              {
                body:
                  notification.data?.message ??
                  "You have a new queue notification.",
                icon: "/favicon.ico",
                tag: `queue-notification-${notification.id}`,
              }
            );
          });
        }
      } catch (error) {
        console.error("Browser notification polling error:", error);
      }
    };

    checkNotifications();
    const interval = window.setInterval(checkNotifications, 5000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const enableNotifications = async () => {
    setLoading(true);

    try {
      const token = localStorage.getItem("authToken");

      if (!token) {
        alert("Please log in before enabling notifications.");
        return;
      }

      const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;

      if (!publicKey) {
        throw new Error("VAPID public key is missing from frontend .env.");
      }

      const permissionResult =
        await Notification.requestPermission();

      setPermission(permissionResult);

      if (permissionResult !== "granted") {
        alert("Notification permission was not granted.");
        return;
      }

      const registration =
        await navigator.serviceWorker.register("/sw.js");

      await navigator.serviceWorker.ready;

      let subscription =
        await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey:
            urlBase64ToUint8Array(publicKey) as BufferSource,
        });
      }

      const response = await fetch(`${API_URL}/push-subscriptions`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(subscription.toJSON()),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.message || "Unable to save push subscription."
        );
      }

      setSubscribed(true);
      alert("Notifications enabled successfully!");
    } catch (error) {
      console.error("Push notification setup error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong while enabling notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  if (
  !supported ||
  permission === "denied" ||
  subscribed
) {
  return null;
}

  return (
    <button
      type="button"
      onClick={enableNotifications}
      disabled={loading}
      className="fixed bottom-24 right-4 z-50 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg disabled:opacity-50"
    >
      {loading ? "Enabling..." : "Enable Browser Notifications"}
    </button>
  );
}
