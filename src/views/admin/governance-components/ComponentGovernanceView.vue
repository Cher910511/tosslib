<template>
  <div class="cg">
    <!-- 页头 -->
    <header class="cg-hd">
      <div>
        <h1 class="cg-title">组件遴选</h1>
        <p class="cg-sub">
          当前软件：<b class="cg-soft">{{ currentSoftware.name }} {{ currentSoftware.version }}</b>
          · 列表仅包含该软件 SBOM 中的依赖组件，勾选后提交组件治理，不影响软件本身入库。
        </p>
      </div>
    </header>

    <!-- 统计卡：范围＝当前软件版本 -->
    <section class="cg-stats">
      <div class="cg-stat">
        <span class="cg-stat-val">{{ stats.total }}</span>
        <span class="cg-stat-lbl">SBOM 组件总数</span>
      </div>
      <div class="cg-stat cg-stat--muted">
        <span class="cg-stat-val">{{ stats.asset }}</span>
        <span class="cg-stat-lbl">已入库</span>
      </div>
      <div class="cg-stat cg-stat--pending">
        <span class="cg-stat-val">{{ stats.running }}</span>
        <span class="cg-stat-lbl">治理中</span>
      </div>
      <div class="cg-stat cg-stat--ok">
        <span class="cg-stat-val">{{ stats.none }}</span>
        <span class="cg-stat-lbl">未治理</span>
      </div>
      <div class="cg-stat cg-stat--warn">
        <span class="cg-stat-val">{{ stats.failed }}</span>
        <span class="cg-stat-lbl">治理失败</span>
      </div>
      <div class="cg-stat cg-stat--selected">
        <span class="cg-stat-val">{{ stats.selected }}</span>
        <span class="cg-stat-lbl">本次已选择</span>
      </div>
    </section>

    <!-- 筛选：Tab + 条件 -->
    <section class="cg-filter">
      <div class="cg-tabs">
        <button
          v-for="t in TABS"
          :key="t.key"
          type="button"
          class="cg-tab"
          :class="{ 'is-active': activeTab === t.key }"
          @click="activeTab = t.key"
        >{{ t.label }}</button>
      </div>

      <div class="cg-conds">
        <input v-model="keyword" class="cg-input" type="search" placeholder="搜索组件名称 / PURL" />
        <select v-model="ecoFilter" class="cg-select">
          <option value="">全部生态</option>
          <option v-for="e in ecoOptions" :key="e" :value="e">{{ e }}</option>
        </select>
        <select v-model="depType" class="cg-select">
          <option value="">全部依赖类型</option>
          <option value="direct">直接依赖</option>
          <option value="transitive">间接依赖</option>
        </select>
        <select v-model="levelFilter" class="cg-select">
          <option value="">全部层级</option>
          <option value="1">一级</option>
          <option value="2">二级</option>
          <option value="3">三级及以上</option>
        </select>
        <select v-model="licenseFilter" class="cg-select">
          <option value="">全部许可证</option>
          <option v-for="l in licenseOptions" :key="l" :value="l">{{ l }}</option>
        </select>
        <select v-model="riskFilter" class="cg-select">
          <option value="">全部风险</option>
          <option value="high">有高危漏洞</option>
          <option value="has">有漏洞</option>
          <option value="none">无漏洞</option>
        </select>
        <select v-model="stateFilter" class="cg-select">
          <option value="">全部入库状态</option>
          <option value="asset">已入库</option>
          <option value="running">治理中</option>
          <option value="none">未治理</option>
          <option value="failed">治理失败</option>
        </select>
      </div>
    </section>

    <!-- 快捷选择：只勾选，不直接提交 -->
    <section class="cg-strategy">
      <span class="cg-strategy-lbl">快捷选择</span>
      <button type="button" class="cg-strategy-btn" @click="applyStrategy('basic')">选择直接依赖</button>
      <button type="button" class="cg-strategy-btn" @click="applyStrategy('core')">选择核心依赖（直接 + 一级间接）</button>
      <button type="button" class="cg-strategy-btn" @click="applyStrategy('risk')">选择风险组件</button>
      <button type="button" class="cg-strategy-btn" @click="applyStrategy('none')">选择全部未治理</button>
      <button type="button" class="cg-strategy-btn cg-strategy-btn--ghost" @click="selectFiltered">按当前筛选全选（跨页）</button>
      <button type="button" class="cg-strategy-btn cg-strategy-btn--ghost" @click="clearSelection">清空选择</button>
      <span class="cg-strategy-hint">筛选共 {{ filtered.length }} 条，已选 {{ selectedIds.length }} 条</span>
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
            <th>PURL</th>
            <th>依赖类型</th>
            <th class="cg-num">层级</th>
            <th>许可证</th>
            <th>漏洞风险</th>
            <th>入库状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in paged" :key="c.id" :class="{ 'is-selected': isSelected(c.id) }">
            <td class="cg-col-check">
              <input
                type="checkbox"
                :checked="isSelected(c.id)"
                :disabled="c.globalState === 'asset' || c.globalState === 'running'"
                @change="toggleRow(c.id, $event.target.checked)"
              />
            </td>
            <td class="cg-name">{{ c.name }}</td>
            <td class="cg-ver">{{ c.version || '—' }}</td>
            <td class="cg-purl" :title="c.purl || ''">{{ c.purl || '—' }}</td>
            <td>
              <span class="cg-tag" :class="c.depType === 'direct' ? 'cg-tag--direct' : ''">
                {{ DEP_TYPE_LABEL[c.depType] }}
              </span>
            </td>
            <td class="cg-num">{{ c.level }}</td>
            <td>{{ c.license || '—' }}</td>
            <td>
              <span v-if="c.vulnCount" class="cg-risk" :class="'is-' + c.riskLevel">{{ c.vulnCount }} 个</span>
              <span v-else class="cg-muted">—</span>
            </td>
            <td>
              <span class="cg-state" :class="'is-' + c.globalState">{{ GLOBAL_STATE_LABEL[c.globalState] }}</span>
            </td>
            <td>
              <button type="button" class="cg-link" @click="openDetail(c)">查看详情</button>
            </td>
          </tr>
          <tr v-if="!paged.length">
            <td colspan="10" class="cg-empty">当前筛选条件下没有组件</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- 分页 -->
    <footer class="cg-pager">
      <span class="cg-pager-info">共 {{ filtered.length }} 条 · 第 {{ page }} / {{ pageCount }} 页</span>
      <div class="cg-pager-actions">
        <button type="button" class="cg-btn" :disabled="page <= 1" @click="page -= 1">上一页</button>
        <button type="button" class="cg-btn" :disabled="page >= pageCount" @click="page += 1">下一页</button>
        <select v-model.number="pageSize" class="cg-select">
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
          本次共选择 <b>{{ confirmSummary.selected }}</b> 个组件，其中
          <b>{{ confirmSummary.selectable }}</b> 个可提交治理，
          {{ confirmSummary.asset }} 个已入库，{{ confirmSummary.running }} 个治理中。
          确认后将针对 {{ confirmSummary.selectable }} 个组件创建组件治理任务。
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
            <dd>{{ DEP_TYPE_LABEL[detailComponent.depType] }} · 层级 {{ detailComponent.level }}</dd>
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

