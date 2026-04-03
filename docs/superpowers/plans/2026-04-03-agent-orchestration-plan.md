# Plan: Agent Orchestration Upgrade

**Generated**: 2026-04-03
**Estimated Complexity**: High

## Overview
Upgrade the current minimal `orchestrator.js` from a simple mock/remote switch into the core teaching engine of the product. The orchestration layer should classify the learning task, infer learner depth, choose a response skeleton, choose a diagram type, assemble prompts, validate the model response, and return a stable internal reply object to the frontend.

The goal of this phase is not to add every downstream feature. It is to make the backend orchestration layer the real product core, so later work on providers, RAG, notes, and exports can plug into a stable contract.

## Assumptions
- Keep the current Node lightweight backend and avoid adding a framework yet.
- Keep the current frontend mostly unchanged; it should consume a richer but backward-compatible response object.
- Keep the current five primary diagram families: `flow`, `timeline`, `hierarchy`, `relation`, `comparison`.
- RAG/search/export remain out of scope for this phase, but the orchestration API should leave room for them.

## Prerequisites
- Current prototype under `web-prototype/`
- Existing prompt files in the project root
- Node built-in test runner remains the default test path

## Sprint 1: Internal Orchestration Model
**Goal**: Define the internal orchestration contract and replace ad-hoc branching with explicit planning steps.
**Demo/Validation**:
- `buildChatReply()` returns a reply object that includes orchestration metadata
- tests prove task classification, learner-mode inference, diagram choice, and response plan shape

### Task 1.1: Add orchestration domain types
- **Location**: `web-prototype/server/orchestrator-types.js`
- **Description**: Create small factory/helpers for the internal orchestration objects: task classification, learner profile, response plan, diagram plan, and final reply envelope.
- **Dependencies**: None
- **Acceptance Criteria**:
  - All orchestration stages share a stable internal shape
  - Field names are explicit and product-facing, not provider-facing
- **Validation**:
  - import module from tests without syntax errors

### Task 1.2: Extract task classification logic from mock generation
- **Location**: `web-prototype/server/task-classifier.js`
- **Description**: Move question analysis into a backend-first classifier that outputs task type such as `concept`, `mechanism`, `comparison`, `evolution`, `structure`, `relation`, `misconception`.
- **Dependencies**: Task 1.1
- **Acceptance Criteria**:
  - classification is independent of UI or provider code
  - classifier can identify a primary task and optional secondary hints
- **Validation**:
  - unit tests for representative questions

### Task 1.3: Add learner-level inference
- **Location**: `web-prototype/server/learner-profiler.js`
- **Description**: Infer a coarse learner profile from the question and recent thread context: `beginner`, `intermediate`, `mixed`.
- **Dependencies**: Task 1.1
- **Acceptance Criteria**:
  - output is intentionally coarse and explainable
  - inference does not affect factual content, only explanation depth
- **Validation**:
  - unit tests with beginner-style vs advanced-style prompts

### Task 1.4: Add response plan builder
- **Location**: `web-prototype/server/response-planner.js`
- **Description**: Build the teaching skeleton from classification + learner profile. Default shape remains overview → diagram → explanation → summary, with flags for optional compression on trivial questions.
- **Dependencies**: Tasks 1.2, 1.3
- **Acceptance Criteria**:
  - planner outputs explicit section plan
  - planner decides whether to compress or keep full teaching shape
- **Validation**:
  - tests cover full-shape and compressed-shape cases

### Task 1.5: Add diagram selection planner
- **Location**: `web-prototype/server/diagram-planner.js`
- **Description**: Select the main diagram family from the teaching task and question characteristics using product rules rather than model whim.
- **Dependencies**: Tasks 1.2, 1.4
- **Acceptance Criteria**:
  - planner always returns one primary diagram family
  - planner documents why the diagram was selected
- **Validation**:
  - unit tests for all five supported diagram families

## Sprint 2: Prompt Composition and Model Contract
**Goal**: Make the backend assemble prompts from the orchestration plan and accept only stable model output.
**Demo/Validation**:
- remote mode uses assembled prompts derived from orchestration metadata
- malformed provider output is rejected or repaired through deterministic fallback

### Task 2.1: Move current prompt text into backend prompt modules
- **Location**: `web-prototype/server/prompts/`
- **Description**: Create composable prompt fragments for system identity, teaching orchestration, provider response contract, and fallback rules. Reuse the prompt architecture already written in the repo instead of keeping prompt text inline in provider code.
- **Dependencies**: Sprint 1
- **Acceptance Criteria**:
  - provider code no longer contains the full prompt definition inline
  - prompt assembly is testable as a pure function
- **Validation**:
  - unit tests for prompt composition output

### Task 2.2: Build prompt composer
- **Location**: `web-prototype/server/prompt-composer.js`
- **Description**: Convert orchestration metadata into developer/system prompt content and any structured output instructions needed by the provider.
- **Dependencies**: Task 2.1
- **Acceptance Criteria**:
  - prompt composer accepts orchestration plan and question
  - prompt output differs by task type, learner profile, and diagram family
