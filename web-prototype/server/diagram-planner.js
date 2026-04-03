import { createDiagramPlan } from './orchestrator-types.js';

export function selectDiagramPlan({ task, question }) {
  switch (task.primaryTask) {
    case 'comparison':
      return createDiagramPlan('comparison', 'comparison-questions-need-shared-dimensions');
    case 'evolution':
      return createDiagramPlan('timeline', 'evolution-questions-benefit-from-staged-time-order');
    case 'structure':
      return createDiagramPlan('hierarchy', 'structure-questions-need-layered-breakdown');
    case 'relation':
      return createDiagramPlan('relation', 'relation-questions-need-interaction-map');
    case 'misconception':
    case 'mechanism':
      return createDiagramPlan('flow', 'mechanism-questions-need-stepwise-causal-chain');
    case 'concept':
      return createDiagramPlan('hierarchy', 'concept-questions-benefit-from-layered-clarification');
    default:
      return createDiagramPlan('flow', `fallback-for-${String(question || '').trim()}`);
  }
}
