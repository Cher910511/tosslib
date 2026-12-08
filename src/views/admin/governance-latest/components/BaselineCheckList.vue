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
    </div>

    <div class="bcl-list">
      <p v-if="!visibleRows.length" class="bcl-empty">该筛选下没有待判定指标</p>
      <article
        v-for="row in visibleRows"
        :key="row.id"
        class="bcl-row"
        :class="{ 'is-highlight': highlightId === row.id }"
        @click="emit('select', row.id)"
      >
        <div class="bcl-row-hd">
          <span class="bcl-name">{{ row.name }}</span>
          <span class="bcl-mode" :class="row.auto ? 'is-auto' : 'is-manual'">
            {{ row.auto ? '自动' : '人工' }}
          </span>
          <span v-if="row.edited" class="bcl-edited">已改判</span>
          <PassToggle
            class="bcl-pass"
            :model-value="row.result"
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
    const result = resultOf(spec.id)
    return {
      id: spec.id,
      name: spec.name,
      desc: spec.desc,
      auto: !!cap.auto,
      hint: scanHintOf(spec.id, props.item),
      result,
      edited: !!autoResult && result !== 'pending' && result !== autoResult,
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

defineExpose({ save, stats })
</script>

<style scoped>
.bcl { display: flex; flex-direction: column; min-height: 0; }
.bcl-stats {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 0;
  border-bottom: 1px solid #f5f6f8;
  font-size: 13px;
}
.bcl-ok { color: #059669; font-weight: 600; font-size: 13.5px; }
.bcl-chip { padding: 1px 7px; border-radius: 9px; background: #f3f4f6; color: #6b7280; }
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
.bcl-empty {
  margin: 14px 0;
  font-size: 12px;
  color: #9ca3af;
  text-align: center;
}
.bcl-list { flex: 1; min-height: 0; overflow-y: auto; }
.bcl-row {
  padding: 8px 4px;
  border-bottom: 1px solid #f5f6f8;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
}
.bcl-row:hover { background: #fafbfc; }
.bcl-row.is-highlight {
  background: #f5f9ff;
  box-shadow: inset 2px 0 0 #2563eb;
}
.bcl-row:last-child { border-bottom: none; }
.bcl-row-hd { display: flex; align-items: center; gap: 6px; }
.bcl-name {
  flex: 1;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 500;
  color: #111827;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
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
.bcl-pass { margin-left: auto; flex-shrink: 0; }
.bcl-desc { margin: 3px 0 0; font-size: 11.5px; line-height: 1.5; color: #9ca3af; }
.bcl-hint { margin: 2px 0 0; font-size: 11.5px; color: #2563eb; }
</style>