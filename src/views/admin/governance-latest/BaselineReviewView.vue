<template>
  <div class="bl-review">
    <header class="bl-review-hd">
      <div class="bl-review-hd-main">
        <h2 class="bl-review-title">基线指标核查</h2>
        <p class="bl-review-sub">
          {{ item?.name || '未找到软件' }}
          <span v-if="item?.version" class="bl-review-ver">v{{ item.version }}</span>
          <span v-if="isFallback && item" class="bl-review-demo">示例</span>
        </p>
      </div>
      <div class="bl-review-stats">
        <span class="bl-review-ok">已合格 {{ stats.pass }} / {{ stats.total }}</span>
        <span v-if="stats.fail" class="bl-review-chip bl-review-chip--bad">不合格 {{ stats.fail }}</span>
        <span v-if="stats.pending" class="bl-review-chip bl-review-chip--pending">未判定 {{ stats.pending }}</span>
      </div>
    </header>

    <div class="bl-review-body">
      <!-- ===== 左：指标核查 ===== -->
      <section class="bl-review-left">
        <div class="bl-review-list">
          <article v-for="row in rows" :key="row.id" class="bl-review-row">
            <div class="bl-review-row-main">
              <div class="bl-review-row-hd">
                <span class="bl-review-name">{{ row.name }}</span>
                <span class="bl-review-mode" :class="row.auto ? 'is-auto' : 'is-manual'">
                  {{ row.auto ? '自动' : '人工' }}
                </span>
                <span v-if="row.auto && row.engineName" class="bl-review-engine">{{ row.engineName }}</span>
                <span v-if="row.edited" class="bl-review-edited">已人工改判</span>
              </div>
              <p class="bl-review-desc">{{ row.desc }}</p>
              <p v-if="row.hint" class="bl-review-hint">{{ row.hint }}</p>
            </div>
            <div class="bl-review-row-side">
              <PassToggle
                :model-value="row.result"
                @update:model-value="(v) => onResultChange(row.id, v)"
              />
            </div>
          </article>
        </div>

        <footer class="bl-review-ft">
          <span class="bl-review-tip">14 项基线全部合格后方可提交入库</span>
          <div class="bl-review-actions">
            <button type="button" class="bl-review-btn" @click="goBack">返回列表</button>
            <button type="button" class="bl-review-btn bl-review-btn--primary" @click="saveResult">
              保存结果
            </button>
          </div>
        </footer>
      </section>

      <!-- ===== 右：完整软件详情页（iframe 嵌入，embed=1 隐藏导航壳） ===== -->
      <aside class="bl-review-right">
        <iframe class="bl-review-frame" :src="detailFrameUrl" title="软件详情" />
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PassToggle from './components/PassToggle.vue'
import { BASELINE_SPEC } from './data/baselineSpec.js'
import {
  BASELINE_IDS,
  INDICATOR_CAPABILITY,
  SCAN_NODES,
  engineOfConfig,
  nodeForCapabilityType,
} from './data/scanEngines.js'
import { softwareList, setBaselineResult, isBaselinePassed } from './data/governanceStore.js'

const route = useRoute()
const router = useRouter()

/**
 * 当前软件：先按 id 定位，再按名称，都没有时取列表首条作示例，
 * 保证直接打开页面（没有真实 id）时也有内容可看。
 */
const isFallback = computed(() => {
  const list = softwareList.value || []
  const id = String(route.query.id || '')
  const name = String(route.query.name || '')
  if (!id && !name) return true
  if (id && list.some((s) => String(s.id) === id)) return false
  if (name && list.some((s) => s.name === name)) return false
  return true
})

const item = computed(() => {
  const list = softwareList.value || []
  if (!list.length) return null
  const id = String(route.query.id || '')
  const name = String(route.query.name || '')
  const byId = id ? list.find((s) => String(s.id) === id) : null
  if (byId) return byId
  const byName = name ? list.find((s) => s.name === name) : null
  if (byName) return byName
  return list.find((s) => s.warehouseStatus !== '已作废') || list[0]
})

/** 本地判定缓存：指标 id → 结论（未改动的取历史记录或自动结论） */
const records = reactive({})

function codeKlocOf(it) {
  const raw = String(it?.codeSize ?? '').replace(/[^\d.]/g, '')
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : null
}

function vulnRateOf(it) {
  const kloc = codeKlocOf(it)
  return kloc === null ? null : (it.vulnCount || 0) / kloc
}

