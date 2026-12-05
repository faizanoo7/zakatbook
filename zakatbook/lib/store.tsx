"use client";

/**
 * Client-side state store for Zakatbook.
 *
 * A single React Context holds the whole form + settings + history, and
 * mirrors it to localStorage so a user can close the tab and come back.
 * No accounts, no server DB.
 *
 * Storage key: `zakatbook:v1`. Bump the version if the shape changes.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  FormValues,
  NisabMethod,
  CustomRow,
  SectionId,
  MetalPrices,
} from "./zakat";
import { emptyFormValues, SECTIONS } from "./zakat";
import type { FxRates, PriceOverrides } from "./fx";

export interface HistoryEntry {
  id: string;
  year: string;         // "1447 AH" etc — display string
  date: string;         // ISO date
  zakatDue: number;
  zakatableAssets: number;
  currency: string;
  paidAt?: string;      // ISO if marked paid
}

export interface AppSettings {
  currency: string;             // "USD"
  currencySymbol: string;       // "$"
  nisabMethod: NisabMethod;
  hijriDate: string;            // "15 Ramadan 1447 AH"
  gregorianDate: string;        // "Mar 12, 2026"
}

export interface AppState {
  values: FormValues;
  settings: AppSettings;
  history: HistoryEntry[];
  prices: MetalPrices | null;
  fx: FxRates | null;
  priceOverrides: PriceOverrides;
}

const DEFAULT_PRICE_OVERRIDES: PriceOverrides = {
  goldPerGram: null,
  silverPerGram: null,
};

function getHijriDate(): string {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const parts = fmt.formatToParts(now);
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  return `${day} ${month} ${year} AH`;
}

function getGregorianDate(): string {
  return new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const DEFAULT_SETTINGS: AppSettings = {
  currency: "PKR",
  currencySymbol: "Rs",
  nisabMethod: "silver",
  hijriDate: getHijriDate(),
  gregorianDate: getGregorianDate(),
};

const STORAGE_KEY = "zakatbook:v1";

interface StoreContextValue extends AppState {
  setFieldValue: (section: SectionId, fieldId: string, value: number) => void;
  setFieldCurrency: (section: SectionId, fieldId: string, currency: string) => void;
  addCustomRow: (section: SectionId, row: Omit<CustomRow, "id">) => void;
  removeCustomRow: (section: SectionId, rowId: string) => void;
  updateCustomRow: (section: SectionId, rowId: string, patch: Partial<CustomRow>) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setPrices: (prices: MetalPrices) => void;
  setFx: (fx: FxRates) => void;
  setPriceOverride: (metal: "gold" | "silver", value: number | null) => void;
  saveToHistory: (entry: Omit<HistoryEntry, "id">) => HistoryEntry;
  markHistoryPaid: (id: string) => void;
  resetForm: () => void;
  hydrated: boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function loadFromStorage(): Partial<AppState> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<AppState>;
  } catch {
    return null;
  }
}

function saveToStorage(state: AppState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be full or blocked (private mode). Silently ignore —
    // in-memory state still works.
  }
}

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [values, setValues] = useState<FormValues>(() => emptyFormValues());
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [prices, setPrices] = useState<MetalPrices | null>(null);
  const [fx, setFx] = useState<FxRates | null>(null);
  const [priceOverrides, setPriceOverrides] = useState<PriceOverrides>(DEFAULT_PRICE_OVERRIDES);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate once on the client.
  useEffect(() => {
    const loaded = loadFromStorage();
    if (loaded) {
      // Merge cautiously — always fall back to defaults for missing keys.
      if (loaded.values) {
        const defaults = emptyFormValues();
        const merged = { ...defaults, ...loaded.values };
        // Per-section merge so older saves (pre-fieldCurrency) still get
        // a valid fieldCurrency map instead of an undefined one.
        for (const s of SECTIONS) {
          merged[s.id] = { ...defaults[s.id], ...merged[s.id] };
        }
        setValues(merged);
      }
      if (loaded.settings) setSettings({ ...DEFAULT_SETTINGS, ...loaded.settings });
      if (Array.isArray(loaded.history)) setHistory(loaded.history);
      if (loaded.prices) setPrices(loaded.prices);
      if (loaded.fx) setFx(loaded.fx);
      if (loaded.priceOverrides) {
        setPriceOverrides({ ...DEFAULT_PRICE_OVERRIDES, ...loaded.priceOverrides });
      }
    }
    setHydrated(true);
  }, []);

  // Persist on every change (post-hydration).
  useEffect(() => {
    if (!hydrated) return;
    saveToStorage({ values, settings, history, prices, fx, priceOverrides });
  }, [values, settings, history, prices, fx, priceOverrides, hydrated]);

  const setFieldValue = useCallback(
    (section: SectionId, fieldId: string, value: number) => {
      setValues((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          fields: { ...prev[section].fields, [fieldId]: value },
        },
      }));
    },
    [],
  );

  const setFieldCurrency = useCallback(
    (section: SectionId, fieldId: string, currency: string) => {
      setValues((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          fieldCurrency: { ...prev[section].fieldCurrency, [fieldId]: currency },
        },
      }));
    },
    [],
  );

  const setPriceOverride = useCallback((metal: "gold" | "silver", value: number | null) => {
    setPriceOverrides((prev) => ({
      ...prev,
      [metal === "gold" ? "goldPerGram" : "silverPerGram"]: value,
    }));
  }, []);

  const addCustomRow = useCallback(
    (section: SectionId, row: Omit<CustomRow, "id">) => {
      setValues((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          custom: [...prev[section].custom, { ...row, id: uid() }],
        },
      }));
    },
    [],
  );

  const removeCustomRow = useCallback((section: SectionId, rowId: string) => {
    setValues((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        custom: prev[section].custom.filter((r) => r.id !== rowId),
      },
    }));
  }, []);

  const updateCustomRow = useCallback(
    (section: SectionId, rowId: string, patch: Partial<CustomRow>) => {
      setValues((prev) => ({
        ...prev,
        [section]: {
          ...prev[section],
          custom: prev[section].custom.map((r) =>
            r.id === rowId ? { ...r, ...patch } : r,
          ),
        },
      }));
    },
    [],
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const saveToHistory = useCallback(
    (entry: Omit<HistoryEntry, "id">) => {
      const record: HistoryEntry = { ...entry, id: uid() };
      setHistory((prev) => [record, ...prev]);
      return record;
    },
    [],
  );

  const markHistoryPaid = useCallback((id: string) => {
    setHistory((prev) =>
      prev.map((h) => (h.id === id ? { ...h, paidAt: new Date().toISOString() } : h)),
    );
  }, []);

  const resetForm = useCallback(() => {
    setValues(emptyFormValues());
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      values,
      settings,
      history,
      prices,
      fx,
      priceOverrides,
      setFieldValue,
      setFieldCurrency,
      addCustomRow,
      removeCustomRow,
      updateCustomRow,
      updateSettings,
      setPrices,
      setFx,
      setPriceOverride,
      saveToHistory,
      markHistoryPaid,
      resetForm,
      hydrated,
    }),
    [
      values,
      settings,
      history,
      prices,
      fx,
      priceOverrides,
      hydrated,
      setFieldValue,
      setFieldCurrency,
      addCustomRow,
      removeCustomRow,
      updateCustomRow,
      updateSettings,
      setPriceOverride,
      saveToHistory,
      markHistoryPaid,
      resetForm,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within <StoreProvider>");
  return ctx;
}
