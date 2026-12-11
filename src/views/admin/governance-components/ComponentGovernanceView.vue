<template>
  <div class="cg">
    <!-- 页头 -->
    <header class="cg-hd">
      <div>
        <h1 class="cg-title">
          <span class="cg-title-soft">{{ currentSoftware.name }} {{ currentSoftware.version }}</span>
          组件遴选
        </h1>
        <p class="cg-sub">
          列表仅包含该软件的依赖组件（已进行去重），勾选后提交组件治理，不影响软件本身入库。
          仅【未治理】组件可提交治理，已入库、治理中、已拒绝、已作废的组件不支持提交。
        </p>
      </div>
    </header>

    <!-- 筛选：Tab + 条件 -->
    <section class="cg-filter">
      <div class="cg-filter-hd">
        <span class="cg-filter-title">筛选信息</span>
        <button type="button" class="cg-filter-clear" @click="clearFilters">清空</button>
      </div>

      <div class="cg-filter-grid">
        <div class="cg-field">
          <label class="cg-label">组件名称</label>
          <input v-model="keyword" class="cg-input" type="search" placeholder="搜索组件名称" />
        </div>
        <div class="cg-field">
          <label class="cg-label">版本</label>
          <input v-model.trim="versionFilter" class="cg-input" type="text" placeholder="请输入版本号" />
        </div>
        <div class="cg-field">
          <label class="cg-label">依赖类型</label>
          <select v-model="depType" class="cg-select">
            <option value="">全部依赖类型</option>
            <option value="direct">直接依赖</option>
            <option value="transitive">间接依赖</option>
          </select>
        </div>
        <div class="cg-field">
          <label class="cg-label">入库状态</label>
          <select v-model="stateFilter" class="cg-select">
            <option value="">全部入库状态</option>
            <option value="none">未治理</option>
            <option value="running">治理中</option>
            <option value="asset">已入库</option>
            <option value="voided">已作废</option>
            <option value="rejected">已拒绝</option>
            <option value="removed">已出库</option>
          </select>
        </div>
      </div>
    </section>

    <!-- 表格 -->
    <section class="cg-table-wrap">
      <table class="cg-table">
        <thead>
          <tr>
            <th class="cg-col-check">
              <input
                type="checkbox"
                :checked="pageAllChecked"
                :indeterminate="pageSomeChecked"
                @change="togglePage($event.target.checked)"
              />
            </th>
            <th>组件名称</th>
            <th>版本</th>
            <th>组织编号</th>
            <th>PURL</th>
            <th>依赖类型</th>
            <th>入库状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in paged" :key="c.id" :class="{ 'is-selected': isSelected(c.id) }">
            <td class="cg-col-check">
              <input
                type="checkbox"
                :checked="isSelected(c.id)"
                :disabled="!selectable(c)"
                @change="toggleRow(c.id, $event.target.checked)"
              />
            </td>
            <td class="cg-name">{{ c.name }}</td>
            <td class="cg-ver">{{ c.version || '—' }}</td>
            <td class="cg-group" :title="c.group || ''">{{ c.group || '—' }}</td>
            <td class="cg-purl" :title="c.purl || ''">{{ c.purl || '—' }}</td>
            <td>
              <span class="cg-tag" :class="c.depType === 'direct' ? 'cg-tag--direct' : ''">
                {{ DEP_TYPE_LABEL[c.depType] }}
              </span>
            </td>
            <td>
              <span class="cg-state" :class="'is-' + c.globalState">{{ GLOBAL_STATE_LABEL[c.globalState] }}</span>
            </td>
          </tr>
          <tr v-if="!paged.length">
            <td colspan="7" class="cg-empty">当前筛选条件下没有组件</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- 分页 -->
    <footer class="cg-pager">
      <span class="cg-pager-info">共 {{ filtered.length }} 条</span>
      <div class="cg-pager-actions">
        <button type="button" class="cg-page-btn" :disabled="page <= 1" aria-label="上一页" @click="page -= 1">‹</button>
        <template v-for="(p, idx) in pageItems" :key="`${p}-${idx}`">
          <span v-if="p === '…'" class="cg-page-ellipsis">…</span>
          <button
            v-else
            type="button"
            class="cg-page-btn"
            :class="{ 'is-active': p === page }"
            @click="page = p"
          >{{ p }}</button>
        </template>
        <button type="button" class="cg-page-btn" :disabled="page >= pageCount" aria-label="下一页" @click="page += 1">›</button>
        <select v-model.number="pageSize" class="cg-page-size">
          <option :value="20">20 条 / 页</option>
          <option :value="50">50 条 / 页</option>
          <option :value="100">100 条 / 页</option>
        </select>
      </div>
    </footer>


    <!-- 底部固定操作栏 -->
    <div class="cg-bar">
      <div class="cg-bar-info">
        <span>已选择 <b>{{ confirmSummary.selected }}</b> 个组件</span>
        <span v-if="confirmSummary.asset" class="cg-bar-warn">
          其中 {{ confirmSummary.asset }} 个已入库，自动关联现有资产
        </span>
        <span v-if="confirmSummary.running" class="cg-bar-warn">
          其中 {{ confirmSummary.running }} 个治理中，关联现有任务
        </span>
        <span class="cg-bar-ok">可提交治理 {{ confirmSummary.selectable }} 个</span>
      </div>
      <div class="cg-bar-actions">
        <button type="button" class="cg-btn" @click="clearSelection">取消选择</button>
        <button
          type="button"
          class="cg-btn cg-btn--primary"
          :disabled="!confirmSummary.selectable"
          @click="submit"
        >提交组件治理</button>
      </div>
    </div>

    <!-- 提交二次确认 -->
    <div v-if="confirmVisible" class="cg-modal" @click.self="confirmVisible = false">
      <div class="cg-modal-box">
        <h3 class="cg-modal-title">确认提交组件治理？</h3>
        <p class="cg-modal-text">
          本次选择 <b>{{ confirmSummary.selected }}</b> 个组件进行治理，确认后将针对
          <b>{{ confirmSummary.selected }}</b> 个组件创建组件治理任务。
        </p>
        <div class="cg-modal-actions">
          <button type="button" class="cg-btn" @click="confirmVisible = false">取消</button>
          <button type="button" class="cg-btn cg-btn--primary" @click="confirmSubmit">确认提交</button>
        </div>
      </div>
    </div>

    <!-- 组件详情抽屉 -->
    <div v-if="detailComponent" class="cg-drawer-mask" @click.self="detailComponent = null">
      <aside class="cg-drawer">
        <header class="cg-drawer-hd">
          <h3 class="cg-drawer-title">{{ detailComponent.name }}</h3>
          <button type="button" class="cg-drawer-close" @click="detailComponent = null">×</button>
        </header>
        <dl class="cg-drawer-kv">
          <div><dt>组件名称</dt><dd>{{ detailComponent.name }}</dd></div>
          <div><dt>版本</dt><dd>{{ detailComponent.version || '—' }}</dd></div>
          <div><dt>生态</dt><dd>{{ detailComponent.eco || '—' }}</dd></div>
          <div><dt>PURL</dt><dd class="cg-drawer-mono">{{ detailComponent.purl || '—' }}</dd></div>
          <div><dt>许可证</dt><dd>{{ detailComponent.license || '—' }}</dd></div>
          <div>
            <dt>依赖类型</dt>
            <dd>{{ DEP_TYPE_LABEL[detailComponent.depType] }}</dd>
          </div>
          <div>
            <dt>漏洞</dt>
            <dd>{{ detailComponent.vulnCount ? detailComponent.vulnCount + ' 个' : '无' }}</dd>
          </div>
          <div><dt>入库状态</dt><dd>{{ GLOBAL_STATE_LABEL[detailComponent.globalState] }}</dd></div>
          <div><dt>当前依赖路径</dt><dd>{{ detailComponent.depPath }}</dd></div>
          <div>
            <dt>引用软件</dt>
            <dd>
              <span v-if="!detailComponent.references.length" class="cg-muted">暂无引用记录</span>
              <span
                v-for="r in detailComponent.references"
                :key="r.softwareId + r.softwareVersion"
                class="cg-ref-item"
              >{{ r.softwareName }} {{ r.softwareVersion }}</span>
            </dd>
          </div>
        </dl>
      </aside>
    </div>

    <p v-if="toast" class="cg-toast">{{ toast }}</p>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  sbomOf,
  withGlobalState,
  dedupeByPurl,
  recordReferences,
  GLOBAL_STATE_LABEL,
} from './data/componentSbom.js'
import { DEP_TYPE_LABEL } from './data/componentGovernanceData.js'
import { createTasks } from './data/componentTasks.js'

