<template>
  <Teleport to="body">
    <div v-if="visible" class="bl-overlay" @click.self="close">
      <div class="bl-modal" role="dialog" aria-modal="true" aria-labelledby="bl-title">
        <header class="bl-hd">
          <div class="bl-hd-main">
            <h3 id="bl-title" class="bl-title">基线指标核查</h3>
          </div>
          <div class="bl-hd-side">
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
          <span v-if="stats.pending" class="bl-chip bl-chip--pending">{{ stats.pending }} 项待判定</span>
          <span v-if="allPassed" class="bl-chip bl-chip--ok">基线全部合格，可提交入库</span>
          <button
            v-if="!readonly"
            type="button"
            class="bl-oneclick"
            title="按扫描结论一键判定所有自动项为合格"
            @click="oneClickAuto"
          >一键判定自动项</button>
        </div>

        <div class="bl-body">
          <!-- 分类 Tab：按代码技术安全 / 合法合规 / 供应韧性切换，避免弹窗过长 -->
          <div class="bl-tabs">
            <span class="bl-tab is-active bl-tab--static">
              <span class="bl-tab-label">基线指标</span>
              <span class="bl-tab-count">{{ baselineRows.length }}</span>
            </span>
            <label class="bl-check">
              <input v-model="onlyTodo" type="checkbox" />
              <span>只看未判定</span>
            </label>
          </div>

          <section class="bl-group">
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
                  <tr>
                    <td class="bl-col-name">
                      <span class="bl-ind-name">{{ row.name }}</span>
                      <span class="bl-ind-desc" :title="row.method || row.desc">{{ row.desc }}</span>
                      <span v-if="row.hint" class="bl-ind-hint">{{ row.hint }}</span>
                    </td>
                    <td class="bl-col-mode">
                      <span class="bl-mode" :class="row.auto ? 'bl-mode--auto' : 'bl-mode--manual'">
                        {{ row.auto ? '自动' : '人工' }}
                      </span>
                      <span v-if="row.auto && row.engineName" class="bl-engine">{{ row.engineName }}</span>
                      <span v-if="row.auto && row.edited" class="bl-engine bl-edited">已人工改判</span>
                    </td>
                    <td class="bl-col-result">
                      <PassToggle
                        :model-value="row.result"
                        :disabled="readonly"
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
        </div>

        <footer class="bl-ft">
          <a
            class="bl-ft-scan"
            :href="scanDetailUrl"
            target="_blank"
            rel="noopener"
          >{{ item?.name }} {{ item?.version }} 扫描详情</a>
          <div class="bl-ft-actions">
            <button type="button" class="bl-btn" @click="close">取消</button>
            <button v-if="!readonly" type="button" class="bl-btn bl-btn--primary" @click="save">保存结果</button>
          </div>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { BASELINE_SPEC } from '../data/baselineSpec.js'
import { BASELINE_IDS, INDICATOR_CAPABILITY, engineOfConfig, nodeForCapabilityType } from '../data/scanEngines.js'
import PassToggle from './PassToggle.vue'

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
function scanHintOf(id, item) {
  if (!item) return ''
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
function autoResultOf(id, item) {
  if (!item) return 'pending'
  const done = (v) => Math.min(v || 0, 100) >= 100
  switch (id) {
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
      // 只有人工改判的结果与自动结论不一致时才提示「已人工改判」
      edited: !!autoResult && result !== 'pending' && result !== autoResult,
    }
  })
})

/** 基线行（参与合格统计与入库准入） */
const baselineRows = computed(() => rows.value)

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

/** 当前 Tab 展示的基线行（按筛选条件过滤） */
const activeRows = computed(() => {
  const items = baselineRows.value
  if (filterMode.value === 'todo') {
    return items.filter((r) => r.result !== 'pass')
  }
  return items
})

/**
 * 一键判定：把「自动判定项」按扫描结论批量置为合格。
 * 人工判定项不参与——必须逐项判定，避免一键糊弄失去治理意义。
 */
function oneClickAuto() {
  const now = new Date().toLocaleString('zh-CN')
  rows.value.forEach((r) => {
    if (!r.auto) return
    const rec = records[r.id]
    if (!rec || rec.result === 'pass') return
    rec.result = 'pass'
    rec.at = now
  })
}

