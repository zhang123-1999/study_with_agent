export function buildTeachingContractPrompt(orchestration) {
  const sections = Array.isArray(orchestration?.sections)
    ? orchestration.sections.join(' -> ')
    : 'overview -> diagram -> explanation -> summary';
  const discipline = orchestration?.diagramDiscipline || {};

  return [
    '默认教学结构：总体描述 -> 图解 -> 结合图的解释 -> 内容总结。',
    `本轮任务类型：${orchestration?.taskType || 'mechanism'}`,
    `学习者模式：${orchestration?.learnerMode || 'mixed'}`,
    `回答形状：${orchestration?.responseShape || 'full'}`,
    `本轮 sections：${sections}`,
    `本轮图解类型：${orchestration?.diagramType || 'flow'}`,
    `本轮 composition：${orchestration?.composition || 'linear'}`,
    `diagram discipline: maxCoreNodes=${discipline.maxCoreNodes || 5}; layoutRule=${discipline.layoutRule || 'keep-main-chain-compact'}; emphasisRule=${discipline.emphasisRule || 'allow-strong-and-color-emphasis'}`,
    '文本解释不需要逐节点或逐箭头复述图像。',
    '图像负责压缩结构与关系，文本负责独立讲清概念与机制。',
    '如果需要引用图，只做轻量引用，不要把解释写成读图解说词。',
    `最多保留 ${discipline.maxCoreNodes || 5} 个核心节点，非核心细节优先压缩进标签、分组或 caption。`,
    '不要把图强行画成单行长条；只要存在并列因素、并行路径或共同来源，就优先采用多行、多分支或汇聚布局。',
    '图解优先追求结构清楚、视觉均衡和留白稳定，而不是把所有信息都塞进一张图。',
    '允许使用加粗、颜色强调和高亮节点，但不要把样式做成装饰性插画。',
    '在生成 diagram 前，先在脑中完成图摘要设计：coreNodes 表示必须保留的核心节点，optionalNodes 表示可裁剪节点，hiddenDetails 表示应压缩进文本或 caption 的细节，styleHint 表示图的视觉组织方式。',
    '允许少量语义强调标记：【核心结论】【关键机制】【关键区别】【易错点】【记忆钩子】。',
  ].join('\n');
}