const route = useRoute()

/** 从扫描详情页带过来的软件上下文（缺失时按演示软件处理） */
const currentSoftware = computed(() => ({
  id: String(route.query.software || 'demo-sw'),
  name: String(route.query.name || '当前软件'),
  version: String(route.query.version || 'latest'),
  submitter: '治理负责人',
}))

/** 当前软件版本的 SBOM 组件（按 PURL 去重，并带全局入库/治理状态） */
const components = computed(() => withGlobalState(dedupeByPurl(sbomOf(currentSoftware.value))))

/** 可勾选状态：仅「未治理」；已入库、治理中、已拒绝、已作废均不支持提交 */
const SELECTABLE_STATES = ['none']
function selectable(c) {
  return SELECTABLE_STATES.includes(c.globalState)
}

const keyword = ref('')
const versionFilter = ref('')
const depType = ref('')
const stateFilter = ref('')
const page = ref(1)
const pageSize = ref(20)
const selectedIds = ref([])
const toast = ref('')

/** 软件范围统计：总数 / 已入库 / 治理中 / 未治理 / 本次已选 */
const stats = computed(() => {
  const list = components.value
  const selectedSet = new Set(selectedIds.value)
  return {
    total: list.length,
    asset: list.filter((c) => c.globalState === 'asset').length,
    running: list.filter((c) => c.globalState === 'running').length,
    none: list.filter((c) => c.globalState === 'none').length,
    selected: selectedIds.value.length,
    selectable: list.filter((c) => selectedSet.has(c.id) && selectable(c)).length,
  }
})

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const ver = versionFilter.value.trim().toLowerCase()
  const list = components.value.filter((c) => {
    // 已出库：不在遴选范围展示；已入库、已拒绝仍展示但不可勾选
    if (c.globalState === 'removed') return false
    if (stateFilter.value && c.globalState !== stateFilter.value) return false
    if (depType.value && c.depType !== depType.value) return false
    if (ver && !(c.version || '').toLowerCase().includes(ver)) return false
    if (kw && !c.name.toLowerCase().includes(kw)) return false
    return true
  })
  // 按状态轮转，首屏即可看到未治理/治理中/已入库/已作废
  return list
})

