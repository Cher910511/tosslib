<template>
  <div class="gsd" :class="{ 'has-check': checkOpen }">
    <div ref="mainRef" class="gsd-main">
      <!-- ===== Hero ===== -->
      <section class="gsd-hero">
        <div class="gsd-hero-top">
          <div class="gsd-hero-title-wrap">
            <h1 class="gsd-title">{{ item?.name || '未找到软件' }}</h1>
            <div class="gsd-sub">
              <span v-if="item?.version" class="gsd-ver">v{{ item.version }}</span>
              <span v-if="item?.lang" class="gsd-dot">· {{ item.lang }}</span>
              <span v-if="item?.warehouseStatus" class="gsd-dot">· {{ item.warehouseStatus }}</span>
            </div>
          </div>
          <button
            type="button"
            class="gsd-check-btn"
            :class="{ 'is-on': checkOpen }"
            @click="toggleCheck"
          >
            {{ checkOpen ? '收起基线核查' : '展开基线核查' }}
          </button>
        </div>

        <div class="gsd-meta">
          <div class="gsd-meta-cell">
            <span>漏洞</span>
            <b :class="{ 'is-bad': (item?.vulnCount || 0) > 0 }">{{ item?.vulnCount ?? 0 }}</b>
          </div>
          <div class="gsd-meta-cell">
            <span>许可证</span>
            <b>{{ item?.license || '—' }}</b>
          </div>
          <div class="gsd-meta-cell">
            <span>代码量</span>
            <b>{{ item?.codeSize || '—' }} KL</b>
          </div>
          <div class="gsd-meta-cell">
            <span>漏洞率</span>
            <b>{{ vulnRateText }}</b>
          </div>
          <div class="gsd-meta-cell">
            <span>评估状态</span>
            <b>{{ item?.assessStatus || '—' }}</b>
          </div>
        </div>
      </section>

      <!-- ===== README + 基本信息 ===== -->
      <section class="gsd-intro" data-block="readme">
        <div class="gsd-intro-left">
          <h2 class="gsd-intro-title">{{ item?.name }} — {{ item?.lang || '未知' }} 开源项目</h2>
          <div class="gsd-badges">
            <span class="gsd-badge">{{ item?.license || '--' }}</span>
            <span class="gsd-badge">{{ item?.lang || '--' }}</span>
            <span class="gsd-badge">{{ item?.codeSize || '--' }} KL</span>
          </div>
          <p class="gsd-intro-p">{{ readmeText }}</p>
          <p class="gsd-intro-p">
            本项目已在可信开源代码库中标记治理，代码量约 {{ item?.codeSize || '--' }} KL。
          </p>
        </div>
        <aside class="gsd-intro-right">
          <h3 class="gsd-intro-right-title">基本信息</h3>
          <dl class="gsd-kv">
            <div><dt>版本</dt><dd>{{ item?.version || '—' }}</dd></div>
            <div><dt>许可证</dt><dd>{{ item?.license || '—' }}</dd></div>
            <div><dt>语言</dt><dd>{{ item?.lang || '—' }}</dd></div>
            <div><dt>代码量</dt><dd>{{ item?.codeSize || '—' }} KL</dd></div>
            <div><dt>开发商</dt><dd>{{ item?.developer || '—' }}</dd></div>
            <div><dt>仓库地址</dt><dd class="gsd-mono">{{ item?.repoUrl || '—' }}</dd></div>
            <div><dt>提交人</dt><dd>{{ item?.submitter || '—' }}</dd></div>
            <div><dt>创建时间</dt><dd>{{ item?.createdAt || '—' }}</dd></div>
          </dl>
        </aside>
      </section>

      <!-- ===== Tabs ===== -->
      <div class="gsd-tabs">
        <button
          v-for="t in TABS"
          :key="t.key"
          type="button"
          class="gsd-tab"
          :class="{ 'is-active': activeTab === t.key }"
          @click="switchTab(t.key)"
        >{{ t.label }}</button>
      </div>

      <!-- ===== 概览 ===== -->
      <section v-show="activeTab === 'overview'" class="gsd-panel" data-block="overview">
        <h3 class="gsd-panel-title">扫描流程</h3>
        <ol class="gsd-flow">
          <li v-for="s in flowSteps" :key="s.key" :class="'is-' + s.status">
            <span class="gsd-flow-dot" />
            <span class="gsd-flow-name">{{ s.label }}</span>
            <span class="gsd-flow-data">{{ s.data }}</span>
          </li>
        </ol>

        <h3 class="gsd-panel-title">扫描任务</h3>
        <div v-for="t in scanTasks" :key="t.key" class="gsd-task">
          <span class="gsd-task-name">{{ t.label }}</span>
          <span class="gsd-task-bar"><i :style="{ width: t.progress + '%' }" /></span>
          <span class="gsd-task-pct">{{ t.progress }}%</span>
        </div>
      </section>

      <!-- ===== 漏洞 ===== -->
      <section v-show="activeTab === 'vuln'" class="gsd-panel" data-block="vuln">
        <h3 class="gsd-panel-title">漏洞情况</h3>
        <dl class="gsd-kv">
          <div><dt>漏洞总数</dt><dd>{{ item?.vulnCount ?? 0 }} 个</dd></div>
          <div><dt>漏洞率</dt><dd>{{ vulnRateText }}</dd></div>
          <div><dt>SCA 扫描进度</dt><dd>{{ scaProgress }}%</dd></div>
          <div>
            <dt>漏洞明细</dt>
            <dd><a class="gsd-link" :href="scanUrl" target="_blank" rel="noopener">打开扫描明细 ↗</a></dd>
          </div>
        </dl>
      </section>

      <!-- ===== 许可证 ===== -->
      <section v-show="activeTab === 'license'" class="gsd-panel" data-block="license">
        <h3 class="gsd-panel-title">许可证与合规</h3>
        <dl class="gsd-kv">
          <div><dt>许可证</dt><dd>{{ item?.license || '未识别' }}</dd></div>
          <div><dt>版权扫描进度</dt><dd>{{ copyrightProgress }}%</dd></div>
          <div>
            <dt>内容合规</dt>
            <dd>{{ copyrightProgress >= 100 ? '未发现违法与不良信息' : '检测未完成' }}</dd>
          </div>
        </dl>
      </section>

      <!-- ===== 来源与完整性 ===== -->
      <section v-show="activeTab === 'source'" class="gsd-panel" data-block="source">
        <h3 class="gsd-panel-title">来源与完整性</h3>
        <dl class="gsd-kv">
          <div><dt>源码仓库</dt><dd class="gsd-mono">{{ item?.repoUrl || '—' }}</dd></div>
          <div><dt>下载协议</dt><dd>{{ isHttps ? 'HTTPS' : '未使用 HTTPS' }}</dd></div>
          <div><dt>正式发布版本</dt><dd>{{ isPreRelease ? '否（alpha / beta / RC）' : '是' }}</dd></div>
          <div><dt>提交人</dt><dd>{{ item?.submitter || '—' }}</dd></div>
          <div><dt>创建时间</dt><dd>{{ item?.createdAt || '—' }}</dd></div>
        </dl>
      </section>

      </div>

    <BaselineCheckSidebar
      v-if="checkOpen"
      :item="item"
      :highlight-id="highlightId"
      @toggle="toggleCheck"
      @select="onSelectIndicator"
    />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaselineCheckSidebar from './components/BaselineCheckSidebar.vue'
