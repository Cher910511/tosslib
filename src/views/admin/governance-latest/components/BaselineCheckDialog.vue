<template>
  <Teleport to="body">
    <div v-if="visible" class="bl-overlay" @click.self="close">
      <div class="bl-modal" :style="modalStyle" role="dialog" aria-modal="true" aria-labelledby="bl-title">
        <header class="bl-hd">
          <div class="bl-hd-main">
            <h3 id="bl-title" class="bl-title">基线指标核查</h3>
          </div>
          <div class="bl-hd-side">
            <button
              v-if="!readonly"
              type="button"
              class="bl-oneclick"
              title="按扫描结论一键判定所有自动项为合格"
              @click="oneClickAuto"
            >一键自动判定</button>
            <button type="button" class="bl-close" aria-label="关闭" @click="close">✕</button>
          </div>
        </header>

        <!-- 核查状态条：合格数 + 未达标项 + 一键判定 -->
        <div class="bl-progress">
          <span class="bl-progress-labels" :class="summaryClass">
            <span class="bl-progress-label">已合格</span>
            <strong>{{ stats.pass }} / {{ stats.total }}</strong>
          </span>
          <span class="bl-progress-divider" />
          <span v-if="stats.fail" class="bl-chip bl-chip--bad">{{ stats.fail }} 项不合格</span>
          <span v-if="stats.pending" class="bl-chip bl-chip--pending">{{ stats.pending }} 项未判定</span>
          <span v-if="allPassed" class="bl-chip bl-chip--ok">基线全部合格</span>
        </div>

        <div class="bl-body">
          <!-- 分类 Tab：按代码技术安全 / 合法合规 / 供应韧性切换，避免弹窗过长 -->
          <div class="bl-tabs">
            <button
              type="button"
              class="bl-tab"
              :class="{ 'is-active': activeTab === 'list' }"
              @click="activeTab = 'list'"
            >
              <span class="bl-tab-label">基线指标</span>
            </button>
            <button
              type="button"
              class="bl-tab"
              :class="{ 'is-active': activeTab === 'log' }"
              @click="activeTab = 'log'"
            >
              <span class="bl-tab-label">核查日志</span>
            </button>
            <label v-if="activeTab === 'list'" class="bl-check">
              <input v-model="onlyTodo" type="checkbox" />
              <span>只看未判定</span>
            </label>
          </div>

          <section v-if="activeTab === 'list'" class="bl-group">
            <table class="bl-table">
              <thead>
                <tr>
                  <th class="bl-col-name">指标</th>
                  <th class="bl-col-mode">判定方式</th>
                  <th class="bl-col-result">结论</th>
                </tr>
              </thead>
              <tbody>
                <template v-for="row in activeRows" :key="row.id">
                  <tr :class="{ 'bl-row--locked': row.lockedPending }">
                    <td class="bl-col-name">
                      <span class="bl-ind-name-row">
                        <span
                          class="bl-ind-name"
                          :class="{ 'bl-ind-name--link': row.jump }"
                          :title="row.method"
                          @click="row.jump && openJump(row)"
                        >{{ row.name }}</span>
                        <span v-if="row.method" class="bl-ind-info" :title="row.method">i</span>
                      </span>
                      <span class="bl-ind-desc">{{ row.desc }}</span>
                      <span v-if="row.unsupported" class="bl-ind-hint">当前工具暂不支持该项检测，待接入工具</span>
                      <span v-if="row.hint" class="bl-ind-hint">{{ row.hint }}</span>
                    </td>
                    <td class="bl-col-mode">
                      <span class="bl-mode" :class="row.unsupported ? 'bl-mode--locked' : (row.locked || row.auto || row.defaultPass ? 'bl-mode--auto' : 'bl-mode--manual')">
                        {{ row.unsupported ? '工具暂不支持' : (row.locked || row.auto || row.defaultPass ? '自动' : '人工') }}
                      </span>
                      <span v-if="row.auto && row.engineName && row.showEngine" class="bl-engine">{{ row.engineName }}</span>
                      <span v-if="row.auto && row.edited && !row.locked" class="bl-engine bl-edited">已人工改判</span>
                    </td>
                    <td class="bl-col-result">
                      <PassToggle
                        :model-value="row.result"
                        :disabled="readonly || row.locked"
                        @update:model-value="(v) => onResultChange(row.id, v)"
                      />
                    </td>
                  </tr>
                </template>
                <tr v-if="!activeRows.length">
                  <td colspan="3" class="bl-empty">该筛选下没有需要处理的指标</td>
                </tr>
              </tbody>
            </table>
          </section>

          <!-- 基线核查日志：逐项判定与一键自动判定的留痕 -->
          <section v-else class="bl-log">
            <h4 class="bl-log-title">基线核查日志</h4>
            <p v-if="!checkLogs.length" class="bl-log-empty">暂无核查记录，逐项判定或一键自动判定后会在此留痕。</p>
            <ul v-else class="bl-log-list">
              <li v-for="l in checkLogs" :key="l.key" class="bl-log-item">
                <span class="bl-log-dot" />
                <div class="bl-log-main">
                  <div class="bl-log-meta">
                    <span class="bl-log-time">{{ l.at }}</span>
                    <span class="bl-log-actor">{{ l.actor }}</span>
                    <span v-if="l.orgs && l.orgs.length" class="bl-log-orgs-wrap">
                      <span class="bl-log-orgs">{{ orgText(l.orgs) }}</span>
                      <span class="bl-log-orgs-tip">{{ l.orgs.join('、') }}</span>
                    </span>
                  </div>
                  <p class="bl-log-text">
                    <template v-if="l.name">
                      将 <span class="bl-log-name">【{{ l.name }}】</span>
                      <template v-if="l.from">
                        从 <span class="bl-log-chip" :class="'is-' + l.from">{{ resultLabelText(l.from) }}</span>
                        改为 <span class="bl-log-chip" :class="'is-' + l.to">{{ resultLabelText(l.to) }}</span>
                      </template>
                      <template v-else>
                        判定为 <span class="bl-log-chip" :class="'is-' + l.to">{{ resultLabelText(l.to) }}</span>
                      </template>
                    </template>
                    <template v-else>{{ l.text }}</template>
                  </p>
                </div>
              </li>
            </ul>
          </section>
        </div>

        <footer class="bl-ft">
          <div class="bl-ft-actions">
            <button type="button" class="bl-btn" @click="close">取消</button>
            <button v-if="!readonly" type="button" class="bl-btn bl-btn--primary" @click="save">保存结果</button>
          </div>
        </footer>

        <!-- 一键自动判定：确认 -->
        <div v-if="autoConfirmVisible" class="bl-layer" @click.self="autoConfirmVisible = false">
          <div class="bl-confirm" role="dialog" aria-modal="true">
            <h4 class="bl-confirm-title">一键自动判定</h4>
            <p class="bl-confirm-text">
              将按扫描数据把 <strong>{{ autoJudgeTargets.length }}</strong> 项自动指标恢复为系统初始判定结果（可能合格也可能不合格），人工指标与默认合格项不受影响。
            </p>
            <p v-if="!autoJudgeTargets.length" class="bl-confirm-hint">当前没有需要自动判定的指标。</p>
            <div class="bl-confirm-actions">
              <button type="button" class="bl-btn" @click="autoConfirmVisible = false">取消</button>
              <button
                type="button"
                class="bl-btn bl-btn--primary"
                :disabled="!autoJudgeTargets.length"
                @click="confirmAutoJudge"
              >确认判定</button>
            </div>
          </div>
        </div>

        <!-- 一键自动判定：结果 -->
        <div v-if="autoResult" class="bl-layer" @click.self="closeAutoResult">
          <div class="bl-confirm" role="dialog" aria-modal="true">
            <h4 class="bl-confirm-title">自动判定完成</h4>
            <p class="bl-confirm-text">
              已恢复 <strong>{{ autoResult.judged }}</strong> 项自动指标的系统结论：合格
              <strong>{{ autoResult.sysPass }}</strong> 项、不合格 <strong>{{ autoResult.sysFail }}</strong> 项；当前整体合格
              <strong>{{ autoResult.pass }}</strong> / {{ autoResult.total }} 项。
            </p>
            <p v-if="autoResult.pending" class="bl-confirm-hint">仍有 {{ autoResult.pending }} 项需人工判定。</p>
            <div class="bl-confirm-actions">
              <button type="button" class="bl-btn bl-btn--primary" @click="closeAutoResult">知道了</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { BASELINE_SPEC } from '../data/baselineSpec.js'