/** 清空筛选条件，回到第一页 */
function clearFilters() {
  keyword.value = ''
  versionFilter.value = ''
  depType.value = ''
  stateFilter.value = ''
  page.value = 1
}

watch(
  [keyword, versionFilter, depType, stateFilter, pageSize],
  () => {
    page.value = 1
  },
)

const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))

/** 页码序列：页数多时用省略号收拢，保留首尾与当前页附近 */
const pageItems = computed(() => {
  const total = pageCount.value
  const cur = page.value
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const items = [1]
  if (cur > 3) items.push('…')
  const start = Math.max(2, cur - 1)
  const end = Math.min(total - 1, cur + 1)
  for (let i = start; i <= end; i += 1) items.push(i)
  if (cur < total - 2) items.push('…')
  items.push(total)
  return items
})
const paged = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

const selectedSet = computed(() => new Set(selectedIds.value))
function isSelected(id) {
  return selectedSet.value.has(id)
}

const pageAllChecked = computed(
  () => paged.value.length > 0 && paged.value.every((c) => !selectable(c) || isSelected(c.id)),
)
const pageSomeChecked = computed(
  () => paged.value.some((c) => isSelected(c.id)) && !pageAllChecked.value,
)

/** 组件详情抽屉：展示组件自身信息 + 在当前软件中的依赖路径 + 引用软件 */
const detailComponent = ref(null)
function openDetail(c) {
  detailComponent.value = c
}

