import { prepareResponseForRender } from '../src/diagram-preprocessor.js';
import { buildMockTeachingResponse } from '../src/mock-agent.js';
import { selectCompositionPlan } from './composition-planner.js';
import { selectDiagramPlan } from './diagram-planner.js';
import { inferLearnerProfile } from './learner-profiler.js';
import { createOrchestrationMetadata } from './orchestrator-types.js';
import { requestOpenAICompatible } from './provider-openai-compatible.js';
import { buildResponsePlan } from './response-planner.js';
import { normalizeProviderResponse } from './response-normalizer.js';
import { classifyTeachingTask } from './task-classifier.js';

export function buildDefaultSettings() {
  return {
    mode: 'mock',
    providerLabel: 'OpenAI-compatible',
    providerType: 'openai-compatible',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4.1-mini',
    apiKey: '',
  };
}

export function sanitizeIncomingSettings(input = {}) {
  const defaults = buildDefaultSettings();
  const settings = {
    mode: input.mode === 'remote' ? 'remote' : 'mock',
    providerLabel: String(input.providerLabel ?? defaults.providerLabel).trim() || defaults.providerLabel,
    providerType:
      String(input.providerType ?? defaults.providerType).trim() || defaults.providerType,
    baseUrl: String(input.baseUrl ?? defaults.baseUrl).trim() || defaults.baseUrl,
    model: String(input.model ?? defaults.model).trim() || defaults.model,
    apiKey: String(input.apiKey ?? '').trim(),
  };

  return settings;
}

export async function buildChatReply({
  question,
  settings,
  providerRequest = requestOpenAICompatible,
}) {
  const safeQuestion = String(question || '').trim();

  if (!safeQuestion) {
    throw new Error('问题不能为空');
  }

  const safeSettings = sanitizeIncomingSettings(settings);
  const task = classifyTeachingTask(safeQuestion);
  const learnerProfile = inferLearnerProfile({ question: safeQuestion, history: [] });
  const responsePlan = buildResponsePlan({
    task,
    learnerProfile,
    question: safeQuestion,
  });
  const diagramPlan = selectDiagramPlan({ task, question: safeQuestion });
  const compositionPlan = selectCompositionPlan({
    task,
    question: safeQuestion,
    diagramType: diagramPlan.diagramType,
  });
  const orchestration = createOrchestrationMetadata({
    task,
    learnerProfile,
    responsePlan,
    diagramPlan,
    compositionPlan,
  });

  if (safeSettings.mode !== 'remote') {
    const response = await prepareResponseForRender(buildMockTeachingResponse(safeQuestion));
    return {
      source: 'mock',
      response,
      orchestration,
    };
  }

  try {
    const providerResult = await providerRequest(safeSettings, safeQuestion, orchestration);
    const response =
      providerResult?.overview?.kind === 'overview'
        ? providerResult
        : normalizeProviderResponse({
            question: safeQuestion,
            payload: providerResult,
          });
    return {
      source: 'remote',
      response: await prepareResponseForRender(response),
      orchestration,
    };
  } catch (error) {
    const normalizedMessage =
      error.message && /must be|missing|unsupported diagram type|payload/i.test(error.message)
        ? `response normalization failed: ${error.message}`
        : error.message;
    return {
      source: 'fallback',
      note: `远程调用失败，已回退到本地 Mock：${normalizedMessage}`,
      response: await prepareResponseForRender(buildMockTeachingResponse(safeQuestion)),
      orchestration,
    };
  }
}
