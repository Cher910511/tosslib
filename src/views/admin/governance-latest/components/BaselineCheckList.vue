<template>
  <div class="bcl">
    <div class="bcl-stats">
      <span class="bcl-ok">已合格 {{ stats.pass }} / {{ stats.total }}</span>
      <span v-if="stats.fail" class="bcl-chip bcl-chip--bad">不合格 {{ stats.fail }}</span>
      <button
        v-if="stats.pending"
        type="button"
        class="bcl-chip bcl-chip--todo"
        :class="{ 'is-on': onlyTodo }"
        :title="onlyTodo ? '显示全部指标' : '只看未判定'"
        @click="toggleTodo"
      >未判定 {{ stats.pending }}</button>
      <button type="button" class="bcl-auto" @click="judgeAll">一键自动判定</button>
    </div>

    <div class="bcl-list">
      <p v-if="!visibleRows.length" class="bcl-empty">该筛选下没有未判定指标</p>
      <article
        v-for="row in visibleRows"
        :key="row.id"
        class="bcl-row"
        :class="{ 'is-highlight': highlightId === row.id, 'is-locked': TOOL_UNSUPPORTED.has(row.id) }"
      >
        <div class="bcl-row-hd">
          <span
            class="bcl-name"
            :class="{ 'is-locked': TOOL_UNSUPPORTED.has(row.id) }"
            @click.stop="emit('select', row.id)"
          >{{ row.name }}</span>
          <span v-if="row.method" class="bcl-info">i</span>
          <span v-if="row.method" class="bcl-tip">
            <span>{{ row.method }}</span>
          </span>
          <span v-if="row.edited" class="bcl-edited">已改判</span>
          <PassToggle
            class="bcl-pass"
            :model-value="row.result"
            :disabled="row.locked"
            @update:model-value="(v) => onResultChange(row.id, v)"
          />
        </div>
        <p v-if="row.desc" class="bcl-desc">{{ row.desc }}</p>
        <p v-if="TOOL_UNSUPPORTED.has(row.id)" class="bcl-hint">当前工具暂不支持该项检测，待接入工具</p>
        <p v-if="row.hint" class="bcl-hint">{{ row.hint }}</p>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PassToggle from './PassToggle.vue'
import { BASELINE_SPEC } from '../data/baselineSpec.js'
import { BASELINE_IDS, INDICATOR_CAPABILITY } from '../data/scanEngines.js'
import { setBaselineResult, isBaselinePassed, pushBaselineLog } from '../data/governanceStore.js'

const props = defineProps({
  item: { type: Object, default: null },
  /** 需要高亮的指标 id（与主区滚动联动） */
  highlightId: { type: String, default: '' },
})
const emit = defineEmits(['select', 'saved'])

/** 暂时置灰、维持「未判定」的检查项：判定按钮禁用，等待扫描能力接入后再开放 */
/** 工具暂不支持的项：结论按合格处理，标灰并提示（供应链投毒防护） */
const TOOL_UNSUPPORTED = new Set(['bs-06'])
/** 默认合格的项：初始结论自动合格，用户仍可手动改判（与自动判定项一致） */
const LOCKED_PASS = new Set(['bs-07', 'bs-08', 'bs-12', 'bs-13', 'bs-14'])

/** 本地判定缓存：指标 id → 结论 */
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

/** 自动项结论（与治理页口径一致） */
function autoResultOf(id, it) {
  if (!it) return 'pending'
  const done = (v) => Math.min(v || 0, 100) >= 100
  switch (id) {
    case 'bs-01':
      // 高危及以上漏洞：存在即不合格，没有则合格
      return (it.vulnCount || 0) > 0 ? 'fail' : 'pass'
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
      return `高危漏洞 ${it.vulnCount || 0} 个`
    case 'bs-02': {
      const kloc = codeKlocOf(it)
      const rate = vulnRateOf(it)
      const size = kloc !== null ? `${kloc} KL` : '代码量未知'
      return `漏洞 ${it.vulnCount || 0} 个 / ${size}${rate !== null ? `，漏洞率 ${rate.toFixed(2)}` : ''}`
    }
    case 'bs-09':
      return `许可证 ${it.license && it.license !== '—' ? it.license : '未识别'}`
    case 'bs-11':
      return `当前版本 ${it.version || '—'}`
    case 'bs-12':
      return it.repoUrl ? `仓库 ${it.repoUrl}` : ''
    default:
      return ''
  }
}

