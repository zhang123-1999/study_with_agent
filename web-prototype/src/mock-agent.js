const PRESET_BUILDERS = [
  { match: /板块|地震/, build: buildEarthquakeFlow },
  { match: /法国大革命|大革命/, build: buildRevolutionTimeline },
  { match: /细胞呼吸|光合作用/, build: buildBioComparison },
];

export function classifyQuestion(question) {
  const normalized = normalizeQuestion(question);

  if (/(区别|不同|差别|比较|vs|对照)/i.test(normalized)) {
    return { lessonType: 'comparison', diagramType: 'comparison' };
  }

  if (/(历史|演化|发展|阶段|年代|革命|沿革|一步步)/.test(normalized)) {
    return { lessonType: 'evolution', diagramType: 'timeline' };
  }

  if (/(结构|组成|分类|体系|分层|包括哪些)/.test(normalized)) {
    return { lessonType: 'structure', diagramType: 'hierarchy' };
  }

  if (/(关系|联系|相互作用|影响|耦合)/.test(normalized)) {
    return { lessonType: 'relation', diagramType: 'relation' };
  }

  return { lessonType: 'mechanism', diagramType: 'flow' };
}

export function buildWelcomeTeachingResponse() {
  return {
    question: '欢迎来到学习 Agent 原型',
    title: '对话增强型学习 Agent',
    lessonType: 'overview',
    diagramType: 'hierarchy',
    overview: {
      kind: 'overview',
      content:
        '【核心结论】这个原型不是普通聊天壳，而是一个会先组织讲解结构、再决定如何图解表达的学习界面。你可以直接提问，也可以切到远程模型模式做真实调用。',
    },
    diagram: {
      kind: 'diagram',
      type: 'hierarchy',
      composition: 'layered',
      title: '当前原型的能力边界',
      caption: '第一版先验证教学编排、结构化回答和图解呈现。',
      summary: {
        coreNodes: ['学习 Agent 原型', '教学式回答', '图解渲染'],
        optionalNodes: ['API 配置', '总体描述', '图解', '结合图的解释', '内容总结'],
        hiddenDetails: ['后续可扩展的 RAG、笔记整理与导出链路'],
        styleHint: 'layered-teaching-board',
      },
      groups: [{ id: 'system', label: '系统能力' }],
      highlights: ['学习 Agent 原型'],
      levels: [
        [{ label: '学习 Agent 原型', accent: 'core', importance: 'high', group: 'system' }],
        [
          { label: '教学式回答', accent: 'warm', importance: 'high', group: 'system' },
          { label: '图解渲染', accent: 'cool', importance: 'high', group: 'system' },
          { label: 'API 配置', accent: 'earth', importance: 'normal', group: 'system' },
        ],
        [
          { label: '总体描述', importance: 'normal', group: 'system' },
          { label: '图解', importance: 'normal', group: 'system' },
          { label: '结合图的解释', importance: 'normal', group: 'system' },
          { label: '内容总结', importance: 'normal', group: 'system' },
        ],
      ],
    },
    explanation: {
      kind: 'explanation',
      content:
        '【关键机制】用户的问题先进入教学编排层，再进入信息能力层，最后以前端可渲染的结构返回。当前原型默认使用本地 mock 生成结构化回答，也支持切到 OpenAI-compatible 远程模式。',
    },
    summary: {
      kind: 'summary',
      content:
        '【记忆钩子】先把“会怎么教”定下来，再去决定“从哪里拿答案”。',
    },
  };
}

export function buildMockTeachingResponse(question) {
  const normalized = normalizeQuestion(question);
  const preset = PRESET_BUILDERS.find((builder) => builder.match.test(normalized));

  if (preset) {
    return preset.build(question);
  }

  const classification = classifyQuestion(question);
  const topic = extractTopic(question);

  switch (classification.diagramType) {
    case 'timeline':
      return buildGenericTimeline(question, topic);
    case 'comparison':
      return buildGenericComparison(question, topic);
    case 'hierarchy':
      return buildGenericHierarchy(question, topic);
    case 'relation':
      return buildGenericRelation(question, topic);
    default:
      return buildGenericFlow(question, topic);
  }
}

