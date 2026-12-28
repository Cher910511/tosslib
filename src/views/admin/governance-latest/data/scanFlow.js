import { enginesOf, engineDisplayName, nodeByKey } from './scanEngines.js'

// 一个可选工具对应一次调用，可以同时产出多个结果。
function tool(key, task = key, outputs = [key], extra = {}) {
  const node = nodeByKey(key)
  return {
    key, task, outputs, selectionKey: `tool:${key}`,
    label: outputs.map(id => nodeByKey(id).label).join('、'),
    desc: node.desc,
    options: enginesOf(key).map(e => ({ id: e.id, label: engineDisplayName(e.id) })),
    ...extra,
  }
}

const fieldNames = {
  "profile": "README、主语言、开发商、发布日期、官网地址、版本描述",
  "sbom": "包名称、组件版本、依赖关系、PURL",
  "vuln": "漏洞编号、漏洞等级、风险评分、修复建议",
  "license": "主许可证、许可证列表、许可证冲突",
  "malware": "缺陷类型、恶意类型、恶意类型小类、检测结果、文件位置",
  "rules": "软件类别、软件生命力、集成风险、行业、千行代码量",
  "copyright": "版权声明、版权归属及报告信息",
  "eol": "停止维护日期",
  "contributors": "国家及地区分布、组织及公司分布",
  "sensitive": "敏感类型、威胁等级、检测结果、文件位置",
  "content": "违规子类、严重等级、命中规则、文件位置、处置建议"
}

export const scanSections = [
  { key: 'profile', label: '软件画像', icon: 'doc', tools: [tool('profile', 'profile', ['profile','rules'])] },
  { key: 'composition', label: '软件成分分析', icon: 'deps', tools: [tool('sbom', 'sca', ['sbom','vuln','license'])] },
  { key: 'tech', label: '恶意软件', icon: 'shield', tools: [tool('malware', 'malware', ['malware','sensitive'])] },
  {
    key: 'compliance', label: '合法合规', icon: 'rule',
    // 版权报告可勾选并选择工具；内容安全暂未接入，灰化且不可勾选。
    tools: [
      { ...tool('content', 'copyright', ['content']), label: '内容安全', disabled: true },
      { ...tool('copyright'), label: '版权报告' },
    ],
  },
  { key: 'resilience', label: '供应链韧性', icon: 'clock', tools: [tool('eol', 'eol', ['eol','contributors'])] },
].map(section => {
  const rows = section.tools.flatMap(tool => tool.outputs.map(key => ({
    key,
    label: section.key==='compliance' && key==='content' ? '内容安全' : nodeByKey(key).label,
    fields: fieldNames[key],
  })))
  const data = rows.map(row => row.label).join('、')
  return { ...section, rows, data }
})

export const flowSections = scanSections.filter(section=>section.enabled!==false)
// 可执行工具：disabled 的工具（如暂未接入的内容安全）不进入执行与勾选范围。
export const scanTools = flowSections.flatMap(section => section.tools.filter(tool => !tool.disabled))
// 历史批次仍按原工具范围解释，避免新版分类改变已保存的扫描范围。
const legacyScopes = {
  profile:['profile'],composition:['sbom'],tech:['malware'],
  compliance:['sbom','rules'],resilience:['codesize','eol','contributors'],
}
export function toolsForSelection(keys = []) {
  const aliases={rules:'profile',codesize:'profile',sensitive:'malware',contributors:'eol'}
  const picked = new Set(keys.flatMap(key => key.startsWith('tool:') ? [key.slice(5)] : legacyScopes[key] || []).map(key=>aliases[key] || key))
  return scanTools.filter(tool => picked.has(tool.key))
}
export function selectionKeys(keys = []) { return toolsForSelection(keys).map(tool => tool.selectionKey) }
export function scopeText(keys = []) { return toolsForSelection(keys).map(tool => tool.label).join('、') }

export function scopeCategoryText(keys=[]){
  const aliases={rules:'profile',codesize:'profile',sensitive:'malware',contributors:'eol'}
  const picked=new Set(keys.flatMap(key=>key.startsWith('tool:')?[key.slice(5)]:legacyScopes[key] || []).map(key=>aliases[key] || key))
  return scanSections.filter(section=>section.tools.some(tool=>picked.has(tool.key))).map(section=>section.label).join('、')
}

export function scanTaskState(item, task) {
  if (!item) return 'idle'
  const status = item[`${task}Status`]
  const progress = item[`${task}Progress`]
  if (status === '失败' || progress < 0) return 'fail'
  if (status === '成功' || progress >= 100) return 'ok'
  if (status === '扫描中' || progress > 0) return 'run'
  // 旧记录仅保存三类工具进度，独立执行前沿用已有结果。
  if (progress == null && !['sca','copyright','malware'].includes(task)) {
    const prior = item.scanNodeProgress?.[task]
    if (prior != null) return prior >= 100 ? 'ok' : prior > 0 ? 'run' : 'idle'
    return scanTaskState(item, nodeByKey(task).progress)
  }
  return 'idle'
}

export function flowStepsOf(item) {
  return flowSections.map(step => {
    const states = step.tools.filter(t => !t.disabled).map(t => scanTaskState(item, t.task))
    const status = states.includes('run') ? 'run' : states.includes('fail') ? 'fail'
      : states.every(state => state === 'ok') ? 'ok' : states.includes('ok') ? 'partial' : 'idle'
    return { ...step, status }
  })
}

// 流程图展示全部类别；执行范围与完成判定仍只包含可用工具。
export function displayFlowStepsOf(item){
  const active=new Map(flowStepsOf(item).map(step=>[step.key,step]))
  return scanSections.map(section=>active.get(section.key) || {...section,status:'idle'})
}

const toolSummaries={
  profile:'更新软件基础信息、综合画像及千行代码量。',
  sbom:'更新软件物料清单、组件依赖、漏洞及许可证信息。',
  malware:'更新恶意代码和敏感信息的检测结果、风险类型及文件位置。',
  copyright:'更新版权声明与版权归属信息，产出版权报告。',
  content:'检测违法和不良信息，返回违规类型、文件位置及处置建议。',
  eol:'更新社区 EOL 日期及贡献者分布，辅助评估社区支持情况。',
  contributors:'更新贡献者的国家及地区、组织及公司分布，辅助判断开源社区支持情况。',
}
export function scanToolSummary(tool){return toolSummaries[tool.key] || tool.desc}