function resultOf(id) {
  // 工具不支持的项：结论固定「自动合格」，不读缓存与历史数据
  if (TOOL_UNSUPPORTED.has(id)) return 'pass'
  if (records[id]) return records[id].result
  const it = props.item
  if (!it) return LOCKED_PASS.has(id) ? 'pass' : 'pending'
  const c = (it.baselineChecks || {})[id] || {}
  if (c.result && c.result !== 'pending') return c.result
  // 默认合格项：没有历史判定时给合格，但允许被人工改判覆盖
  if (LOCKED_PASS.has(id)) return 'pass'
  const cap = INDICATOR_CAPABILITY[id] || {}
  return cap.auto ? autoResultOf(id, it) : 'pending'
}

const rows = computed(() =>
  BASELINE_SPEC.map((spec) => {
    const cap = INDICATOR_CAPABILITY[spec.id] || {}
    const autoResult = cap.auto ? autoResultOf(spec.id, props.item) : ''
    const locked = TOOL_UNSUPPORTED.has(spec.id)
    const result = resultOf(spec.id)
    return {
      id: spec.id,
      name: spec.name,
      clause: spec.clause,
      desc: spec.desc,
      method: spec.method,
      tool: spec.tool,
      auto: !!cap.auto,
      locked,
      hint: scanHintOf(spec.id, props.item),
      result,
      edited: !locked && !!autoResult && result !== 'pending' && result !== autoResult,
    }
  }),
)

/** 只看未判定：点统计行的「未判定 N」切换 */
const onlyTodo = ref(false)
function toggleTodo() {
  onlyTodo.value = !onlyTodo.value
}

const visibleRows = computed(() =>
  onlyTodo.value ? rows.value.filter((r) => r.result === 'pending') : rows.value,
)

const stats = computed(() => {
  const total = rows.value.length
  const pass = rows.value.filter((r) => r.result === 'pass').length
  const fail = rows.value.filter((r) => r.result === 'fail').length
  return { total, pass, fail, pending: total - pass - fail }
})

/** 选择即保存：点合格 / 不合格立即写回并同步评估状态，无需再点保存 */
function onResultChange(id, value) {
  // 仅工具不支持项不可改判，默认合格项与自动判定项一样允许人工改判
  if (TOOL_UNSUPPORTED.has(id)) return
  records[id] = { result: value }
  save()
}

/** 保存判定：写回治理软件并同步评估状态（由外层按钮调用） */
function save(opts = {}) {
  const it = props.item
  if (!it) return false
  BASELINE_IDS.forEach((id) => {
    setBaselineResult(it, id, {
      result: records[id]?.result || resultOf(id),
      by: '治理负责人',
      silent: !!opts.silent,
    })
  })
  it.assessStatus = isBaselinePassed(it) ? '评估完成' : '待整改'
  Object.keys(records).forEach((k) => delete records[k])
  emit('saved', it)
  return true
}

