const PALETTE = {
  neutral: { fill: '#f7f1e4', stroke: '#cbbda8', text: '#2a231d' },
  core: { fill: '#26423a', stroke: '#1a2f29', text: '#f7efe3' },
  warm: { fill: '#f1d6c3', stroke: '#b15c2e', text: '#6d2e10' },
  cool: { fill: '#dfe7df', stroke: '#5f7d74', text: '#213a34' },
  alert: { fill: '#efd3d0', stroke: '#8c2d2b', text: '#5d1f1d' },
  earth: { fill: '#eadfcf', stroke: '#8d7148', text: '#57442b' },
};

export function renderFlowSvg(diagram) {
  const positioned = getPositionedNodes(diagram, buildLinearFallbackLayout(diagram.nodes || []));
  const width = resolveCanvasSize(diagram.layout?.width, positioned, 320, 80);
  const height = resolveCanvasSize(diagram.layout?.height, positioned, 220, 80);
  const nodesById = new Map(positioned.map((node) => [node.id, node]));
  const edgeSvg = getDiagramEdges(diagram)
    .map((edge) => {
      const from = nodesById.get(edge.from);
      const to = nodesById.get(edge.to);
      if (!from || !to) return '';
      const section = edge.sections?.[0];
      const x1 = from.x + from.width;
      const y1 = from.y + from.height / 2;
      const x2 = to.x;
      const y2 = to.y + to.height / 2;
      const labelX = (x1 + x2) / 2;
      const labelY = y1 - 16;
      return `
        <path d="${buildEdgePath(section, x1, y1, x2, y2)}" class="diagram-edge" marker-end="url(#arrow)"></path>
        ${edge.label ? `<text x="${labelX}" y="${labelY}" class="diagram-edge-label" text-anchor="middle">${escapeXml(edge.label)}</text>` : ''}
      `;
    })
    .join('');

  return wrapSvg({
    width,
    height,
    content: `
      ${renderGroupBadges(diagram.groups || [])}
      ${edgeSvg}
      ${positioned.map((node) => renderNode(node, diagram.highlights || [])).join('')}
    `,
  });
}

export function renderHierarchySvg(diagram) {
  const fallback = buildHierarchyFallbackLayout(diagram.levels || []);
  const positioned = getPositionedNodes(diagram, fallback.nodes);
  const width = resolveCanvasSize(diagram.layout?.width, positioned, 420, 72);
  const height = resolveCanvasSize(diagram.layout?.height, positioned, 220, 72);
  const nodesById = new Map(positioned.map((node) => [node.id, node]));
  const edgeSvg = getDiagramEdges(diagram).map((edge) => {
    const fromNode = nodesById.get(edge.from);
    const toNode = nodesById.get(edge.to);
    if (!fromNode || !toNode) return '';
    const section = edge.sections?.[0];
    const fromX = fromNode.x + fromNode.width / 2;
    const fromY = fromNode.y + fromNode.height;
    const toX = toNode.x + toNode.width / 2;
    const toY = toNode.y;
    return `<path d="${buildVerticalEdgePath(section, fromX, fromY, toX, toY)}" class="diagram-edge diagram-edge--soft"></path>`;
  });

  return wrapSvg({
    width,
    height,
    content: `
      ${renderGroupBadges(diagram.groups || [])}
      ${edgeSvg.join('')}
      ${positioned.map((node) => renderNode(node, diagram.highlights || [])).join('')}
    `,
  });
}

export function renderRelationSvg(diagram) {
  const fallback = buildOrbitFallbackLayout(diagram.nodes || []);
  const positioned = getPositionedNodes(diagram, fallback.nodes);
  const width = resolveCanvasSize(diagram.layout?.width, positioned, 420, 72);
  const height = resolveCanvasSize(diagram.layout?.height, positioned, 260, 72);
  const nodesById = new Map(positioned.map((node) => [node.id, node]));
  const links = getDiagramEdges(diagram)
    .map((link) => {
      const from = nodesById.get(link.from);
      const to = nodesById.get(link.to);
      if (!from || !to) return '';
      const x1 = from.x + from.width / 2;
      const y1 = from.y + from.height / 2;
      const x2 = to.x + to.width / 2;
      const y2 = to.y + to.height / 2;
      const labelX = (x1 + x2) / 2;
      const labelY = (y1 + y2) / 2 - 10;
      return `
        <path d="${buildRelationEdgePath(link.sections?.[0], x1, y1, x2, y2)}" class="diagram-edge" marker-end="url(#arrow)"></path>
        ${link.label ? `<text x="${labelX}" y="${labelY}" class="diagram-edge-label" text-anchor="middle">${escapeXml(link.label)}</text>` : ''}
      `;
    })
    .join('');

  return wrapSvg({
    width,
    height,
    content: `
      ${renderGroupBadges(diagram.groups || [])}
      <ellipse cx="${width / 2}" cy="${height / 2}" rx="${Math.max(120, width / 2 - 110)}" ry="${Math.max(74, height / 2 - 96)}" class="diagram-orbit"></ellipse>
      ${links}
      ${positioned.map((node) => renderNode(node, diagram.highlights || [])).join('')}
    `,
  });
}

