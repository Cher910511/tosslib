<template>
  <div class="cp-mask" @click.self="emit('close')">
    <aside class="cp">
      <!-- 头部 -->
      <header class="cp-hd">
        <div>
          <h2 class="cp-title">组件遴选</h2>
          <p class="cp-sub">
            {{ software.name }} {{ software.version }} · 仅该软件 SBOM 中的组件，按 PURL 平铺去重
          </p>
        </div>
        <button type="button" class="cp-close" @click="emit('close')">×</button>
      </header>

      <!-- 统计 -->
      <section class="cp-stats">
        <span class="cp-stat">共 <b>{{ list.length }}</b></span>
        <span class="cp-stat cp-stat--muted">已入库 <b>{{ stats.asset }}</b></span>
        <span class="cp-stat cp-stat--run">治理中 <b>{{ stats.running }}</b></span>
        <span class="cp-stat cp-stat--ok">未治理 <b>{{ stats.none }}</b></span>
        <span class="cp-stat cp-stat--sel">已选 <b>{{ selected.length }}</b></span>
      </section>

      <!-- 搜索 + 筛选 -->
      <section class="cp-filter">
        <input v-model="keyword" class="cp-input" type="search" placeholder="搜索组件名称 / PURL" />
        <select v-model="depType" class="cp-select">
          <option value="">全部依赖类型</option>
          <option value="direct">直接依赖</option>
          <option value="transitive">间接依赖</option>
        </select>
        <select v-model="stateFilter" class="cp-select">
          <option value="">全部状态</option>
          <option value="none">未治理</option>
          <option value="running">治理中</option>
          <option value="asset">已入库</option>
        </select>
      </section>

      <!-- 快捷选择 -->
      <section class="cp-quick">
        <button type="button" class="cp-quick-btn" @click="pick('direct')">选择直接依赖</button>
        <button type="button" class="cp-quick-btn" @click="pick('core')">选择核心依赖</button>
        <button type="button" class="cp-quick-btn" @click="pick('risk')">选择风险组件</button>
        <button type="button" class="cp-quick-btn" @click="pick('all')">选择全部未治理</button>
        <button type="button" class="cp-quick-btn cp-quick-btn--ghost" @click="selectFiltered">按筛选全选</button>
        <button type="button" class="cp-quick-btn cp-quick-btn--ghost" @click="selected = []">清空</button>
      </section>

      <!-- 列表 -->
      <section class="cp-body">
        <table class="cp-table">
          <thead>
            <tr>
              <th class="cp-col-chk">
                <input type="checkbox" :checked="pageAllChecked" @change="togglePage($event.target.checked)" />
              </th>
              <th>组件名称</th>
              <th>版本</th>
              <th>依赖类型</th>
              <th>编程语言</th>
              <th>入库状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in paged" :key="c.purl">
              <td class="cp-col-chk">
                <input
                  type="checkbox"
                  :checked="isSelected(c.purl)"
                  :disabled="c.globalState === 'asset' || c.globalState === 'running'"
                  @change="toggleRow(c.purl, $event.target.checked)"
                />
              </td>
              <td class="cp-name" :title="c.purl">{{ c.name }}</td>
              <td>{{ c.version || '—' }}</td>
              <td>
                <span class="cp-tag" :class="c.depType === 'direct' ? 'cp-tag--direct' : ''">
                  {{ DEP_TYPE_LABEL[c.depType] }}
                </span>
              </td>
              <td>
                <span v-for="l in langsOf(c)" :key="l" class="cp-lang">{{ l }}</span>
                <span v-if="!langsOf(c).length" class="cp-muted">—</span>
              </td>
              <td>
                <span class="cp-state" :class="'is-' + c.globalState">{{ GLOBAL_STATE_LABEL[c.globalState] }}</span>
              </td>
            </tr>
            <tr v-if="!paged.length">
              <td colspan="6" class="cp-empty">当前筛选下没有组件</td>
            </tr>
          </tbody>
        </table>
      </section>

      <!-- 分页 -->
      <footer class="cp-pager">
        <span>共 {{ filtered.length }} 条 · 第 {{ page }} / {{ pageCount }} 页</span>
        <div class="cp-pager-actions">
          <button type="button" class="cp-btn" :disabled="page <= 1" @click="page -= 1">上一页</button>
          <button type="button" class="cp-btn" :disabled="page >= pageCount" @click="page += 1">下一页</button>
        </div>
      </footer>

      <!-- 底部提交 -->
      <div class="cp-bar">
        <span class="cp-bar-info">
          已选 <b>{{ selected.length }}</b> 个 · 可提交 <b>{{ selectableCount }}</b> 个
          <em v-if="blockedCount" class="cp-bar-hint">（{{ blockedCount }} 个已入库或治理中，不重复治理）</em>
        </span>
        <div class="cp-bar-actions">
          <button type="button" class="cp-btn" @click="emit('close')">取消</button>
          <button
            type="button"
            class="cp-btn cp-btn--primary"
            :disabled="!selectableCount"
            @click="submit"
          >提交组件治理</button>
        </div>
      </div>

      <p v-if="toast" class="cp-toast">{{ toast }}</p>
    </aside>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { sbomOf, withGlobalState, dedupeByPurl, recordReferences, GLOBAL_STATE_LABEL } from './data/componentSbom.js'
