import { createLearnerProfile } from './orchestrator-types.js';

export function inferLearnerProfile({ question, history = [] }) {
  const text = String(question || '').trim();
  const reasons = [];

  if (/(什么意思|简单一点|通俗|看不懂|入门|小白)/.test(text)) {
    reasons.push('beginner-cue');
    return createLearnerProfile('beginner', 'high', reasons);
  }

  if (/(因果链|边界条件|严格|形式化|推导|机制|耦合|抽象层面)/.test(text)) {
    reasons.push('intermediate-cue');
    return createLearnerProfile('intermediate', 'high', reasons);
  }

  if (Array.isArray(history) && history.some((item) => /再简单一点|换种说法/.test(item?.content || ''))) {
    reasons.push('history-beginner-override');
    return createLearnerProfile('beginner', 'medium', reasons);
  }

  return createLearnerProfile('mixed', 'medium', reasons);
}
