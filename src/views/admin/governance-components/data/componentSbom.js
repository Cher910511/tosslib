import { ref } from 'vue'
import { componentTasks, TASK_STATUS } from './componentTasks.js'

/**
 * 组件遴选数据层：以「单个软件版本」为范围的 SBOM 组件视图
 *
 * 设计要点（对应需求）：
 *  ① SBOM 组件按软件版本生成，遴选只针对当前软件，不混入其他软件的组件；
 *  ② 组件资产是全局的：同一个 PURL + 版本在任何软件里都指向同一个资产/任务；
 *  ③ 组件治理任务全局唯一，已在库/治理中的组件不能再提交；
 *  ④ 记录组件与软件的引用关系，供后续漏洞影响分析。
 */

/** 约定：同一 PURL 即同一组件资产；生态从 PURL 前缀解析 */
export function ecosystemOf(purl) {
  const m = /^pkg:([^/]+)\//.exec(purl || '')
  return m ? m[1] : 'unknown'
}

/** 全局组件资产库（演示：按 PURL 哈希断定是否已入库，保证多次进入结果一致） */
export const componentAssets = ref([])

function hash(str) {
  let h = 0
  for (let i = 0; i < str.length; i += 1) h = (h * 31 + str.charCodeAt(i)) | 0
  return Math.abs(h)
}

const POOL = [
  ['spring-core', 'org.springframework', 'maven', 'Apache-2.0'],
  ['jackson-databind', 'com.fasterxml.jackson.core', 'maven', 'Apache-2.0'],
  ['log4j-core', 'org.apache.logging.log4j', 'maven', 'Apache-2.0'],
  ['guava', 'com.google.guava', 'maven', 'Apache-2.0'],
  ['commons-io', 'org.apache.commons', 'maven', 'Apache-2.0'],
  ['netty-all', 'io.netty', 'maven', 'Apache-2.0'],
  ['okhttp', 'com.squareup.okhttp3', 'maven', 'Apache-2.0'],
  ['lombok', 'org.projectlombok', 'maven', 'MIT'],
  ['junit-jupiter', 'org.junit.jupiter', 'maven', 'EPL-2.0'],
  ['mockito-core', 'org.mockito', 'maven', 'MIT'],
  ['react', 'facebook', 'npm', 'MIT'],
  ['lodash', 'lodash', 'npm', 'MIT'],
  ['axios', 'axios', 'npm', 'MIT'],
  ['express', 'expressjs', 'npm', 'MIT'],
  ['vue', 'vuejs', 'npm', 'MIT'],
  ['six', 'benjaminp', 'pypi', 'MIT'],
  ['requests', 'psf', 'pypi', 'Apache-2.0'],
  ['numpy', 'numpy', 'pypi', 'BSD-3-Clause'],
  ['pandas', 'pandas-dev', 'pypi', 'BSD-3-Clause'],
  ['django', 'django', 'pypi', 'BSD-3-Clause'],
  ['flask', 'pallets', 'pypi', 'BSD-3-Clause'],
  ['openssl', 'openssl', 'github', 'Apache-2.0'],
  ['zlib', 'madler', 'github', 'Zlib'],
  ['libpng', 'pnggroup', 'github', 'libpng-2.0'],
  ['curl', 'curl', 'github', 'MIT'],
  ['sqlite', 'sqlite', 'github', 'Public Domain'],
  ['grpc', 'grpc', 'github', 'Apache-2.0'],
  ['protobuf', 'protocolbuffers', 'github', 'BSD-3-Clause'],
]

/** 组件与软件的引用关系：purl → [{ softwareId, softwareName, softwareVersion }] */
export const componentReferences = ref({})

/**
 * 生成某软件版本的 SBOM 组件清单（确定性：同一软件同一版本每次结果一致）
 * 真实实现替换为扫描结果接口即可。
 */
