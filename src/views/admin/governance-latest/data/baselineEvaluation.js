import { INDICATOR_CAPABILITY,nodeForCapabilityType } from './scanEngines.js'
import { scanTools } from './scanFlow.js'
export const TOOL_UNSUPPORTED_IDS=['bs-06']
export const LOCKED_PASS_IDS=['bs-07','bs-08','bs-12','bs-13','bs-14']
function codeKlocOf(item) {
  const raw = String(item?.codeSize ?? '').replace(/[^\d.]/g, '')
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** 漏洞率：漏洞数 / 代码量(KL)，无代码量时返回 null */
function vulnRateOf(item) {
  const kloc = codeKlocOf(item)
  if (kloc === null) return null
  return (item.vulnCount || 0) / kloc
}

export function autoBaselineResult(id, item, {requireScan=false,scanReady=true}={}) {
  if (!item) return 'pending'
  if(requireScan && !scanReady)return 'pending'
  if(requireScan){
    const capability=INDICATOR_CAPABILITY[id]
    const nodeKey=nodeForCapabilityType(capability?.type)
    const tool=scanTools.find(tool=>tool.outputs.includes(nodeKey))
    if(capability?.auto && tool && (item[tool.task+'Status']!=='成功' || item[tool.task+'Progress']<100))return 'pending'
  }
  // 工具不支持项不给结论，等人工判定；默认合格项才直接给合格
  if (TOOL_UNSUPPORTED_IDS.includes(id)) return 'pending'
  if (LOCKED_PASS_IDS.includes(id)) return 'pass'
  const done = (v) => Math.min(v || 0, 100) >= 100
  switch (id) {
    case 'bs-01':
      // 高危及以上漏洞：存在即不合格，没有则合格
      return (item.vulnCount || 0) > 0 ? 'fail' : 'pass'
    case 'bs-02': {
      // 代码漏洞率 = 漏洞数 / 代码量(KL)，阈值 0.7 个/KLOC；无代码量时退回按漏洞数判断
      const rate = vulnRateOf(item)
      if (rate !== null) return rate <= 0.7 ? 'pass' : 'fail'
      return (item.vulnCount || 0) > 0 ? 'fail' : 'pass'
    }
    case 'bs-04':
      return done(item.malwareProgress) ? (Number(item.malwareCount || 0)>0?'fail':'pass') : 'pending'
    case 'bs-06':
    case 'bs-07':
      return done(item.malwareProgress) ? 'pass' : 'pending'
    case 'bs-05':
      return item.repoUrl ? 'pass' : 'fail'
    case 'bs-08':
      return /^https:/i.test(item.repoUrl || '') ? 'pass' : 'fail'
    case 'bs-09':
      return item.license && item.license !== '—' ? 'pass' : 'fail'
    case 'bs-10':
      return done(item.copyrightProgress) ? 'pass' : 'pending'
    case 'bs-11':
      return /(alpha|beta|rc)/i.test(item.version || '') ? 'fail' : 'pass'
    case 'bs-12':
      return item.repoUrl ? 'pass' : 'fail'
    default:
      return 'pending'
  }
}
