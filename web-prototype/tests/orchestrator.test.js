import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChatReply, buildDefaultSettings, sanitizeIncomingSettings } from '../server/orchestrator.js';
import { classifyTeachingTask } from '../server/task-classifier.js';
import { inferLearnerProfile } from '../server/learner-profiler.js';
import { buildResponsePlan } from '../server/response-planner.js';
import { selectDiagramPlan } from '../server/diagram-planner.js';
import { composePromptBundle } from '../server/prompt-composer.js';
import { normalizeProviderResponse } from '../server/response-normalizer.js';
import { parseProviderPayload } from '../server/provider-openai-compatible.js';
import { selectCompositionPlan } from '../server/composition-planner.js';
import { buildTeachingContractPrompt } from '../server/prompts/teaching-contract.js';

test('buildDefaultSettings returns backend-owned default mode and provider fields', () => {
  const settings = buildDefaultSettings();

  assert.equal(settings.mode, 'mock');
  assert.equal(settings.providerType, 'openai-compatible');
  assert.ok(settings.model.length > 0);
});

test('sanitizeIncomingSettings trims fields and never invents api key', () => {
  const settings = sanitizeIncomingSettings({
    mode: 'remote',
    providerLabel: '  My Gateway  ',
    providerType: 'openai-compatible',
    baseUrl: ' https://example.com/v1/ ',
    model: ' gpt-test ',
    apiKey: ' secret ',
  });

  assert.equal(settings.mode, 'remote');
  assert.equal(settings.providerLabel, 'My Gateway');
  assert.equal(settings.baseUrl, 'https://example.com/v1/');
  assert.equal(settings.model, 'gpt-test');
  assert.equal(settings.apiKey, 'secret');
});

test('buildChatReply returns mock structured answer when mode is mock', async () => {
  const reply = await buildChatReply({
    question: '为什么板块运动会引发地震？',
    settings: buildDefaultSettings(),
  });

  assert.equal(reply.source, 'mock');
  assert.equal(reply.response.diagram.type, 'flow');
  assert.ok(reply.response.diagram.layout);
  assert.ok(Array.isArray(reply.response.diagram.layout.nodes));
  assert.match(reply.response.overview.content, /【核心结论】/);
});

test('buildChatReply falls back to mock when remote provider fails', async () => {
  const reply = await buildChatReply({
    question: '法国大革命是怎么一步步发展的？',
    settings: {
      ...buildDefaultSettings(),
      mode: 'remote',
      baseUrl: 'https://example.com/v1',
      model: 'gpt-test',
      apiKey: 'secret',
    },
    providerRequest: async () => {
      throw new Error('network down');
    },
  });

  assert.equal(reply.source, 'fallback');
  assert.match(reply.note, /network down/);
  assert.equal(reply.response.diagram.type, 'timeline');
});

test('classifyTeachingTask identifies misconception-driven questions', () => {
  const result = classifyTeachingTask('我是不是可以理解为地震就是板块一直平滑滑动导致的？');

  assert.equal(result.primaryTask, 'misconception');
  assert.equal(result.secondaryTask, 'mechanism');
});

test('classifyTeachingTask identifies comparison questions', () => {
  const result = classifyTeachingTask('细胞呼吸和光合作用有什么区别？');

  assert.equal(result.primaryTask, 'comparison');
});

test('inferLearnerProfile marks basic phrasing as beginner', () => {
  const result = inferLearnerProfile({
    question: '这个概念到底是什么意思？能不能说简单一点？',
    history: [],
  });

  assert.equal(result.learnerMode, 'beginner');
});

test('inferLearnerProfile marks technical phrasing as intermediate', () => {
  const result = inferLearnerProfile({
    question: '从因果链和边界条件上解释一下这个机制。',
    history: [],
  });

  assert.equal(result.learnerMode, 'intermediate');
});

test('buildResponsePlan keeps full teaching shape for normal knowledge questions', () => {
  const result = buildResponsePlan({
    task: { primaryTask: 'mechanism', secondaryTask: null },
    learnerProfile: { learnerMode: 'mixed' },
    question: '为什么板块运动会引发地震？',
  });

  assert.equal(result.shape, 'full');
  assert.deepEqual(result.sections, ['overview', 'diagram', 'explanation', 'summary']);
});

test('buildResponsePlan allows compact shape for very short direct prompts', () => {
  const result = buildResponsePlan({
    task: { primaryTask: 'concept', secondaryTask: null },
    learnerProfile: { learnerMode: 'mixed' },
    question: '牛顿第二定律？',
  });

  assert.equal(result.shape, 'compact');
});

test('selectDiagramPlan chooses timeline for evolution tasks', () => {
  const result = selectDiagramPlan({
    task: { primaryTask: 'evolution', secondaryTask: null },
    question: '法国大革命是怎么一步步发展的？',
  });

  assert.equal(result.diagramType, 'timeline');
});

