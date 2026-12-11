import { ref } from 'vue'

/**
 * 组件治理入库数据层（演示数据）
 *
 * ⚠️ 三个概念必须分开，不能混为一谈：
 *   ① SBOM 组件   ：扫描识别出的全部依赖组件（本文件的全部记录）
 *   ② 待入库组件  ：用户勾选并提交、已进入治理队列的组件（assetState = 'pending'）
 *   ③ 组件资产    ：已完成治理、正式进入可信开源代码库的组件（assetState = 'asset'）
 *
 * 勾选 ≠ 入库：勾选只是把组件放进组件治理流程。
 */

/** 依赖类型 */
export const DEP_TYPE = { DIRECT: 'direct', TRANSITIVE: 'transitive' }
/** 资产状态：未入库 / 已提交待治理 / 已在资产库 / 曾入库后被出库 / 已拒绝 / 已作废 */
export const ASSET_STATE = {
  NONE: 'none',
  PENDING: 'pending',
  ASSET: 'asset',
  REMOVED: 'removed',
  REJECTED: 'rejected',
  VOIDED: 'voided',
}
/** 入库建议：推荐入库 / 待确认 / 不推荐 */
export const RECOMMEND = { RECOMMEND: 'recommend', CONFIRM: 'confirm', SKIP: 'skip' }

export const DEP_TYPE_LABEL = { direct: '直接依赖', transitive: '间接依赖' }
export const ASSET_STATE_LABEL = {
  none: '未入库',
  pending: '待治理',
  asset: '已入库',
  removed: '已出库',
  rejected: '已拒绝',
  voided: '已作废',
}
export const RECOMMEND_LABEL = { recommend: '推荐入库', confirm: '待确认', skip: '不推荐' }

const LIBS = [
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
  ['requests', 'psf', 'pypi', 'Apache-2.0'],
  ['numpy', 'numpy', 'pypi', 'BSD-3-Clause'],
  ['pandas', 'pandas-dev', 'pypi', 'BSD-3-Clause'],
  ['django', 'django', 'pypi', 'BSD-3-Clause'],
  ['flask', 'pallets', 'pypi', 'BSD-3-Clause'],
  ['openssl', 'openssl', 'github', 'Apache-2.0'],
  ['zlib', 'madler', 'github', 'Zlib'],
  ['libpng', 'pnggroup', 'github', 'libpng-2.0'],
  ['ffmpeg', 'ffmpeg', 'github', 'LGPL-2.1'],
  ['curl', 'curl', 'github', 'MIT'],
  ['sqlite', 'sqlite', 'github', 'Public Domain'],
  ['grpc', 'grpc', 'github', 'Apache-2.0'],
  ['protobuf', 'protocolbuffers', 'github', 'BSD-3-Clause'],
  ['bouncycastle', 'bcprov-jdk18on', 'maven', 'MIT'],
  ['quartz', 'org.quartz-scheduler', 'maven', 'Apache-2.0'],
]

const LICENSES = ['Apache-2.0', 'MIT', 'BSD-3-Clause', 'LGPL-2.1', 'MPL-2.0', 'EPL-2.0', 'GPL-3.0']
const USAGE = ['runtime', 'runtime', 'runtime', 'dev', 'test']

function pick(arr, i) {
  return arr[i % arr.length]
}

