import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareDiagramForRender } from '../src/diagram-preprocessor.js';

test('prepareDiagramForRender trims oversized flow diagrams before layout', async () => {
  const diagram = await prepareDiagramForRender({
    type: 'flow',
    composition: 'branching',
    summary: {
      coreNodes: ['n1', 'n4', 'n8'],
      optionalNodes: ['n2', 'n3'],
      hiddenDetails: ['扩展路径细节'],
      styleHint: 'branching-causal-board',
    },
    highlights: ['n4'],
    nodes: [
      { id: 'n1', label: '起点', importance: 'high' },
      { id: 'n2', label: '条件A' },
      { id: 'n3', label: '条件B' },
      { id: 'n4', label: '关键汇聚', importance: 'high' },
      { id: 'n5', label: '扩展因素1' },
      { id: 'n6', label: '扩展因素2' },
      { id: 'n7', label: '扩展因素3' },
      { id: 'n8', label: '结果', importance: 'high' },
    ],
    edges: [
      { from: 'n1', to: 'n2' },
      { from: 'n1', to: 'n3' },
      { from: 'n2', to: 'n4' },
      { from: 'n3', to: 'n4' },
      { from: 'n4', to: 'n5' },
      { from: 'n5', to: 'n6' },
      { from: 'n6', to: 'n7' },
      { from: 'n7', to: 'n8' },
    ],
  });

  assert.ok(diagram.layout);
  assert.ok(diagram.nodes.length <= 6);
  assert.ok(diagram.edges.every((edge) => diagram.nodes.some((node) => node.id === edge.from)));
  assert.ok(diagram.nodes.some((node) => node.id === 'n1'));
  assert.ok(diagram.nodes.some((node) => node.id === 'n4'));
  assert.deepEqual(diagram.summary.coreNodes, ['n1', 'n4', 'n8']);
  assert.equal(diagram.summary.styleHint, 'branching-causal-board');
});

test('prepareDiagramForRender trims oversized hierarchy diagrams breadth-first', async () => {
  const diagram = await prepareDiagramForRender({
    type: 'hierarchy',
    composition: 'layered',
    levels: [
      [{ id: 'root', label: '总主题', importance: 'high' }],
      [
        { id: 'a', label: '一级A' },
        { id: 'b', label: '一级B' },
        { id: 'c', label: '一级C' },
      ],
      [
        { id: 'a1', label: '二级A1' },
        { id: 'a2', label: '二级A2' },
        { id: 'b1', label: '二级B1' },
        { id: 'c1', label: '二级C1' },
      ],
    ],
  });

  const totalNodes = diagram.levels.flat().length;
  assert.ok(totalNodes <= 7);
  assert.equal(diagram.levels[0][0].id, 'root');
  assert.ok(diagram.layout);
});

test('prepareDiagramForRender prioritizes summary core nodes during trimming', async () => {
  const diagram = await prepareDiagramForRender({
    type: 'relation',
    composition: 'network',
    summary: {
      coreNodes: ['a', 'd', 'g'],
      optionalNodes: ['b', 'c'],
      hiddenDetails: ['反馈回路细节'],
      styleHint: 'network-concept-map',
    },
    nodes: [
      { id: 'a', label: '政策', importance: 'high' },
      { id: 'b', label: '利率' },
      { id: 'c', label: '汇率' },
      { id: 'd', label: '市场预期', importance: 'high' },
      { id: 'e', label: '风险偏好' },
      { id: 'f', label: '资金流向' },
      { id: 'g', label: '通胀', importance: 'high' },
      { id: 'h', label: '就业' },
      { id: 'i', label: '资产价格' },
    ],
    links: [
      { from: 'a', to: 'b' },
      { from: 'b', to: 'd' },
      { from: 'd', to: 'g' },
      { from: 'e', to: 'f' },
      { from: 'f', to: 'g' },
      { from: 'c', to: 'g' },
      { from: 'h', to: 'g' },
      { from: 'i', to: 'd' },
    ],
  });

  const keptIds = new Set(diagram.nodes.map((node) => node.id));
  assert.ok(keptIds.has('a'));
  assert.ok(keptIds.has('d'));
  assert.ok(keptIds.has('g'));
  assert.equal(diagram.summary.styleHint, 'network-concept-map');
});