test('buildChatReply returns orchestration metadata in mock mode', async () => {
  const reply = await buildChatReply({
    question: '细胞呼吸和光合作用有什么区别？',
    settings: buildDefaultSettings(),
  });

  assert.equal(reply.orchestration.taskType, 'comparison');
  assert.equal(reply.orchestration.diagramType, 'comparison');
  assert.ok(Array.isArray(reply.orchestration.sections));
});

test('composePromptBundle includes teaching contract and orchestration-specific guidance', () => {
  const prompt = composePromptBundle({
    question: '为什么板块运动会引发地震？',
    orchestration: {
      taskType: 'mechanism',
      secondaryTaskType: null,
      learnerMode: 'mixed',
      responseShape: 'full',
      sections: ['overview', 'diagram', 'explanation', 'summary'],
      diagramType: 'flow',
      diagramRationale: 'mechanism-questions-need-stepwise-causal-chain',
      composition: 'branching',
    },
  });

  assert.match(prompt.developer, /教学编排型学习 Agent/);
  assert.match(prompt.developer, /flow/);
  assert.match(prompt.developer, /成功标准/);
  assert.match(prompt.developer, /最终回复必须是一个合法 JSON 对象/);
  assert.match(prompt.developer, /机制型问题/);
  assert.match(prompt.user, /为什么板块运动会引发地震/);
});

test('normalizeProviderResponse accepts valid flow payloads', () => {
  const normalized = normalizeProviderResponse({
    question: '为什么板块运动会引发地震？',
    payload: {
      title: '板块运动如何引发地震',
      overview: '【核心结论】先锁住，再积累，再释放。',
      explanation: '【关键机制】先锁住边界，再积累应力。',
      summary: '【记忆钩子】锁住 -> 积累 -> 释放。',
      diagram: {
        type: 'flow',
        composition: 'branching',
        title: '机制流程',
        caption: '主链条',
        summary: {
          coreNodes: ['a', 'b'],
          optionalNodes: ['c'],
          hiddenDetails: ['边界条件', '异常路径'],
          styleHint: 'branching-causal-board',
        },
        highlights: ['a'],
        groups: [{ id: 'main', label: '主机制' }],
        nodes: [
          { id: 'a', label: '锁住', importance: 'high', group: 'main' },
          { id: 'b', label: '积累', importance: 'high', group: 'main' },
        ],
        edges: [{ from: 'a', to: 'b', label: '导致', weight: 'primary' }],
      },
    },
  });

  assert.equal(normalized.diagram.type, 'flow');
  assert.equal(normalized.diagram.composition, 'branching');
  assert.equal(normalized.diagram.nodes[0].importance, 'high');
  assert.deepEqual(normalized.diagram.summary.coreNodes, ['a', 'b']);
  assert.equal(normalized.diagram.summary.styleHint, 'branching-causal-board');
  assert.equal(normalized.overview.kind, 'overview');
});

test('normalizeProviderResponse rejects invalid comparison payloads', () => {
  assert.throws(
    () =>
      normalizeProviderResponse({
        question: 'A 和 B 有什么区别？',
        payload: {
          title: 'A vs B',
          overview: '【核心结论】不同。',
          explanation: '【关键区别】维度不同。',
          summary: '【记忆钩子】同尺比较。',
          diagram: {
            type: 'comparison',
            title: '比较',
            caption: '说明',
            columns: ['A', 'B'],
          },
        },
      }),
    /rows/
  );
});

test('buildChatReply distinguishes invalid remote payload as normalization fallback', async () => {
  const reply = await buildChatReply({
    question: '法国大革命是怎么一步步发展的？',
    settings: {
      ...buildDefaultSettings(),
      mode: 'remote',
      baseUrl: 'https://example.com/v1',
      model: 'gpt-test',
      apiKey: 'secret',
    },
    providerRequest: async () => ({
      title: 'broken',
      overview: 'x',
      explanation: 'y',
      summary: 'z',
      diagram: { type: 'timeline', title: 'bad', caption: 'bad' },
    }),
  });

  assert.equal(reply.source, 'fallback');
  assert.match(reply.note, /response normalization failed/i);
  assert.equal(reply.orchestration.diagramType, 'timeline');
});

test('selectCompositionPlan chooses branching for multi-cause mechanism questions', () => {
  const result = selectCompositionPlan({
    task: { primaryTask: 'mechanism', secondaryTask: null },
    question: '为什么通货膨胀会由多种因素共同引起？',
    diagramType: 'flow',
  });

  assert.equal(result.composition, 'branching');
});

test('selectCompositionPlan chooses hub-and-spoke for relation questions', () => {
  const result = selectCompositionPlan({
    task: { primaryTask: 'relation', secondaryTask: null },
    question: '政策、利率、市场和通胀之间有什么关系？',
    diagramType: 'relation',
  });

  assert.equal(result.composition, 'hub-and-spoke');
});

