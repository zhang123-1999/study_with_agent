import { layoutDiagram } from './diagram-layout.js';

export async function prepareResponseForRender(response) {
  if (!response?.diagram) return response;

  const diagram = await prepareDiagramForRender(response.diagram);
  return {
    ...response,
    diagram,
  };
}

export async function prepareDiagramForRender(diagram) {
  if (!diagram || !requiresLayout(diagram.type)) {
    return diagram;
  }

  const constrainedDiagram = constrainDiagram(diagram);
  const layout = await layoutDiagram(constrainedDiagram);
  return {
    ...constrainedDiagram,
    layout,
  };
}

function requiresLayout(type) {
  return type === 'flow' || type === 'hierarchy' || type === 'relation';
}

function constrainDiagram(diagram) {
  switch (diagram.type) {
    case 'flow':
      return constrainGraphDiagram(diagram, resolveNodeLimit(diagram));
    case 'relation':
      return constrainGraphDiagram(diagram, resolveNodeLimit(diagram));
    case 'hierarchy':
      return constrainHierarchyDiagram(diagram, resolveNodeLimit(diagram));
    default:
      return diagram;
  }
}

function resolveNodeLimit(diagram) {
  if (diagram.composition === 'network') return 7;
  if (diagram.composition === 'layered') return 7;
  if (diagram.composition === 'branching' || diagram.composition === 'converging') return 6;
  return 5;
}

function constrainGraphDiagram(diagram, maxNodes) {
  const nodeList = Array.isArray(diagram.nodes) ? diagram.nodes : [];
  if (nodeList.length <= maxNodes) {
    return {
      ...diagram,
      summary: normalizeDiagramSummary(diagram.summary),
    };
  }

  const summary = normalizeDiagramSummary(diagram.summary);
  const highlightSet = new Set(diagram.highlights || []);
  const coreNodeSet = new Set(summary.coreNodes);
  const optionalNodeSet = new Set(summary.optionalNodes);
  const edges = Array.isArray(diagram.edges) ? diagram.edges : Array.isArray(diagram.links) ? diagram.links : [];
  const endpointCounts = new Map();

  for (const edge of edges) {
    endpointCounts.set(edge.from, (endpointCounts.get(edge.from) || 0) + 1);
    endpointCounts.set(edge.to, (endpointCounts.get(edge.to) || 0) + 1);
  }

  const scored = nodeList.map((node, index) => ({
    node,
    index,
    score:
      (coreNodeSet.has(node.id) || coreNodeSet.has(node.label) ? 120 : 0) +
      (optionalNodeSet.has(node.id) || optionalNodeSet.has(node.label) ? 20 : 0) +
      (node.importance === 'high' ? 40 : 0) +
      (highlightSet.has(node.id) || highlightSet.has(node.label) ? 35 : 0) +
      (index === 0 ? 24 : 0) +
      (index === nodeList.length - 1 ? 18 : 0) +
      (endpointCounts.get(node.id) || 0),
  }));

  const selectedIds = new Set(
    scored
      .slice()
      .sort((left, right) => right.score - left.score || left.index - right.index)
      .slice(0, maxNodes)
      .map((item) => item.node.id)
  );

  const filteredNodes = nodeList.filter((node) => selectedIds.has(node.id));
  const filteredEdges = edges.filter((edge) => selectedIds.has(edge.from) && selectedIds.has(edge.to));

  return {
    ...diagram,
    summary,
    nodes: filteredNodes,
    edges: diagram.edges ? filteredEdges : diagram.edges,
    links: diagram.links ? filteredEdges : diagram.links,
    highlights: (diagram.highlights || []).filter((value) => selectedIds.has(value) || filteredNodes.some((node) => node.label === value)),
  };
}

function constrainHierarchyDiagram(diagram, maxNodes) {
  const levels = Array.isArray(diagram.levels) ? diagram.levels : [];
  const nextLevels = [];
  let remaining = maxNodes;

  for (const level of levels) {
    if (remaining <= 0) break;
    const keptLevel = level.slice(0, remaining);
    if (keptLevel.length > 0) {
      nextLevels.push(keptLevel);
      remaining -= keptLevel.length;
    }
  }

  return {
    ...diagram,
    summary: normalizeDiagramSummary(diagram.summary),
    levels: nextLevels,
  };
}

function normalizeDiagramSummary(summary) {
  if (!summary || typeof summary !== 'object') {
    return {
      coreNodes: [],
      optionalNodes: [],
      hiddenDetails: [],
      styleHint: '',
    };
  }

  return {
    coreNodes: normalizeStringArray(summary.coreNodes),
    optionalNodes: normalizeStringArray(summary.optionalNodes),
    hiddenDetails: normalizeStringArray(summary.hiddenDetails),
    styleHint: typeof summary.styleHint === 'string' ? summary.styleHint.trim() : '',
  };
}

function normalizeStringArray(value) {
  return Array.isArray(value)
    ? value.map((item) => String(item || '').trim()).filter(Boolean)
    : [];
}
