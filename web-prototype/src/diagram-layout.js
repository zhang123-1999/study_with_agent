import ELK from 'elkjs/lib/elk.bundled.js';

const elk = new ELK();
const NODE_WIDTH = 148;
const NODE_HEIGHT = 58;

export async function layoutDiagram(diagram) {
  switch (diagram.type) {
    case 'hierarchy':
      return layoutHierarchyDiagram(diagram);
    case 'relation':
      return layoutGraphDiagram({
        diagram,
        elkOptions: {
          'elk.algorithm': 'layered',
          'elk.direction': 'RIGHT',
          'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
          'elk.spacing.nodeNode': '60',
          'elk.layered.spacing.nodeNodeBetweenLayers': '80',
        },
      });
    case 'flow':
      return layoutGraphDiagram({
        diagram,
        elkOptions: {
          'elk.algorithm': 'layered',
          'elk.direction': 'RIGHT',
          'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
          'elk.spacing.nodeNode': isMultiBranchFlow(diagram.composition) ? '80' : '52',
          'elk.layered.spacing.nodeNodeBetweenLayers':
            isMultiBranchFlow(diagram.composition) ? '92' : '78',
        },
      });
    default:
      return {
        width: 720,
        height: 240,
        nodes: [],
        edges: [],
      };
  }
}

async function layoutHierarchyDiagram(diagram) {
  const nodes = [];
  const edges = [];
  const levels = diagram.levels || [];

  levels.forEach((level) => {
    level.forEach((node) => {
      nodes.push({
        id: node.id || slugify(node.label),
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        ...node,
      });
    });
  });

  for (let levelIndex = 0; levelIndex < levels.length - 1; levelIndex += 1) {
    const current = levels[levelIndex] || [];
    const next = levels[levelIndex + 1] || [];
    current.forEach((fromNode) => {
      next.forEach((toNode) => {
        edges.push({
          id: `${nodeId(fromNode)}->${nodeId(toNode)}`,
          from: nodeId(fromNode),
          to: nodeId(toNode),
          weight: 'normal',
        });
      });
    });
  }

  const positioned = await layoutWithElk(nodes, edges, {
    'elk.algorithm': 'layered',
    'elk.direction': 'DOWN',
    'elk.spacing.nodeNode': '48',
    'elk.layered.spacing.nodeNodeBetweenLayers': '74',
  });

  return positioned;
}

async function layoutGraphDiagram({ diagram, elkOptions }) {
  const nodeList = (diagram.nodes || []).map((node) => ({
    width: NODE_WIDTH,
    height: NODE_HEIGHT,
    ...node,
  }));

  const edgeSource = diagram.edges || diagram.links || [];
  const edges = edgeSource.map((edge, index) => ({
    id: edge.id || `${edge.from}->${edge.to}-${index}`,
    from: edge.from,
    to: edge.to,
    ...edge,
  }));

  return layoutWithElk(nodeList, edges, elkOptions);
}

async function layoutWithElk(nodes, edges, elkOptions) {
  const graph = {
    id: 'root',
    layoutOptions: elkOptions,
    children: nodes.map((node) => ({
      id: node.id,
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
      labels: [{ text: node.label || node.id }],
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      sources: [edge.from],
      targets: [edge.to],
    })),
  };

  const result = await elk.layout(graph);
  const positionedNodes = result.children.map((child) => {
    const original = nodes.find((node) => node.id === child.id);
    return {
      ...original,
      x: child.x,
      y: child.y,
      width: child.width,
      height: child.height,
    };
  });

  const positionedEdges = edges.map((edge) => {
    const original = result.edges.find((item) => item.id === edge.id);
    return {
      ...edge,
      sections: original?.sections || [],
    };
  });

  return {
    width: result.width || 720,
    height: result.height || 320,
    nodes: positionedNodes,
    edges: positionedEdges,
  };
}

function nodeId(node) {
  return node.id || slugify(node.label);
}

function slugify(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '')
    .toLowerCase();
}

function isMultiBranchFlow(composition) {
  return composition === 'branching' || composition === 'converging';
}
