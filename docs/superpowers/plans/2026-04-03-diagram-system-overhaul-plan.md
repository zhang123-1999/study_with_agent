# Plan: Diagram System Overhaul

**Generated**: 2026-04-03
**Estimated Complexity**: High

## Overview
The current diagram system is too rigid because it combines three different concerns into one thin layer: diagram intent, layout choice, and rendering. As a result, the agent only selects a coarse diagram type, then the frontend forces that type into a fixed renderer, which produces outputs like long single-row flow diagrams and visually repetitive layouts.

The goal of this overhaul is to turn diagrams into a real product subsystem:
1. The model produces a richer semantic `diagram spec`
2. A deterministic layout stage computes positions and branching structure
3. A unified SVG renderer draws the final artifact
4. Text explanation is decoupled from node-by-node narration

## What Is Wrong Today
- `diagram-planner.js` only picks a diagram family, not a composition strategy
- provider prompts ask for simple node/edge JSON, but not grouping, importance, hierarchy depth, or composition hints
- `svg-diagrams.js` currently uses fixed placement rules, especially for `flow`
- flow layout assumes a single main chain, which creates long horizontal diagrams
- teaching prompt still over-constrains the prose to follow the diagram too literally
- the system does not distinguish between:
  - process chain
  - branching mechanism
  - grouped concept map
  - layered explanation
  - hybrid flow + side causes

## Design Principles
- The model should decide **semantic structure**, not pixel coordinates
- The layout engine should decide **positions**
- The renderer should decide **style**
- Prompting should influence structure and composition hints, not final SVG details
- Runtime should not depend on skills or MCP for core drawing
- Skills/MCP can help development or export integrations, but not the primary diagram path

