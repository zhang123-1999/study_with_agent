import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutDiagram } from '../src/diagram-layout.js';

test('layoutDiagram returns positioned nodes for branching flow diagrams', async () => {
  const layout = await layoutDiagram({
    type: 'flow',
    composition: 'branching',
    groups: [{ id: 'main', label: '主机制' }],
    highlights: ['merge'],
    nodes: [
      { id: 'root', label: '起点', importance: 'high', group: 'main' },
      { id: 'left', label: '分支A', importance: 'normal', group: 'main' },
      { id: 'right', label: '分支B', importance: 'normal', group: 'main' },
      { id: 'merge', label: '汇合', importance: 'high', group: 'main' },
    ],
    edges: [
      { from: 'root', to: 'left', weight: 'primary' },
      { from: 'root', to: 'right', weight: 'primary' },
      { from: 'left', to: 'merge', weight: 'primary' },
      { from: 'right', to: 'merge', weight: 'primary' },
    ],
  });

  assert.ok(Array.isArray(layout.nodes));
  assert.ok(Array.isArray(layout.edges));
  assert.equal(layout.nodes.length, 4);
  assert.ok(layout.width > 0);
  assert.ok(layout.height > 0);

  const left = layout.nodes.find((node) => node.id === 'left');
  const right = layout.nodes.find((node) => node.id === 'right');
  assert.notEqual(left.y, right.y);
});

test('layoutDiagram returns positioned nodes for hierarchy diagrams', async () => {
  const layout = await layoutDiagram({
    type: 'hierarchy',
    composition: 'layered',
    levels: [
      [{ id: 'root', label: '核心主题', importance: 'high' }],
      [{ id: 'a', label: '一级A' }, { id: 'b', label: '一级B' }],
      [{ id: 'a1', label: '二级A1' }],
    ],
  });

  assert.ok(layout.nodes.length >= 4);
  assert.ok(layout.edges.length >= 3);
});

test('layoutDiagram returns positioned nodes for relation diagrams', async () => {
  const layout = await layoutDiagram({
    type: 'relation',
    composition: 'hub-and-spoke',
    nodes: [
      { id: 'policy', label: '政策', importance: 'high' },
      { id: 'market', label: '市场' },
      { id: 'rate', label: '利率' },
      { id: 'inflation', label: '通胀', importance: 'high' },
    ],
    links: [
      { from: 'policy', to: 'rate', weight: 'primary' },
      { from: 'rate', to: 'market', weight: 'normal' },
      { from: 'market', to: 'inflation', weight: 'primary' },
    ],
  });

  assert.ok(layout.nodes.length === 4);
  assert.ok(layout.edges.length === 3);
});