/** 生成一条 SBOM 组件记录 */
function makeComponent(i) {
  const [name, group, eco, lic] = pick(LIBS, i)
  const depType = i % 5 === 0 ? DEP_TYPE.DIRECT : DEP_TYPE.TRANSITIVE
  const level = depType === DEP_TYPE.DIRECT ? 1 : 1 + (i % 4)
  const vulnCount = i % 11 === 0 ? 1 + (i % 4) : i % 7 === 0 ? 1 : 0
  const riskLevel = vulnCount >= 3 ? 'high' : vulnCount > 0 ? 'medium' : 'none'
  const license = i % 13 === 0 ? pick(['GPL-3.0', 'LGPL-2.1'], i) : lic || pick(LICENSES, i)
  // 资产状态：约 8% 已在资产库、3% 已出库、2% 已拒绝、2% 已作废、6% 治理中，其余未入库
  const mod = i % 100
  const assetState =
    mod < 8
      ? ASSET_STATE.ASSET
      : mod < 11
        ? ASSET_STATE.REMOVED
        : mod < 13
          ? ASSET_STATE.REJECTED
          : mod < 15
            ? ASSET_STATE.VOIDED
            : mod < 21
              ? ASSET_STATE.PENDING
              : ASSET_STATE.NONE

  const component = {
    id: `cmp-${String(i + 1).padStart(4, '0')}`,
    name,
    version: i % 37 === 0 ? '' : `${1 + (i % 3)}.${i % 12}.${i % 7}`,
    purl: i % 37 === 0 ? '' : `pkg:${eco}/${group}/${name}@${1 + (i % 3)}.${i % 12}.${i % 7}`,
    depType,
    level,
    usage: pick(USAGE, i),
    license,
    vulnCount,
    riskLevel,
    assetState,
    referencedBy: 1 + (i % 9),
  }
  component.recommend = recommendOf(component)
  return component
}

/**
 * 推荐规则（平台预设，后续可开放管理员配置）：
 *  - 已在资产库 → 不参与推荐（页面单列为「已入库」）
 *  - 信息不完整（缺版本 / 缺 PURL）→ 待确认
 *  - 直接依赖，或一、二级间接依赖 → 推荐入库
 *  - 有高危漏洞 / 许可证风险 → 推荐入库（风险组件更需纳入治理视野）
 *  - 其余（深层、低价值间接依赖）→ 不推荐
 */
export function recommendOf(c) {
  // 已入库、已出库、已拒绝：不参与推荐（遴选列表也不再展示）
  if (
    c.assetState === ASSET_STATE.ASSET ||
    c.assetState === ASSET_STATE.REMOVED ||
    c.assetState === ASSET_STATE.REJECTED
  ) return RECOMMEND.SKIP
  if (!c.version || !c.purl) return RECOMMEND.CONFIRM
  if (c.depType === DEP_TYPE.DIRECT || c.level <= 2) return RECOMMEND.RECOMMEND
  if (c.riskLevel === 'high' || c.license === 'GPL-3.0') return RECOMMEND.RECOMMEND
  return RECOMMEND.SKIP
}

/** 全量 SBOM 组件（演示：1200 条，真实场景可达数千条，必须分页加载） */
export const sbomComponents = ref(Array.from({ length: 1200 }, (_, i) => makeComponent(i)))

/** 提交组件入库：仅未入库组件进入「待治理」，其余状态一律不重复处理 */
export function submitComponentIds(ids) {
  const set = new Set(ids)
  let submitted = 0
  let skipped = 0
  sbomComponents.value.forEach((c) => {
    if (!set.has(c.id)) return
    if (c.assetState === ASSET_STATE.NONE) {
      c.assetState = ASSET_STATE.PENDING
      c.recommend = recommendOf(c)
      submitted += 1
    } else {
      skipped += 1
    }
  })
  return { submitted, skipped }
}

/** 统计：按推荐分类 + 资产状态汇总（推荐分类只统计未入库与已作废这类可提交候选） */
export function componentStats(list) {
  const total = list.length
  const candidate = (c) => c.assetState === ASSET_STATE.NONE || c.assetState === ASSET_STATE.VOIDED
  const recommend = list.filter((c) => candidate(c) && c.recommend === RECOMMEND.RECOMMEND).length
  const confirm = list.filter((c) => candidate(c) && c.recommend === RECOMMEND.CONFIRM).length
  const skipped = list.filter((c) => candidate(c) && c.recommend === RECOMMEND.SKIP).length
  const asset = list.filter((c) => c.assetState === ASSET_STATE.ASSET).length
  const pending = list.filter((c) => c.assetState === ASSET_STATE.PENDING).length
  const removed = list.filter((c) => c.assetState === ASSET_STATE.REMOVED).length
  const rejected = list.filter((c) => c.assetState === ASSET_STATE.REJECTED).length
  const voided = list.filter((c) => c.assetState === ASSET_STATE.VOIDED).length
  return { total, recommend, confirm, skipped, asset, pending, removed, rejected, voided }
}
