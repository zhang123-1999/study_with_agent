export function buildOutputContractPrompt() {
  return [
    '返回 JSON only，不要使用 markdown code fences。',
    'JSON schema:',
    '{"title":"string","overview":"string","explanation":"string","summary":"string","diagram":{"type":"flow|timeline|hierarchy|relation|comparison","composition?":"string","title":"string","caption":"string","summary?":{"coreNodes":"string[]","optionalNodes":"string[]","hiddenDetails":"string[]","styleHint":"string"}}}',
    'diagram payload rules:',
    'flow -> nodes[{id,label,accent?,importance?,group?}], edges[{from,to,label?,weight?}], composition=linear|branching|converging',
    'timeline -> events[{marker,title,detail}], composition=staged',
    'hierarchy -> levels[[{label,accent?,importance?,group?}]], composition=layered',
    'relation -> nodes[{id,label,accent?,importance?,group?}], links[{from,to,label,weight?}], composition=hub-and-spoke|network',
    'comparison -> columns[string,...], rows[{label,values[string,...]}]',
    'diagram.summary rules:',
    'coreNodes -> 本图必须保留的主节点 id 或 label',
    'optionalNodes -> 可根据空间裁剪的次节点 id 或 label',
    'hiddenDetails -> 不进图框、改放进 explanation/caption 的细节',
    'styleHint -> 图形组织样式提示，如 branching-causal-board / network-concept-map / layered-teaching-board',
    'diagram quality rules:',
    '1. 核心节点默认控制在 4-7 个，避免把图做成信息堆叠。',
    '2. 有并列因素或多路径时，不要输出单行长条流程。',
    '3. 图解负责展示结构，不要把整段解释塞进节点文本。',
  ].join('\n');
}