/** 一键自动判定：自动项全部恢复为系统初始结论（不合格也照实写回），人工项与置灰项不动 */
function autoJudgeAll() {
  const it = props.item
  if (!it) return 0
  // 批量前记录已有结论，用于识别「人工结论被覆盖」
  const before = {}
  BASELINE_IDS.forEach((id) => { before[id] = resultOf(id) })
  let n = 0
  BASELINE_SPEC.forEach((spec) => {
    const cap = INDICATOR_CAPABILITY[spec.id] || {}
    if (!cap.auto) return
    // 不支持人工判定的项一并落「合格」，与自动判定口径一致
    if (TOOL_UNSUPPORTED.has(spec.id) || LOCKED_PASS.has(spec.id)) {
      records[spec.id] = { result: 'pass' }
      n += 1
      return
    }
    const r = autoResultOf(spec.id, it)
    // 系统结论为未判定的也写回，清掉此前的人工改判
    records[spec.id] = { result: r }
    if (r !== 'pending') n += 1
  })
  // 批量结果快照：save() 之后 records 会被清空，需先取
  const after = {}
  BASELINE_IDS.forEach((id) => { after[id] = records[id]?.result || resultOf(id) })
  // 逐项落库但不逐项写日志，统一写一条汇总
  save({ silent: true })
  const passN = BASELINE_IDS.filter((id) => after[id] === 'pass').length
  const failN = BASELINE_IDS.filter((id) => after[id] === 'fail').length
  const pendN = BASELINE_IDS.length - passN - failN
  pushBaselineLog(it, {
    actor: '治理负责人',
    action: 'auto',
    text: `一键自动判定完成：合格 ${passN} 项，不合格 ${failN} 项，未判定 ${pendN} 项`,
  })
  // 覆盖了人工已有结论的项单独留痕，便于审计追溯
  BASELINE_IDS.forEach((id) => {
    const b = before[id]
    const a = after[id]
    if (b && b !== 'pending' && a && a !== b) {
      const name = (BASELINE_SPEC.find((s) => s.id === id) || {}).name || id
      pushBaselineLog(it, { actor: '治理负责人', action: 'change', name, from: b, to: a })
    }
  })
  return n
}

defineExpose({ save, stats, autoJudgeAll })

/** 一键自动判定（统计栏按钮）：自动化指标批量出结论并落库，人工指标保持未判定 */
function judgeAll() {
  const n = autoJudgeAll()
  if (!n) window.alert('当前没有可自动判定的指标，请先完成扫描')
}
</script>

