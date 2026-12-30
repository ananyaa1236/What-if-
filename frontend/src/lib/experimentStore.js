/**
 * Guest-mode local experiment persistence layered safely over the backend API.
 * Keeps experiments resilient even if a user reloads offline or restarts the local DB.
 */

import { api } from './api';

const STORAGE_KEY = 'whatif_saved_experiments_v1';

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocal(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota issues
  }
}

export async function fetchExperiments() {
  try {
    const serverItems = await api.listExperiments();
    writeLocal(serverItems);
    return { items: serverItems, source: 'server' };
  } catch {
    return { items: readLocal(), source: 'local' };
  }
}

export async function saveExperiment(payload) {
  try {
    const created = await api.createExperiment(payload);
    const local = readLocal().filter((i) => i.id !== created.id);
    writeLocal([created, ...local]);
    return { item: created, source: 'server' };
  } catch {
    const fallback = {
      id: `local-${Date.now()}`,
      simulation_id: payload.simulation_id,
      simulation_title: payload.simulation_title || payload.simulation_id,
      simulation_category: payload.simulation_category || null,
      title: payload.title,
      input_parameters: payload.input_parameters,
      output_results: payload.output_results || {},
      assumptions: payload.assumptions || {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      localOnly: true,
    };
    writeLocal([fallback, ...readLocal()]);
    return { item: fallback, source: 'local' };
  }
}

export async function renameExperimentItem(id, title) {
  if (!String(id).startsWith('local-')) {
    try {
      const updated = await api.renameExperiment(id, title);
      const next = readLocal().map((i) => (i.id === id ? updated : i));
      writeLocal(next);
      return updated;
    } catch {
      // Fallback to local update
    }
  }
  const next = readLocal().map((i) =>
    i.id === id ? { ...i, title, updated_at: new Date().toISOString() } : i
  );
  writeLocal(next);
  return next.find((i) => i.id === id);
}

export async function deleteExperimentItem(id) {
  if (!String(id).startsWith('local-')) {
    try {
      await api.deleteExperiment(id);
    } catch {
      // Still clean locally
    }
  }
  const next = readLocal().filter((i) => i.id !== id);
  writeLocal(next);
  return next;
}