function wrapSvg({ width, height, content }) {
  return `
    <svg class="knowledge-diagram-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="知识图解" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#8b7352"></path>
        </marker>
      </defs>
      ${content}
    </svg>
  `.trim();
}

function renderNode(node, highlights) {
  const tone = PALETTE[node.accent] || PALETTE.neutral;
  const lines = fitNodeLabel(node.label || '', node.width || 148, node.height || 58);
  const lineHeight = 16;
  const totalTextHeight = Math.max(1, lines.length) * lineHeight;
  const textYStart = node.y + (node.height - totalTextHeight) / 2 + 13;
  const isHighlighted = (highlights || []).includes(node.id) || (highlights || []).includes(node.label);
  const strokeWidth = node.importance === 'high' ? 2.4 : 1.6;
  const clipId = `clip-${escapeXmlAttribute(node.id || slugify(node.label || 'node'))}`;
  return `
    <g class="${isHighlighted ? 'diagram-node--highlight' : 'diagram-node'}">
      <rect x="${node.x}" y="${node.y}" width="${node.width}" height="${node.height}" rx="18" fill="${tone.fill}" stroke="${tone.stroke}" stroke-width="${strokeWidth}"></rect>
      <clipPath id="${clipId}">
        <rect x="${node.x + 10}" y="${node.y + 8}" width="${Math.max(1, node.width - 20)}" height="${Math.max(1, node.height - 16)}" rx="12"></rect>
      </clipPath>
      <text x="${node.x + node.width / 2}" y="${textYStart}" fill="${tone.text}" class="diagram-node-label" text-anchor="middle" clip-path="url(#${clipId})">
        ${lines
          .map(
            (line, index) => `
              <tspan x="${node.x + node.width / 2}" dy="${index === 0 ? 0 : lineHeight}">${escapeXml(line)}</tspan>
            `
          )
          .join('')}
      </text>
    </g>
  `;
}

function renderGroupBadges(groups) {
  return groups
    .map(
      (group, index) => `
        <g>
          <rect x="${24 + index * 118}" y="16" width="102" height="28" rx="14" fill="#f4ead8" stroke="#c9b79d" stroke-width="1"></rect>
          <text x="${75 + index * 118}" y="34" class="diagram-group-label" text-anchor="middle">${escapeXml(group.label || group.id || '')}</text>
        </g>
      `
    )
    .join('');
}

function getDiagramEdges(diagram) {
  return diagram.layout?.edges || diagram.edges || diagram.links || [];
}

function getPositionedNodes(diagram, fallbackNodes) {
  if (diagram.layout?.nodes?.length) {
    return diagram.layout.nodes;
  }

  return fallbackNodes;
}

function buildLinearFallbackLayout(nodes) {
  return nodes.map((node, index) => ({
    ...node,
    x: 40 + index * 190,
    y: 92,
    width: 148,
    height: 58,
  }));
}

function buildHierarchyFallbackLayout(levels) {
  const width = 720;
  const rowHeight = 110;
  const nodes = [];

  levels.forEach((level, levelIndex) => {
    const count = Math.max(level.length, 1);
    const gap = width / (count + 1);
    level.forEach((item, index) => {
      nodes.push({
        ...item,
        id: item.id || slugify(item.label),
        x: gap * (index + 1) - 74,
        y: 28 + levelIndex * rowHeight,
        width: 148,
        height: 56,
      });
    });
  });

  return { nodes };
}

