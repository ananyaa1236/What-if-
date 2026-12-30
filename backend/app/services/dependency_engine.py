"""NetworkX-powered Causal Dependency Graph Engine.

Validates DAG structure (detects missing nodes and circular dependencies),
computes topological execution order, tracks upstream ancestors & downstream
descendants, and propagates shocks through explicitly registered model rules.
"""

from typing import Any
import networkx as nx

from app.services.butterfly_engine import evaluate_butterfly_chain, list_butterfly_chains


def build_nx_graph(nodes: list[dict[str, Any]], edges: list[dict[str, Any]]) -> nx.DiGraph:
    """Build and validate a directed acyclic graph using NetworkX."""
    node_ids = {n["id"] for n in nodes}
    g = nx.DiGraph()
    for n in nodes:
        g.add_node(n["id"], **n)

    for e in edges:
        src, tgt = e["source"], e["target"]
        if src not in node_ids:
            raise ValueError(f"Missing dependency node '{src}' referenced by edge '{e.get('id', '?')}'.")
        if tgt not in node_ids:
            raise ValueError(f"Missing target node '{tgt}' referenced by edge '{e.get('id', '?')}'.")
        g.add_edge(src, tgt, **e)

    if not nx.is_directed_acyclic_graph(g):
        cycles = list(nx.simple_cycles(g))
        raise ValueError(f"Circular dependency detected in graph: {cycles[0]}")
    return g


def analyze_graph_topology(nodes: list[dict[str, Any]], edges: list[dict[str, Any]]) -> dict[str, Any]:
    """Return topological order, root nodes, leaf nodes, and per-node reachability."""
    g = build_nx_graph(nodes, edges)
    topo_order = list(nx.topological_sort(g))
    roots = [n for n, deg in g.in_degree() if deg == 0]
    leaves = [n for n, deg in g.out_degree() if deg == 0]

    lineage = {
        nid: {
            "upstream": sorted(nx.ancestors(g, nid)),
            "downstream": sorted(nx.descendants(g, nid)),
        }
        for nid in topo_order
    }
    return {
        "is_dag": True,
        "topological_order": topo_order,
        "root_nodes": roots,
        "leaf_nodes": leaves,
        "node_count": g.number_of_nodes(),
        "edge_count": g.number_of_edges(),
        "lineage": lineage,
    }


def propagate_shock(chain_id: str, overrides: dict[str, float] | None = None) -> dict[str, Any]:
    """Evaluate a registered dependency chain and enrich with NetworkX topology metadata."""
    data = evaluate_butterfly_chain(chain_id, overrides)
    topology = analyze_graph_topology(data["nodes"], data["edges"])
    data["topology"] = topology
    return data


def get_model_graph_mapping(model_id: str) -> dict[str, Any]:
    """Map any registered simulation model ID to its corresponding dependency graph."""
    chain_map = {
        "daily-savings": "petrol-price-ripple",
        "monthly-investment": "petrol-price-ripple",
        "study-time": "study-habit-ripple",
        "plastic-reduction": "plastic-policy-ripple",
        "public-transport": "petrol-price-ripple",
        "product-pricing": "petrol-price-ripple",
    }
    if model_id in {c["id"] for c in list_butterfly_chains()}:
        return propagate_shock(model_id)
    chain_id = chain_map.get(model_id)
    if not chain_id:
        raise KeyError(f"No dependency graph registered for model '{model_id}'.")
    return propagate_shock(chain_id)