const TABS = [
  { key: 'all', label: '全部组件' },
  { key: 'none', label: '未治理' },
  { key: 'running', label: '治理中' },
  { key: 'asset', label: '已入库' },
  { key: 'failed', label: '治理失败' },
]

const activeTab = ref('all')
const keyword = ref('')
const depType = ref('')
const levelFilter = ref('')
const licenseFilter = ref('')
const riskFilter = ref('')
const ecoFilter = ref('')
const stateFilter = ref('')
const page = ref(1)
const pageSize = ref(20)
const selectedIds = ref([])
const toast = ref('')

const licenseOptions = computed(() =>
  [...new Set(components.value.map((c) => c.license))].filter(Boolean).sort(),
)
const ecoOptions = computed(() =>
  [...new Set(components.value.map((c) => c.eco))].filter(Boolean).sort(),
)

/** 软件范围统计：总数 / 已入库 / 治理中 / 未治理 / 本次已选 */
const stats = computed(() => {
  const list = components.value
  const selectedSet = new Set(selectedIds.value)
  return {
    total: list.length,
    asset: list.filter((c) => c.globalState === 'asset').length,
    running: list.filter((c) => c.globalState === 'running').length,
    failed: list.filter((c) => c.globalState === 'failed').length,
    none: list.filter((c) => c.globalState === 'none').length,
    selected: selectedIds.value.length,
    selectable: list.filter((c) => selectedSet.has(c.id) && c.globalState === 'none').length,
  }
})

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return components.value.filter((c) => {
    if (activeTab.value !== 'all' && c.globalState !== activeTab.value) return false
    if (stateFilter.value && c.globalState !== stateFilter.value) return false
    if (ecoFilter.value && c.eco !== ecoFilter.value) return false
    if (depType.value && c.depType !== depType.value) return false
    if (levelFilter.value) {
      const lv = Number(levelFilter.value)
      if (lv === 3 ? c.level < 3 : c.level !== lv) return false
    }
    if (licenseFilter.value && c.license !== licenseFilter.value) return false
    if (riskFilter.value === 'high' && c.riskLevel !== 'high') return false
    if (riskFilter.value === 'has' && !c.vulnCount) return false
    if (riskFilter.value === 'none' && c.vulnCount) return false
    if (kw && !c.name.toLowerCase().includes(kw) && !(c.purl || '').toLowerCase().includes(kw)) return false
    return true
  })
})

