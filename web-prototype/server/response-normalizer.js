export function normalizeProviderResponse({ question, payload }) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('payload must be an object');
  }

  if (!payload.title || !payload.diagram?.type) {
    throw new Error('payload missing title or diagram.type');
  }

  validateDiagram(payload.diagram);

  return {
    question,
    title: payload.title,
    lessonType: 'remote',
    diagramType: payload.diagram.type,
    overview: {
      kind: 'overview',
      content: ensureString(payload.overview, 'overview'),
    },
    diagram: {
      kind: 'diagram',
      composition: payload.diagram.composition || inferDefaultComposition(payload.diagram.type),
      groups: Array.isArray(payload.diagram.groups) ? payload.diagram.groups : [],
      highlights: Array.isArray(payload.diagram.highlights) ? payload.diagram.highlights : [],
      summary: normalizeDiagramSummary(payload.diagram.summary),
      ...payload.diagram,
      nodes: normalizeNodes(payload.diagram.nodes),
      edges: normalizeEdges(payload.diagram.edges),
      links: normalizeEdges(payload.diagram.links),
    },
    explanation: {
      kind: 'explanation',
      content: ensureString(payload.explanation, 'explanation'),
    },
    summary: {
      kind: 'summary',
      content: ensureString(payload.summary, 'summary'),
    },
  };
}

function validateDiagram(diagram) {
  switch (diagram.type) {
    case 'flow':
      requireArray(diagram.nodes, 'nodes');
      requireArray(diagram.edges, 'edges');
      break;
    case 'timeline':
      requireArray(diagram.events, 'events');
      break;
    case 'hierarchy':
      requireArray(diagram.levels, 'levels');
      break;
    case 'relation':
      requireArray(diagram.nodes, 'nodes');
      requireArray(diagram.links, 'links');
      break;
    case 'comparison':
      requireArray(diagram.columns, 'columns');
      requireArray(diagram.rows, 'rows');
      break;
    default:
      throw new Error(`unsupported diagram type: ${diagram.type}`);
  }
}

function normalizeNodes(nodes) {
  if (!Array.isArray(nodes)) return nodes;
  return nodes.map((node) => ({
    importance: node?.importance || 'normal',
    group: node?.group || null,
    ...node,
  }));
}

function normalizeEdges(edges) {
  if (!Array.isArray(edges)) return edges;
  return edges.map((edge) => ({
    weight: edge?.weight || 'normal',
    ...edge,
  }));
}

function inferDefaultComposition(type) {
  switch (type) {
    case 'relation':
      return 'hub-and-spoke';
    case 'hierarchy':
      return 'layered';
    case 'comparison':
      return 'parallel';
    default:
      return 'linear';
  }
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

function requireArray(value, field) {
  if (!Array.isArray(value)) {
    throw new Error(`${field} must be an array`);
  }
}

function ensureString(value, field) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${field} must be a non-empty string`);
  }
  return value;
}

function normalizeStringArray(value) {
  return Array.isArray(value)
    ? value.map((item) => String(item || '').trim()).filter(Boolean)
    : [];
}
