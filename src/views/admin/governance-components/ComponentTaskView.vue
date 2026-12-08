<template>
  <div class="gov-page">
    <!-- ===== KPI 指标条（照抄软件治理首页） ===== -->
    <div class="gov-kpi">
      <div class="gov-kpi-item">
        <span class="gov-kpi-num">{{ kpi.total }}</span>
        <span class="gov-kpi-label">总计</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--warn">
        <span class="gov-kpi-num">{{ kpi.backup }}</span>
        <span class="gov-kpi-label">备份中</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--blue">
        <span class="gov-kpi-num">{{ kpi.scan }}</span>
        <span class="gov-kpi-label">扫描中</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--purple">
        <span class="gov-kpi-num">{{ kpi.review }}</span>
        <span class="gov-kpi-label">待审核</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--ok">
        <span class="gov-kpi-num">{{ kpi.stored }}</span>
        <span class="gov-kpi-label">已入库</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--orange">
        <span class="gov-kpi-num">{{ kpi.failed }}</span>
        <span class="gov-kpi-label">治理失败</span>
      </div>
    </div>

    <!-- ===== 治理流程步骤卡片 ===== -->
    <div class="gov-step-cards">
      <button
        v-for="(step, index) in steps"
        :key="step.key"
        type="button"
        class="gov-step-card"
        :class="{ 'is-active': activeStep === index }"
        @click="activeStep = index"
      >
        <span class="gov-step-card-num">{{ index + 1 }}</span>
        <span class="gov-step-card-body">
          <span class="gov-step-card-label">{{ step.label }}</span>
        </span>
      </button>
    </div>

    <!-- ===== 当前步骤内容 ===== -->
    <div class="gov-content">
      <div class="gov-content-hd">
        <div class="gov-content-info">
          <h2 class="gov-content-title">{{ steps[activeStep].label }}</h2>
          <span class="gov-content-desc">{{ steps[activeStep].description }}</span>
        </div>
        <div class="gov-content-actions">
          <button
            v-if="activeStep === 0"
            type="button"
            class="gov-btn gov-btn--primary"
            :disabled="!selected.length"
            @click="startBackup"
          >开始备份{{ selected.length ? `（${selected.length}）` : '' }}</button>
          <button type="button" class="gov-btn" @click="tickTasks">刷新进度</button>
        </div>
      </div>

      <!-- 筛选 -->
      <div class="gov-filter-bar">
        <label class="gov-filter-field">
          <span class="gov-filter-lbl">搜索</span>
          <input v-model="keyword" class="gov-input" type="search" placeholder="组件名称 / PURL / 来源软件" />
        </label>
      </div>

      <!-- 表格 -->
      <div class="gov-table-wrap">
        <table class="gov-table">
          <thead>
            <tr>
              <th v-if="activeStep === 0" class="col-chk">
                <input type="checkbox" :checked="allSelected" @change="toggleAll($event.target.checked)" />
              </th>
              <th>组件名称</th>
              <th>版本</th>
              <th>生态</th>
              <th>PURL</th>
              <th>来源软件</th>
              <th>提交人</th>
              <th>提交时间</th>
              <th>治理状态</th>
              <th>进度</th>
              <th class="col-op">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in paged" :key="t.id">
              <td v-if="activeStep === 0" class="col-chk">
                <input
                  type="checkbox"
                  :checked="selected.includes(t.id)"
                  :disabled="t.status !== 'backup'"
                  @change="toggleOne(t.id, $event.target.checked)"
                />
              </td>
              <td>{{ t.name }}</td>
              <td>{{ t.version }}</td>
              <td>{{ t.eco || '—' }}</td>
              <td class="gov-code">{{ t.purl || '—' }}</td>
              <td>
                <span v-if="t.softwareName">{{ t.softwareName }} {{ t.softwareVersion }}</span>
                <span v-else class="gov-muted">—</span>
              </td>
              <td>{{ t.submitter || '—' }}</td>
              <td class="gov-muted">{{ t.submittedAt || '—' }}</td>
              <td>
                <span class="gov-badge" :class="badgeOf(t.status)">{{ TASK_STATUS_LABEL[t.status] }}</span>
              </td>
              <td>
                <span class="gov-progress"><i :style="{ width: progressOf(t) + '%' }" /></span>
              </td>
              <td class="col-op">
                <button type="button" class="gov-link-sub" @click="openDetail(t)">详情</button>
                <button
                  v-if="t.status === 'scan'"
                  type="button"
                  class="gov-link-sub"
                  @click="advanceTask(t.id)"
                >开始扫描</button>
                <button
                  v-if="t.status === 'review'"
                  type="button"
                  class="gov-link-sub gov-link-sub--primary"
                  @click="advanceTask(t.id, true)"
                >审核通过</button>
              </td>
            </tr>
            <tr v-if="!paged.length">
              <td colspan="10" class="gov-empty">{{ emptyText }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分页 -->
      <div class="gov-pager">
        <span>共 {{ filtered.length }} 条 · 第 {{ page }} / {{ pageCount }} 页</span>
        <div class="gov-pager-actions">
          <button type="button" class="gov-btn" :disabled="page <= 1" @click="page -= 1">上一页</button>
          <button type="button" class="gov-btn" :disabled="page >= pageCount" @click="page += 1">下一页</button>
          <select v-model.number="pageSize" class="gov-select">
            <option :value="20">20 条 / 页</option>
            <option :value="50">50 条 / 页</option>
          </select>
        </div>
      </div>
    </div>

    <!-- ===== 详情抽屉 ===== -->
    <div v-if="detail" class="gov-drawer-mask" @click.self="detail = null">
      <aside class="gov-drawer">
        <header class="gov-drawer-hd">
          <h3 class="gov-drawer-title">{{ detail.name }} {{ detail.version }}</h3>
          <button type="button" class="gov-drawer-close" @click="detail = null">×</button>
        </header>

        <section class="gov-drawer-block">
          <h4 class="gov-drawer-block-title">基础信息</h4>
          <dl class="gov-kv">
            <div><dt>组件名称</dt><dd>{{ detail.name }}</dd></div>
            <div><dt>版本</dt><dd>{{ detail.version }}</dd></div>
            <div><dt>生态</dt><dd>{{ detail.eco || '—' }}</dd></div>
            <div><dt>PURL</dt><dd class="gov-code">{{ detail.purl || '—' }}</dd></div>
            <div><dt>许可证</dt><dd>{{ detail.license || '—' }}</dd></div>
            <div>
              <dt>依赖</dt>
              <dd>{{ detail.depType === 'direct' ? '直接依赖' : '间接依赖' }} · 层级 {{ detail.level }}</dd>
            </div>
          </dl>
        </section>

        <section class="gov-drawer-block">
          <h4 class="gov-drawer-block-title">来源软件</h4>
          <p class="gov-drawer-text">
            {{ detail.softwareName || '—' }} {{ detail.softwareVersion }} · 提交人 {{ detail.submitter || '—' }}
            · {{ detail.submittedAt || '—' }}
          </p>
        </section>

        <section class="gov-drawer-block">
          <h4 class="gov-drawer-block-title">治理进度</h4>
          <ol class="gov-steps">
            <li v-for="s in STEPS" :key="s.key" :class="stepState(s.key)">
              <span class="gov-step-dot" />
              <span class="gov-step-name">{{ s.label }}</span>
              <span class="gov-step-state">{{ stepStateText(s.key) }}</span>
            </li>
          </ol>
        </section>

        <section class="gov-drawer-block">
          <h4 class="gov-drawer-block-title">检测结果</h4>
          <dl class="gov-kv">
            <div><dt>漏洞扫描</dt><dd>{{ detected('vuln') }}</dd></div>
            <div><dt>许可证</dt><dd>{{ detail.license || '—' }}</dd></div>
            <div><dt>恶意代码</dt><dd>{{ detected('malware') }}</dd></div>
          </dl>
        </section>

        <section class="gov-drawer-block">
          <h4 class="gov-drawer-block-title">日志与审核记录</h4>
          <ul class="gov-logs">
            <li v-for="(l, i) in detail.logs" :key="i">{{ l.text }}</li>
          </ul>
        </section>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import {
  componentTasks,
  advanceTask,
  tickTasks,
  taskStats,
  TASK_STATUS,
  TASK_STATUS_LABEL,
} from './data/componentTasks.js'

/** 四个治理步骤：备份 → 扫描 → 审核 → 入库 */
const steps = [
  { key: 'backup', label: '组件备份', description: '备份并拉取组件源码包' },
  { key: 'scan', label: '组件扫描', description: '漏洞 / 许可证 / 恶意代码检测' },
  { key: 'review', label: '组件审核', description: '治理结果人工审核（含治理失败待重提）' },
  { key: 'stored', label: '组件入库', description: '审核通过，正式进入组件资产库' },
]

const activeStep = ref(0)
const keyword = ref('')
const page = ref(1)
const pageSize = ref(20)
const detail = ref(null)

/** 备份步骤的勾选：只有「待备份」任务可选，选中后点「开始备份」启动拉包 */
const selected = ref([])
const allSelected = computed(() => {
  const list = paged.value.filter((t) => t.status === TASK_STATUS.BACKUP)
  return list.length > 0 && list.every((t) => selected.value.includes(t.id))
})

function toggleOne(id, on) {
  const set = new Set(selected.value)
  if (on) set.add(id)
  else set.delete(id)
  selected.value = [...set]
}

function toggleAll(on) {
  const set = new Set(selected.value)
  paged.value.forEach((t) => {
    if (t.status !== TASK_STATUS.BACKUP) return
    if (on) set.add(t.id)
    else set.delete(t.id)
  })
  selected.value = [...set]
}

/** 开始备份：选中的「待备份」任务切到备份中并开始拉包 */
function startBackup() {
  const picked = componentTasks.value.filter(
    (t) => selected.value.includes(t.id) && t.status === TASK_STATUS.BACKUP,
  )
  picked.forEach((t) => {
    t.status = TASK_STATUS.BACKING
    t.progress = 0
    t.logs = [...t.logs, { at: '', text: '已选择开始备份，正在拉取组件源码包' }]
  })
  selected.value = []
}

/** KPI：总计 / 备份中 / 扫描中 / 待审核 / 已入库 / 治理失败 */
const kpi = computed(() => {
  const all = componentTasks.value
  const inStates = (arr) => all.filter((t) => arr.includes(t.status)).length
  return {
    total: all.length,
    backup: inStates(['backup', 'backing']),
    scan: inStates(['scan', 'scanning']),
    review: inStates([TASK_STATUS.REVIEW]),
    stored: inStates([TASK_STATUS.STORED]),
    failed: inStates([TASK_STATUS.FAILED]),
  }
})

/** 当前步骤对应的任务状态（治理失败并入审核步骤，便于重新提交） */
const STEP_STATES = [
  ['backup', 'backing'],
  ['scan', 'scanning'],
  ['review', 'failed'],
  ['stored'],
]

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const states = STEP_STATES[activeStep.value] || []
  return componentTasks.value.filter((t) => {
    if (!states.includes(t.status)) return false
    if (kw) {
      const hay = `${t.name} ${t.purl} ${t.softwareName}`.toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
})

watch([activeStep, keyword, pageSize], () => {
  page.value = 1
  selected.value = []
})

const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))
const paged = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