import { BASELINE_JUMP } from '../data/baselineJump.js'
import { BASELINE_IDS, INDICATOR_CAPABILITY, engineOfConfig, nodeForCapabilityType } from '../data/scanEngines.js'
import PassToggle from './PassToggle.vue'
import { baselineLogsOf } from '../data/governanceStore.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  item: { type: Object, default: null },
  readonly: { type: Boolean, default: false },
})
const emit = defineEmits(['update:visible', 'save'])

/** 当前软件对应的扫描明细链接（按软件名过滤，新窗口打开不打断判定） */
const scanDetailUrl = computed(() => {
  const name = props.item?.name || ''
  return `/software/scan-details?keyword=${encodeURIComponent(name)}`
})

const records = reactive({})

/** 当前页签：指标列表 / 核查日志 */
const activeTab = ref('list')

/** 筛选：全部 / 仅未合格·未判定 */
const filterMode = ref('all')

/** 复选框「只看未判定」：勾选时只展示未合格/未判定的指标 */
const onlyTodo = computed({
  get: () => filterMode.value === 'todo',
  set: (v) => { filterMode.value = v ? 'todo' : 'all' },
})

/** 自动项的扫描结果提示：一句说明当前扫描结论，人工项不展示 */
/** 代码量（KL，千行）：字段可能是 '120' 或 '120 KL'，解析成数字，取不到返回 null */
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