/** 自动项结论：pass / fail / pending（与弹窗口径一致） */
function autoResultOf(id, it) {
  if (!it) return 'pending'
  const done = (v) => Math.min(v || 0, 100) >= 100
  switch (id) {
    case 'bs-02': {
      const rate = vulnRateOf(it)
      if (rate !== null) return rate <= 0.7 ? 'pass' : 'fail'
      return (it.vulnCount || 0) > 0 ? 'fail' : 'pass'
    }
    case 'bs-04':
    case 'bs-06':
    case 'bs-07':
      return done(it.malwareProgress) ? 'pass' : 'pending'
    case 'bs-05':
    case 'bs-12':
      return it.repoUrl ? 'pass' : 'fail'
    case 'bs-08':
      return /^https:/i.test(it.repoUrl || '') ? 'pass' : 'fail'
    case 'bs-09':
      return it.license && it.license !== '—' ? 'pass' : 'fail'
    case 'bs-10':
      return done(it.copyrightProgress) ? 'pass' : 'pending'
    case 'bs-11':
      return /(alpha|beta|rc)/i.test(it.version || '') ? 'fail' : 'pass'
    default:
      return 'pending'
  }
}

/** 许可证与知识产权、正式发布版本、源码获取与来源追溯：不展示扫描结果提示 */
const HIDE_SCAN_HINT_IDS = ['bs-09', 'bs-11', 'bs-12']

/** 扫描结果提示：只展示结论表达不出来的具体数据 */
function scanHintOf(id, it) {
  if (!it) return ''
  if (HIDE_SCAN_HINT_IDS.includes(id)) return ''
  switch (id) {
    case 'bs-01':
      return `扫描结果：高危及以上漏洞 ${it.vulnCount || 0} 个`
    case 'bs-02': {
      const kloc = codeKlocOf(it)
      const rate = vulnRateOf(it)
      const size = kloc !== null ? `${kloc} KL` : '暂无数据'
      return `扫描结果：漏洞 ${it.vulnCount || 0} 个，代码量 ${size}${rate !== null ? `，漏洞率 ${rate.toFixed(2)} 个/KLOC` : ''}`
    }
    case 'bs-09':
      return `扫描结果：许可证 ${it.license && it.license !== '—' ? it.license : '未识别'}`
    case 'bs-11':
      return `扫描结果：当前版本 ${it.version || '—'}`
    case 'bs-12':
      return it.repoUrl ? `扫描结果：源码仓库 ${it.repoUrl}` : ''
    default:
      return ''
  }
}

function resultOf(id) {
  if (records[id]) return records[id].result
  const it = item.value
  if (!it) return 'pending'
  const c = (it.baselineChecks || {})[id] || {}
  if (c.result && c.result !== 'pending') return c.result
  const cap = INDICATOR_CAPABILITY[id] || {}
  return cap.auto ? autoResultOf(id, it) : 'pending'
}

const rows = computed(() =>
  BASELINE_SPEC.map((spec) => {
    const cap = INDICATOR_CAPABILITY[spec.id] || {}
    const it = item.value
    const nodeKey = nodeForCapabilityType(cap.type)
    const engine = nodeKey && it ? engineOfConfig(it.scanConfig, nodeKey) : null
    const autoResult = cap.auto ? autoResultOf(spec.id, it) : ''
    const result = resultOf(spec.id)
    return {
      id: spec.id,
      name: spec.name,
      desc: spec.desc,
      auto: !!cap.auto,
      engineName: cap.auto ? engine?.name || '' : '',
      hint: it ? scanHintOf(spec.id, it) : '',
      result,
      edited: !!autoResult && result !== 'pending' && result !== autoResult,
    }
  }),
)

const stats = computed(() => {
  const total = rows.value.length
  const pass = rows.value.filter((r) => r.result === 'pass').length
  const fail = rows.value.filter((r) => r.result === 'fail').length
  return { total, pass, fail, pending: total - pass - fail }
})

/** 五环节（与治理页流程条口径一致） */
const FLOW_STEPS = [
  { key: 'profile', label: '基础画像', data: 'README、开发商、版本描述', nodes: ['profile'] },
  { key: 'composition', label: '软件成分分析', data: 'SBOM、SCA、依赖关系', nodes: ['sbom'] },
  { key: 'tech', label: '代码技术安全', data: '漏洞、恶意代码、敏感信息', nodes: ['vuln', 'malware', 'sensitive'] },
  { key: 'compliance', label: '合法合规', data: '版权、许可证、规则、内容安全', nodes: ['copyright', 'license', 'rules', 'content'] },
  { key: 'resilience', label: '供应韧性', data: '代码量、EOL、贡献者', nodes: ['codesize', 'eol', 'contributors'] },
]