import { softwareList, isBaselinePassed } from './data/governanceStore.js'
import { SCAN_NODES } from './data/scanEngines.js'

const route = useRoute()
const router = useRouter()

/** 当前软件：按 ?id= 定位，找不到时取列表首条，保证页面不空 */
const item = computed(() => {
  const list = softwareList.value || []
  if (!list.length) return null
  const id = String(route.query.id || '')
  return (id && list.find((s) => String(s.id) === id)) || list[0]
})

/** 右侧核查侧栏开合：状态写进 URL（?check=1），可分享直达 */
const checkOpen = computed(() => String(route.query.check || '') === '1')
function toggleCheck() {
  router.replace({ query: { ...route.query, check: checkOpen.value ? '0' : '1' } })
}

const TABS = [
  { key: 'overview', label: '扫描概览' },
  { key: 'vuln', label: '漏洞信息' },
  { key: 'license', label: '许可证' },
  { key: 'source', label: '来源与完整性' },
]
const activeTab = ref('overview')
function switchTab(key) {
  activeTab.value = key
}

/* ===== 数据派生 ===== */
function codeKlocOf(it) {
  const raw = String(it?.codeSize ?? '').replace(/[^\d.]/g, '')
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : null
}

const vulnRateText = computed(() => {
  const it = item.value
  const kloc = codeKlocOf(it)
  if (kloc === null) return '代码量缺失'
  return `${((it.vulnCount || 0) / kloc).toFixed(2)} 个/KLOC`
})
const isHttps = computed(() => /^https:/i.test(item.value?.repoUrl || ''))
const isPreRelease = computed(() => /(alpha|beta|rc)/i.test(item.value?.version || ''))
const scaProgress = computed(() => Math.min(item.value?.scaProgress || 0, 100))
const copyrightProgress = computed(() => Math.min(item.value?.copyrightProgress || 0, 100))
const malwareProgress = computed(() => Math.min(item.value?.malwareProgress || 0, 100))
const scanUrl = computed(
  () => `/software/scan-details?keyword=${encodeURIComponent(item.value?.name || '')}`,
)