function buildEarthquakeFlow(question) {
  return {
    question,
    title: '板块运动如何引发地震',
    lessonType: 'mechanism',
    diagramType: 'flow',
    overview: {
      kind: 'overview',
      content:
        '【核心结论】地震不是因为板块一直在平滑滑动，而是因为板块边界常常先被摩擦“锁住”，随后在应力积累到极限时突然错动并释放能量。',
    },
    diagram: {
      kind: 'diagram',
      type: 'flow',
      composition: 'branching',
      title: '板块运动到地震释放的主链条',
      caption: '这是一条“先锁住，再积累，后释放”的链条。',
      summary: {
        coreNodes: ['lock', 'stress', 'slip', 'wave'],
        optionalNodes: [],
        hiddenDetails: ['不同板块边界下的震源深度差异'],
        styleHint: 'branching-causal-board',
      },
      groups: [{ id: 'main', label: '主机制' }],
      highlights: ['stress', 'slip'],
      nodes: [
        { id: 'lock', label: '板块边界被卡住', accent: 'cool', importance: 'high', group: 'main' },
        { id: 'stress', label: '应力持续积累', accent: 'warm', importance: 'high', group: 'main' },
        { id: 'slip', label: '突然错动滑移', accent: 'alert', importance: 'high', group: 'main' },
        { id: 'wave', label: '地震波向外传播', accent: 'core', importance: 'high', group: 'main' },
      ],
      edges: [
        { from: 'lock', to: 'stress', label: '推力还在继续', weight: 'primary' },
        { from: 'stress', to: 'slip', label: '摩擦达到极限', weight: 'primary' },
        { from: 'slip', to: 'wave', label: '能量瞬时释放', weight: 'primary' },
      ],
    },
    explanation: {
      kind: 'explanation',
      content:
        '【关键机制】真正的关键不在“板块会不会动”，而在“板块能不能顺畅地动”。图中的第一个节点说明边界会被摩擦锁住，第二个节点说明推力并没有停止，所以应力像被压缩的弹簧一样越攒越多。到了第三个节点，锁定突然失效，局部错动在很短时间内完成，于是第四个节点里的地震波被释放出来。',
    },
    summary: {
      kind: 'summary',
      content:
        '【记忆钩子】地震更像“卡住的系统突然解锁”，而不是“平滑系统突然抽风”。',
    },
  };
}

function buildRevolutionTimeline(question) {
  return {
    question,
    title: '法国大革命的发展主线',
    lessonType: 'evolution',
    diagramType: 'timeline',
    overview: {
      kind: 'overview',
      content:
        '【核心结论】法国大革命不是单一事件，而是财政危机、政治失衡、群众动员和权力再分配连续叠加后，逐步升级的一条时间链。',
    },
    diagram: {
      kind: 'diagram',
      type: 'timeline',
      composition: 'linear',
      title: '从旧制度危机到权力重组',
      caption: '时间轴的重点不是记所有年份，而是看矛盾如何一级级升级。',
      events: [
        { marker: '前夜', title: '财政与制度危机累积', detail: '旧制度税负不均，国家财政失衡，改革受阻。' },
        { marker: '1789', title: '三级会议与国民议会', detail: '代表机构转化为政治对抗平台，旧秩序开始松动。' },
        { marker: '1789-1791', title: '群众动员与君主立宪试验', detail: '巴士底狱、乡村动荡与新宪制并行推进。' },
        { marker: '1792-1794', title: '共和国激进化', detail: '战争压力、王权终结与雅各宾时期相互强化。' },
        { marker: '后续', title: '革命成果再整理', detail: '激进阶段退潮，但旧制度已难以原样恢复。' },
      ],
    },
    explanation: {
      kind: 'explanation',
      content:
        '【关键机制】前夜的财政危机不是背景板，而是后续政治爆发的起点；三级会议把社会不满引入制度舞台；群众动员又把政治冲突从议场推向街头与地方。理解法国大革命，关键不是背年份，而是看每个阶段如何把前一个阶段的矛盾继续推高。',
    },
    summary: {
      kind: 'summary',
      content:
        '【记忆钩子】法国大革命可以记成一条四段链：制度危机 -> 政治破局 -> 群众动员 -> 权力重组。',
    },
  };
}