test('selectCompositionPlan chooses converging for many-causes-one-result flow questions', () => {
  const result = selectCompositionPlan({
    task: { primaryTask: 'mechanism', secondaryTask: null },
    question: '失业率为什么会由多个因素共同导致，并最终汇聚成同一个结果？',
    diagramType: 'flow',
  });

  assert.equal(result.composition, 'converging');
});

test('selectCompositionPlan chooses network for mutual relation questions', () => {
  const result = selectCompositionPlan({
    task: { primaryTask: 'relation', secondaryTask: null },
    question: '政策、市场、利率和通胀之间是如何彼此相互作用的？',
    diagramType: 'relation',
  });

  assert.equal(result.composition, 'network');
});

test('composePromptBundle includes diagram discipline and anti-single-row guidance', () => {
  const prompt = composePromptBundle({
    question: '为什么通货膨胀会由多个因素共同导致？',
    orchestration: {
      taskType: 'mechanism',
      secondaryTaskType: null,
      learnerMode: 'mixed',
      responseShape: 'full',
      sections: ['overview', 'diagram', 'explanation', 'summary'],
      diagramType: 'flow',
      diagramRationale: 'mechanism-questions-need-stepwise-causal-chain',
      composition: 'converging',
      compositionRationale: 'many-causes-one-result-need-converging-layout',
      diagramDiscipline: {
        maxCoreNodes: 6,
        layoutRule: 'prefer-multi-row-over-single-row',
        emphasisRule: 'allow-strong-and-color-emphasis',
      },
    },
  });

  assert.match(prompt.developer, /不要把图强行画成单行长条/);
  assert.match(prompt.developer, /最多保留 6 个核心节点/);
  assert.match(prompt.developer, /允许使用加粗/);
  assert.match(prompt.developer, /coreNodes/);
  assert.match(prompt.developer, /optionalNodes/);
});

test('buildTeachingContractPrompt renders diagram discipline details', () => {
  const prompt = buildTeachingContractPrompt({
    taskType: 'relation',
    learnerMode: 'mixed',
    responseShape: 'full',
    sections: ['overview', 'diagram', 'explanation', 'summary'],
    diagramType: 'relation',
    composition: 'network',
    diagramDiscipline: {
      maxCoreNodes: 7,
      layoutRule: 'network-first',
      emphasisRule: 'allow-strong-and-color-emphasis',
    },
  });

  assert.match(prompt, /diagram discipline/);
  assert.match(prompt, /network-first/);
  assert.match(prompt, /7/);
  assert.match(prompt, /成功标准/);
  assert.match(prompt, /哪些因素彼此作用/);
});

test('buildTeachingContractPrompt activates comparison tasks with target outcome', () => {
  const prompt = buildTeachingContractPrompt({
    taskType: 'comparison',
    learnerMode: 'mixed',
    responseShape: 'full',
    sections: ['overview', 'diagram', 'explanation', 'summary'],
    diagramType: 'comparison',
    composition: 'parallel',
    diagramDiscipline: {
      maxCoreNodes: 4,
      layoutRule: 'shared-dimensions-side-by-side',
      emphasisRule: 'allow-strong-and-color-emphasis',
    },
  });

  assert.match(prompt, /比较型问题/);
  assert.match(prompt, /最关键的那一条分界线/);
  assert.match(prompt, /共同维度/);
});

test('parseProviderPayload repairs malformed JSON text', () => {
  const parsed = parseProviderPayload({
    choices: [
      {
        message: {
          content:
            "{title:'板块运动如何引发地震',overview:'【核心结论】先锁住再释放。',explanation:'【关键机制】应力积累。',summary:'【记忆钩子】锁住到释放。',diagram:{type:'flow',title:'流程',caption:'主链',nodes:[{id:'a',label:'锁住'},{id:'b',label:'释放'}],edges:[{from:'a',to:'b',label:'导致'}]}}",
        },
      },
    ],
  });

  assert.equal(parsed.title, '板块运动如何引发地震');
  assert.equal(parsed.diagram.type, 'flow');
});

test('parseProviderPayload prefers tool call arguments when available', () => {
  const parsed = parseProviderPayload({
    choices: [
      {
        message: {
          content: 'ignored text',
          tool_calls: [
            {
              function: {
                name: 'emit_teaching_response',
                arguments:
                  '{"title":"A vs B","overview":"【核心结论】不同。","explanation":"【关键区别】维度不同。","summary":"【记忆钩子】用同尺比较。","diagram":{"type":"comparison","title":"比较","caption":"说明","columns":["A","B"],"rows":[{"label":"核心","values":["a","b"]}]}}',
              },
            },
          ],
        },
      },
    ],
  });

  assert.equal(parsed.diagram.type, 'comparison');
  assert.equal(parsed.title, 'A vs B');
});
