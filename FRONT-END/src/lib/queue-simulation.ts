import { useEffect, useState } from "react";

export type QueueStatusValue = "Waiting" | "Serving" | "Completed";

export type QueueTicket = {
  queueNumber: string;
  counter: string;
  service: string;
  status: QueueStatusValue;
  owner?: "student" | "walk-in";
  priority?: boolean;
};

export type QueueNotification = {
  id: string;
  message: string;
  time: string;
  read: boolean;
};

export type QueueSystemState = {
  currentServing: QueueTicket | null;
  waiting: QueueTicket[];
  completed: QueueTicket[];
  notifications: QueueNotification[];
  version: number;
};

export type CurrentQueue = QueueTicket & {
  peopleAhead: number;
  estimatedMinutes: number;
};

const QUEUE_STATE_KEY = "smartQueueState";
const CURRENT_QUEUE_KEY = "currentQueue";
const QUEUE_CANCELED_KEY = "queueCanceled";
const QUEUE_EVENT = "smart-queue-updated";

const serviceTypes = [
  "Academic Inquiries",
  "Student Records Inquiries",
  "New Application Inquiries",
  "ID Card & Security",
  "Residency & Insurance",
  "Financial & Scholarship",
];

const defaultWaiting: QueueTicket[] = Array.from({ length: 36 }, (_, index) => {
  const queueNumber = String(6008 + index);
  return {
    queueNumber,
    counter: "Counter 2",
    service: serviceTypes[index % serviceTypes.length],
    status: "Waiting",
    owner: "walk-in",
  };
});

const defaultState: QueueSystemState = {
  currentServing: {
    queueNumber: "6007",
    counter: "Counter 2",
    service: "Student Records Inquiries",
    status: "Serving",
    owner: "walk-in",
  },
  waiting: defaultWaiting,
  completed: [],
  notifications: [],
  version: 1,
};

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;

  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}

function writeState(state: QueueSystemState) {
  window.localStorage.setItem(QUEUE_STATE_KEY, JSON.stringify(state));
  window.dispatchEvent(new Event(QUEUE_EVENT));
}

export function getQueueState(): QueueSystemState {
  const saved = readJson<QueueSystemState>(QUEUE_STATE_KEY);
  if (saved) return saved;

  if (typeof window !== "undefined") {
    writeState(defaultState);
  }

  return defaultState;
}

export function getCurrentQueue(): CurrentQueue | null {
  if (typeof window === "undefined") return null;
  if (window.localStorage.getItem(QUEUE_CANCELED_KEY) === "true") return null;

  const saved = readJson<CurrentQueue>(CURRENT_QUEUE_KEY);
  if (!saved) return null;

  return syncCurrentQueue(saved.queueNumber);
}

export function requestStudentQueue(counter: string, service: string): CurrentQueue {
  const state = getQueueState();
  const queueNumber = "6020";
  const existingIndex = state.waiting.findIndex((ticket) => ticket.queueNumber === queueNumber);

  const ticket: QueueTicket = {
    queueNumber,
    counter: `Counter ${counter}`,
    service,
    status: "Waiting",
    owner: "student",
  };

  const waiting = [...state.waiting];
  if (existingIndex >= 0) {
    waiting[existingIndex] = ticket;
  } else if (state.currentServing?.queueNumber !== queueNumber) {
    waiting.push(ticket);
  }

  const nextState = {
    ...state,
    waiting,
    version: state.version + 1,
  };

  writeState(nextState);
  window.localStorage.removeItem(QUEUE_CANCELED_KEY);
  return syncCurrentQueue(queueNumber) ?? {
    ...ticket,
    peopleAhead: waiting.findIndex((item) => item.queueNumber === queueNumber),
    estimatedMinutes: Math.max(1, waiting.findIndex((item) => item.queueNumber === queueNumber) + 1) * 2,
  };
}