- **Validation**:
  - tests snapshot or assert key prompt fragments

### Task 2.3: Add model response normalizer
- **Location**: `web-prototype/server/response-normalizer.js`
- **Description**: Normalize provider JSON into the internal reply shape and validate required sections and diagram payloads.
- **Dependencies**: Tasks 1.1, 2.2
- **Acceptance Criteria**:
  - missing required fields raise deterministic validation errors
  - each diagram type is validated against its required payload
- **Validation**:
  - unit tests for valid and invalid payloads

### Task 2.4: Add controlled fallback behavior
- **Location**: `web-prototype/server/orchestrator.js`
- **Description**: Distinguish between provider failure, response-shape failure, and orchestration failure. Fallback should preserve the reply contract and attach diagnostics for the frontend.
- **Dependencies**: Task 2.3
- **Acceptance Criteria**:
  - fallback source and reason are explicit
  - frontend never receives malformed reply objects
- **Validation**:
  - tests for remote network failure and remote invalid-json failure

## Sprint 3: Context-Aware Orchestration
**Goal**: Make orchestration use the conversation thread rather than a single isolated question.
**Demo/Validation**:
- follow-up questions produce different orchestration choices when prior context changes the teaching need

### Task 3.1: Pass chat history into `/api/chat`
- **Location**: `web-prototype/app.js`
- **Location**: `web-prototype/src/api-client.js`
- **Location**: `web-prototype/server.js`
- **Description**: Send the recent conversation window to the backend so the orchestrator can react to follow-up questions.
- **Dependencies**: Sprint 2
- **Acceptance Criteria**:
  - backend receives compact history objects
  - frontend does not send unnecessary UI-only fields
- **Validation**:
  - integration test or manual inspection of request payload

### Task 3.2: Add follow-up intent handling
- **Location**: `web-prototype/server/followup-resolver.js`
- **Description**: Detect requests like “再简单一点”, “换成时间轴”, “只讲区别”, “继续刚才第二步”.
- **Dependencies**: Task 3.1
- **Acceptance Criteria**:
  - follow-up requests can override learner depth or diagram family
  - orchestrator respects explicit user control over presentation form
- **Validation**:
  - unit tests for override phrases

### Task 3.3: Add context-aware orchestration merge
- **Location**: `web-prototype/server/orchestrator.js`
- **Description**: Merge question analysis, thread context, and follow-up overrides into the final teaching plan.
- **Dependencies**: Tasks 3.1, 3.2
- **Acceptance Criteria**:
  - the same short prompt can map to different plans depending on prior turn
  - explicit user overrides win over inferred defaults
- **Validation**:
  - tests for contextual follow-up cases

## Sprint 4: Frontend Visibility for Orchestration
**Goal**: Expose orchestration decisions in a lightweight way so the system becomes debuggable and tunable.
**Demo/Validation**:
- UI can show the chosen teaching mode and diagram mode without exposing chain-of-thought

### Task 4.1: Return orchestration metadata from API
- **Location**: `web-prototype/server/orchestrator.js`
- **Location**: `web-prototype/server.js`
- **Description**: Include safe metadata such as `taskType`, `learnerMode`, `diagramType`, and `responseShape`.
- **Dependencies**: Sprint 3
- **Acceptance Criteria**:
  - metadata is stable and frontend-safe
  - internal prompt text or chain-of-thought is never exposed
- **Validation**:
  - API response contract test

### Task 4.2: Show orchestration badges in UI
- **Location**: `web-prototype/src/renderers.js`
- **Location**: `web-prototype/styles.css`
- **Description**: Add small badges or labels showing what teaching mode the system chose for the reply.
- **Dependencies**: Task 4.1
- **Acceptance Criteria**:
  - UI shows useful orchestration state without clutter
  - reply still reads naturally as teaching content
- **Validation**:
  - manual verification in browser

## Testing Strategy
- Keep unit tests for:
  - task classification
  - learner profile inference
  - response planning
  - diagram planning
  - prompt composition
  - model response normalization
  - fallback handling
- Add minimal API-level tests for `/api/chat`
- Keep browser verification focused on:
  - normal question flow
  - follow-up overrides
  - mock mode
  - remote failure fallback

## Potential Risks & Gotchas
- The orchestration layer can become too implicit if task types and planner rules are not made explicit.
- Prompt composition can become tangled if prompt fragments remain scattered between provider files and root markdown docs.
- Diagram selection can feel arbitrary if explicit user overrides are not supported early.
- Response validation must happen before frontend render, otherwise malformed JSON will surface as UI bugs.
- If chat history is sent verbatim, payloads will grow too quickly; use a compact recent-window strategy.

## Rollback Plan
- Keep current mock behavior available behind a feature flag or fallback code path during migration.
- If the richer orchestrator becomes unstable, temporarily route `/api/chat` back to the current simple `buildMockTeachingResponse(question)` path while preserving the frontend contract.