const emptyText = computed(() => {
  const map = ['暂无备份中的组件', '暂无扫描中的组件', '暂无待审核的组件', '暂无已入库的组件']
  return map[activeStep.value] || '暂无数据'
})

/** 状态徽标：与软件治理页同一套 badge 配色 */
function badgeOf(status) {
  if (status === TASK_STATUS.STORED) return 'badge--ok'
  if (status === TASK_STATUS.FAILED) return 'badge--fail'
  if (status === TASK_STATUS.REVIEW) return 'badge--warn'
  return 'badge--run'
}

function progressOf(t) {
  if (t.status === TASK_STATUS.STORED) return 100
  if (t.status === TASK_STATUS.BACKING || t.status === TASK_STATUS.SCANNING) return t.progress
  if (t.status === TASK_STATUS.SCAN || t.status === TASK_STATUS.REVIEW) return 100
  return 0
}

function openDetail(t) {
  detail.value = t
}

/* ===== 详情：四步治理流程 ===== */
const STEPS = [
  { key: 'backup', label: '备份拉包' },
  { key: 'scan', label: '组件扫描' },
  { key: 'review', label: '审核' },
  { key: 'stored', label: '正式入库' },
]

const ORDER = ['backup', 'backing', 'scan', 'scanning', 'review', 'stored']
const STEP_INDEX = { backup: 0, scan: 2, review: 4, stored: 5 }

