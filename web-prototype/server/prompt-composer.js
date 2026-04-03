import { buildIdentityPrompt } from './prompts/identity.js';
import { buildOutputContractPrompt } from './prompts/output-contract.js';
import { buildTeachingContractPrompt } from './prompts/teaching-contract.js';

export function composePromptBundle({ question, orchestration }) {
  return {
    developer: [
      'Formatting re-enabled',
      buildIdentityPrompt(),
      buildTeachingContractPrompt(orchestration),
      buildOutputContractPrompt(),
    ].join('\n\n'),
    user: String(question || '').trim(),
  };
}