/** README 区文案：有 desc 用 desc，没有就按名称/许可证/开发商拼一段 */
const readmeText = computed(() => {
  const it = item.value
  if (!it) return ''
  if (it.desc) return it.desc
  return `${it.name} 是一个开源软件项目，采用 ${it.license || '--'} 许可证，由 ${it.developer || '未知开发者'} 维护。`
})
const baselinePassText = computed(() => {
  const it = item.value
  if (!it) return '—'
  const checks = it.baselineChecks || {}
  const pass = Object.values(checks).filter((c) => c?.result === 'pass').length
  return `${pass} / 14`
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
  { key: 'sca', label: 'SCA 成分与漏洞', progress: scaProgress.value },
  { key: 'copyright', label: '版权与许可证', progress: copyrightProgress.value },
  { key: 'malware', label: '恶意代码', progress: malwareProgress.value },
])

/* ===== 侧栏联动：指标 ↔ 区块 ===== */
const INDICATOR_BLOCK = {
  'bs-01': 'vuln',
  'bs-02': 'vuln',
  'bs-03': 'vuln',
  'bs-04': 'source',
  'bs-05': 'readme',
  'bs-06': 'source',
  'bs-07': 'source',
  'bs-08': 'source',
  'bs-09': 'license',
  'bs-10': 'license',
  'bs-11': 'source',
  'bs-12': 'source',
  'bs-13': 'source',
  'bs-14': 'source',
}
const BLOCK_INDICATOR = {
  readme: 'bs-05',
  overview: 'bs-05',
  vuln: 'bs-01',
  license: 'bs-09',
  source: 'bs-08',
}
/** 区块所属的 tab（readme 区块在概览屏内） */
const BLOCK_TAB = {
  readme: 'overview',
  overview: 'overview',
  vuln: 'vuln',
  license: 'license',
  source: 'source',
}

const mainRef = ref(null)
const highlightId = ref('')