import { DEP_TYPE_LABEL } from './data/componentGovernanceData.js'
import { createTasks } from './data/componentTasks.js'

const props = defineProps({
  software: { type: Object, required: true },
})
const emit = defineEmits(['close', 'saved'])

/** 当前软件的 SBOM：树形 → 平铺，按 PURL 去重（同一组件多条依赖路径只保留一条） */
const list = computed(() => withGlobalState(dedupeByPurl(sbomOf(props.software))))

const keyword = ref('')
const depType = ref('')
const stateFilter = ref('')
const page = ref(1)
const pageSize = ref(20)
const selected = ref([])
const toast = ref('')

const stats = computed(() => {
  const all = list.value
  return {
    asset: all.filter((c) => c.globalState === 'asset').length,
    running: all.filter((c) => c.globalState === 'running').length,
    failed: all.filter((c) => c.globalState === 'failed').length,
    none: all.filter((c) => c.globalState === 'none').length,
  }
})

const filtered = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return list.value.filter((c) => {
    if (depType.value && c.depType !== depType.value) return false
    if (stateFilter.value && c.globalState !== stateFilter.value) return false
    if (kw && !c.name.toLowerCase().includes(kw) && !(c.purl || '').toLowerCase().includes(kw)) return false
    return true
  })
})

watch([keyword, depType, stateFilter], () => {
  page.value = 1
})

const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))
const paged = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

const selectedSet = computed(() => new Set(selected.value))
function isSelected(purl) {
  return selectedSet.value.has(purl)
}

const pageAllChecked = computed(
  () =>
    paged.value.length > 0 &&
    paged.value.every((c) => c.globalState !== 'none' || isSelected(c.purl)),
)

/** 选中的组件里真正可提交的（未治理）；已入库/治理中不重复治理 */
const selectableCount = computed(() => {
  const set = new Set(selected.value)
  return list.value.filter((c) => set.has(c.purl) && c.globalState === 'none').length
})
const blockedCount = computed(() => selected.value.length - selectableCount.value)

/** 编程语言标签：按组件生态映射（真实场景应由组件元数据给出） */
const LANG_BY_ECO = {
  maven: ['Java'],
  npm: ['JavaScript'],
  pypi: ['Python'],
  github: ['C/C++'],
  nuget: ['C#'],
  cargo: ['Rust'],
  golang: ['Go'],
}
function langsOf(c) {
  return LANG_BY_ECO[c.eco] || []
}

function toggleRow(purl, on) {
  const set = new Set(selected.value)
  if (on) set.add(purl)
  else set.delete(purl)
  selected.value = [...set]
}

function togglePage(on) {
  const set = new Set(selected.value)
  paged.value.forEach((c) => {
    if (c.globalState !== 'none') return
    if (on) set.add(c.purl)
    else set.delete(c.purl)
  })
  selected.value = [...set]
}

/** 按当前筛选全选（只选未治理） */
function selectFiltered() {
  const set = new Set(selected.value)
  filtered.value.forEach((c) => {
    if (c.globalState === 'none') set.add(c.purl)
  })
  selected.value = [...set]
}

/** 快捷选择：只勾选未治理组件 */
function pick(kind) {
  const pool = list.value.filter((c) => c.globalState === 'none')
  let picked = []
  if (kind === 'direct') picked = pool.filter((c) => c.depType === 'direct')
  else if (kind === 'core') picked = pool.filter((c) => c.depType === 'direct' || c.level <= 2)
  else if (kind === 'risk') picked = pool.filter((c) => c.riskLevel === 'high' || c.license === 'GPL-3.0')
  else if (kind === 'all') picked = pool
  selected.value = picked.map((c) => c.purl)
}

function showToast(msg) {
  toast.value = msg
  setTimeout(() => {
    toast.value = ''
  }, 2400)
}

/** 提交：只为未治理组件创建治理任务，已入库/治理中自动跳过（全局去重） */
function submit() {
  const picked = list.value.filter((c) => selected.value.includes(c.purl) && c.globalState === 'none')
  if (!picked.length) {
    showToast('所选组件均已在库或治理中，无需重复治理')
    return
  }
  recordReferences(picked, props.software)
  const { created, skipped } = createTasks(picked, props.software)
  emit('saved', { created, skipped })
  selected.value = []
  showToast(`已提交 ${created} 个组件进入治理队列${skipped ? `，跳过重复 ${skipped} 个` : ''}`)
}
</script>

<style scoped>
.cp-mask {
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: flex-end;
  background: rgba(17, 24, 39, 0.32);
  z-index: 60;
}
.cp {
  display: flex;
  flex-direction: column;
  width: min(760px, 96vw);
  height: 100%;
  background: #fff;
  box-shadow: -10px 0 32px rgba(15, 23, 42, 0.18);
}