function buildBioComparison(question) {
  return {
    question,
    title: '细胞呼吸与光合作用的关键区别',
    lessonType: 'comparison',
    diagramType: 'comparison',
    overview: {
      kind: 'overview',
      content:
        '【核心结论】这两个过程不是简单“一个正着来、一个反着来”，而是分别承担能量释放与能量储存的不同任务，发生场所、原料产物和能量方向都不一样。',
    },
    diagram: {
      kind: 'diagram',
      type: 'comparison',
      composition: 'parallel',
      title: '两个高频混淆过程的对照表',
      caption: '把它们放在同一张表里，更容易看出功能与方向的差异。',
      columns: ['细胞呼吸', '光合作用'],
      rows: [
        { label: '核心任务', values: ['把有机物分解释放可用能量', '把光能转成有机物中的化学能'] },
        { label: '典型场所', values: ['线粒体等结构中进行', '叶绿体中进行'] },
        { label: '能量方向', values: ['释放并转移能量', '吸收并储存能量'] },
        { label: '常见误解', values: ['不是只有动物才进行', '不是所有细胞都能进行'] },
      ],
    },
    explanation: {
      kind: 'explanation',
      content:
        '【关键区别】最重要的是看“能量方向”。细胞呼吸把已经储存在有机物里的能量释放出来，光合作用则把外界光能装进有机物。理解差别时，不要只背名词，要用同一个维度同时比较它们的功能、场所和目标。',
    },
    summary: {
      kind: 'summary',
      content:
        '【记忆钩子】呼吸偏向“拆开拿能量”，光合偏向“装进去存能量”。',
    },
  };
}

function buildGenericFlow(question, topic) {
  return {
    question,
    title: `${topic}的机制主线`,
    lessonType: 'mechanism',
    diagramType: 'flow',
    overview: {
      kind: 'overview',
      content: `【核心结论】理解${topic}时，先不要急着背零散结论，更有效的方式是先抓住它从起点到结果的主链条。`,
    },
    diagram: {
      kind: 'diagram',
      type: 'flow',
      composition: 'linear',
      title: `${topic}的四步机制图`,
      caption: '先抓住主链，再补充细节。',
      summary: {
        coreNodes: ['trigger', 'transfer', 'turn', 'result'],
        optionalNodes: [],
        hiddenDetails: ['定义补充与边界条件'],
        styleHint: 'linear-teaching-chain',
      },
      groups: [{ id: 'main', label: '主链条' }],
      highlights: ['transfer', 'turn'],
      nodes: [
        { id: 'trigger', label: '起点条件', accent: 'cool', importance: 'normal', group: 'main' },
        { id: 'transfer', label: '关键传递', accent: 'warm', importance: 'high', group: 'main' },
        { id: 'turn', label: '转折节点', accent: 'alert', importance: 'high', group: 'main' },
        { id: 'result', label: '最终结果', accent: 'core', importance: 'normal', group: 'main' },
      ],
      edges: [
        { from: 'trigger', to: 'transfer', label: '条件开始生效', weight: 'primary' },
        { from: 'transfer', to: 'turn', label: '机制逐步推进', weight: 'primary' },
        { from: 'turn', to: 'result', label: '影响集中显现', weight: 'primary' },
      ],
    },
    explanation: {
      kind: 'explanation',
      content: `【关键机制】这张图并不是在替代定义，而是在告诉你应该按什么顺序理解${topic}。先看起点条件，再看关键传递，再看转折节点，最后把结果放回整体里理解。`,
    },
    summary: {
      kind: 'summary',
      content: `【记忆钩子】理解${topic}，先找“起点 -> 传递 -> 转折 -> 结果”这条主线。`,
    },
  };
}

