# Learning Agent Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a runnable first-pass web prototype for the learning agent using the agreed conversation-first teaching flow.

**Architecture:** Use a static browser app with no build step. Keep the core logic split into a small mock agent layer, a rendering layer, and a transport layer for optional OpenAI-compatible API calls so the prototype stays easy to run and easy to replace later with a real backend.

**Tech Stack:** HTML, CSS, vanilla JavaScript modules, Node built-in test runner

---

### Task 1: Scaffold the prototype shell

**Files:**
- Create: `web-prototype/index.html`
- Create: `web-prototype/styles.css`
- Create: `web-prototype/app.js`
- Create: `web-prototype/package.json`

- [ ] Create the base layout for sidebar, chat area, settings, and input composer
- [ ] Add the base styles and responsive layout
- [ ] Add the browser entrypoint and initial bootstrapping
- [ ] Add a package file with a minimal test script

### Task 2: TDD the teaching response planner

**Files:**
- Create: `web-prototype/src/mock-agent.js`
- Test: `web-prototype/tests/mock-agent.test.js`

- [ ] Write failing tests for question classification and structured prototype responses
- [ ] Run tests to verify failure
- [ ] Implement the minimal mock agent logic
- [ ] Run tests to verify pass

### Task 3: Render structured teaching responses

**Files:**
- Create: `web-prototype/src/renderers.js`
- Modify: `web-prototype/app.js`
- Modify: `web-prototype/index.html`
- Modify: `web-prototype/styles.css`

- [ ] Render user messages and assistant messages into the chat timeline
- [ ] Render the teaching response contract: overview, diagram, explanation, summary
- [ ] Support diagram variants: flow, timeline, hierarchy, relation, comparison
- [ ] Support semantic emphasis markers in assistant text

### Task 4: Add configuration and remote model plumbing

**Files:**
- Create: `web-prototype/src/api-client.js`
- Modify: `web-prototype/app.js`
- Modify: `web-prototype/index.html`

- [ ] Add settings for mode, provider label, base URL, model, and API key
- [ ] Persist settings locally in browser storage
- [ ] Implement a best-effort OpenAI-compatible chat completions request path
- [ ] Fallback to mock mode when remote mode is unavailable or malformed

### Task 5: Verify and document

**Files:**
- Create: `web-prototype/README.md`

- [ ] Run the automated tests
- [ ] Run a local static server and verify the prototype manually
- [ ] Document how to launch, what works now, and what is intentionally mocked
