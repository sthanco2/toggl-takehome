import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { clients as seedClients, projects as seedProjects, timeEntries } from '../data/seed';
import { computeClientMetrics, type ClientMetrics } from '../data/metrics';
import type { Client, ClientAttribute, Project, TimeEntry } from '../data/types';

export type NewClientInput = {
  name: string;
  attributes: ClientAttribute[];
  defaultRate: number;
  currency: string;
  notes?: string;
  contractTerms?: string;
};

type Store = {
  clients: Client[];
  projects: Project[];
  entries: TimeEntry[];
  /** Metrics for every client, archived included — callers filter. */
  metrics: ClientMetrics[];
  metricsFor: (clientId: string) => ClientMetrics | undefined;
  addClient: (input: NewClientInput) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;
  setArchived: (id: string, archived: boolean) => void;
  /** Reclassify a single entry as billable. */
  markEntryBillable: (entryId: string) => void;
  addEntry: (entry: Omit<TimeEntry, 'id'>) => TimeEntry;
  resetToEmpty: () => void;
  resetToSeed: () => void;
};

const StoreContext = createContext<Store | null>(null);

let idCounter = 100;
const nextId = () => `c${++idCounter}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>(seedClients);
  const [projects, setProjects] = useState<Project[]>(seedProjects);
  const [entries, setEntries] = useState<TimeEntry[]>(timeEntries);

  const metrics = useMemo(
    () => clients.map((c) => computeClientMetrics(c, projects, entries)),
    [clients, projects, entries],
  );

  const metricsFor = useCallback(
    (clientId: string) => metrics.find((m) => m.client.id === clientId),
    [metrics],
  );

  const addClient = useCallback((input: NewClientInput) => {
    const client: Client = {
      id: nextId(),
      name: input.name,
      attributes: input.attributes,
      defaultRate: input.defaultRate,
      currency: input.currency,
      notes: input.notes,
      contractTerms: input.contractTerms,
      archived: false,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setClients((prev) => [...prev, client]);
    return client;
  }, []);

  const updateClient = useCallback((id: string, patch: Partial<Client>) => {
    setClients((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const setArchived = useCallback((id: string, archived: boolean) => {
    // Archiving only flips a flag — projects and entries are untouched, so an
    // archived client's history stays computable.
    setClients((prev) => prev.map((c) => (c.id === id ? { ...c, archived } : c)));
  }, []);

  const markEntryBillable = useCallback((entryId: string) => {
    setEntries((prev) =>
      prev.map((e) => (e.id === entryId ? { ...e, billable: true } : e)),
    );
  }, []);

  const addEntry = useCallback((entry: Omit<TimeEntry, 'id'>) => {
    const created: TimeEntry = { ...entry, id: `new-${++idCounter}` };
    setEntries((prev) => [...prev, created]);
    return created;
  }, []);

  const resetToEmpty = useCallback(() => {
    setClients([]);
    setProjects([]);
    setEntries([]);
  }, []);

  const resetToSeed = useCallback(() => {
    setClients(seedClients);
    setProjects(seedProjects);
    setEntries(timeEntries);
  }, []);

  const value = useMemo<Store>(
    () => ({
      clients,
      projects,
      entries,
      metrics,
      metricsFor,
      addClient,
      updateClient,
      setArchived,
      markEntryBillable,
      addEntry,
      resetToEmpty,
      resetToSeed,
    }),
    [
      clients,
      projects,
      entries,
      metrics,
      metricsFor,
      addClient,
      updateClient,
      setArchived,
      markEntryBillable,
      addEntry,
      resetToEmpty,
      resetToSeed,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