export function sbomOf(software) {
  const sid = String(software?.id || 'demo')
  const sver = String(software?.version || 'latest')
  const seed = hash(`${sid}@${sver}`)
  const count = 260 + (seed % 180)
  const list = []

  for (let i = 0; i < count; i += 1) {
    const [name, group, eco, lic] = POOL[(seed + i * 3) % POOL.length]
    const depType = i % 4 === 0 ? 'direct' : 'transitive'
    const level = depType === 'direct' ? 1 : 2 + (i % 3)
    const version = `${1 + ((seed + i) % 4)}.${(seed + i) % 12}.${i % 9}`
    const purl = `pkg:${eco}/${group}/${name}@${version}`
    const h = hash(purl)
    const vulnCount = h % 9 === 0 ? 1 + (h % 4) : h % 17 === 0 ? 1 : 0
    const riskLevel = vulnCount >= 3 ? 'high' : vulnCount > 0 ? 'medium' : 'none'
    const license = h % 13 === 0 ? 'GPL-3.0' : lic || 'Apache-2.0'

    list.push({
      id: `${sid}-${i}`,
      name,
      version,
      purl,
      eco,
      group,
      depType,
      level,
      license,
      vulnCount,
      riskLevel,
      // 依赖路径（供组件详情抽屉展示）
      depPath: depType === 'direct' ? `${software?.name || '当前软件'} → ${name}` : `${software?.name || '当前软件'} → 间接依赖层级 ${level}`,
    })
  }

  // 演示数据：部分组件既是当前软件的直接依赖、又被其他组件间接引入（同名同版本各出现一次）
  const BOTH_NAMES = ['commons-io', 'guava', 'log4j-core', 'jackson-databind', 'openssl', 'netty-all']
  BOTH_NAMES.forEach((nm, idx) => {
    const entry = POOL.find((p) => p[0] === nm)
    if (!entry) return
    const [, group, eco, lic] = entry
    const version = `2.${idx}.0`
    const purl = `pkg:${eco}/${group}/${nm}@${version}`
    const indirectLevel = 2 + (idx % 3)
    list.push({
      id: `${sid}-both-${idx}-direct`,
      name: nm,
      version,
      purl,
      eco,
      group,
      depType: 'direct',
      level: 1,
      license: lic,
      vulnCount: 0,
      riskLevel: 'none',
      depPath: `${software?.name || '当前软件'} → ${nm}`,
    })
    list.push({
      id: `${sid}-both-${idx}-indirect`,
      name: nm,
      version,
      purl,
      eco,
      group,
      depType: 'transitive',
      level: indirectLevel,
      license: lic,
      vulnCount: 0,
      riskLevel: 'none',
      depPath: `${software?.name || '当前软件'} → 间接依赖层级 ${indirectLevel}`,
    })
  })

  return list
}

/**
 * 全局状态：已入库 / 治理中 / 治理失败 / 未治理
 * 以 PURL（含版本）为唯一标识，跨软件共享。
 */
export function globalStateOf(purl) {
  const task = componentTasks.value.find((t) => t.purl === purl)
  if (task) {
    if (task.status === TASK_STATUS.STORED) return 'asset'
    // 治理失败并入审核环节，不单独作为状态暴露
    return 'running'
  }
  // 无任务时：按资产库判断（演示用哈希分布）
  // 已入库 12% / 已出库 3% / 已拒绝 2% / 已作废 3% / 治理中 10%，其余未治理
  const h = hash(purl) % 100
  if (h < 12) return 'asset'
  if (h < 15) return 'removed'
  if (h < 17) return 'rejected'
  if (h < 20) return 'voided'
  if (h < 30) return 'running'
  return 'none'
}

export const GLOBAL_STATE_LABEL = {
  asset: '已入库',
  running: '治理中',
  none: '未治理',
  removed: '已出库',
  rejected: '已拒绝',
  voided: '已作废',
}

/** 给 SBOM 组件补上全局状态与引用信息 */
export function withGlobalState(list) {
  return list.map((c) => ({
    ...c,
    globalState: globalStateOf(c.purl),
    references: componentReferences.value[c.purl] || [],
  }))
}

/** 登记组件与软件的引用关系（提交治理时调用） */
export function recordReferences(components, software) {
  const next = { ...componentReferences.value }
  components.forEach((c) => {
    const arr = next[c.purl] ? [...next[c.purl]] : []
    const exists = arr.some((r) => r.softwareId === software.id && r.softwareVersion === software.version)
    if (!exists) {
      arr.push({
        softwareId: software.id,
        softwareName: software.name,
        softwareVersion: software.version,
      })
    }
    next[c.purl] = arr
  })
  componentReferences.value = next
}

/** 按 PURL 去重（同一软件内可能因依赖路径不同重复出现） */
/**
 * 按 PURL 去重：同一组件在依赖树中可能既是直接依赖、又被别的组件间接引入。
 * 展示保留层级最小的一条（直接依赖优先），同时记录全部依赖形态，
 * 供列表标注「兼间接」与详情页展示完整依赖路径。
 */
export function dedupeByPurl(list) {
  const map = new Map()
  list.forEach((c) => {
    const old = map.get(c.purl)
    if (!old) {
      map.set(c.purl, { ...c, depTypes: [c.depType], indirectCount: c.depType === 'transitive' ? 1 : 0 })
      return
    }
    if (!old.depTypes.includes(c.depType)) old.depTypes.push(c.depType)
    if (c.depType === 'transitive') old.indirectCount = (old.indirectCount || 0) + 1
    if (c.level < old.level) map.set(c.purl, { ...c, depTypes: old.depTypes, indirectCount: old.indirectCount })
  })
  return [...map.values()].map((c) => ({
    ...c,
    bothDep: c.depTypes.includes('direct') && c.depTypes.includes('transitive'),
  }))
}