function toggleRow(id, on) {
  const set = new Set(selectedIds.value)
  if (on) set.add(id)
  else set.delete(id)
  selectedIds.value = [...set]
}

function togglePage(on) {
  const set = new Set(selectedIds.value)
  paged.value.forEach((c) => {
    if (!selectable(c)) return
    if (on) set.add(c.id)
    else set.delete(c.id)
  })
  selectedIds.value = [...set]
}

function clearSelection() {
  selectedIds.value = []
}

let toastTimer = null
function showToast(msg) {
  toast.value = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toast.value = ''
  }, 2600)
}

/** 提交前二次确认 */
const confirmVisible = ref(false)
const confirmSummary = computed(() => {
  const set = new Set(selectedIds.value)
  const picked = components.value.filter((c) => set.has(c.id))
  return {
    selected: picked.length,
    selectable: picked.filter((c) => c.globalState === 'none').length,
    asset: picked.filter((c) => c.globalState === 'asset').length,
    running: picked.filter((c) => c.globalState === 'running').length,
  }
})

function submit() {
  if (!selectedIds.value.length) return
  confirmVisible.value = true
}

/**
 * 确认提交：只为「未治理」组件创建治理任务
 * 已入库自动关联现有资产，治理中关联现有任务，两者都不重复创建。
 */
function confirmSubmit() {
  const picked = components.value.filter(
    (c) => selectedIds.value.includes(c.id) && c.globalState === 'none',
  )
  confirmVisible.value = false
  if (!picked.length) {
    showToast('所选组件均已在库或治理中，无需重新提交')
    return
  }
  recordReferences(picked, currentSoftware.value)
  const { created, skipped } = createTasks(picked, currentSoftware.value)
  selectedIds.value = []
  showToast(`已提交 ${created} 个组件进入治理队列${skipped ? `，跳过重复任务 ${skipped} 个` : ''}`)
}
</script>

<style scoped>
.cg {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-bottom: 64px;
}