function nodeProgress(key) {
  const node = SCAN_NODES.find((n) => n.key === key)
  if (!node || !item.value) return 0
  return Math.min(item.value[`${node.progress}Progress`] || 0, 100)
}

const flowSteps = computed(() =>
  FLOW_STEPS.map((step) => {
    const states = step.nodes.map((k) => {
      const p = nodeProgress(k)
      return p >= 100 ? 'ok' : p > 0 ? 'run' : 'idle'
    })
    let status = 'idle'
    if (states.every((s) => s === 'ok')) status = 'ok'
    else if (states.some((s) => s === 'run' || s === 'ok')) status = 'run'
    return { ...step, status }
  }),
)

const scanTasks = computed(() => [
  { key: 'sca', label: 'SCA 成分与漏洞', progress: Math.min(item.value?.scaProgress || 0, 100) },
  { key: 'copyright', label: '版权与许可证', progress: Math.min(item.value?.copyrightProgress || 0, 100) },
  { key: 'malware', label: '恶意代码', progress: Math.min(item.value?.malwareProgress || 0, 100) },
])

const isPreRelease = computed(() => /(alpha|beta|rc)/i.test(item.value?.version || ''))
const isHttps = computed(() => /^https:/i.test(item.value?.repoUrl || ''))
const vulnRateText = computed(() => {
  const rate = vulnRateOf(item.value)
  return rate === null ? '代码量缺失，无法计算' : `${rate.toFixed(2)} 个/KLOC`
})
const scanUrl = computed(
  () => `/software/scan-details?keyword=${encodeURIComponent(item.value?.name || '')}`,
)

/** 右侧嵌入完整软件详情页：按软件名小写匹配组件 id，embed=1 让页面隐藏导航壳 */
const detailFrameUrl = computed(() => {
  const raw = String(item.value?.name || '').trim().toLowerCase().replace(/\s+/g, '-')
  const id = encodeURIComponent(raw || 'vertx-web-sstore-cookie')
  return `/software/detail?id=${id}&embed=1`
})

function onResultChange(id, value) {
  records[id] = { result: value }
}

function goBack() {
  router.push('/software/admin-flow-steps-latest?step=3')
}

function saveResult() {
  const it = item.value
  if (!it) return
  BASELINE_IDS.forEach((id) => {
    setBaselineResult(it, id, { result: records[id]?.result || resultOf(id), by: '治理负责人' })
  })
  it.assessStatus = isBaselinePassed(it) ? '评估完成' : '待整改'
  goBack()
}
</script>