/**
 * 扫描结果提示：只保留「合格 / 不合格」表达不出来的信息——
 * 漏洞数、代码量、漏洞率、许可证名、版本号、仓库地址。
 * 「未检出恶意代码 / 检测未完成 / 已获取说明文档」这类与结论同义的，不再重复展示。
 */
/** 许可证与知识产权、正式发布版本、源码获取与来源追溯：不展示扫描结果提示 */
const HIDE_SCAN_HINT_IDS = ['bs-09', 'bs-11', 'bs-12']

function scanHintOf(id, item) {
  if (!item) return ''
  if (HIDE_SCAN_HINT_IDS.includes(id)) return ''
  switch (id) {
    case 'bs-01':
      return `扫描结果：高危及以上漏洞 ${item.vulnCount || 0} 个`
    case 'bs-02': {
      const kloc = codeKlocOf(item)
      const rate = vulnRateOf(item)
      const sizeText = kloc !== null ? `${kloc} KL` : '暂无数据'
      const rateText = rate !== null ? `，漏洞率 ${rate.toFixed(2)} 个/KLOC` : ''
      return `扫描结果：漏洞 ${item.vulnCount || 0} 个，代码量 ${sizeText}${rateText}`
    }
    case 'bs-09':
      return `扫描结果：许可证 ${item.license && item.license !== '—' ? item.license : '未识别'}`
    case 'bs-11':
      return `扫描结果：当前版本 ${item.version || '—'}`
    case 'bs-12':
      return item.repoUrl ? `扫描结果：源码仓库 ${item.repoUrl}` : ''
    default:
      return ''
  }
}

/**
 * 自动项的自动结论：pass 合格 / fail 不合格 / pending 数据不足。
 * 与 scanHintOf 的口径保持一致，只是把结论落到「合格 / 不合格」上。
 */
