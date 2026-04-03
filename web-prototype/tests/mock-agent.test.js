import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMockTeachingResponse,
  classifyQuestion,
} from '../src/mock-agent.js';

test('classifyQuestion selects a process-oriented diagram for mechanism questions', () => {
  const result = classifyQuestion('为什么板块运动会引发地震？');

  assert.equal(result.lessonType, 'mechanism');
  assert.equal(result.diagramType, 'flow');
});

test('classifyQuestion selects a comparison diagram for distinction questions', () => {
  const result = classifyQuestion('细胞呼吸和光合作用有什么区别？');

  assert.equal(result.lessonType, 'comparison');
  assert.equal(result.diagramType, 'comparison');
});

test('buildMockTeachingResponse returns the agreed four-part teaching contract', () => {
  const response = buildMockTeachingResponse('法国大革命是怎么一步步发展的？');

  assert.equal(response.question, '法国大革命是怎么一步步发展的？');
  assert.ok(response.title.length > 0);
  assert.equal(response.overview.kind, 'overview');
  assert.equal(response.diagram.kind, 'diagram');
  assert.equal(response.explanation.kind, 'explanation');
  assert.equal(response.summary.kind, 'summary');
  assert.equal(response.diagram.type, 'timeline');
  assert.ok(response.overview.content.includes('法国大革命'));
  assert.ok(response.summary.content.length > 0);
});

test('buildMockTeachingResponse keeps emphasis markers in user-facing sections', () => {
  const response = buildMockTeachingResponse('为什么板块运动会引发地震？');

  assert.match(response.overview.content, /【核心结论】/);
  assert.match(response.explanation.content, /【关键机制】/);
});