export function syncCurrentQueue(queueNumber?: string): CurrentQueue | null {
  if (typeof window === "undefined") return null;
  if (window.localStorage.getItem(QUEUE_CANCELED_KEY) === "true") return null;

  const saved = readJson<CurrentQueue>(CURRENT_QUEUE_KEY);
  const targetQueueNumber = queueNumber ?? saved?.queueNumber;
  if (!targetQueueNumber) return null;

  const state = getQueueState();
  const waitingIndex = state.waiting.findIndex((ticket) => ticket.queueNumber === targetQueueNumber);
  const serving = state.currentServing?.queueNumber === targetQueueNumber ? state.currentServing : null;
  const completed = state.completed.find((ticket) => ticket.queueNumber === targetQueueNumber);
  const base = serving ?? completed ?? state.waiting[waitingIndex] ?? saved;

  if (!base) return null;

  const currentQueue: CurrentQueue = {
    ...base,
    status: serving ? "Serving" : completed ? "Completed" : "Waiting",
    peopleAhead: serving || completed ? 0 : Math.max(0, waitingIndex),
    estimatedMinutes: serving || completed ? 0 : Math.max(1, waitingIndex + 1) * 2,
  };

  window.localStorage.setItem(CURRENT_QUEUE_KEY, JSON.stringify(currentQueue));
  return currentQueue;
}

export function cancelStudentQueue(queueNumber?: string) {
  const state = getQueueState();
  const saved = readJson<CurrentQueue>(CURRENT_QUEUE_KEY);
  const targetQueueNumber = queueNumber ?? saved?.queueNumber;

  if (targetQueueNumber) {
    writeState({
      ...state,
      waiting: state.waiting.filter((ticket) => ticket.queueNumber !== targetQueueNumber),
      version: state.version + 1,
    });
  }

  window.localStorage.removeItem(CURRENT_QUEUE_KEY);
  window.localStorage.setItem(QUEUE_CANCELED_KEY, "true");
}

export function callNextQueue(counter?: string) {
  const state = getQueueState();
  const matchesCounter = (ticket: QueueTicket) => !counter || ticket.counter === counter;
  const priorityIndex = state.waiting.findIndex((ticket) => matchesCounter(ticket) && ticket.priority);
  const regularIndex = state.waiting.findIndex(matchesCounter);
  const nextIndex = priorityIndex >= 0 ? priorityIndex : regularIndex;
  const next = state.waiting[nextIndex];
  if (!next) return state;

  const remaining = state.waiting.filter((_, index) => index !== nextIndex);

  const previous = state.currentServing ? { ...state.currentServing, status: "Completed" as const } : null;
  const currentServing = { ...next, status: "Serving" as const, priority: false };
  const notifications = [...state.notifications];

  if (currentServing.owner === "student") {
    notifications.unshift({
      id: `${Date.now()}-${currentServing.queueNumber}`,
      message: `Your queue number ${currentServing.queueNumber} is now being served at ${currentServing.counter}.`,
      time: "Updated Just Now",
      read: false,
    });
  }

  const nextState: QueueSystemState = {
    currentServing,
    waiting: remaining,
    completed: previous ? [previous, ...state.completed] : state.completed,
    notifications,
    version: state.version + 1,
  };

  writeState(nextState);
  syncCurrentQueue();
  return nextState;
}

export function toggleQueuePriority(queueNumber: string) {
  const state = getQueueState();
  writeState({
    ...state,
    waiting: state.waiting.map((ticket) =>
      ticket.queueNumber === queueNumber ? { ...ticket, priority: !ticket.priority } : ticket,
    ),
    version: state.version + 1,
  });
}

export function markNotificationsRead() {
  const state = getQueueState();
  writeState({
    ...state,
    notifications: state.notifications.map((notification) => ({ ...notification, read: true })),
    version: state.version + 1,
  });
}

export function subscribeQueueUpdates(callback: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if ([QUEUE_STATE_KEY, CURRENT_QUEUE_KEY, QUEUE_CANCELED_KEY].includes(event.key ?? "")) {
      callback();
    }
  };

  window.addEventListener(QUEUE_EVENT, callback);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(QUEUE_EVENT, callback);
    window.removeEventListener("storage", handleStorage);
  };
}

export function useQueueState() {
  const [state, setState] = useState<QueueSystemState>(() => getQueueState());

  useEffect(() => {
    const refresh = () => setState(getQueueState());
    refresh();
    return subscribeQueueUpdates(refresh);
  }, []);

  return state;
}

export function useCurrentQueue() {
  const [currentQueue, setCurrentQueue] = useState<CurrentQueue | null>(() => getCurrentQueue());

  useEffect(() => {
    const refresh = () => setCurrentQueue(getCurrentQueue());
    refresh();
    return subscribeQueueUpdates(refresh);
  }, []);

  return currentQueue;
}