/** 点侧栏指标：切到对应 tab 并滚动到区块 */
function onSelectIndicator(id) {
  highlightId.value = id
  const block = INDICATOR_BLOCK[id] || 'overview'
  activeTab.value = BLOCK_TAB[block] || 'overview'
  requestAnimationFrame(() => {
    const el = mainRef.value?.querySelector(`[data-block="${block}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  })
}

/** 主区滚动：当前主要可见区块对应的指标高亮 */
let observer = null
onMounted(() => {
  if (typeof IntersectionObserver === 'undefined' || !mainRef.value) return
  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (!visible) return
      const block = visible.target.getAttribute('data-block')
      const id = BLOCK_INDICATOR[block]
      if (id) highlightId.value = id
    },
    { threshold: [0.25, 0.5] },
  )
  mainRef.value.querySelectorAll('[data-block]').forEach((el) => observer.observe(el))
})
onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>

<style scoped>
.gsd { display: flex; gap: 16px; align-items: flex-start; }
.gsd-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 14px; }

/* ===== README + 基本信息 ===== */
.gsd-intro {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}
.gsd-intro-left,
.gsd-intro-right {
  padding: 14px 18px;
  border: 1px solid #eef0f3;
  border-radius: 12px;
  background: #fff;
}
.gsd-intro-title { margin: 0 0 8px; font-size: 15px; font-weight: 600; color: #111827; }
.gsd-badges { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.gsd-badge {
  padding: 2px 8px;
  border-radius: 10px;
  background: #f3f4f6;
  color: #6b7280;
  font-size: 11px;
}
.gsd-intro-p { margin: 0 0 8px; font-size: 12.5px; line-height: 1.75; color: #4b5563; }
.gsd-intro-p:last-child { margin-bottom: 0; }
.gsd-intro-right-title { margin: 0 0 10px; font-size: 13px; font-weight: 600; color: #374151; }

.gsd-hero {
  padding: 16px 18px;
  border: 1px solid #eef0f3;
  border-radius: 12px;
  background: linear-gradient(135deg, #fff 0%, #fafbfc 100%);
}
.gsd-hero-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.gsd-title { margin: 0; font-size: 20px; font-weight: 600; color: #111827; }
.gsd-sub { margin-top: 4px; display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: #6b7280; }
.gsd-ver { color: #2563eb; font-weight: 500; }
.gsd-check-btn {
  flex-shrink: 0;
  padding: 6px 14px;
  border: 1px solid #dfe3e8;
  border-radius: 6px;
  background: #fff;
  font-family: inherit;
  font-size: 12.5px;
  color: #374151;
  cursor: pointer;
}
.gsd-check-btn:hover { background: #f9fafb; }
.gsd-check-btn.is-on { border-color: #da203e; color: #da203e; background: #fff5f7; }

.gsd-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #f3f4f6;
}
.gsd-meta-cell { display: flex; flex-direction: column; gap: 2px; font-size: 11.5px; color: #9ca3af; }
.gsd-meta-cell b { font-size: 14px; font-weight: 600; color: #111827; }
.gsd-meta-cell b.is-bad { color: #dc2626; }

.gsd-tabs { display: flex; gap: 22px; border-bottom: 1px solid #eef0f3; }
.gsd-tab {
  padding: 9px 0;
  margin-bottom: -1px;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  font-family: inherit;
  font-size: 13px;
  color: #6b7280;
  cursor: pointer;
}
.gsd-tab:hover { color: #111827; }
.gsd-tab.is-active { color: #111827; font-weight: 600; border-bottom-color: #da203e; }

.gsd-panel { padding: 14px 18px; border: 1px solid #eef0f3; border-radius: 12px; background: #fff; }
.gsd-panel-title { margin: 0 0 10px; font-size: 13px; font-weight: 600; color: #374151; }
.gsd-flow + .gsd-panel-title { margin-top: 16px; }

.gsd-flow { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; }
.gsd-flow li { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #6b7280; }
.gsd-flow-dot { width: 8px; height: 8px; border-radius: 50%; background: #d1d5db; flex-shrink: 0; }
.gsd-flow li.is-ok .gsd-flow-dot { background: #10b981; }
.gsd-flow li.is-run .gsd-flow-dot { background: #da203e; }
.gsd-flow-name { width: 96px; flex-shrink: 0; color: #374151; }
.gsd-flow-data { color: #9ca3af; font-size: 11.5px; }

.gsd-task { display: flex; align-items: center; gap: 10px; margin-top: 8px; font-size: 12.5px; color: #6b7280; }
.gsd-task-name { width: 120px; flex-shrink: 0; }
.gsd-task-bar { flex: 1; height: 6px; border-radius: 3px; background: #f1f3f5; overflow: hidden; }
.gsd-task-bar i { display: block; height: 100%; background: #2563eb; }
.gsd-task-pct { width: 36px; text-align: right; color: #9ca3af; }

.gsd-kv { margin: 0; display: flex; flex-direction: column; gap: 10px; }
.gsd-kv > div { display: flex; gap: 16px; font-size: 12.5px; }
.gsd-kv dt { width: 110px; flex-shrink: 0; color: #9ca3af; }
.gsd-kv dd { margin: 0; color: #374151; min-width: 0; word-break: break-all; }
.gsd-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; }
.gsd-link { color: #2563eb; text-decoration: none; }
.gsd-link:hover { text-decoration: underline; }

@media (max-width: 1180px) {
  .gsd.has-check { flex-direction: column; }
  .gsd.has-check .gsd-main { width: 100%; }
  .gsd.has-check :deep(.bcs) { position: static; width: 100%; max-height: none; }
}
</style>