/* ===== 页头 ===== */
.cg-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #111827;
}
/* 软件名称与版本：比标题更醒目 */
.cg-title-soft { font-size: 22px; font-weight: 700; color: #da203e; }
.cg-sub { margin: 6px 0 0; font-size: 12.5px; line-height: 1.7; color: #6b7280; max-width: 980px; }
.cg-soft { color: #111827; font-weight: 600; }

/* ===== 统计卡 ===== */
.cg-stats {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
}
.cg-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  border: 1px solid #eef0f3;
  border-left: 3px solid #d1d5db;
  border-radius: 10px;
  background: #fff;
}
.cg-stat-val { font-size: 20px; font-weight: 600; color: #111827; }
.cg-stat-lbl { font-size: 11.5px; color: #9ca3af; }
.cg-stat--ok { border-left-color: #10b981; }
.cg-stat--ok .cg-stat-val { color: #059669; }
.cg-stat--warn { border-left-color: #f59e0b; }
.cg-stat--warn .cg-stat-val { color: #b45309; }
.cg-stat--muted { border-left-color: #9ca3af; }
.cg-stat--muted .cg-stat-val { color: #6b7280; }
.cg-stat--pending { border-left-color: #2563eb; }
.cg-stat--pending .cg-stat-val { color: #2563eb; }
.cg-stat--selected { border-left-color: #da203e; }
.cg-stat--selected .cg-stat-val { color: #da203e; }

/* ===== 筛选 ===== */
.cg-filter {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 12px 14px;
  border: 1px solid #eef0f3;
  border-radius: 10px;
  background: #fff;
}
.cg-filter-hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.cg-filter-title { font-size: 15px; font-weight: 600; color: #111827; }
/* 筛选项卡片：标签在左、控件在右，一行三个 */
.cg-filter-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px 18px;
}
.cg-field {
  display: grid;
  grid-template-columns: 80px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.cg-label {
  font-size: 13px;
  font-weight: 500;
  color: #374151;
  text-align: left;
  white-space: nowrap;
}
.cg-filter-hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.cg-tabs { display: flex; gap: 18px; }
.cg-filter-clear {
  height: 28px;
  padding: 0 12px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  background: #fff;
  font-family: inherit;
  font-size: 12.5px;
  color: #374151;
  cursor: pointer;
}
.cg-filter-clear:hover { border-color: #da203e; color: #da203e; }
.cg-tab {
  padding: 6px 0;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  font-family: inherit;
  font-size: 12.5px;
  color: #6b7280;
  cursor: pointer;
}
.cg-tab:hover { color: #111827; }
.cg-tab.is-active { color: #111827; font-weight: 600; border-bottom-color: #da203e; }
.cg-input,
.cg-select {
  width: 100%;
  height: 36px;
  padding: 0 12px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  background: #fff;
  font-family: inherit;
  font-size: 13px;
  color: #111827;
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.cg-input::placeholder { color: #9ca3af; }
.cg-input:focus,
.cg-select:focus {
  border-color: #da203e;
  box-shadow: 0 0 0 2px rgba(218, 32, 62, 0.12);
}

/* ===== 表格 ===== */
.cg-table-wrap {
  border: 1px solid #eef0f3;
  border-radius: 10px;
  background: #fff;
  overflow: auto;
}
.cg-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.cg-table th,
.cg-table td {
  padding: 9px 10px;
  border-bottom: 1px solid #f5f6f8;
  text-align: left;
  white-space: nowrap;
}
.cg-table th {
  position: sticky;
  top: 0;
  background: #fafbfc;
  font-weight: 500;
  color: #6b7280;
  z-index: 1;
}
.cg-table tbody tr:hover { background: #fcfcfd; }
.cg-table tbody tr.is-selected { background: #fff8fa; }
.cg-col-check { width: 36px; }
.cg-num { text-align: center; }
.cg-name { font-weight: 500; color: #111827; }
/* 组件名称可点，打开详情抽屉 */
.cg-name-link {
  padding: 0;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 500;
  color: #111827;
  cursor: pointer;
}
.cg-name-link:hover { color: #da203e; text-decoration: underline; }
/* 组织编号（groupId） */
.cg-group {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #374151;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
}
.cg-ver { color: #374151; }
.cg-purl {
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #6b7280;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
}
.cg-muted { color: #9ca3af; }
.cg-empty { padding: 28px 0 !important; text-align: center !important; color: #9ca3af; }

.cg-tag { padding: 1px 7px; border-radius: 9px; background: #f3f4f6; color: #6b7280; font-size: 11px; }
.cg-tag--direct { background: #eff6ff; color: #2563eb; }
.cg-risk { padding: 1px 7px; border-radius: 9px; font-size: 11px; }
.cg-risk.is-high { background: #fef2f2; color: #dc2626; }
.cg-risk.is-medium { background: #fffbeb; color: #b45309; }
.cg-risk.is-none { background: #f3f4f6; color: #6b7280; }
/* 入库状态：标签样式 */
.cg-state {
  display: inline-block;
  padding: 1px 8px;
  border: 1px solid transparent;
  border-radius: 9px;
  font-size: 11.5px;
  white-space: nowrap;
}
.cg-state.is-none { color: #6b7280; background: #f3f4f6; border-color: #e5e7eb; }
.cg-state.is-running { color: #1d4ed8; background: #eff6ff; border-color: #bfdbfe; }
.cg-state.is-asset { color: #047857; background: #ecfdf5; border-color: #a7f3d0; }
.cg-state.is-voided { color: #7c3aed; background: #f5f3ff; border-color: #ddd6fe; }
.cg-state.is-rejected { color: #b91c1c; background: #fef2f2; border-color: #fecaca; }
.cg-state.is-removed { color: #92400e; background: #fffbeb; border-color: #fde68a; }
.cg-rec { padding: 1px 7px; border-radius: 9px; font-size: 11px; }
.cg-rec.is-recommend { background: #ecfdf5; color: #059669; }
.cg-rec.is-confirm { background: #fffbeb; color: #b45309; }
.cg-rec.is-skip { background: #f3f4f6; color: #9ca3af; }

/* ===== 分页 ===== */
.cg-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
  color: #6b7280;
}
.cg-pager-actions { display: flex; align-items: center; gap: 6px; }
.cg-page-btn {
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  background: #fff;
  font-family: inherit;
  font-size: 12px;
  color: #374151;
  cursor: pointer;
}
.cg-page-btn:hover:not(:disabled) { border-color: #da203e; color: #da203e; }
.cg-page-btn.is-active { border-color: #da203e; background: #fff1f3; color: #da203e; font-weight: 600; }
.cg-page-btn:disabled { color: #c7cbd1; cursor: not-allowed; }
.cg-page-ellipsis { padding: 0 4px; color: #9ca3af; }
.cg-page-size {
  height: 28px;
  padding: 0 8px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  background: #fff;
  font-family: inherit;
  font-size: 12px;
  color: #374151;
  outline: none;
}

/* ===== 底部操作条 ===== */
.cg-bar {
  position: fixed;
  left: 240px;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 20px;
  border-top: 1px solid #eef0f3;
  background: #fff;
  box-shadow: 0 -2px 10px rgba(17, 24, 39, 0.05);
  z-index: 20;
}
.cg-bar-info { display: flex; align-items: center; gap: 12px; font-size: 12.5px; color: #374151; }
.cg-bar-info b { color: #da203e; }
.cg-bar-warn { font-size: 11.5px; color: #b45309; }
.cg-bar-actions { display: flex; gap: 8px; }

.cg-btn {
  padding: 6px 14px;
  border: 1px solid #dfe3e8;
  border-radius: 6px;
  background: #fff;
  font-family: inherit;
  font-size: 12.5px;
  color: #374151;
  cursor: pointer;
}
.cg-btn:hover { background: #f9fafb; }
.cg-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.cg-btn--primary { border-color: #da203e; background: #da203e; color: #fff; }
.cg-btn--primary:hover { background: #c81c37; }

/* ===== 组件治理任务 ===== */
.cg-tasks {
  padding: 12px 14px;
  border: 1px solid #eef0f3;
  border-radius: 10px;
  background: #fff;
}
.cg-tasks-hd { display: flex; align-items: baseline; flex-wrap: wrap; gap: 10px; margin-bottom: 10px; }
.cg-tasks-title { margin: 0; font-size: 13.5px; font-weight: 600; color: #111827; }
.cg-tasks-sub { font-size: 11.5px; color: #9ca3af; }
.cg-tasks-stat { margin-left: auto; font-size: 11.5px; color: #6b7280; }
.cg-task-list { display: flex; flex-direction: column; gap: 8px; }
.cg-task {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 160px 96px;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid #f5f6f8;
}
.cg-task:last-child { border-bottom: none; }
.cg-task-main { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cg-task-name {
  font-size: 12.5px;
  font-weight: 500;
  color: #111827;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cg-task-ver { font-size: 11.5px; color: #6b7280; }
.cg-task-src { font-size: 11px; color: #9ca3af; }
.cg-task-status { padding: 1px 7px; border-radius: 9px; background: #f3f4f6; color: #6b7280; font-size: 11px; }
.cg-task-status.is-run { background: #eff6ff; color: #2563eb; }
.cg-task-status.is-warn { background: #fffbeb; color: #b45309; }
.cg-task-status.is-ok { background: #ecfdf5; color: #059669; }
.cg-task-status.is-bad { background: #fef2f2; color: #dc2626; }
.cg-task-bar { height: 6px; border-radius: 3px; background: #f1f3f5; overflow: hidden; }
.cg-task-bar i { display: block; height: 100%; background: #2563eb; transition: width 0.3s; }
.cg-task-actions { display: flex; justify-content: flex-end; }
.cg-task-ok { font-size: 11.5px; color: #059669; }

/* 表格文字按钮 */
.cg-link {
  padding: 0;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 12.5px;
  color: #2563eb;
  cursor: pointer;
}
.cg-link:hover { text-decoration: underline; }
.cg-bar-ok { font-size: 11.5px; color: #059669; }

/* 提交二次确认 */
.cg-modal {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(17, 24, 39, 0.35);
  z-index: 40;
}
.cg-modal-box {
  width: min(460px, calc(100vw - 32px));
  padding: 18px 20px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 18px 48px rgba(15, 23, 42, 0.22);
}
.cg-modal-title { margin: 0 0 10px; font-size: 15px; font-weight: 600; color: #111827; }
.cg-modal-text { margin: 0 0 16px; font-size: 12.5px; line-height: 1.75; color: #4b5563; }
.cg-modal-text b { color: #da203e; }
.cg-modal-actions { display: flex; justify-content: flex-end; gap: 8px; }

/* 组件详情抽屉 */
.cg-drawer-mask {
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: flex-end;
  background: rgba(17, 24, 39, 0.3);
  z-index: 40;
}
.cg-drawer {
  display: flex;
  flex-direction: column;
  width: min(420px, 92vw);
  height: 100%;
  background: #fff;
  box-shadow: -8px 0 28px rgba(15, 23, 42, 0.16);
  overflow-y: auto;
}
.cg-drawer-hd {
  position: sticky;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid #f0f2f4;
  background: #fff;
}
.cg-drawer-title { margin: 0; font-size: 15px; font-weight: 600; color: #111827; }
.cg-drawer-close {
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 6px;
  background: transparent;
  font-size: 16px;
  color: #9ca3af;
  cursor: pointer;
}
.cg-drawer-close:hover { background: #f3f4f6; color: #374151; }
.cg-drawer-kv { margin: 0; padding: 14px 16px; display: flex; flex-direction: column; gap: 12px; }
.cg-drawer-kv > div { display: flex; gap: 12px; font-size: 12.5px; }
.cg-drawer-kv dt { width: 96px; flex-shrink: 0; color: #9ca3af; }
.cg-drawer-kv dd { margin: 0; color: #374151; min-width: 0; word-break: break-all; }
.cg-drawer-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
.cg-ref-item {
  display: inline-block;
  margin: 0 6px 6px 0;
  padding: 1px 8px;
  border-radius: 9px;
  background: #f3f4f6;
  color: #6b7280;
  font-size: 11px;
}

.cg-toast {
  position: fixed;
  left: 50%;
  bottom: 76px;
  transform: translateX(-50%);
  margin: 0;
  padding: 8px 16px;
  border-radius: 8px;
  background: rgba(17, 24, 39, 0.88);
  color: #fff;
  font-size: 12.5px;
  z-index: 30;
}

@media (max-width: 1280px) {
  .cg-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (max-width: 900px) {
  .cg-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cg-bar { left: 0; }
  .cg-conds { margin-left: 0; }
  .cg-input { width: 100%; }
}
</style>