/** 扫描工具暂不支持的项：保持未判定，等人工判定，界面标灰并提示（供应链投毒防护） */
const TOOL_UNSUPPORTED_IDS = ['bs-06']
/** 默认合格的项：初始结论自动合格，用户仍可手动改判（与自动判定项一致） */
const LOCKED_PASS_IDS = ['bs-07', 'bs-08', 'bs-12', 'bs-13', 'bs-14']
/** 需要展示「判定依据引擎名」的指标：漏洞控制 / 漏洞率 / 恶意软件防护 / 许可证 */
const ENGINE_LABEL_IDS = ['bs-01', 'bs-02', 'bs-04', 'bs-09']

function autoResultOf(id, item) {
  if (!item) return 'pending'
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

const rows = computed(() => {
  const byId = new Map(BASELINE_SPEC.map((i) => [i.id, i]))
  return BASELINE_IDS.map((id) => {
    const spec = byId.get(id) || {}
    const cap = INDICATOR_CAPABILITY[id] || {}
    const nodeKey = nodeForCapabilityType(cap.type)
    const engine = nodeKey ? engineOfConfig(props.item?.scanConfig, nodeKey) : null
    const result = records[id]?.result || 'pending'
    const autoResult = cap.auto ? autoResultOf(id, props.item) : ''
    return {
      id,
      name: spec.name || id,
      desc: spec.desc || cap.note || '',
      method: spec.method || '',
      category: spec.category || '其他',
      auto: !!cap.auto,
      engineName: cap.auto ? engine?.name || '' : '',
      // 有扫描/基础数据就展示结论提示（人工项如高危漏洞数也展示，便于判断）
      hint: scanHintOf(id, props.item),
      result,
      autoResult,
      // locked：工具不支持，不可改判；defaultPass：初始合格但允许人工改判
      locked: !!records[id]?.locked,
      lockedPending: !!records[id]?.lockedPending,
      defaultPass: LOCKED_PASS_IDS.includes(id),
      showEngine: ENGINE_LABEL_IDS.includes(id),
      unsupported: TOOL_UNSUPPORTED_IDS.includes(id),
      // 跳转位置：点击后另开页面对应区块
      jump: BASELINE_JUMP[id] || null,
      // 只有人工改判的结果与自动结论不一致时才提示「已人工改判」
      edited: !TOOL_UNSUPPORTED_IDS.includes(id) && !!autoResult && result !== 'pending' && result !== autoResult,
    }
  })
})

/** 基线行（参与合格统计与入库准入） */
const baselineRows = computed(() => rows.value)

/** 结论标签文案 */
const resultLabelText = (r) => (r === 'pass' ? '合格' : r === 'fail' ? '不合格' : '未判定')

/** 组织展示：最多列前三个，其余用省略号，悬停看全部 */
const orgText = (orgs) => {
  if (!orgs || !orgs.length) return ''
  return orgs.length <= 3 ? orgs.join('、') : `${orgs.slice(0, 3).join('、')}...`
}

/** 另开页面打开该指标的跳转位置（软件详情页对应页签） */
function openJump(row) {
  if (!row.jump) return
  const id = props.item?.id
  if (!id) return
  const url = `${window.location.origin}/software/detail?id=${encodeURIComponent(id)}&tab=${row.jump.tab}`
  window.open(url, '_blank', 'noopener')
}

/** 基线核查日志：读条目上真实写入的动作留痕（扫描、判定、改判、提交） */
const checkLogs = computed(() => {
  const logs = Array.isArray(props.item?.baselineLogs) ? props.item.baselineLogs : []
  return [...logs].sort((a, b) => String(a.at).localeCompare(String(b.at)))
})

const stats = computed(() => {
  const total = rows.value.length
  const pass = rows.value.filter((r) => r.result === 'pass').length
  const fail = rows.value.filter((r) => r.result === 'fail').length
  return { total, pass, fail, pending: total - pass - fail }
})

const allPassed = computed(() => stats.value.pass === stats.value.total)
const summaryClass = computed(() => {
  if (allPassed.value) return 'is-ok'
  if (stats.value.fail) return 'is-bad'
  return 'is-pending'
})

/** 当前展示的基线行：默认合格项即使在「只看未判定」下也保留，仅标灰 */
const activeRows = computed(() => {
  const items = baselineRows.value
  if (filterMode.value === 'todo') {
    return items.filter((r) => r.locked || r.defaultPass || r.result !== 'pass')
  }
  return items
})

/**
 * 一键判定：把「自动判定项」按扫描结论批量置为合格。
 * 人工判定项不参与——必须逐项判定，避免一键糊弄失去治理意义。
 */
/** 自动项里结论还不是合格的条目：确认弹窗的数量依据 */
/** 可参与自动判定的指标：自动项且非默认合格项 */
const autoJudgeTargets = computed(() =>
  rows.value.filter((r) => r.auto && !r.locked && records[r.id]),
)

const autoConfirmVisible = ref(false)
const autoResult = ref(null)

/** 弹窗高度：打开时量取左侧内容区，保持一致 */
const modalHeight = ref('')
const modalStyle = computed(() => (modalHeight.value ? { height: modalHeight.value } : null))

function oneClickAuto() {
  autoConfirmVisible.value = true
}

/** 一键自动判定：把自动项恢复为系统按扫描数据给出的初始结论（合格或不合格） */
function confirmAutoJudge() {
  const now = new Date().toLocaleString('zh-CN')
  let changed = 0
  let pass = 0
  let fail = 0
  const total = autoJudgeTargets.value.length
  autoJudgeTargets.value.forEach((r) => {
    const rec = records[r.id]
    if (!rec) return
    const sys = autoResultOf(r.id, props.item)
    if (rec.result !== sys) changed += 1
    rec.result = sys === 'pending' ? 'pending' : sys
    rec.at = sys === 'pending' ? '' : now
    rec.edited = false
    if (sys === 'pass') pass += 1
    else if (sys === 'fail') fail += 1
  })
  autoConfirmVisible.value = false
  autoResult.value = { judged: total, changed, sysPass: pass, sysFail: fail, ...stats.value }
}

function closeAutoResult() {
  autoResult.value = null
}

/** 打开时把条目里的基线判定载入本地编辑态 */
watch(
  () => [props.visible, props.item],
  ([visible]) => {
    if (!visible || !props.item) return
    // 弹窗与左侧内容区等高：量取页面主体高度，超出视口时留出上下边距
    const host = document.querySelector('.gov-content') || document.querySelector('.gov-page')
    const hostHeight = host ? host.getBoundingClientRect().height : 0
    const maxH = window.innerHeight - 120
    const hostH = hostHeight > 320 ? Math.min(hostHeight, maxH) : 0
    // 不因列表行少而压扁：最低 660px，同时不超出视口
    modalHeight.value = hostH ? `${Math.min(Math.max(hostH, 660), maxH)}px` : ''
    // 触发日志懒初始化：历史数据没有留痕时补一条扫描摘要
    baselineLogsOf(props.item)
    Object.keys(records).forEach((k) => delete records[k])
    const checks = props.item.baselineChecks || {}
    BASELINE_IDS.forEach((id) => {
      const c = checks[id] || {}
      const cap = INDICATOR_CAPABILITY[id] || {}
      const nodeKey = nodeForCapabilityType(cap.type)
      const engine = nodeKey ? engineOfConfig(props.item.scanConfig, nodeKey) : null
      const autoResult = cap.auto ? autoResultOf(id, props.item) : 'pending'
      // 工具不支持的项初始给合格，但与默认合格项一样允许人工改判，不再锁定或灰化
      const toolUnsupported = TOOL_UNSUPPORTED_IDS.includes(id)
      const defaultPass = LOCKED_PASS_IDS.includes(id)
      records[id] = {
        // 工具不支持项保持未判定等人工；默认合格项初始给合格；其余沿用已有判定
        result: toolUnsupported ? 'pending' : (c.result && c.result !== 'pending' ? c.result : (defaultPass ? 'pass' : autoResult)),
        source: toolUnsupported || defaultPass ? 'default' : (cap.auto ? 'auto' : 'manual'),
        engine: cap.auto ? engine?.id || '' : '',
        edited: c.source === 'auto' && !!c.edited,
        at: c.at || '',
        // locked 控制按钮禁用（放开），lockedPending 只负责标题/文字灰化
        locked: false,
        lockedPending: toolUnsupported,
      }
    })
  },
  { immediate: true },
)

function onResultChange(id, value) {
  const rec = records[id]
  if (!rec) return
  rec.result = value
  // 是否「已人工改判」按与自动结论是否一致来定：改回去一致就不显示；工具不支持项不算改判
  if (!TOOL_UNSUPPORTED_IDS.includes(id) && (rec.source === 'auto' || rec.source === 'default')) {
    rec.edited = value !== autoResultOf(id, props.item)
  }
}

function close() {
  emit('update:visible', false)
}

function save() {
  const payload = {}
  BASELINE_IDS.forEach((id) => {
    payload[id] = { ...records[id] }
  })
  emit('save', payload)
  close()
}
</script>

<style scoped>
.bl-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(17, 24, 39, 0.45);
}
/* 弹窗内层的确认 / 结果层，盖在基线核查弹窗之上 */
.bl-layer {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(17, 24, 39, 0.35);
}
.bl-confirm {
  width: min(380px, 100%);
  padding: 18px 20px;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 16px 40px rgba(15, 23, 42, 0.24);
}
.bl-confirm-title { margin: 0 0 8px; font-size: 15px; font-weight: 600; color: #1f2937; }
.bl-confirm-text { margin: 0; font-size: 13px; line-height: 1.7; color: #374151; }
.bl-confirm-hint { margin: 6px 0 0; font-size: 12px; color: #b45309; }
.bl-confirm-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
.bl-modal {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(620px, calc(100vw - 32px));
  /* 高度固定：切换页签高度不变，内容超出在弹窗内部滚动 */
  height: min(76vh, 760px);
  max-height: 88vh;
  min-height: 520px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 18px 48px rgba(15, 23, 42, 0.22);
  overflow: hidden;
}
.bl-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 20px;
  border-bottom: 1px solid #eef0f4;
  background: #ffffff;
}
.bl-hd-main { min-width: 0; }
.bl-hd-side {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.bl-title {
  margin: 0 0 3px;
  font-size: 15px;
  font-weight: 600;
  color: #111827;
}
.bl-sub {
  margin: 0;
  font-size: 12px;
  color: #6b7280;
}
.bl-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  border-bottom: 1px solid #eef0f4;
  background: #ffffff;
  color: #6b7280;
  line-height: 1.5;
}
.bl-progress-labels {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  font-size: 13px;
  color: #6b7280;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.bl-progress-label { font-size: 13px; }
.bl-progress-labels strong {
  font-size: 18px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: 0.5px;
  color: #111827;
}
.bl-progress-labels.is-ok strong { color: #059669; }
.bl-progress-labels.is-bad strong { color: #dc2626; }
.bl-progress-labels.is-pending strong { color: #b45309; }
.bl-progress-divider {
  width: 1px;
  height: 16px;
  background: #e5e7eb;
}
.bl-chip {
  padding: 2px 10px;
  border: 1px solid transparent;
  border-radius: 999px;
  font-size: 12.5px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.bl-chip--bad {
  border-color: #f2c6cc;
  background: #fdeef0;
  color: #b42332;
}
.bl-chip--pending {
  border-color: #f0dcb4;
  background: #fdf6e8;
  color: #a16207;
}
.bl-chip--ok {
  border-color: #bfe3cf;
  background: #eef8f2;
  color: #26734d;
}
.bl-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #6b7280;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.bl-close:hover { background: #f1f3f6; color: #111827; }
.bl-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 6px 16px 12px;
}
.bl-group { margin-top: 12px; }

/* 核查日志：左侧时间轴随内容长度，不撑满弹窗 */
.bl-log {
  margin-top: 12px;
}
.bl-log-title {
  margin: 0 0 8px;
  font-size: 12.5px;
  font-weight: 600;
  color: #374151;
}
.bl-log-empty { margin: 0; font-size: 12px; color: #9ca3af; }
.bl-log-list {
  position: relative;
  margin: 0;
  padding: 0 0 0 18px;
  list-style: none;
}
/* 最左侧时间节点竖条 */
.bl-log-list::before {
  content: '';
  position: absolute;
  left: 4px;
  top: 8px;
  bottom: 8px;
  width: 1px;
  background: #e3e8f0;
}
.bl-log-item {
  position: relative;
  padding: 7px 0;
}
/* 节点圆点 */
.bl-log-dot {
  position: absolute;
  left: -18px;
  top: 13px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #c7cdd8;
  box-shadow: 0 0 0 2px #fff;
}
.bl-log-main { min-width: 0; }
.bl-log-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}
.bl-log-time {
  font-size: 11.5px;
  color: #9ca3af;
  font-variant-numeric: tabular-nums;
}
/* 操作人以标签展示 */
.bl-log-actor {
  padding: 0 6px;
  border-radius: 4px;
  background: #f1f3f7;
  font-size: 11px;
  line-height: 17px;
  color: #5b6472;
  white-space: nowrap;
}
/* 所属组织：行内块才能让截断生效；悬停用自定义浮层展示全部（原生 title 需停留约 1 秒） */
.bl-log-orgs-wrap {
  position: relative;
  display: inline-flex;
  min-width: 0;
}
.bl-log-orgs {
  display: inline-block;
  max-width: 220px;
  padding: 0 6px;
  border-radius: 4px;
  background: #eef2f8;
  font-size: 11px;
  line-height: 17px;
  color: #5b6472;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bl-log-orgs-tip {
  display: none;
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 40;
  max-width: 320px;
  padding: 6px 9px;
  border-radius: 6px;
  background: #1f2937;
  color: #d1d5db;
  font-size: 11.5px;
  line-height: 1.6;
  white-space: normal;
  word-break: break-all;
  box-shadow: 0 6px 16px rgba(17, 24, 39, 0.18);
}
.bl-log-orgs-wrap:hover .bl-log-orgs-tip { display: block; }
.bl-log-text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: #374151;
  word-break: break-word;
}
.bl-log-name { color: #374151; }
.bl-log-chip {
  display: inline-block;
  margin: 0 2px;
  padding: 0 6px;
  border-radius: 4px;
  font-size: 11.5px;
  line-height: 18px;
}
.bl-log-chip.is-pass { background: #eef8f2; color: #26734d; }
.bl-log-chip.is-fail { background: #fdeef0; color: #b42332; }
.bl-log-chip.is-pending { background: #fdf6e8; color: #a16207; }
.bl-log-arrow { margin: 0 2px; color: #9ca3af; }

.bl-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  padding-bottom: 2px;
  font-size: 12px;
  color: #6b7280;
  cursor: pointer;
  user-select: none;
}
.bl-check input[type="checkbox"] {
  width: 13px;
  height: 13px;
  margin: 0;
  accent-color: #075bd8;
  cursor: pointer;
}
.bl-oneclick {
  padding: 5px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: #fff;
  color: #374151;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
}
.bl-oneclick:hover:not(:disabled) { background: #f6f7f9; border-color: #b9c0ca; }
.bl-oneclick:disabled {
  border-color: #e5e7eb;
  background: #f6f7f9;
  color: #b3b9c2;
  cursor: not-allowed;
}
/* 自动项被人工改判的标记 */
.bl-edited { color: #9ca3af; }
.bl-empty {
  padding: 18px 8px;
  text-align: center;
  font-size: 12.5px;
  color: #9ca3af;
}
/* 分类 Tab：三段切换，弹窗只渲染当前分类，整体高度大幅收窄 */
.bl-tabs {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: 14px;
  border-bottom: 1px solid #eef0f3;
}
.bl-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 0;
  margin-bottom: -1px;
  border: none;
  border-bottom: 2px solid transparent;
  border-radius: 0;
  background: transparent;
  font-size: 12.5px;
  color: #6b7280;
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;
}
.bl-tab:hover { color: #111827; }
.bl-tab.is-active {
  color: #111827;
  font-weight: 600;
  border-bottom-color: #075bd8;
}
/* 静态标题：只保留选中态外观，不再是可切换的 tab */
.bl-tab--static { cursor: default; }
.bl-tab-label { white-space: nowrap; }
.bl-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}
.bl-table th {
  padding: 6px 8px;
  border-bottom: 1px solid #eef0f3;
  background: #fff;
  font-size: 11.5px;
  font-weight: 500;
  color: #6b7280;
  text-align: left;
}
.bl-table td {
  padding: 5px 8px;
  border-bottom: 1px solid #f5f6f8;
  vertical-align: top;
}
.bl-col-name { width: 54%; }
.bl-col-mode { width: 18%; }
.bl-col-result { width: 28%; white-space: nowrap; vertical-align: middle; }
/* 表格内按钮组压缩内边距并强制单行，避免「不合格」折行 */
.bl-col-result :deep(.pass-toggle) { flex-wrap: nowrap; }
.bl-col-result :deep(.pass-toggle-btn) {
  padding: 4px 10px;
  font-size: 12px;
  white-space: nowrap;
  word-break: keep-all;
  flex-shrink: 0;
}
.bl-ind-name {
  display: block;
  font-size: 12.5px;
  color: #111827;
  font-weight: 500;
}
/* 标题行：指标名、说明图标与跳转入口同一行 */
.bl-ind-name-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
/* 说明图标：悬停展示该项详细说明 */
.bl-ind-info {
  display: inline-block;
  width: 13px;
  height: 13px;
  margin: 2px 0 0 5px;
  border-radius: 50%;
  background: #e5e7eb;
  color: #6b7280;
  font-size: 9px;
  font-weight: 400;
  font-style: normal;
  line-height: 13px;
  text-align: center;
  cursor: pointer;
  vertical-align: middle;
  user-select: none;
}
.bl-ind-info:hover { background: #dbe0e9; color: #374151; }
/* 标题即跳转入口：悬停变蓝加下划线，点击另开页面 */
.bl-ind-name--link { cursor: pointer; }
.bl-ind-name--link:hover { color: #2563eb; text-decoration: underline; }
/* 扫描结果提示：仅自动项展示，一句话说明当前扫描结论 */
.bl-ind-hint {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  line-height: 1.5;
  color: #2563eb;
}
.bl-ind-desc {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  line-height: 1.5;
  color: #9ca3af;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.bl-mode {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 11px;
}
.bl-mode--auto {
  background: #f4f8ff;
  color: #1d4ed8;
  border: 1px solid #e0ebfb;
}
.bl-mode--manual {
  background: #fffaef;
  color: #b45309;
  border: 1px solid #fdf0d1;
}
.bl-mode--locked {
  background: #f4f5f7;
  color: #9ca3af;
  border: 1px solid #eceef2;
}
/* 默认合格项：整行压灰，表示先按合格处理、不需人工判定 */
.bl-row--locked .bl-ind-name { color: #9ca3af; }
.bl-row--locked .bl-ind-desc { color: #c3c8d0; }
.bl-row--locked .bl-col-result { opacity: 0.55; }
.bl-engine {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  color: #6b7280;
}
.bl-input {
  width: 100%;
  box-sizing: border-box;
  padding: 5px 8px;
  border: 1px solid #dfe3e8;
  border-radius: 5px;
  font-size: 12px;
  color: #374151;
}
.bl-input:disabled { background: #f9fafb; }
.bl-ft {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding: 12px 20px;
  border-top: 1px solid #f0f2f4;
  background: #fcfcfd;
}
.bl-ft-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}
.bl-btn {
  padding: 7px 16px;
  border: 1px solid #dfe3e8;
  border-radius: 6px;
  background: #fff;
  color: #374151;
  font-size: 13px;
  cursor: pointer;
}
.bl-btn--primary {
  background: #075bd8;
  border-color: #075bd8;
  color: #fff;
}
.bl-btn--primary:hover { background: #c01b36; }
</style>