watch(
  [activeTab, keyword, depType, levelFilter, licenseFilter, riskFilter, pageSize],
  () => {
    page.value = 1
  },
)

const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))
const paged = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

const selectedSet = computed(() => new Set(selectedIds.value))
function isSelected(id) {
  return selectedSet.value.has(id)
}

const pageAllChecked = computed(
  () => paged.value.length > 0 && paged.value.every((c) => c.assetState === 'asset' || isSelected(c.id)),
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
    if (c.assetState === ASSET_STATE.ASSET) return
    if (on) set.add(c.id)
    else set.delete(c.id)
  })
  selectedIds.value = [...set]
}

function clearSelection() {
  selectedIds.value = []
}

/** 按当前筛选条件全选（跨分页），只勾选未治理组件 */
function selectFiltered() {
  const set = new Set(selectedIds.value)
  filtered.value.forEach((c) => {
    if (c.globalState === 'none') set.add(c.id)
  })
  selectedIds.value = [...set]
  showToast(`已按当前筛选勾选未治理组件，共选 ${selectedIds.value.length} 个`)
}

/** 快捷选择：只勾选「未治理」组件，已入库/治理中不可重复提交 */
function applyStrategy(kind) {
  const pool = components.value.filter((c) => c.globalState === 'none')
  let list = []
  if (kind === 'basic') list = pool.filter((c) => c.depType === 'direct')
  else if (kind === 'core') list = pool.filter((c) => c.depType === 'direct' || c.level <= 2)
  else if (kind === 'risk') list = pool.filter((c) => c.riskLevel === 'high' || c.license === 'GPL-3.0')
  else if (kind === 'none') list = pool
  selectedIds.value = list.map((c) => c.id)
  showToast(`已勾选 ${list.length} 个未治理组件，可继续手动调整`)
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
.cg-title { margin: 0; font-size: 18px; font-weight: 600; color: #111827; }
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
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border: 1px solid #eef0f3;
  border-radius: 10px;
  background: #fff;
}
.cg-tabs { display: flex; gap: 18px; }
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
.cg-conds { display: flex; flex-wrap: wrap; gap: 8px; margin-left: auto; }
.cg-input,
.cg-select {
  height: 30px;
  padding: 0 10px;
  border: 1px solid #e0e4e9;
  border-radius: 6px;
  background: #fff;
  font-family: inherit;
  font-size: 12.5px;
  color: #374151;
  outline: none;
}
.cg-input { width: 220px; }
.cg-input:focus,
.cg-select:focus { border-color: #da203e; }

/* ===== 快捷策略 ===== */
.cg-strategy {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border: 1px solid #eef0f3;
  border-radius: 10px;
  background: #fcfcfd;
}
.cg-strategy-lbl { font-size: 12px; color: #6b7280; }
.cg-strategy-btn {
  padding: 5px 12px;
  border: 1px solid #f3c9d2;
  border-radius: 6px;
  background: #fff5f7;
  font-family: inherit;
  font-size: 12px;
  color: #b02a44;
  cursor: pointer;
}
.cg-strategy-btn:hover { background: #ffe9ee; }
.cg-strategy-btn--ghost {
  border-color: #e0e4e9;
  background: #fff;
  color: #374151;
}
.cg-strategy-btn--ghost:hover { background: #f6f7f9; }
.cg-strategy-hint { margin-left: auto; font-size: 11.5px; color: #9ca3af; }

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
.cg-state { font-size: 11.5px; }
.cg-state.is-asset { color: #6b7280; }
.cg-state.is-pending { color: #2563eb; }
.cg-state.is-none { color: #9ca3af; }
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
.cg-pager-actions { display: flex; align-items: center; gap: 8px; }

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
