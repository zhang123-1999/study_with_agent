export function selectCompositionPlan({ task, question, diagramType }) {
  const text = String(question || '').trim();

  if (diagramType === 'relation') {
    if (/(彼此|互相|相互作用|网络|耦合)/.test(text)) {
      return {
        composition: 'network',
        rationale: 'mutual-relation-questions-need-network-layout',
        diagramDiscipline: {
          maxCoreNodes: 7,
          layoutRule: 'network-first',
          emphasisRule: 'allow-strong-and-color-emphasis',
        },
      };
    }

    return {
      composition: 'hub-and-spoke',
      rationale: 'relation-questions-benefit-from-centralized-relationship-layout',
      diagramDiscipline: {
        maxCoreNodes: 6,
        layoutRule: 'center-main-node-and-spread-around',
        emphasisRule: 'allow-strong-and-color-emphasis',
      },
    };
  }

  if (diagramType === 'flow') {
    if (/(汇聚|都指向|最终导致同一个结果|最终汇聚成同一个结果|共同汇聚)/.test(text)) {
      return {
        composition: 'converging',
        rationale: 'many-causes-one-result-need-converging-layout',
        diagramDiscipline: {
          maxCoreNodes: 6,
          layoutRule: 'prefer-multi-row-over-single-row',
          emphasisRule: 'allow-strong-and-color-emphasis',
        },
      };
    }

    if (/(多种|多个|共同|不同因素|分支|路径|来源|同时|分别)/.test(text)) {
      return {
        composition: 'branching',
        rationale: 'multi-cause-mechanism-questions-need-branching-flow-layout',
        diagramDiscipline: {
          maxCoreNodes: 6,
          layoutRule: 'prefer-multi-row-over-single-row',
          emphasisRule: 'allow-strong-and-color-emphasis',
        },
      };
    }
  }

  if (diagramType === 'hierarchy') {
    return {
      composition: 'layered',
      rationale: 'hierarchy-questions-need-layered-structure-layout',
      diagramDiscipline: {
        maxCoreNodes: 7,
        layoutRule: 'top-down-layered-breakdown',
        emphasisRule: 'allow-strong-and-color-emphasis',
      },
    };
  }

  if (task?.primaryTask === 'comparison') {
    return {
      composition: 'parallel',
      rationale: 'comparison-diagrams-need-parallel-dimension-layout',
      diagramDiscipline: {
        maxCoreNodes: 4,
        layoutRule: 'shared-dimensions-side-by-side',
        emphasisRule: 'allow-strong-and-color-emphasis',
      },
    };
  }

  if (diagramType === 'timeline') {
    return {
      composition: 'staged',
      rationale: 'evolution-questions-need-staged-time-order-layout',
      diagramDiscipline: {
        maxCoreNodes: 5,
        layoutRule: 'keep-stage-count-tight',
        emphasisRule: 'allow-strong-and-color-emphasis',
      },
    };
  }

  return {
    composition: 'linear',
    rationale: 'default-composition',
    diagramDiscipline: {
      maxCoreNodes: 5,
      layoutRule: 'keep-main-chain-compact',
      emphasisRule: 'allow-strong-and-color-emphasis',
    },
  };
}