## External References
- `elkjs` explicitly describes itself as a graph layout engine, not a diagramming framework. That aligns with using it for deterministic coordinates while keeping our own SVG renderer.
  Source: [elkjs on GitHub](https://github.com/kieler/elkjs)
- React Flow’s auto-layout example shows `dagre`, `d3-hierarchy`, and `elkjs` as interchangeable layout engines, reinforcing the architecture split between graph structure and rendering.
  Source: [React Flow Auto Layout example](https://reactflow.dev/examples/layout/auto-layout)
- `dagre` is still useful for simple directed graph layout, but for richer branching and more complex node-link diagrams, `elkjs` is the stronger long-term choice.
  Source: [dagre on GitHub](https://github.com/dagrejs/dagre)

## Target Architecture

### Layer 1: Diagram Intent
Backend orchestration decides:
- diagram family: `flow | timeline | hierarchy | relation | comparison`
- composition mode:
  - `linear`
  - `branching`
  - `hub-and-spoke`
  - `clustered`
  - `layered`
- density:
  - `minimal`
  - `standard`
  - `rich`

### Layer 2: Diagram Spec
The model returns a richer semantic object, for example:

```json
{
  "diagramType": "flow",
  "composition": "branching",
  "title": "板块运动如何引发地震",
  "groups": [
    { "id": "main", "label": "主机制" },
    { "id": "side", "label": "补充影响" }
  ],
  "nodes": [
    { "id": "lock", "label": "边界锁住", "importance": "high", "group": "main" },
    { "id": "stress", "label": "应力积累", "importance": "high", "group": "main" },
    { "id": "slip", "label": "突然错动", "importance": "high", "group": "main" },
    { "id": "wave", "label": "地震波释放", "importance": "high", "group": "main" }
  ],
  "edges": [
    { "from": "lock", "to": "stress", "kind": "causal", "weight": "primary" },
    { "from": "stress", "to": "slip", "kind": "causal", "weight": "primary" },
    { "from": "slip", "to": "wave", "kind": "causal", "weight": "primary" }
  ],
  "highlights": ["stress", "slip"]
}
```

This spec should not contain absolute coordinates.

### Layer 3: Layout Engine
- `comparison`: no graph layout engine required
- `timeline`: dedicated timeline placement logic
- `hierarchy`: deterministic tree layout first, later optional `elkjs`
- `flow`: move from fixed horizontal chain to graph layout
- `relation`: move to graph layout with grouped or radial variants

Recommended path:
- First introduce a composition-aware internal layout layer
- Then adopt `elkjs` for `flow`, `hierarchy`, and `relation`
- Keep `dagre` out unless we need a smaller temporary step for simpler flows

### Layer 4: Rendering System
Continue rendering to SVG, but make the renderer consume:
- positioned nodes
- positioned edges
- group containers
- highlights
- composition hints

The renderer owns:
- color tokens
- stroke styles
- arrowheads
- node corner radius
- title placement
- label wrapping
- visual emphasis

## Sprint 1: Diagram Spec Upgrade
**Goal**: Replace the current thin node/edge schema with a richer semantic diagram spec.
**Demo/Validation**:
- mock diagrams return `composition`, `importance`, `groups`, and `highlights`
- provider normalizer validates the richer schema

### Task 1.1: Introduce diagram spec schema
- **Location**: `web-prototype/server/diagram-spec.js`
- **Description**: Define the server-side schema and validators for richer diagram spec payloads.
- **Dependencies**: None
- **Acceptance Criteria**:
  - spec supports `composition`, `groups`, `importance`, `highlights`
  - schema remains backward-compatible during transition
- **Validation**:
  - unit tests for valid/invalid diagram spec payloads

### Task 1.2: Upgrade response normalizer for richer diagram payloads
- **Location**: `web-prototype/server/response-normalizer.js`
- **Description**: Validate richer diagram schema and normalize missing optional fields.
- **Dependencies**: Task 1.1
- **Acceptance Criteria**:
  - legacy diagrams still pass
  - richer diagrams normalize cleanly
- **Validation**:
  - unit tests covering both legacy and upgraded payloads

### Task 1.3: Upgrade mock diagrams to new spec
- **Location**: `web-prototype/src/mock-agent.js`
- **Description**: Add `composition`, `groups`, `importance`, and `highlights` to representative flow/relation/hierarchy examples.
- **Dependencies**: Task 1.1
- **Acceptance Criteria**:
  - existing example questions use richer diagram metadata
- **Validation**:
  - current UI still renders

## Sprint 2: Composition Planning
**Goal**: Teach the orchestrator to choose diagram composition, not just diagram family.
**Demo/Validation**:
- branching questions no longer default to long single-line flows

### Task 2.1: Add composition planner
- **Location**: `web-prototype/server/composition-planner.js`
- **Description**: Infer `linear`, `branching`, `layered`, `clustered`, or `hub-and-spoke` from task type and question wording.
- **Dependencies**: Sprint 1
- **Acceptance Criteria**:
  - flow questions can select `branching`
  - relation questions can select `hub-and-spoke` or `clustered`
- **Validation**:
  - unit tests for composition selection

### Task 2.2: Add composition metadata to orchestration output
- **Location**: `web-prototype/server/orchestrator.js`
- **Location**: `web-prototype/server/orchestrator-types.js`
- **Description**: Return composition decisions with orchestration metadata.
- **Dependencies**: Task 2.1
- **Acceptance Criteria**:
  - frontend-safe orchestration includes composition
- **Validation**:
  - API response assertions

### Task 2.3: Update prompts to request semantic composition hints
- **Location**: `web-prototype/server/prompts/teaching-contract.js`
- **Location**: `web-prototype/server/prompts/output-contract.js`
- **Description**: Tell the model to choose composition and node salience, not final SVG style.
- **Dependencies**: Task 2.1
- **Acceptance Criteria**:
  - prompts ask for semantic structure, not pixel layout
- **Validation**:
  - prompt composition tests

## Sprint 3: Layout Engine Layer
**Goal**: Add a real layout stage between diagram spec and SVG renderer.
**Demo/Validation**:
- flow and relation diagrams show multiple branches or grouped layouts when appropriate

### Task 3.1: Create positioned-layout adapter
- **Location**: `web-prototype/src/diagram-layout.js`
- **Description**: Accept a diagram spec and return positioned nodes/edges independent of rendering.
- **Dependencies**: Sprint 2
- **Acceptance Criteria**:
  - renderer no longer computes layout directly
- **Validation**:
  - unit tests on positioned output

### Task 3.2: Implement composition-aware deterministic layouts
- **Location**: `web-prototype/src/diagram-layout.js`
- **Description**: Add:
  - branching flow layout
  - layered hierarchy layout
  - hub-and-spoke relation layout
- **Dependencies**: Task 3.1
- **Acceptance Criteria**:
  - long single-line flow is no longer the default
- **Validation**:
  - SVG tests and browser verification

### Task 3.3: Integrate `elkjs`
- **Location**: `web-prototype/package.json`
- **Location**: `web-prototype/src/diagram-layout.js`
- **Description**: Use `elkjs` for selected graph families, especially `flow`, `relation`, and more complex `hierarchy`.
- **Dependencies**: Task 3.2
- **Acceptance Criteria**:
  - layout stage can switch between deterministic fallback and ELK-driven layout
  - ELK coordinates are translated into renderer input
- **Validation**:
  - test basic graph layout invocation
  - browser compare before/after on branching diagrams

## Sprint 4: Richer SVG Rendering
**Goal**: Make the renderer support visually richer composition without sacrificing consistency.
**Demo/Validation**:
- diagrams feel like one coherent visual system rather than repeated boxes

### Task 4.1: Separate layout from rendering
- **Location**: `web-prototype/src/svg-diagrams.js`
- **Description**: Refactor the renderer to consume positioned nodes and edges instead of deriving placement internally.
- **Dependencies**: Sprint 3
- **Acceptance Criteria**:
  - SVG module is purely a renderer
- **Validation**:
  - unit tests for SVG output

### Task 4.2: Add visual hierarchy tokens
- **Location**: `web-prototype/src/svg-diagrams.js`
- **Location**: `web-prototype/styles.css`
- **Description**: Differentiate high-importance nodes, group containers, secondary edges, and highlights.
- **Dependencies**: Task 4.1
- **Acceptance Criteria**:
  - visual contrast maps to semantic importance
- **Validation**:
  - manual browser inspection

### Task 4.3: Add diagram captions and optional legends
- **Location**: `web-prototype/src/renderers.js`
- **Location**: `web-prototype/src/svg-diagrams.js`
- **Description**: Support optional group labels, legends, or highlight explanations where helpful.
- **Dependencies**: Task 4.2
- **Acceptance Criteria**:
  - captions and legends remain restrained and readable
- **Validation**:
  - manual verification

## Sprint 5: Text/Diagram Decoupling
**Goal**: Stop forcing prose to narrate the diagram line-by-line.
**Demo/Validation**:
- diagrams and text support each other without duplicate narration

### Task 5.1: Rewrite teaching contract for explanation independence
- **Location**: `web-prototype/server/prompts/teaching-contract.js`
- **Description**: Remove the requirement that text must closely walk node-by-node through the diagram. Replace it with a weaker constraint: text and diagram must address the same conceptual core.
- **Dependencies**: Sprint 2
- **Acceptance Criteria**:
  - prompt no longer biases the model into reading off arrows
- **Validation**:
  - prompt test and manual remote-model verification

### Task 5.2: Add explanation style modes
- **Location**: `web-prototype/server/response-planner.js`
- **Description**: Introduce explanation modes such as `independent`, `diagram-referenced-lightly`, `diagram-referenced-closely`.
- **Dependencies**: Task 5.1
- **Acceptance Criteria**:
  - default mode becomes `independent` or `lightly referenced`
- **Validation**:
  - API response metadata assertions

## Testing Strategy
- Unit tests for:
  - diagram spec validation
  - composition planning
  - layout engine outputs
  - SVG renderer output
  - prompt contract changes
- API tests for:
  - richer remote payload acceptance
  - fallback on malformed composition payloads
- Manual browser checks for:
  - branching flow diagrams
  - grouped relation diagrams
  - multi-level hierarchy diagrams

## Potential Risks & Gotchas
- If the model is asked to control visual composition too directly, output will become unstable again.
- If ELK is introduced too early without a stable diagram spec, complexity will rise without improving quality enough.
- If the text/diagram decoupling is not explicit in prompts, prose will continue to mirror nodes and arrows.
- If too many diagram families are expanded at once, iteration will slow dramatically.

## Recommended Implementation Order
1. Sprint 1
2. Sprint 2
3. Sprint 5.1
4. Sprint 3
5. Sprint 4

This order fixes the semantic contract before the layout engine, which avoids building a better renderer on top of the wrong abstraction.
