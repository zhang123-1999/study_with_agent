export function createTaskClassification(primaryTask, secondaryTask = null, signals = []) {
  return {
    primaryTask,
    secondaryTask,
    signals,
  };
}

export function createLearnerProfile(learnerMode, confidence = 'medium', reasons = []) {
  return {
    learnerMode,
    confidence,
    reasons,
  };
}

export function createResponsePlan(shape, sections, notes = []) {
  return {
    shape,
    sections,
    notes,
  };
}

export function createDiagramPlan(diagramType, rationale) {
  return {
    diagramType,
    rationale,
  };
}

export function createOrchestrationMetadata({
  task,
  learnerProfile,
  responsePlan,
  diagramPlan,
  compositionPlan,
}) {
  return {
    taskType: task.primaryTask,
    secondaryTaskType: task.secondaryTask,
    learnerMode: learnerProfile.learnerMode,
    responseShape: responsePlan.shape,
    sections: responsePlan.sections,
    diagramType: diagramPlan.diagramType,
    diagramRationale: diagramPlan.rationale,
    composition: compositionPlan?.composition || 'linear',
    compositionRationale: compositionPlan?.rationale || 'default-composition',
    diagramDiscipline: compositionPlan?.diagramDiscipline || null,
  };
}
