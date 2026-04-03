import test from 'node:test';
import assert from 'node:assert/strict';
import {
  renderFlowSvg,
  renderHierarchySvg,
  renderRelationSvg,
} from '../src/svg-diagrams.js';

test('renderFlowSvg returns an inline svg with node labels and arrows', () => {
  const svg = renderFlowSvg({
    title: '机制图',
    composition: 'branching',
    groups: [{ id: 'main', label: '主机制' }],
    highlights: ['b'],
    nodes: [
      { id: 'a', label: '锁住', accent: 'cool', importance: 'high', group: 'main' },
      { id: 'b', label: '积累', accent: 'warm', importance: 'high', group: 'main' },
      { id: 'c', label: '释放', accent: 'alert', importance: 'high', group: 'main' },
    ],
    edges: [
      { from: 'a', to: 'b', label: '导致', weight: 'primary' },
      { from: 'b', to: 'c', label: '触发', weight: 'primary' },
    ],
  });

  assert.match(svg, /<svg/);
  assert.match(svg, /marker-end=/);
  assert.match(svg, /diagram-group-label/);
  assert.match(svg, /diagram-node--highlight/);
  assert.match(svg, /锁住/);
  assert.match(svg, /积累/);
  assert.match(svg, /释放/);
});

test('renderFlowSvg prefers positioned layout instead of linear fallback', () => {
  const svg = renderFlowSvg({
    title: '机制图',
    layout: {
      width: 480,
      height: 320,
      nodes: [
        { id: 'root', label: '起点', x: 40, y: 110, width: 148, height: 58, accent: 'cool' },
        { id: 'left', label: '分支A', x: 240, y: 40, width: 148, height: 58, accent: 'warm' },
        { id: 'right', label: '分支B', x: 240, y: 190, width: 148, height: 58, accent: 'alert' },
      ],
      edges: [
        {
          from: 'root',
          to: 'left',
          label: '上分支',
          sections: [
            {
              startPoint: { x: 188, y: 139 },
              bendPoints: [{ x: 214, y: 139 }, { x: 214, y: 69 }],
              endPoint: { x: 240, y: 69 },
            },
          ],
        },
      ],
    },
  });

  assert.match(svg, /viewBox="0 0 560 400"/);
  assert.match(svg, /<rect x="240" y="40"/);
  assert.match(svg, /<rect x="240" y="190"/);
  assert.match(svg, /M 188 139 L 214 139 L 214 69 L 240 69/);
});

test('renderHierarchySvg returns grouped levels inside svg', () => {
  const svg = renderHierarchySvg({
    title: '层级图',
    levels: [
      [{ label: '核心主题', accent: 'core' }],
      [{ label: '一级结构 A' }, { label: '一级结构 B' }],
      [{ label: '二级结构 A1' }, { label: '二级结构 B1' }],
    ],
  });

  assert.match(svg, /<svg/);
  assert.match(svg, /核心主题/);
  assert.match(svg, /一级结构 A/);
  assert.match(svg, /一级结构 B/);
});

test('renderHierarchySvg uses layout nodes when available', () => {
  const svg = renderHierarchySvg({
    title: '层级图',
    layout: {
      width: 420,
      height: 260,
      nodes: [
        { id: 'root', label: '核心主题', x: 136, y: 24, width: 148, height: 56, accent: 'core' },
        { id: 'a', label: '一级结构 A', x: 40, y: 162, width: 148, height: 56 },
        { id: 'b', label: '一级结构 B', x: 232, y: 162, width: 148, height: 56 },
      ],
      edges: [
        {
          from: 'root',
          to: 'a',
          sections: [
            {
              startPoint: { x: 210, y: 80 },
              bendPoints: [{ x: 210, y: 121 }, { x: 114, y: 121 }],
              endPoint: { x: 114, y: 162 },
            },
          ],
        },
      ],
    },
  });

  assert.match(svg, /<rect x="40" y="162"/);
  assert.match(svg, /M 210 80 L 210 121 L 114 121 L 114 162/);
});

test('renderRelationSvg returns a freer graph-like svg', () => {
  const svg = renderRelationSvg({
    title: '关系图',
    nodes: [
      { id: 'policy', label: '政策', accent: 'warm' },
      { id: 'market', label: '市场', accent: 'cool' },
      { id: 'rate', label: '利率', accent: 'earth' },
      { id: 'inflation', label: '通胀', accent: 'alert' },
    ],
    links: [
      { from: 'policy', to: 'rate', label: '调节' },
      { from: 'rate', to: 'market', label: '影响' },
      { from: 'market', to: 'inflation', label: '传导' },
    ],
  });

  assert.match(svg, /<svg/);
  assert.match(svg, /政策/);
  assert.match(svg, /市场/);
  assert.match(svg, /通胀/);
  assert.match(svg, /path/);
});

test('renderRelationSvg uses positioned graph layout when available', () => {
  const svg = renderRelationSvg({
    title: '关系图',
    layout: {
      width: 520,
      height: 300,
      nodes: [
        { id: 'policy', label: '政策', x: 40, y: 110, width: 148, height: 56, accent: 'warm' },
        { id: 'rate', label: '利率', x: 332, y: 110, width: 148, height: 56, accent: 'earth' },
      ],
      edges: [
        {
          from: 'policy',
          to: 'rate',
          label: '调节',
          sections: [
            {
              startPoint: { x: 188, y: 138 },
              bendPoints: [{ x: 260, y: 138 }],
              endPoint: { x: 332, y: 138 },
            },
          ],
        },
      ],
    },
  });

  assert.match(svg, /viewBox="0 0 592 372"/);
  assert.match(svg, /<rect x="332" y="110"/);
  assert.match(svg, /M 188 138 L 260 138 L 332 138/);
});

test('renderFlowSvg wraps and truncates long node labels inside the node box', () => {
  const svg = renderFlowSvg({
    title: '长文本机制图',
    nodes: [
      {
        id: 'a',
        label: '这是一个非常长的节点标题，用来验证文字会被包裹并在必要时截断，而不是直接溢出到外框之外',
        accent: 'cool',
        importance: 'high',
      },
      { id: 'b', label: '结果', accent: 'warm' },
    ],
    edges: [{ from: 'a', to: 'b', label: '导致' }],
  });

  const tspanCount = (svg.match(/<tspan /g) || []).length;
  assert.ok(tspanCount >= 2);
  assert.ok(tspanCount <= 3);
  assert.match(svg, /clipPath/);
  assert.match(svg, /…/);
});
