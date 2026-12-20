import { useEffect, useState } from "react";

export type StaffAccount = {
  id: string;
  name: string;
  password: string;
  counter: string;
};

const STAFF_ACCOUNTS_KEY = "smartQueueStaffAccounts";
const STAFF_ACCOUNTS_EVENT = "smart-queue-staff-accounts-updated";

const defaultStaffAccounts: StaffAccount[] = [
  { id: "staff", name: "Counter Staff 2", password: "staff1234", counter: "Counter 2" },
  { id: "STF1001", name: "Counter Staff 1", password: "staff1234", counter: "Counter 1" },
  { id: "STF1002", name: "Nur Aisyah", password: "staff1234", counter: "Counter 2" },
  { id: "STF1003", name: "Counter Staff 3", password: "staff1234", counter: "Counter 3" },
  { id: "STF1004", name: "Muhammad Hakimi", password: "staff1234", counter: "Counter 4" },
  { id: "STF1005", name: "Siti Hajar", password: "staff1234", counter: "Counter 5" },
  { id: "STF1006", name: "Adam Irfan", password: "staff1234", counter: "Counter 6" },
  { id: "STF1007", name: "Farah Nabila", password: "staff1234", counter: "Counter 1" },
  { id: "STF1008", name: "Ammar Danish", password: "staff1234", counter: "Counter 3" },
  { id: "STF1009", name: "Mira Sofea", password: "staff1234", counter: "Counter 5" },
];

function readStaffAccounts(): StaffAccount[] | null {
  if (typeof window === "undefined") return null;

  try {
    const saved = window.localStorage.getItem(STAFF_ACCOUNTS_KEY);
    return saved ? (JSON.parse(saved) as StaffAccount[]) : null;
  } catch {
    return null;
  }
}

export function getStaffAccounts() {
  const saved = readStaffAccounts();
  if (saved) {
    if (saved.length >= defaultStaffAccounts.length) return saved;
    const savedIds = new Set(saved.map((account) => account.id));
    const nextAccounts = [...saved, ...defaultStaffAccounts.filter((account) => !savedIds.has(account.id))];
    saveStaffAccounts(nextAccounts);
    return nextAccounts;
  }

  if (typeof window !== "undefined") {
    saveStaffAccounts(defaultStaffAccounts);
  }

  return defaultStaffAccounts;
}

export function saveStaffAccounts(accounts: StaffAccount[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STAFF_ACCOUNTS_KEY, JSON.stringify(accounts));
  window.dispatchEvent(new Event(STAFF_ACCOUNTS_EVENT));
}

export function findStaffAccount(userId: string, password: string) {
  const normalizedId = userId.trim().toLowerCase();
  return getStaffAccounts().find(
    (account) => account.id.trim().toLowerCase() === normalizedId && account.password === password,
  );
}

export function useStaffAccounts() {
  const [accounts, setAccounts] = useState<StaffAccount[]>(() => getStaffAccounts());

  useEffect(() => {
    const refresh = () => setAccounts(getStaffAccounts());
    window.addEventListener(STAFF_ACCOUNTS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(STAFF_ACCOUNTS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return [accounts, setAccounts] as const;
}