function buildGenericTimeline(question, topic) {
  return {
    question,
    title: `${topic}的发展时间轴`,
    lessonType: 'evolution',
    diagramType: 'timeline',
    overview: {
      kind: 'overview',
      content: `【核心结论】与其把${topic}看成一个静止结果，不如把它看成几个阶段连续推进的过程。`,
    },
    diagram: {
      kind: 'diagram',
      type: 'timeline',
      composition: 'linear',
      title: `${topic}的阶段变化`,
      caption: '重点不是每个点本身，而是相邻阶段为什么会发生切换。',
      events: [
        { marker: '阶段1', title: '起始背景', detail: `说明${topic}从什么背景起步。` },
        { marker: '阶段2', title: '关键变化出现', detail: '核心矛盾或推动因素开始显性化。' },
        { marker: '阶段3', title: '结构重组', detail: '旧平衡被打破，新结构逐步形成。' },
        { marker: '阶段4', title: '结果与余波', detail: '最终结果出现，并留下后续影响。' },
      ],
    },
    explanation: {
      kind: 'explanation',
      content: `【关键机制】时间轴的价值不在于“按顺序列点”，而在于帮你看到${topic}不是突然变成现在这样，而是经历了背景积累、变化出现、结构重组和结果沉淀这几个阶段。`,
    },
    summary: {
      kind: 'summary',
      content: `【记忆钩子】看${topic}，不要只记结果，要记“它是怎么一步步走到这里的”。`,
    },
  };
}

function buildGenericHierarchy(question, topic) {
  return {
    question,
    title: `${topic}的结构拆解`,
    lessonType: 'structure',
    diagramType: 'hierarchy',
    overview: {
      kind: 'overview',
      content: `【核心结论】理解${topic}时，最容易乱的是把不同层级混在一起；先分层，再看每层职责，会比堆术语有效得多。`,
    },
    diagram: {
      kind: 'diagram',
      type: 'hierarchy',
      composition: 'layered',
      title: `${topic}的分层结构`,
      caption: '用层级图先稳定住全局框架。',
      summary: {
        coreNodes: [topic, '整体功能', '核心组成'],
        optionalNodes: ['子部分 A', '子部分 B', '子部分 C'],
        hiddenDetails: ['各子部分内部的更细节术语'],
        styleHint: 'layered-teaching-board',
      },
      groups: [{ id: 'structure', label: '结构层级' }],
      highlights: [topic],
      levels: [
        [{ label: topic, accent: 'core', importance: 'high', group: 'structure' }],
        [
          { label: '整体功能', accent: 'warm', importance: 'high', group: 'structure' },
          { label: '核心组成', accent: 'cool', importance: 'high', group: 'structure' },
        ],
        [
          { label: '子部分 A', importance: 'normal', group: 'structure' },
          { label: '子部分 B', importance: 'normal', group: 'structure' },
          { label: '子部分 C', importance: 'normal', group: 'structure' },
        ],
      ],
    },
    explanation: {
      kind: 'explanation',
      content: `【关键机制】层级图最重要的是防止你把“整体在做什么”和“局部怎么实现”混成一团。先从顶层看${topic}的总功能，再往下看核心组成，最后才进入更细的子部分。`,
    },
    summary: {
      kind: 'summary',
      content: '【记忆钩子】先分层，再记细节；层级稳定了，知识就不容易散。',
    },
  };
}