function stepState(key) {
  const cur = detail.value?.status
  if (cur === TASK_STATUS.FAILED) return 'is-failed'
  const i = ORDER.indexOf(cur)
  const target = STEP_INDEX[key]
  if (i > target) return 'is-done'
  if (i === target) return 'is-active'
  if (key === 'backup' && i === 1) return 'is-active'
  if (key === 'scan' && i === 3) return 'is-active'
  return ''
}

function stepStateText(key) {
  const s = stepState(key)
  if (s === 'is-done') return '已完成'
  if (s === 'is-active') return '进行中'
  if (s === 'is-failed') return '失败'
  return '待处理'
}

function detected(kind) {
  const cur = detail.value?.status
  const done = cur === TASK_STATUS.REVIEW || cur === TASK_STATUS.STORED
  if (!done) return '未出结果'
  return kind === 'vuln' ? '未发现高危漏洞' : '未检出恶意代码'
}

/* 进度流转改为手动：点「刷新进度」调用 tickTasks，避免各步骤数据自动流失 */
</script>

<style scoped>
/* ============================================================
   照抄「软件治理」页：KPI 指标条 + 流程步骤卡片 + 内容区
   ============================================================ */
.gov-page {
  display: flex;
  flex-direction: column;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* ===== KPI 指标条 ===== */
.gov-kpi { display: flex; gap: 10px; margin-bottom: 16px; }
.gov-kpi-item {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #e5e7eb;
  min-height: 48px;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.gov-kpi-item:hover { box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05); }
.gov-kpi-num {
  font-size: 32px;
  font-weight: 700;
  color: #1f2937;
  font-variant-numeric: tabular-nums;
  min-width: 26px;
  line-height: 1;
}
.gov-kpi-label { font-size: 14px; color: #6b7280; white-space: nowrap; }
.gov-kpi-item--warn .gov-kpi-num { color: #d97706; }
.gov-kpi-item--blue .gov-kpi-num { color: #2563eb; }
.gov-kpi-item--purple .gov-kpi-num { color: #7c3aed; }
.gov-kpi-item--ok .gov-kpi-num { color: #da203e; }
.gov-kpi-item--orange .gov-kpi-num { color: #ea580c; }

/* ===== 步骤卡片 ===== */
.gov-step-cards { display: flex; gap: 0; margin-bottom: 16px; }
.gov-step-card {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 18px 24px;
  border: 1px solid #e5e7eb;
  background: #fff;
  cursor: pointer;
  font-family: inherit;
  text-align: left;
  position: relative;
  transition: all 0.15s;
}
.gov-step-card:first-child { border-radius: 8px 0 0 8px; }
.gov-step-card:last-child { border-radius: 0 8px 8px 0; }
.gov-step-card + .gov-step-card { margin-left: -1px; }
.gov-step-card:hover { border-color: #da203e; z-index: 1; }
.gov-step-card.is-active { border-color: #da203e; z-index: 2; }
.gov-step-card-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  font-size: 11px;
  font-weight: 700;
  background: #e5e7eb;
  color: #9ca3af;
  flex-shrink: 0;
  transition: all 0.2s;
}
.gov-step-card.is-active .gov-step-card-num { background: #da203e; color: #fff; }
.gov-step-card-body { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.gov-step-card-label { font-size: 14px; font-weight: 500; color: #374151; white-space: nowrap; }
.gov-step-card.is-active .gov-step-card-label { color: #da203e; font-weight: 600; }

/* ===== 内容区 ===== */
.gov-content { padding: 16px 18px; border: 1px solid #e5e7eb; border-radius: 8px; background: #fff; }
.gov-content-hd { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 14px; }
.gov-content-info { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.gov-content-title { margin: 0; font-size: 15px; font-weight: 600; color: #111827; }
.gov-content-desc { font-size: 12.5px; color: #9ca3af; }
.gov-content-actions { display: flex; gap: 8px; }

/* ===== 筛选栏 ===== */
.gov-filter-bar { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 14px; }
.gov-filter-field { display: flex; align-items: center; gap: 8px; }
.gov-filter-lbl { font-size: 13px; color: #6b7280; white-space: nowrap; }
.gov-select,
.gov-input {
  height: 32px;
  padding: 0 10px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #fff;
  font-family: inherit;
  font-size: 13px;
  color: #374151;
  outline: none;
}
.gov-input { width: 280px; }
.gov-select:focus,
.gov-input:focus { border-color: #da203e; }

/* ===== 表格 ===== */
.gov-table-wrap { overflow-x: auto; }
.gov-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.gov-table th {
  padding: 10px 14px;
  text-align: left;
  font-weight: 600;
  color: #374151;
  background: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
}
.gov-table td { padding: 10px 14px; border-bottom: 1px solid #f3f4f6; color: #374151; white-space: nowrap; }
.gov-table tbody tr:hover { background: #fafafa; }
.gov-table tbody tr:last-child td { border-bottom: none; }
.gov-code {
  display: inline-block;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: #6b7280;
}
.gov-muted { color: #9ca3af; }
.gov-empty { padding: 28px 0 !important; text-align: center !important; color: #9ca3af; }

/* ===== 徽标 ===== */
.gov-badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; white-space: nowrap; }
.badge--ok { background: #dcfce7; color: #16a34a; }
.badge--warn { background: #fef3c7; color: #d97706; }
.badge--fail { background: #fee2e2; color: #dc2626; }
.badge--run { background: #eff6ff; color: #2563eb; }

/* ===== 进度 ===== */
.gov-progress { display: block; width: 110px; height: 6px; border-radius: 3px; background: #f3f4f6; overflow: hidden; }
.gov-progress i { display: block; height: 100%; background: #2563eb; transition: width 0.3s; }

/* ===== 链接与按钮 ===== */
.gov-link-sub {
  padding: 0;
  margin-right: 12px;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 13px;
  color: #da203e;
  cursor: pointer;
}
.gov-link-sub:hover { text-decoration: underline; }
.gov-link-sub--primary { font-weight: 500; }
.col-op { text-align: right; white-space: nowrap; }
.gov-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 14px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #fff;
  font-family: inherit;
  font-size: 13px;
  color: #374151;
  cursor: pointer;
}
.gov-btn:hover { border-color: #da203e; color: #da203e; }
.gov-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.gov-btn:disabled:hover { border-color: #e5e7eb; color: #374151; }

/* ===== 分页 ===== */
.gov-pager { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 14px; font-size: 13px; color: #6b7280; }
.gov-pager-actions { display: flex; align-items: center; gap: 8px; }

/* ===== 详情抽屉 ===== */
.gov-drawer-mask { position: fixed; inset: 0; display: flex; justify-content: flex-end; background: rgba(17, 24, 39, 0.3); z-index: 40; }
.gov-drawer {
  display: flex;
  flex-direction: column;
  width: min(480px, 94vw);
  height: 100%;
  background: #fff;
  box-shadow: -8px 0 28px rgba(15, 23, 42, 0.16);
  overflow-y: auto;
}
.gov-drawer-hd {
  position: sticky;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 18px;
  border-bottom: 1px solid #e5e7eb;
  background: #fff;
}
.gov-drawer-title { margin: 0; font-size: 15px; font-weight: 600; color: #111827; }
.gov-drawer-close {
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 6px;
  background: transparent;
  font-size: 16px;
  color: #9ca3af;
  cursor: pointer;
}
.gov-drawer-close:hover { background: #f3f4f6; color: #374151; }
.gov-drawer-block { padding: 16px 18px; border-bottom: 1px solid #f3f4f6; }
.gov-drawer-block:last-child { border-bottom: none; }
.gov-drawer-block-title { margin: 0 0 10px; font-size: 13px; font-weight: 600; color: #374151; }
.gov-drawer-text { margin: 0; font-size: 13px; line-height: 1.7; color: #4b5563; }
.gov-kv { margin: 0; display: flex; flex-direction: column; gap: 10px; }
.gov-kv > div { display: flex; gap: 12px; font-size: 13px; }
.gov-kv dt { width: 88px; flex-shrink: 0; color: #9ca3af; }
.gov-kv dd { margin: 0; color: #374151; min-width: 0; word-break: break-all; }

/* ===== 四步流程 ===== */
.gov-steps { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
.gov-steps li { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #6b7280; }
.gov-step-dot { width: 8px; height: 8px; border-radius: 50%; background: #d1d5db; flex-shrink: 0; }
.gov-steps li.is-active .gov-step-dot { background: #2563eb; }
.gov-steps li.is-done .gov-step-dot { background: #16a34a; }
.gov-steps li.is-failed .gov-step-dot { background: #dc2626; }
.gov-step-name { flex: 1; color: #374151; }
.gov-step-state { font-size: 12px; color: #9ca3af; }

/* ===== 日志 ===== */
.gov-logs { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; color: #6b7280; }

@media (max-width: 1100px) {
  .gov-kpi { flex-wrap: wrap; }
  .gov-step-cards { flex-wrap: wrap; }
  .gov-step-card { flex: 1 1 45%; }
  .gov-input { width: 100%; }
}
.col-chk { width: 36px; text-align: center; }
.gov-btn--primary { background: #da203e; border-color: #da203e; color: #fff; }
.gov-btn--primary:hover { background: #b81830; border-color: #b81830; color: #fff; }
.gov-btn--primary:disabled { opacity: 0.4; cursor: not-allowed; }
.gov-btn--primary:disabled:hover { background: #da203e; border-color: #da203e; color: #fff; }
</style>