/* 头部 */
.cp-hd {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-bottom: 1px solid #f0f2f4;
}
.cp-title { margin: 0; font-size: 16px; font-weight: 600; color: #111827; }
.cp-sub { margin: 4px 0 0; font-size: 12px; color: #9ca3af; }
.cp-close {
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 6px;
  background: transparent;
  font-size: 17px;
  color: #9ca3af;
  cursor: pointer;
}
.cp-close:hover { background: #f3f4f6; color: #374151; }

/* 统计 */
.cp-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  padding: 10px 18px;
  font-size: 12.5px;
  color: #6b7280;
}
.cp-stat b { margin-left: 2px; color: #111827; }
.cp-stat--ok b { color: #059669; }
.cp-stat--run b { color: #2563eb; }
.cp-stat--sel b { color: #da203e; }
.cp-stat--muted b { color: #6b7280; }

/* 筛选 */
.cp-filter {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 18px 10px;
}
.cp-input,
.cp-select {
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
.cp-input { flex: 1; min-width: 200px; }
.cp-input:focus,
.cp-select:focus { border-color: #da203e; }

/* 快捷选择 */
.cp-quick {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 0 18px 12px;
}
.cp-quick-btn {
  padding: 5px 11px;
  border: 1px solid #f3c9d2;
  border-radius: 6px;
  background: #fff5f7;
  font-family: inherit;
  font-size: 12px;
  color: #b02a44;
  cursor: pointer;
}
.cp-quick-btn:hover { background: #ffe9ee; }
.cp-quick-btn--ghost { border-color: #e0e4e9; background: #fff; color: #374151; }
.cp-quick-btn--ghost:hover { background: #f6f7f9; }

/* 列表 */
.cp-body { flex: 1; min-height: 0; overflow: auto; border-top: 1px solid #f5f6f8; }
.cp-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
.cp-table th,
.cp-table td {
  padding: 8px 10px;
  border-bottom: 1px solid #f5f6f8;
  text-align: left;
  white-space: nowrap;
}
.cp-table th {
  position: sticky;
  top: 0;
  z-index: 1;
  background: #fafbfc;
  font-weight: 500;
  color: #6b7280;
}
.cp-table tbody tr:hover { background: #fcfcfd; }
.cp-col-chk { width: 36px; }
.cp-name { font-weight: 500; color: #111827; }
.cp-muted { color: #9ca3af; }
.cp-empty { padding: 30px 0 !important; text-align: center !important; color: #9ca3af; }
.cp-tag { padding: 1px 7px; border-radius: 9px; background: #f3f4f6; color: #6b7280; font-size: 11px; }
.cp-tag--direct { background: #eff6ff; color: #2563eb; }
/* 编程语言标签 */
.cp-lang {
  display: inline-block;
  margin-right: 4px;
  padding: 1px 7px;
  border-radius: 9px;
  background: #f4f6f8;
  color: #4b5563;
  font-size: 11px;
}
.cp-risk { padding: 1px 7px; border-radius: 9px; font-size: 11px; }
.cp-risk.is-high { background: #fef2f2; color: #dc2626; }
.cp-risk.is-medium { background: #fffbeb; color: #b45309; }
.cp-risk.is-none { background: #f3f4f6; color: #6b7280; }
.cp-state { font-size: 11.5px; color: #9ca3af; }
.cp-state.is-asset { color: #6b7280; }
.cp-state.is-running { color: #2563eb; }
.cp-state.is-failed { color: #dc2626; }

/* 分页 */
.cp-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 18px;
  border-top: 1px solid #f5f6f8;
  font-size: 12px;
  color: #6b7280;
}
.cp-pager-actions { display: flex; gap: 8px; }

/* 底部 */
.cp-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 18px;
  border-top: 1px solid #eef0f3;
  background: #fff;
}
.cp-bar-info { font-size: 12.5px; color: #374151; }
.cp-bar-info b { color: #da203e; }
.cp-bar-hint { font-style: normal; font-size: 11.5px; color: #b45309; margin-left: 4px; }
.cp-bar-actions { display: flex; gap: 8px; }
.cp-btn {
  padding: 6px 14px;
  border: 1px solid #dfe3e8;
  border-radius: 6px;
  background: #fff;
  font-family: inherit;
  font-size: 12.5px;
  color: #374151;
  cursor: pointer;
}
.cp-btn:hover { background: #f9fafb; }
.cp-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.cp-btn--primary { border-color: #da203e; background: #da203e; color: #fff; }
.cp-btn--primary:hover { background: #c81c37; }

.cp-toast {
  position: absolute;
  right: 18px;
  bottom: 64px;
  margin: 0;
  padding: 7px 14px;
  border-radius: 8px;
  background: rgba(17, 24, 39, 0.88);
  color: #fff;
  font-size: 12px;
}
</style>