function buildOrbitFallbackLayout(nodes) {
  const width = 720;
  const height = 380;
  const centerX = width / 2;
  const centerY = height / 2;
  const radiusX = 210;
  const radiusY = 118;

  return {
    nodes: nodes.map((node, index) => {
      const angle = -Math.PI / 2 + (index * (Math.PI * 2)) / Math.max(nodes.length, 1);
      return {
        ...node,
        x: centerX + Math.cos(angle) * radiusX - 74,
        y: centerY + Math.sin(angle) * radiusY - 28,
        width: 148,
        height: 56,
      };
    }),
  };
}

function resolveCanvasSize(explicitSize, nodes, minimum, padding) {
  if (explicitSize && explicitSize > 0) {
    return Math.ceil(explicitSize + padding);
  }

  const farEdge = nodes.reduce(
    (max, node) => Math.max(max, (node.x || 0) + (node.width || 148)),
    minimum
  );

  return Math.max(minimum, Math.ceil(farEdge + padding));
}

function buildEdgePath(section, x1, y1, x2, y2) {
  if (section?.startPoint && section?.endPoint) {
    return buildPolylinePath(section);
  }

  return `M ${x1} ${y1} C ${x1 + 32} ${y1}, ${x2 - 32} ${y2}, ${x2} ${y2}`;
}

function buildVerticalEdgePath(section, fromX, fromY, toX, toY) {
  if (section?.startPoint && section?.endPoint) {
    return buildPolylinePath(section);
  }

  return `M ${fromX} ${fromY} C ${fromX} ${fromY + 24}, ${toX} ${toY - 24}, ${toX} ${toY}`;
}

function buildRelationEdgePath(section, x1, y1, x2, y2) {
  if (section?.startPoint && section?.endPoint) {
    return buildPolylinePath(section);
  }

  const labelX = (x1 + x2) / 2;
  const labelY = (y1 + y2) / 2 - 10;
  const curve = x1 < x2 ? 28 : -28;
  return `M ${x1} ${y1} Q ${labelX + curve} ${labelY - 18}, ${x2} ${y2}`;
}

function buildPolylinePath(section) {
  const points = [
    section.startPoint,
    ...(section.bendPoints || []),
    section.endPoint,
  ].filter(Boolean);

  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');
}

function fitNodeLabel(text, width, height) {
  const value = String(text || '').trim();
  const maxLines = Math.max(2, Math.min(3, Math.floor((height - 14) / 16)));
  const maxUnitsPerLine = Math.max(4, Math.floor((width - 28) / 11));
  const tokens = Array.from(value);
  const lines = [];
  let current = '';
  let currentUnits = 0;

  for (const token of tokens) {
    const tokenUnits = estimateCharUnits(token);
    if (current && currentUnits + tokenUnits > maxUnitsPerLine) {
      lines.push(current);
      current = token;
      currentUnits = tokenUnits;
      if (lines.length === maxLines - 1) {
        break;
      }
      continue;
    }

    current += token;
    currentUnits += tokenUnits;
  }

  const consumedLength = lines.join('').length + current.length;
  const hasOverflow = consumedLength < value.length;
  if (current) {
    lines.push(hasOverflow ? truncateLine(current, maxUnitsPerLine) : current);
  }

  if (lines.length === 0) {
    return [''];
  }

  if (lines.length > maxLines) {
    return lines.slice(0, maxLines - 1).concat(truncateLine(lines[maxLines - 1], maxUnitsPerLine));
  }

  if (hasOverflow) {
    lines[lines.length - 1] = truncateLine(lines[lines.length - 1], maxUnitsPerLine);
  }

  return lines.slice(0, maxLines);
}

function truncateLine(text, maxUnitsPerLine) {
  const ellipsis = '…';
  let units = 0;
  let output = '';

  for (const token of Array.from(text)) {
    const tokenUnits = estimateCharUnits(token);
    if (units + tokenUnits + 1 > maxUnitsPerLine) {
      return `${output}${ellipsis}`;
    }
    output += token;
    units += tokenUnits;
  }

  return output.endsWith(ellipsis) ? output : `${output}${ellipsis}`;
}

function estimateCharUnits(char) {
  return /[A-Za-z0-9]/.test(char) ? 0.65 : 1;
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeXmlAttribute(value) {
  return String(value)
    .replaceAll('&', '')
    .replaceAll('<', '')
    .replaceAll('>', '')
    .replaceAll('"', '')
    .replaceAll("'", '');
}

function slugify(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '')
    .toLowerCase();
}