<style scoped>
/* 负外边距抵消侧栏的左右内边距，让列表内容（含置灰行灰底）通到侧栏边框 */
.bcl { display: flex; flex-direction: column; min-height: 0; margin: 0 -12px; }
.bcl-stats {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 6px;
  padding: 8px 10px;
  /* 分割线加深一档，紧邻的置灰行灰底不会把它吃掉 */
  border-bottom: 1px solid #e1e6ef;
  font-size: 12.5px;
  white-space: nowrap;
  overflow: hidden;
}
.bcl-ok {
  color: #059669;
  font-weight: 600;
  font-size: 12.5px;
  white-space: nowrap;
  flex-shrink: 0;
}
.bcl-chip {
  padding: 1px 7px;
  border-radius: 9px;
  background: #f3f4f6;
  color: #6b7280;
  white-space: nowrap;
  flex-shrink: 0;
}
.bcl-chip--bad { background: #fef2f2; color: #dc2626; }
/* 「未判定 N」作为筛选开关 */
.bcl-chip--todo {
  border: 1px solid #e5e7eb;
  background: #fff;
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
}
.bcl-chip--todo:hover { border-color: #f59e0b; color: #b45309; }
.bcl-chip--todo.is-on {
  border-color: #f59e0b;
  background: #fffbeb;
  color: #b45309;
  font-weight: 500;
}
/* 一键自动判定：统计栏右侧主操作 */
.bcl-auto {
  margin-left: auto;
  flex-shrink: 0;
  padding: 3px 8px;
  border: 1px solid #3355c4;
  border-radius: 6px;
  background: #3355c4;
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  color: #fff;
  cursor: pointer;
  transition: background 0.15s;
}
.bcl-auto:hover { background: #2946a8; }
.bcl-auto:active { background: #213c92; }
.bcl-empty {
  margin: 14px 0;
  padding: 0 12px;
  font-size: 12px;
  color: #9ca3af;
  text-align: center;
}
.bcl-list { flex: 1; min-height: 0; overflow-y: auto; }
.bcl-row {
  /* 行已通栏（.bcl 抵消了侧栏内边距），文字对齐靠内边距：12px 通栏 + 原 4px 缩进 */
  padding: 8px 16px;
  border-bottom: 1px solid #e4eaf3;
  border-radius: 0;
  transition: background 0.15s;
}
.bcl-row:hover { background: #eaf0f8; }
.bcl-row.is-highlight {
  background: #e6efff;
  box-shadow: inset 2px 0 0 #2563eb;
}
/* 不可人工判定的项：更深一档 + 左侧竖条，压在浅蓝底上可辨 */
.bcl-row.is-locked,
.bcl-row.is-locked.is-highlight {
  background: #dde4ee;
  border-bottom-color: #cfd8e6;
  box-shadow: inset 3px 0 0 #b0b9c9;
}
.bcl-row.is-locked:hover { background: #d6deea; }
.bcl-row.is-locked .bcl-hint { color: #b3b9c2; }
.bcl-row.is-locked .bcl-mode,
.bcl-row.is-locked .bcl-edited { opacity: 0.6; }
.bcl-row:last-child { border-bottom: none; }
.bcl-row-hd {
  position: relative;
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 6px;
}
.bcl-name {
  /* 不撑满整行，让说明 icon 紧跟标题文字；过长时省略 */
  min-width: 0;
  font-size: 12.5px;
  font-weight: 500;
  color: #111827;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transition: color 0.15s;
}
.bcl-name:hover { color: #2563eb; text-decoration: underline; }
/* 暂不判定项标题不参与联动，保持默认光标与灰色 */
.bcl-name.is-locked { color: #9ca3af; cursor: default; }
.bcl-name.is-locked:hover { color: #9ca3af; }
/* 指标标题后的说明 icon：hover 展开检测方法 tooltip */
.bcl-info {
  position: relative;
  flex-shrink: 0;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: #e5e7eb;
  color: #6b7280;
  font-size: 9px;
  font-style: normal;
  line-height: 13px;
  text-align: center;
  cursor: pointer;
  user-select: none;
}
.bcl-info:hover { background: #3355c4; color: #fff; }
/* 说明 tooltip：锚定整行、宽度与行内容对齐，跟随滚动容器内容排布，不会被侧栏边框裁掉 */
.bcl-tip {
  display: none;
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 30;
  /* 详细说明可能较长：限高并在浮层内滚动，避免被侧栏裁切 */
  max-height: 280px;
  overflow-y: auto;
  padding: 8px 10px;
  border-radius: 8px;
  background: #1f2937;
  color: #d1d5db;
  font-size: 11px;
  font-weight: 400;
  line-height: 1.6;
  text-align: left;
  box-shadow: 0 4px 12px rgba(17, 24, 39, 0.25);
  pointer-events: none;
}
.bcl-info:hover + .bcl-tip { display: block; }
.bcl-tip b {
  display: block;
  margin-bottom: 2px;
  color: #fff;
  font-size: 11.5px;
}
.bcl-tip span { display: block; }
.bcl-edited {
  flex-shrink: 0;
  padding: 1px 5px;
  border-radius: 4px;
  background: #fffbeb;
  color: #b45309;
  font-size: 10.5px;
  white-space: nowrap;
}
.bcl-pass { margin-left: auto; flex-shrink: 0; }
/* 侧栏偏窄：结论按钮压缩内边距并强制单行，「不合格」不折行 */
.bcl-pass :deep(.pass-toggle-btn) {
  padding: 4px 9px;
  font-size: 12px;
  white-space: nowrap;
  word-break: keep-all;
  flex-shrink: 0;
}

/* 默认合格项：按钮保持正常配色（选中即绿），只是不可编辑 */
.bcl-pass :deep(.pass-toggle-btn:disabled) {
  opacity: 1;
  cursor: default;
}
.bcl-desc { margin: 3px 0 0; font-size: 11.5px; line-height: 1.5; color: #9ca3af; }
.bcl-hint { margin: 2px 0 0; font-size: 11.5px; color: #2563eb; }
</style>