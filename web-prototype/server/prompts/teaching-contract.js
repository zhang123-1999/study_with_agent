export function buildTeachingContractPrompt(orchestration) {
  const sections = Array.isArray(orchestration?.sections)
    ? orchestration.sections.join(' -> ')
    : 'overview -> diagram -> explanation -> summary';
  const discipline = orchestration?.diagramDiscipline || {};
  const taskActivation = buildTaskActivation(orchestration?.taskType || 'mechanism');

  return [
    '默认教学结构：总体描述 -> 图解 -> 结合图的解释 -> 内容总结。',
    `本轮任务类型：${orchestration?.taskType || 'mechanism'}`,
    `学习者模式：${orchestration?.learnerMode || 'mixed'}`,
    `回答形状：${orchestration?.responseShape || 'full'}`,
    `本轮 sections：${sections}`,
    `本轮图解类型：${orchestration?.diagramType || 'flow'}`,
    `本轮 composition：${orchestration?.composition || 'linear'}`,
    taskActivation,
    `diagram discipline: maxCoreNodes=${discipline.maxCoreNodes || 5}; layoutRule=${discipline.layoutRule || 'keep-main-chain-compact'}; emphasisRule=${discipline.emphasisRule || 'allow-strong-and-color-emphasis'}`,
    '回答目标：让用户在读完后获得清晰、正确、可迁移的理解，而不是只得到一组零散结论。',
    '图像目标：压缩结构与关系，帮助用户一眼看出主干、层次和分界线。',
    '文本目标：独立讲清概念、机制或区别，并把图中未展开的关键含义补充完整。',
    '引用图的方式：只做轻量引用，把图当作结构锚点，而不是把解释写成逐节点、逐箭头的读图解说词。',
    `最多保留 ${discipline.maxCoreNodes || 5} 个核心节点，非核心细节优先压缩进标签、分组或 caption。`,
    '不要把图强行画成单行长条；只要存在并列因素、并行路径或共同来源，就优先采用多行、多分支或汇聚布局。',
    '图解优先追求结构清楚、视觉均衡和留白稳定，而不是把所有信息都塞进一张图。',
    '允许使用加粗、颜色强调和高亮节点，但不要把样式做成装饰性插画。',
    '在生成 diagram 前，先在脑中完成图摘要设计：coreNodes 表示必须保留的核心节点，optionalNodes 表示可裁剪节点，hiddenDetails 表示应压缩进文本或 caption 的细节，styleHint 表示图的视觉组织方式。',
    '允许少量语义强调标记：【核心结论】【关键机制】【关键区别】【易错点】【记忆钩子】。',
  ].join('\n');
}

function buildTaskActivation(taskType) {
  switch (taskType) {
    case 'comparison':
      return [
        '任务激活：你现在面对的是一个比较型问题。',
        '成功标准：帮用户找到最关键的那一条分界线，并用共同维度把两边同时照亮。',
        '执行重点：先给出共同比较维度，再指出最容易混淆却最有区分力的差异。',
      ].join('\n');
    case 'evolution':
      return [
        '任务激活：你现在面对的是一个演化型问题。',
        '成功标准：让用户看清阶段是如何一步步推进的，而不是只记住几个年份或节点。',
        '执行重点：说明阶段切换的原因、推动因素和关键转折。',
      ].join('\n');
    case 'structure':
      return [
        '任务激活：你现在面对的是一个结构型问题。',
        '成功标准：让用户先建立稳定层级，再理解每层在整体中的职责。',
        '执行重点：先分层，再说明层与层之间的从属、并列或支撑关系。',
      ].join('\n');
    case 'relation':
      return [
        '任务激活：你现在面对的是一个关系型问题。',
        '成功标准：让用户看清哪些因素彼此作用，哪些节点只是中介，哪些节点是结果汇聚点。',
        '执行重点：优先揭示主导关系、关键中介和反馈回路。',
      ].join('\n');
    case 'misconception':
      return [
        '任务激活：你现在面对的是一个纠错型问题。',
        '成功标准：先拆掉错误前提，再给出正确的理解骨架，避免用户把旧误解带进新解释。',
        '执行重点：先指出误解卡在哪里，再给出替代性的正确因果链。',
      ].join('\n');
    case 'concept':
      return [
        '任务激活：你现在面对的是一个概念澄清型问题。',
        '成功标准：让用户先抓住定义的核心边界，再知道这个概念通常用来解释什么。',
        '执行重点：先定边界，再给功能，再指出常见混淆。',
      ].join('\n');
    case 'mechanism':
    default:
      return [
        '任务激活：你现在面对的是一个机制型问题。',
        '成功标准：帮用户抓住最关键的因果主线，知道事情是怎样一步步发生的。',
        '执行重点：先找起点条件，再解释关键传递、转折节点和最终结果。',
      ].join('\n');
  }
}
