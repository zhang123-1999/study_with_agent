import { createResponsePlan } from './orchestrator-types.js';

export function buildResponsePlan({ task, learnerProfile, question }) {
  const text = String(question || '').trim();
  const compact = text.replace(/[？?！!。,.，]/g, '').length <= 10 && task.primaryTask === 'concept';

  if (compact) {
    return createResponsePlan('compact', ['overview', 'diagram', 'summary'], [
      'short-direct-question',
    ]);
  }

  const notes = [];
  if (learnerProfile.learnerMode === 'beginner') {
    notes.push('prefer-intuition-first');
  }

  return createResponsePlan('full', ['overview', 'diagram', 'explanation', 'summary'], notes);
}