<style scoped>
.bl-review { display: flex; flex-direction: column; gap: 14px; }
.bl-review-hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.bl-review-title { margin: 0; font-size: 17px; font-weight: 600; color: #111827; }
.bl-review-sub { margin: 2px 0 0; font-size: 12.5px; color: #6b7280; }
.bl-review-ver { margin-left: 6px; color: #2563eb; }
.bl-review-demo {
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 4px;
  background: #fffbeb;
  color: #b45309;
  font-size: 11px;
}
.bl-review-stats { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.bl-review-ok { color: #059669; font-weight: 600; }
.bl-review-chip { padding: 2px 8px; border-radius: 10px; background: #f3f4f6; color: #6b7280; }
.bl-review-chip--bad { background: #fef2f2; color: #dc2626; }
.bl-review-chip--pending { background: #fffbeb; color: #b45309; }

.bl-review-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
  gap: 14px;
  align-items: start;
}

/* ===== 左：指标核查 ===== */
.bl-review-left {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #fff;
  border: 1px solid #eef0f3;
  border-radius: 12px;
  overflow: hidden;
}
.bl-review-list { max-height: calc(100vh - 320px); overflow-y: auto; padding: 2px 14px; }
.bl-review-row { display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; border-bottom: 1px solid #f5f6f8; }
.bl-review-row:last-child { border-bottom: none; }
.bl-review-row-main { flex: 1; min-width: 0; }
.bl-review-row-hd { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.bl-review-name { font-size: 13px; font-weight: 500; color: #111827; }
.bl-review-mode { padding: 1px 6px; border-radius: 4px; font-size: 11px; }
.bl-review-mode.is-auto { background: #eff6ff; color: #2563eb; }
.bl-review-mode.is-manual { background: #f3f4f6; color: #6b7280; }
.bl-review-engine { font-size: 11px; color: #9ca3af; }
.bl-review-edited { padding: 1px 6px; border-radius: 4px; background: #fffbeb; color: #b45309; font-size: 11px; }
.bl-review-desc { margin: 4px 0 0; font-size: 12px; line-height: 1.6; color: #6b7280; }
.bl-review-hint { margin: 3px 0 0; font-size: 11.5px; color: #2563eb; }
.bl-review-row-side { flex-shrink: 0; padding-top: 2px; }
.bl-review-ft {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-top: 1px solid #f0f2f4;
  background: #fcfcfd;
}
.bl-review-tip { font-size: 11.5px; color: #9ca3af; }
.bl-review-actions { display: flex; gap: 8px; }
.bl-review-btn {
  padding: 6px 14px;
  border: 1px solid #dfe3e8;
  border-radius: 6px;
  background: #fff;
  font-family: inherit;
  font-size: 12.5px;
  color: #374151;
  cursor: pointer;
}
.bl-review-btn:hover { background: #f9fafb; }
.bl-review-btn--primary { border-color: #da203e; background: #da203e; color: #fff; }
.bl-review-btn--primary:hover { background: #c81c37; }

/* ===== 右：扫描详情 ===== */
.bl-review-right { min-width: 0; }
.bl-review-frame {
  width: 100%;
  height: calc(100vh - 210px);
  min-height: 560px;
  border: 1px solid #eef0f3;
  border-radius: 12px;
  background: #fff;
}
.bl-review-hero {
  padding: 14px 16px;
  border: 1px solid #eef0f3;
  border-radius: 12px;
  background: linear-gradient(135deg, #fff 0%, #fafbfc 100%);
}
.bl-review-hero-hd { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.bl-review-hero-title { margin: 0; font-size: 16px; font-weight: 600; color: #111827; }
.bl-review-hero-title em { margin-left: 6px; font-style: normal; font-size: 12.5px; color: #2563eb; }
.bl-review-hero-badge { padding: 2px 8px; border-radius: 10px; background: #eef2ff; color: #4f46e5; font-size: 11px; }
.bl-review-meta { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 10px; font-size: 12px; color: #6b7280; }
.bl-review-meta b { color: #111827; }
.bl-review-meta b.is-bad { color: #dc2626; }
.bl-review-card { padding: 12px 16px; border: 1px solid #eef0f3; border-radius: 12px; background: #fff; }
.bl-review-card-title { margin: 0 0 10px; font-size: 12.5px; font-weight: 600; color: #374151; }
.bl-review-flow { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; }
.bl-review-flow li { display: flex; align-items: center; gap: 8px; font-size: 12px; color: #6b7280; }
.bl-review-flow-dot { width: 8px; height: 8px; border-radius: 50%; background: #d1d5db; flex-shrink: 0; }
.bl-review-flow li.is-ok .bl-review-flow-dot { background: #10b981; }
.bl-review-flow li.is-run .bl-review-flow-dot { background: #da203e; }
.bl-review-flow-name { width: 96px; flex-shrink: 0; color: #374151; }
.bl-review-flow-data { color: #9ca3af; font-size: 11.5px; }
.bl-review-kv { margin: 0; display: flex; flex-direction: column; gap: 8px; }
.bl-review-kv-row { display: flex; gap: 12px; font-size: 12px; }
.bl-review-kv-row dt { width: 96px; flex-shrink: 0; color: #9ca3af; }
.bl-review-kv-row dd { margin: 0; color: #374151; min-width: 0; word-break: break-all; }
.bl-review-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
.bl-review-link { color: #2563eb; text-decoration: none; }
.bl-review-link:hover { text-decoration: underline; }
.bl-review-task { display: flex; align-items: center; gap: 10px; margin-top: 8px; font-size: 12px; color: #6b7280; }
.bl-review-task-name { width: 110px; flex-shrink: 0; }
.bl-review-task-bar { flex: 1; height: 5px; border-radius: 3px; background: #f1f3f5; overflow: hidden; }
.bl-review-task-bar i { display: block; height: 100%; background: #2563eb; }
.bl-review-task-pct { width: 34px; text-align: right; color: #9ca3af; }

@media (max-width: 1100px) {
  .bl-review-body { grid-template-columns: minmax(0, 1fr); }
  .bl-review-list { max-height: none; }
}
</style>
