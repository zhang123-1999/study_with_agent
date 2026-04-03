import { createTaskClassification } from './orchestrator-types.js';

export function classifyTeachingTask(question) {
  const text = String(question || '').trim();
  const signals = [];

  if (
    /(是不是|我是不是可以理解为|是不是可以认为|是不是说明|这样理解对吗)/.test(text)
  ) {
    signals.push('misconception-check');
    return createTaskClassification('misconception', 'mechanism', signals);
  }

  if (/(区别|不同|差别|比较|vs|对照)/i.test(text)) {
    signals.push('comparison-language');
    return createTaskClassification('comparison', null, signals);
  }

  if (/(历史|演化|发展|阶段|年代|革命|沿革|一步步)/.test(text)) {
    signals.push('timeline-language');
    return createTaskClassification('evolution', null, signals);
  }

  if (/(结构|组成|分类|体系|分层|包括哪些)/.test(text)) {
    signals.push('structure-language');
    return createTaskClassification('structure', null, signals);
  }

  if (/(关系|联系|相互作用|影响|耦合)/.test(text)) {
    signals.push('relation-language');
    return createTaskClassification('relation', null, signals);
  }

  if (/(是什么|什么意思|定义|含义)/.test(text)) {
    signals.push('concept-language');
    return createTaskClassification('concept', null, signals);
  }

  return createTaskClassification('mechanism', null, signals);
}
