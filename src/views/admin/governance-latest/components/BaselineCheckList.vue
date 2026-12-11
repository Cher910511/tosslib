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
        :title="onlyTodo ? '显示全部指标' : '只看待判定'"
        @click="toggleTodo"
      >待判定 {{ stats.pending }}</button>
      <button type="button" class="bcl-auto" @click="judgeAll">一键自动判定</button>
    </div>

    <div class="bcl-list">
      <p v-if="!visibleRows.length" class="bcl-empty">该筛选下没有待判定指标</p>
      <article
        v-for="row in visibleRows"
        :key="row.id"
        class="bcl-row"
        :class="{ 'is-highlight': highlightId === row.id, 'is-locked': row.locked }"
        @click="emit('select', row.id)"
      >
        <div class="bcl-row-hd">
          <span class="bcl-name" :class="{ 'is-locked': row.locked }">{{ row.name }}</span>
          <span class="bcl-info">i</span>
          <span class="bcl-tip">
            <b>{{ row.name }}（{{ row.clause }}）</b>
            <span>检测方法：{{ row.method }}</span>
            <span v-if="row.tool">支持能力：{{ row.tool }}</span>
            <span v-if="row.locked">该项暂不开放人工判定{{ LOCKED_PASS.has(row.id) ? '，默认合格' : '' }}</span>
          </span>
          <span class="bcl-mode" :class="row.auto ? 'is-auto' : 'is-manual'">
            {{ row.auto ? '自动' : '人工' }}
          </span>
          <span v-if="row.locked" class="bcl-locked-chip">
            {{ LOCKED_PASS.has(row.id) ? '默认合格' : '暂不判定' }}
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
import { setBaselineResult, isBaselinePassed } from '../data/governanceStore.js'

const props = defineProps({
  item: { type: Object, default: null },
  /** 需要高亮的指标 id（与主区滚动联动） */
  highlightId: { type: String, default: '' },
})
const emit = defineEmits(['select', 'saved'])

/** 暂时置灰、维持「待判定」的检查项：判定按钮禁用，等待扫描能力接入后再开放 */
const LOCKED_PENDING = new Set(['bs-07', 'bs-08', 'bs-12'])
/** 置灰且默认「合格」的检查项：判定按钮禁用，结论直接按合格落库 */
const LOCKED_PASS = new Set(['bs-13', 'bs-14'])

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

/** 扫描结果提示：只展示结论表达不出来的具体数据 */
function scanHintOf(id, it) {
  if (!it) return ''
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
  // 置灰项结论固定，不读缓存与历史数据
  if (LOCKED_PASS.has(id)) return 'pass'
  if (LOCKED_PENDING.has(id)) return 'pending'
  if (records[id]) return records[id].result
  const it = props.item
  if (!it) return 'pending'
  const c = (it.baselineChecks || {})[id] || {}
  if (c.result && c.result !== 'pending') return c.result
  const cap = INDICATOR_CAPABILITY[id] || {}
  return cap.auto ? autoResultOf(id, it) : 'pending'
}

const rows = computed(() =>
  BASELINE_SPEC.map((spec) => {
    const cap = INDICATOR_CAPABILITY[spec.id] || {}
    const autoResult = cap.auto ? autoResultOf(spec.id, props.item) : ''
    const locked = LOCKED_PENDING.has(spec.id) || LOCKED_PASS.has(spec.id)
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

/** 只看待判定：点统计行的「待判定 N」切换 */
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
  // 置灰项不允许改判
  if (LOCKED_PASS.has(id) || LOCKED_PENDING.has(id)) return
  records[id] = { result: value }
  save()
}

/** 保存判定：写回治理软件并同步评估状态（由外层按钮调用） */
function save() {
  const it = props.item
  if (!it) return false
  BASELINE_IDS.forEach((id) => {
    setBaselineResult(it, id, { result: records[id]?.result || resultOf(id), by: '治理负责人' })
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
  let n = 0
  BASELINE_SPEC.forEach((spec) => {
    const cap = INDICATOR_CAPABILITY[spec.id] || {}
    if (!cap.auto) return
    // 置灰项不参与一键判定（结论已固定）
    if (LOCKED_PENDING.has(spec.id) || LOCKED_PASS.has(spec.id)) return
    const r = autoResultOf(spec.id, it)
    // 系统结论为待判定的也写回，清掉此前的人工改判
    records[spec.id] = { result: r }
    if (r !== 'pending') n += 1
  })
  save()
  return n
}

defineExpose({ save, stats, autoJudgeAll })

/** 一键自动判定（统计栏按钮）：自动化指标批量出结论并落库，人工指标保持待判定 */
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
/* 「待判定 N」作为筛选开关 */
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
  border-bottom: 1px solid #f5f6f8;
  border-radius: 0;
  cursor: pointer;
  transition: background 0.15s;
}
.bcl-row:hover { background: #fafbfc; }
.bcl-row.is-highlight {
  background: #f5f9ff;
  box-shadow: inset 2px 0 0 #2563eb;
}
/* 置灰项：整行通栏灰底，行间分割线加深一档保证在灰底上可见 */
.bcl-row.is-locked,
.bcl-row.is-locked.is-highlight {
  background: #f7f8fa;
  border-bottom-color: #e5e7eb;
  box-shadow: none;
}
.bcl-row.is-locked:hover { background: #f1f3f6; }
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
}
.bcl-name.is-locked { color: #9ca3af; }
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
  cursor: default;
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
.bcl-mode { flex-shrink: 0; padding: 1px 5px; border-radius: 4px; font-size: 10.5px; }
.bcl-mode.is-auto { background: #eff6ff; color: #2563eb; }
.bcl-mode.is-manual { background: #f3f4f6; color: #6b7280; }
.bcl-edited {
  flex-shrink: 0;
  padding: 1px 5px;
  border-radius: 4px;
  background: #fffbeb;
  color: #b45309;
  font-size: 10.5px;
}
/* 置灰项标识：暂不判定 / 默认合格 */
.bcl-locked-chip {
  flex-shrink: 0;
  padding: 1px 5px;
  border-radius: 4px;
  background: #eceef1;
  color: #9ca3af;
  font-size: 10.5px;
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
/* 自动/人工、默认合格、已改判等标签同样不折行 */
.bcl-mode,
.bcl-locked-chip,
.bcl-edited {
  white-space: nowrap;
  flex-shrink: 0;
}
/* 置灰项的合格/不合格按钮：整体压灰，选中态（含默认合格）也呈灰色 */
.bcl-pass :deep(.pass-toggle-btn:disabled) {
  opacity: 1;
  background: #f3f4f6;
  border-color: #e5e7eb;
  color: #b3b9c2;
  cursor: not-allowed;
}
.bcl-desc { margin: 3px 0 0; font-size: 11.5px; line-height: 1.5; color: #9ca3af; }
.bcl-hint { margin: 2px 0 0; font-size: 11.5px; color: #2563eb; }
</style>