function buildGenericRelation(question, topic) {
  return {
    question,
    title: `${topic}中的关系网络`,
    lessonType: 'relation',
    diagramType: 'relation',
    overview: {
      kind: 'overview',
      content: `【核心结论】这类问题的难点通常不在单个概念，而在多个因素之间如何相互影响；所以要先看关系图，再看定义。`,
    },
    diagram: {
      kind: 'diagram',
      type: 'relation',
      composition: 'hub-and-spoke',
      title: `${topic}的相互作用图`,
      caption: '关系图强调的是“谁影响谁、通过什么方向影响”。',
      summary: {
        coreNodes: ['a', 'd'],
        optionalNodes: ['b', 'c'],
        hiddenDetails: ['更长的反馈回路与例外情形'],
        styleHint: 'network-concept-map',
      },
      groups: [{ id: 'network', label: '关系网络' }],
      highlights: ['a', 'd'],
      nodes: [
        { id: 'a', label: '因素 A', accent: 'warm', importance: 'high', group: 'network' },
        { id: 'b', label: '因素 B', accent: 'cool', importance: 'normal', group: 'network' },
        { id: 'c', label: '因素 C', accent: 'earth', importance: 'normal', group: 'network' },
        { id: 'd', label: '结果', accent: 'core', importance: 'high', group: 'network' },
      ],
      links: [
        { from: 'a', to: 'b', label: '推动', weight: 'primary' },
        { from: 'b', to: 'c', label: '改变', weight: 'normal' },
        { from: 'c', to: 'd', label: '汇聚成结果', weight: 'primary' },
        { from: 'a', to: 'd', label: '间接影响', weight: 'secondary' },
      ],
    },
    explanation: {
      kind: 'explanation',
      content: `【关键机制】遇到${topic}这类关系问题，不要孤立背单点。真正有价值的是箭头：它们告诉你影响是如何传递的、哪些因素是中间桥梁、哪些因素只是表面现象。`,
    },
    summary: {
      kind: 'summary',
      content: '【记忆钩子】单个概念是点，真正决定理解深度的是点和点之间的线。',
    },
  };
}

function buildGenericComparison(question, topic) {
  const [left, right] = extractComparisonSides(question);

  return {
    question,
    title: `${left}与${right}的对比`,
    lessonType: 'comparison',
    diagramType: 'comparison',
    overview: {
      kind: 'overview',
      content: `【核心结论】比较${left}和${right}时，不要只记“它们不一样”，而要看它们在哪个维度上不一样：定义、目标、结构、适用场景还是结果。`,
    },
    diagram: {
      kind: 'diagram',
      type: 'comparison',
      composition: 'parallel',
      title: `${left} vs ${right}`,
      caption: '对比表的重点是用同一维度去同时审视两个对象。',
      columns: [left, right],
      rows: [
        { label: '核心目标', values: [`${left}更强调自己的核心任务`, `${right}更强调自己的核心任务`] },
        { label: '关注重点', values: [`先看${left}最看重什么`, `再看${right}最看重什么`] },
        { label: '常见混淆', values: [`容易把${left}和${right}混成同类`, '但它们的边界并不相同'] },
        { label: '适合理解方式', values: ['抓住它的主功能', '抓住它与前者的差异点'] },
      ],
    },
    explanation: {
      kind: 'explanation',
      content: `【关键区别】比较题最容易犯的错，是左右两边各讲一段，最后用户还是不知道差在哪。表格的好处在于把${left}和${right}放进同一个维度里比较，这样差别会同时显出来。`,
    },
    summary: {
      kind: 'summary',
      content: '【记忆钩子】比较不是“讲两个东西”，而是“用同一把尺子量两个东西”。',
    },
  };
}

function normalizeQuestion(question) {
  return String(question || '').trim();
}

function extractTopic(question) {
  const normalized = normalizeQuestion(question).replace(/[？?！!。,.，]/g, '');
  if (!normalized) {
    return '这个主题';
  }

  const compact = normalized
    .replace(/为什么|怎么|如何|有什么|哪些|区别|不同|关系|结构|组成|历史|发展|一步步/g, '')
    .trim();

  return compact.slice(0, 18) || '这个主题';
}

function extractComparisonSides(question) {
  const normalized = normalizeQuestion(question);
  const match = normalized.match(/(.+?)(?:和|与|跟)(.+?)(?:有什么区别|区别是什么|区别|不同|差别)/);

  if (match) {
    return [match[1].trim(), match[2].trim()];
  }

  return [extractTopic(question), '相关对象'];
}
