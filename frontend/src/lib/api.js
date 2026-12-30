/**
 * Centralized API client for the WHAT IF? FastAPI backend.
 * In development, Vite proxies /api -> http://127.0.0.1:8000.
 */

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON response
  }

  if (!response.ok) {
    const message = data?.detail || data?.message || `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const api = {
  getHealth: () => request('/api/health'),

  listSimulations: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.category && params.category !== 'All') qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    if (params.difficulty && params.difficulty !== 'All') qs.set('difficulty', params.difficulty);
    if (params.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    return request(`/api/simulations${query ? `?${query}` : ''}`);
  },

  getSimulation: (id) => request(`/api/simulations/${encodeURIComponent(id)}`),

  runSimulation: (id, parameters, baselineParameters = null, includeSensitivity = true) =>
    request(`/api/simulations/${encodeURIComponent(id)}/run`, {
      method: 'POST',
      body: JSON.stringify({
        parameters,
        baseline_parameters: baselineParameters,
        include_sensitivity: includeSensitivity,
      }),
    }),

  parseScenario: (prompt) =>
    request('/api/scenarios/parse', {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    }),

  compareScenarios: (simulationId, scenarios) =>
    request('/api/scenarios/compare', {
      method: 'POST',
      body: JSON.stringify({
        simulation_id: simulationId,
        scenarios,
      }),
    }),

  listExperiments: (simulationId = null) => {
    const query = simulationId ? `?simulation_id=${encodeURIComponent(simulationId)}` : '';
    return request(`/api/experiments${query}`);
  },

  createExperiment: (payload) =>
    request('/api/experiments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  renameExperiment: (id, title) =>
    request(`/api/experiments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }),

  deleteExperiment: (id) =>
    request(`/api/experiments/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Advanced Simulation Lab APIs
  getAlternateTimelines: (simulationId, parameters, overrides = null) =>
    request('/api/advanced/timelines', {
      method: 'POST',
      body: JSON.stringify({ simulation_id: simulationId, parameters, overrides }),
    }),

  solveReverse: (simulationId, targetValue, horizonValue, constraints = {}) =>
    request('/api/advanced/reverse', {
      method: 'POST',
      body: JSON.stringify({
        simulation_id: simulationId,
        target_value: targetValue,
        horizon_value: horizonValue,
        constraints,
      }),
    }),

  runMonteCarlo: (payload) =>
    request('/api/advanced/monte-carlo', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listButterflyChains: () => request('/api/advanced/butterfly'),

  evaluateButterflyChain: (chainId, overrides = {}) =>
    request(`/api/advanced/butterfly/${encodeURIComponent(chainId)}/evaluate`, {
      method: 'POST',
      body: JSON.stringify({ overrides }),
    }),

  getArenaConfig: () => request('/api/advanced/arena'),

  evaluateArena: (allocations) =>
    request('/api/advanced/arena/evaluate', {
      method: 'POST',
      body: JSON.stringify({ allocations }),
    }),

  simplifyScenario: (simulationId, parameters) =>
    request('/api/advanced/simplify', {
      method: 'POST',
      body: JSON.stringify({ simulation_id: simulationId, parameters }),
    }),

  getSensitivityHeatmap: (modelId, parameters, xKey = null, yKey = null, steps = 7) =>
    request('/api/simulations/heatmap', {
      method: 'POST',
      body: JSON.stringify({ model_id: modelId, parameters, x_key: xKey, y_key: yKey, steps }),
    }),

  solveReverseV2: (modelId, targetValue, horizonValue, constraints = {}, solveFor = 'primary_input') =>
    request('/api/simulations/reverse', {
      method: 'POST',
      body: JSON.stringify({
        model_id: modelId,
        target_value: targetValue,
        horizon_value: horizonValue,
        constraints,
        solve_for: solveFor,
      }),
    }),

  duplicateExperiment: (id) =>
    request(`/api/experiments/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
    }),

  listExperimentVersions: (id) =>
    request(`/api/experiments/${encodeURIComponent(id)}/versions`),
};