/** 打开时把条目里的基线判定载入本地编辑态 */
watch(
  () => [props.visible, props.item],
  ([visible]) => {
    if (!visible || !props.item) return
    Object.keys(records).forEach((k) => delete records[k])
    const checks = props.item.baselineChecks || {}
    BASELINE_IDS.forEach((id) => {
      const c = checks[id] || {}
      const cap = INDICATOR_CAPABILITY[id] || {}
      const nodeKey = nodeForCapabilityType(cap.type)
      const engine = nodeKey ? engineOfConfig(props.item.scanConfig, nodeKey) : null
      const autoResult = cap.auto ? autoResultOf(id, props.item) : 'pending'
      records[id] = {
        // 已有判定（含人工改判）则沿用；自动项还没判过时，打开就按扫描结果给出结论
        result: c.result && c.result !== 'pending' ? c.result : autoResult,
        source: cap.auto ? 'auto' : 'manual',
        engine: cap.auto ? engine?.id || '' : '',
        edited: c.source === 'auto' && !!c.edited,
        at: c.at || '',
      }
    })
  },
  { immediate: true },
)

function onResultChange(id, value) {
  const rec = records[id]
  if (!rec) return
  rec.result = value
  // 是否「已人工改判」按与自动结论是否一致来定：改回去一致就不显示
  if (rec.source === 'auto') {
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
.bl-modal {
  display: flex;
  flex-direction: column;
  width: min(620px, calc(100vw - 32px));
  max-height: 62vh;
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
  border-bottom: 1px solid #f0f2f4;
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
  color: #9ca3af;
}
.bl-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  border-bottom: 1px solid #f0f2f4;
  background: #fcfcfd;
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
}
.bl-progress-labels.is-ok strong { color: #059669; }
.bl-progress-labels.is-bad strong { color: #dc2626; }
.bl-progress-labels.is-pending strong { color: #b45309; }
.bl-progress-divider {
  width: 1px;
  height: 16px;
  background: #eef0f3;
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
  border-color: #f3d3d7;
  background: #fdf6f7;
  color: #b03641;
}
.bl-chip--pending {
  border-color: #f2dfc0;
  background: #fffbf2;
  color: #9a6516;
}
.bl-chip--ok {
  border-color: #cfe8db;
  background: #f4fbf7;
  color: #2f7a55;
}
.bl-progress .bl-oneclick { margin-left: auto; }
.bl-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: #9ca3af;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
}
.bl-close:hover { background: #f3f4f6; color: #374151; }
.bl-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 6px 16px 12px;
}
.bl-group { margin-top: 12px; }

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
  accent-color: #da203e;
  cursor: pointer;
}
.bl-oneclick {
  padding: 5px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: #fff;
  color: #374151;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}
.bl-oneclick:hover:not(:disabled) { background: #f7f8fa; }
.bl-oneclick:disabled {
  border-color: #e5e7eb;
  color: #b8bec7;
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
  border-bottom-color: #da203e;
}
/* 静态标题：只保留选中态外观，不再是可切换的 tab */
.bl-tab--static { cursor: default; }
.bl-tab-label { white-space: nowrap; }
.bl-tab-count {
  padding: 0 6px;
  border: 1px solid #e8eaed;
  border-radius: 8px;
  background: #f7f8fa;
  color: #6b7280;
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.bl-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}
.bl-table th {
  padding: 6px 8px;
  border-bottom: 1px solid #eef0f3;
  font-size: 11.5px;
  font-weight: 500;
  color: #9ca3af;
  text-align: left;
}
.bl-table td {
  padding: 5px 8px;
  border-bottom: 1px solid #f5f6f8;
  vertical-align: top;
}
.bl-col-name { width: 58%; }
.bl-col-mode { width: 18%; }
.bl-col-result { width: 24%; white-space: nowrap; vertical-align: middle; }
/* 表格内按钮组压缩内边距，避免挤出结论列压到备注列 */
.bl-col-result :deep(.pass-toggle) { flex-wrap: nowrap; }
.bl-col-result :deep(.pass-toggle-btn) {
  padding: 4px 10px;
  font-size: 12px;
}
.bl-ind-name {
  display: block;
  font-size: 12.5px;
  color: #111827;
  font-weight: 500;
}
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
/* 底部左侧：当前软件与版本的扫描详情入口 */
.bl-ft-scan {
  font-size: 12px;
  color: #2563eb;
  text-decoration: none;
  white-space: nowrap;
}
.bl-ft-scan:hover { text-decoration: underline; }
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
  background: #da203e;
  border-color: #da203e;
  color: #fff;
}
.bl-btn--primary:hover { background: #c01b36; }
</style>
