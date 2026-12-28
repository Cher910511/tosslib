<template>
  <div class="shelf-page">
    <div class="shelf-tabs" role="tablist" aria-label="出入库类型">
      <button
        type="button"
        role="tab"
        class="shelf-tab"
        :class="{ 'is-active': activeTab === 'software' }"
        :aria-selected="activeTab === 'software'"
        @click="setTab('software')"
      >
        软件
      </button>
      <button
        type="button"
        role="tab"
        class="shelf-tab"
        :class="{ 'is-active': activeTab === 'component' }"
        :aria-selected="activeTab === 'component'"
        @click="setTab('component')"
      >
        组件
      </button>
    </div>

    <!-- 筛选信息 -->
    <section class="shelf-card shelf-filter-card">
      <header class="shelf-card-head">
        <button
          type="button"
          class="shelf-card-title-btn"
          :aria-expanded="filterOpen"
          @click="filterOpen = !filterOpen"
        >
          <span class="shelf-card-caret" :class="{ 'is-open': filterOpen }" aria-hidden="true" />
          <span class="shelf-card-title">筛选信息</span>
        </button>
        <div class="shelf-card-actions">
          <button v-if="activeTab === 'software' && inspectionAdmin" class="shelf-btn shelf-btn--primary"
            :disabled="!canStartBatchInspection" :title="inspectionSelectionHint" @click="openBatchInspection">提交治理巡检</button>

          <button
            type="button"
            class="shelf-btn shelf-btn--ghost"
            :disabled="!selectedIds.length"
            @click="openBatchShelfDialog('已入库')"
          >
            批量入库
          </button>
          <button
            type="button"
            class="shelf-btn shelf-btn--ghost"
            :disabled="!selectedIds.length"
            @click="openBatchShelfDialog('已出库')"
          >
            批量出库
          </button>
          <button type="button" class="shelf-btn shelf-btn--outline" @click="clearFilter">清空</button>
          <button type="button" class="shelf-btn shelf-btn--primary" @click="doFilter">筛选</button>
        </div>
      </header>
      <div v-show="filterOpen" class="shelf-filter-body">
        <!-- 软件筛选 -->
        <div v-if="activeTab === 'software'" class="shelf-filter-grid shelf-filter-grid--software">
          <div class="shelf-field">
            <label class="shelf-label">软件名称</label>
            <input
              v-model="swFilters.name"
              type="text"
              class="shelf-input"
              placeholder="请输入内容"
              @keyup.enter="doFilter"
            >
          </div>
          <div class="shelf-field">
            <label class="shelf-label">软件版本</label>
            <input
              v-model="swFilters.version"
              type="text"
              class="shelf-input"
              placeholder="请输入软件版本"
              @keyup.enter="doFilter"
            >
          </div>
          <div class="shelf-field">
            <label class="shelf-label">编程语言</label>
            <SearchSelect v-model="swFilters.lang" class="shelf-select" :options="langOptions" all-label="请输入" />
          </div>
          <div class="shelf-field">
            <label class="shelf-label">有无漏洞</label>
            <SearchSelect v-model="swFilters.vuln" class="shelf-select" :options="VULN_OPTIONS" all-label="请输入" />
          </div>
          <div class="shelf-field">
            <label class="shelf-label">行业分类</label>
            <SearchSelect v-model="swFilters.industry" class="shelf-select" :options="industryOptions" all-label="请输入" />
          </div>
          <div class="shelf-field">
            <label class="shelf-label">出入库状态</label>
            <SearchSelect v-model="swFilters.shelf" class="shelf-select" :options="SHELF_OPTIONS" all-label="请选择" />
          </div>
          <div class="shelf-field">
            <label class="shelf-label">数据来源</label>
            <SearchSelect v-model="swFilters.source" class="shelf-select" :options="SOURCE_OPTIONS" all-label="全部来源" aria-label="数据来源" />
          </div>
        </div>
        <!-- 组件筛选 -->
        <div v-else class="shelf-filter-grid shelf-filter-grid--component">
          <div class="shelf-field">
            <label class="shelf-label">组件名称</label>
            <input
              v-model="compFilters.name"
              type="text"
              class="shelf-input"
              placeholder="请输入"
              @keyup.enter="doFilter"
            >
          </div>
          <div class="shelf-field">
            <label class="shelf-label">组件版本</label>
            <input
              v-model="compFilters.version"
              type="text"
              class="shelf-input"
              placeholder="请输入"
              @keyup.enter="doFilter"
            >
          </div>
          <div class="shelf-field">
            <label class="shelf-label">编程语言</label>
            <SearchSelect v-model="compFilters.lang" class="shelf-select" :options="langOptions" all-label="请选择" />
          </div>
          <div class="shelf-field">
            <label class="shelf-label">出入库状态</label>
            <SearchSelect v-model="compFilters.shelf" class="shelf-select" :options="SHELF_OPTIONS" all-label="请选择" />
          </div>
        </div>
      </div>
    </section>

    <!-- 列表 -->
    <section class="shelf-card shelf-table-card">
      <header class="shelf-card-head shelf-card-head--table">
        <h2 class="shelf-card-title shelf-card-title--static">{{ listTitle }}</h2>
        <span v-if="activeTab === 'software' && inspectionAdmin && selectedIds.length && !canStartBatchInspection" class="shelf-muted" role="status">{{ inspectionSelectionHint }}</span>
      </header>
      <div v-if="activeTab==='software'" class="shelf-select-bar">
        <span>已选 {{ selectedIds.length }} 条<span v-if="selectedIds.length" class="shelf-muted">，其中 {{ eligibleInspectionRows.length }} 条可提交巡检</span></span>
        <button type="button" class="shelf-op" :disabled="!filteredList.length || allFilteredSelected" @click="selectFilteredResults">全选全部筛选结果（{{ filteredList.length }} 条）</button>
        <button v-if="selectedIds.length" type="button" class="shelf-op" @click="selectedIds=[]">清空选择</button>
      </div>
      <div class="shelf-table-wrap">
        <!-- 软件表 -->
        <table v-if="activeTab === 'software'" class="shelf-table">
          <thead>
            <tr>
              <th class="shelf-th-chk">
                <input
                  type="checkbox"
                  :checked="isAllSelected"
                  :indeterminate.prop="isIndeterminate"
                  aria-label="全选当前页"
                  @change="toggleAll"
                >
              </th>
              <th>软件名称</th>
              <th>软件版本</th>
              <th>评分</th>
              <th>发布时间</th>
              <th>行业分类</th>
              <th>漏洞数</th>
              <th>开发商</th>
              <th>编程语言</th>
              <th>数据来源</th>
              <th>出入库状态</th>
              <th v-if="inspectionAdmin">巡检状态</th>
              <th>评审意见</th>
              <th class="shelf-th-op">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in paginatedList" :key="row.id">
              <td class="shelf-td-chk">
                <input
                  type="checkbox"
                  :checked="selectedIds.includes(row.id)"
                  :aria-label="`选择 ${row.name}`"
                  :title="activeRound(row) ? '该版本巡检中，不能重复提交，请点击查看巡检继续处理' : !isShelfOnline(row) ? '该版本已出库，不能提交治理巡检' : '选择该版本'"
                  @change="toggleItem(row.id)"
                >
              </td>
              <td>
                <span class="shelf-name-cell">{{ row.name }}</span>
              </td>
              <td class="shelf-version-cell">{{ row.version }}</td>
              <td>
                <span v-if="row.score != null" class="shelf-score">
                  <span class="shelf-score-gauge" aria-hidden="true" />
                  {{ row.score }}
                </span>
                <span v-else class="shelf-score shelf-score--empty">--</span>
              </td>
              <td class="shelf-muted">{{ row.publishTime }}</td>
              <td>{{ row.industry }}</td>
              <td>
                <span
                  class="shelf-vuln"
                  :class="{ 'shelf-vuln--zero': row.vulnCount === 0, 'shelf-vuln--risk': row.vulnCount > 0 }"
                >
                  {{ row.vulnCount }}
                </span>
              </td>
              <td class="shelf-dev" :title="row.developer">{{ row.developer }}</td>
              <td><span class="shelf-lang">{{ row.lang }}</span></td>
              <td>{{ row.dataSource }}</td>
              <td>
                <span
                  class="shelf-status-tag"
                  :class="isShelfOnline(row) ? 'shelf-status-tag--online' : 'shelf-status-tag--offline'"
                >
                  {{ getShelfLabel(row) }}
                </span>
              </td>
              <td v-if="inspectionAdmin" :title="activeRound(row) ? '该版本已有进行中的巡检任务（' + activeRound(row).status + '），不能重复提交，请点击查看巡检继续处理' : ''">
                <span v-if="activeRound(row)" class="shelf-status-tag shelf-status-tag--inspection">巡检中</span>
                <span v-else class="shelf-muted">—</span>
              </td>
              <td class="shelf-opinion-cell">
                <span v-if="row.reviewOpinion" class="shelf-opinion-text shelf-opinion-link" :title="row.reviewOpinion" @click="openOpinionHistory(row)">{{ row.reviewOpinion }}</span>
                <span v-else class="shelf-opinion-empty" @click="openOpinionHistory(row)">—</span>
              </td>
              <td class="shelf-td-op">
                <button
                  type="button"
                  class="shelf-op"
                  :class="{ 'shelf-op--off': isShelfOnline(row) }"
                  @click="openShelfDialog(row)"
                >
                  {{ shelfActionLabel(row) }}
                </button>
                <button v-if="inspectionAdmin && isShelfOnline(row)" type="button" class="shelf-op"
                  @click="activeRound(row) ? router.push({name:'governance-inspection',query:{user:inspectionActor.id}}) : openInspection([row])">
                  {{ activeRound(row) ? '查看巡检' : '治理巡检' }}
                </button>
                <button type="button" class="shelf-op" @click="inspectionHistoryRow=row">治理历史</button>

              </td>
            </tr>
          </tbody>
        </table>

        <!-- 组件表 -->
        <table v-else class="shelf-table">
          <thead>
            <tr>
              <th class="shelf-th-chk">
                <input
                  type="checkbox"
                  :checked="isAllSelected"
                  :indeterminate.prop="isIndeterminate"
                  aria-label="全选当前页"
                  @change="toggleAll"
                >
              </th>
              <th>组件名称</th>
              <th>组件版本</th>
              <th>组织编号</th>
              <th>编程语言</th>
              <th>开源许可证</th>
              <th>出入库状态</th>
              <th>评审意见</th>
              <th class="shelf-th-op">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in paginatedList" :key="row.id">
              <td class="shelf-td-chk">
                <input
                  type="checkbox"
                  :checked="selectedIds.includes(row.id)"
                  :aria-label="`选择 ${row.name}`"
                  @change="toggleItem(row.id)"
                >
              </td>
              <td class="shelf-comp-name">{{ row.name }}</td>
              <td>
                <button type="button" class="shelf-ver-link" @click="onComponentVersionClick(row)">
                  {{ row.version }}
                </button>
              </td>
              <td class="shelf-group">{{ row.groupId }}</td>
              <td><span class="shelf-lang-badge">{{ row.lang }}</span></td>
              <td>{{ row.license }}</td>
              <td>
                <span
                  class="shelf-status-tag"
                  :class="isShelfOnline(row) ? 'shelf-status-tag--online' : 'shelf-status-tag--offline'"
                >
                  {{ getShelfLabel(row) }}
                </span>
              </td>
              <td class="shelf-opinion-cell">
                <span v-if="row.reviewOpinion" class="shelf-opinion-text shelf-opinion-link" :title="row.reviewOpinion" @click="openOpinionHistory(row)">{{ row.reviewOpinion }}</span>
                <span v-else class="shelf-opinion-empty" @click="openOpinionHistory(row)">—</span>
              </td>
              <td class="shelf-td-op">
                <button
                  type="button"
                  class="shelf-op"
                  :class="{ 'shelf-op--off': isShelfOnline(row) }"
                  @click="openShelfDialog(row)"
                >
                  {{ shelfActionLabel(row) }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <footer class="shelf-footer">
        <span class="shelf-total">共计{{ filteredList.length }}条</span>
        <div class="shelf-pager">
          <button
            type="button"
            class="shelf-page-btn"
            :disabled="page <= 1"
            aria-label="上一页"
            @click="page = Math.max(1, page - 1)"
          >
            ‹
          </button>
          <template v-for="(p, idx) in pageItems" :key="`${p}-${idx}`">
            <span v-if="p === '…'" class="shelf-page-ellipsis">…</span>
            <button
              v-else
              type="button"
              class="shelf-page-btn"
              :class="{ 'is-active': p === page }"
              @click="page = p"
            >
              {{ p }}
            </button>
          </template>
          <button
            type="button"
            class="shelf-page-btn"
            :disabled="page >= totalPages"
            aria-label="下一页"
            @click="page = Math.min(totalPages, page + 1)"
          >
            ›
          </button>
          <label class="shelf-page-size">
            <span class="visually-hidden">每页条数</span>
            <SearchSelect v-model="pageSize" class="shelf-page-select" :options="PAGE_SIZE_OPTIONS" number />
          </label>
        </div>
      </footer>
    </section>

    <div v-if="toastMsg" class="shelf-toast" :class="toastType" role="status">
      {{ toastMsg }}
    </div>

    <!-- 单条出入库操作对话框 -->
    <div v-if="showShelfModal" class="shelf-overlay" @click.self="showShelfModal = false">
      <div class="shelf-modal" role="dialog" aria-modal="true" aria-labelledby="shelf-modal-title">
        <h3 id="shelf-modal-title" class="shelf-modal-title">
          {{ shelfTarget ? (isShelfOnline(shelfTarget) ? '确认出库' : '确认入库') : '' }}
        </h3>
        <p class="shelf-modal-desc">
          确定将 <strong>{{ shelfTarget?.name }} {{ shelfTarget?.version }}</strong> {{ isShelfOnline(shelfTarget) ? '出库' : '入库' }}？请填写评审意见：
        </p>
        <textarea
          v-model="shelfOpinion"
          class="shelf-textarea"
          rows="4"
          placeholder="请输入评审意见（必填）"
        ></textarea>
        <div class="shelf-modal-actions">
          <button type="button" class="shelf-btn shelf-btn--cancel" @click="showShelfModal = false">取消</button>
          <button type="button" class="shelf-btn shelf-btn--confirm" :disabled="!shelfOpinion.trim()" @click="confirmShelfDialog">确认{{ isShelfOnline(shelfTarget) ? '出库' : '入库' }}</button>
        </div>
      </div>
    </div>

    <!-- 批量出入库操作对话框 -->
    <div v-if="showBatchShelfModal" class="shelf-overlay" @click.self="showBatchShelfModal = false">
      <div class="shelf-modal" role="dialog" aria-modal="true" aria-labelledby="batch-shelf-modal-title">
        <h3 id="batch-shelf-modal-title" class="shelf-modal-title">批量{{ batchShelfLabel }}</h3>
        <p class="shelf-modal-desc">
          确定将选中的 <strong>{{ selectedIds.length }}</strong> 项{{ activeTab === 'software' ? '软件' : '组件' }}批量{{ batchShelfLabel }}？请填写评审意见：
        </p>
        <textarea
          v-model="batchShelfOpinion"
          class="shelf-textarea"
          rows="4"
          placeholder="请输入评审意见（必填）"
        ></textarea>
        <div class="shelf-modal-actions">
          <button type="button" class="shelf-btn shelf-btn--cancel" @click="showBatchShelfModal = false">取消</button>
          <button type="button" class="shelf-btn shelf-btn--confirm" :disabled="!batchShelfOpinion.trim()" @click="confirmBatchShelfDialog">确认{{ batchShelfLabel }}</button>
        </div>
      </div>
    </div>

    <!-- 评审意见历史弹窗 -->
    <div v-if="showOpinionHistoryModal" class="shelf-overlay" @click.self="showOpinionHistoryModal = false">
      <div class="shelf-modal shelf-modal--history" role="dialog" aria-modal="true" aria-labelledby="opinion-history-title">
        <h3 id="opinion-history-title" class="shelf-modal-title">评审意见历史</h3>
        <p class="shelf-modal-desc">
          <strong>{{ opinionHistoryTarget?.name }} {{ opinionHistoryTarget?.version }} </strong>的评审意见修改记录：
        </p>
        <div class="shelf-history-table-wrap">
          <table class="shelf-table">
            <thead>
              <tr>
                <th>操作</th>
                <th>评审意见</th>
                <th>操作人</th>
                <th>操作时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="(opinionHistoryItems || []).length === 0">
                <td colspan="4" class="shelf-empty-cell">暂无审核记录</td>
              </tr>
              <tr v-for="(h, idx) in opinionHistoryItems" :key="idx">
                <td><span class="shelf-op-tag" :class="h.action === '入库' ? 'shelf-op-tag--in' : 'shelf-op-tag--out'">{{ h.action }}</span></td>
                <td class="shelf-history-opinion">{{ h.opinion }}</td>
                <td>{{ h.operator }}</td>
                <td class="shelf-muted">{{ h.timestamp }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="shelf-modal-actions">
          <button type="button" class="shelf-btn shelf-btn--cancel" @click="showOpinionHistoryModal = false">关闭</button>
        </div>
      </div>
    </div>
  </div>
  <InspectionAssignmentDialog :open="!!assignmentRows.length" :rows="assignmentRows" :actor="inspectionActor"
    @close="assignmentRows=[]" @created="inspectionCreated" />
  <InspectionHistoryDialog :row="inspectionHistoryRow" @close="inspectionHistoryRow=null" />
</template>

<script setup>
import { ref, computed, reactive, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { reviewResults, versionTrains } from '../../data/versionTrainData.js'
import SearchSelect from '../../components/common/SearchSelect.vue'
import { softwareShelfRows,SOFTWARE_SOURCES } from '../../data/softwareShelfData.js'
import InspectionAssignmentDialog from '../../components/gov/InspectionAssignmentDialog.vue'
import InspectionHistoryDialog from '../../components/gov/InspectionHistoryDialog.vue'
import { USERS } from '../../data/orgData.js'
import { inspections, isInspectionAdmin, activeRound, versionKey, rememberShelfStatus } from '../../data/inspectionStore.js'
import '../../styles/inspection.css'

const route = useRoute()
const router = useRouter()
const inspectionActor = computed(() => USERS.find(user => user.id === route.query.user) || USERS[0])
const inspectionAdmin = computed(() => isInspectionAdmin(inspectionActor.value))
const assignmentRows = ref([])
const inspectionHistoryRow = ref(null)
const eligibleInspectionRows = computed(() => activeTab.value === 'software'
  ? allSw.value.filter(row => selectedSet.value.has(row.id) && isShelfOnline(row) && !activeRound(row))
  : [])
const canStartBatchInspection = computed(() => eligibleInspectionRows.value.length > 0)
const inspectionSelectionHint = computed(() => {
  if (!selectedIds.value.length) return '请勾选已入库的软件版本'
  if (canStartBatchInspection.value) return '提交符合条件的版本，自动跳过已出库或已有进行中巡检的版本'
  return '所选版本已出库或已有进行中的巡检任务，请选择其他版本；已有任务可点击“查看巡检”继续处理'
})
function openInspection(rows) {
  assignmentRows.value = rows
}
function openBatchInspection() {
  openInspection(eligibleInspectionRows.value)
}
function inspectionCreated({created,duplicates}) {
  const processed=new Set([...created,...duplicates].map(round=>round.key))
  const remaining=assignmentRows.value.filter(row=>!processed.has(versionKey(row)))
  assignmentRows.value=[]
  selectedIds.value=remaining.map(row=>row.id)
  if(remaining.length){
    showToast('已提交 '+created.length+' 个版本，剩余 '+remaining.length+' 个版本可继续分批提交', 'success')
    return
  }
  if (created.length || duplicates.length) router.push({
    name:'governance-inspection',query:{user:inspectionActor.value.id},
  })
}

const filterOpen = ref(true)
const activeTab = ref(route.query.tab === 'component' ? 'component' : 'software')

const langOptions = ['Java', 'Python', 'JavaScript', 'Go', 'C', 'C++', 'TypeScript', 'Rust', 'Scala', 'Erlang']
const industryOptions = ['工业', '通信', '金融', '医疗', '教育', '互联网']

const VULN_OPTIONS = [
  { value: 'yes', label: '有漏洞' },
  { value: 'no', label: '无漏洞' },
]

const SHELF_OPTIONS = [
  { value: 'online', label: '已入库' },
  { value: 'offline', label: '已出库' },
]

const SOURCE_OPTIONS = SOFTWARE_SOURCES

const PAGE_SIZE_OPTIONS = [
  { value: 10, label: '10条/页' },
  { value: 20, label: '20条/页' },
  { value: 50, label: '50条/页' },
]

const listTitle = computed(() => (activeTab.value === 'software' ? '软件列表' : '组件列表'))

// —— 软件数据 ——
// —— 组件数据 ——
const COMP_SEED = [
  {
    id: 'comp-1',
    name: 'spring-cloud-openfeign-docs',
    version: '4.2.0',
    groupId: 'org.springframework.cloud',
    lang: 'Java',
    license: 'Apache License V2.0',
    shelfStatus: '已入库',
    reviewOpinion: 'Spring Cloud组件，许可证合规，准予入库',
    reviewHistory: [
      { action: '入库', operator: 'admin', timestamp: '2026-03-22 10:00', opinion: 'Spring Cloud组件，许可证合规，准予入库' },
    ],
  },
  {
    id: 'comp-2',
    name: 'spring-cloud-starter-huawei-nacos',
    version: '1.10.13-2021.0.x',
    groupId: 'com.huaweicloud',
    lang: 'Java',
    license: 'Apache License V2.0',
    shelfStatus: '已入库',
    reviewOpinion: '升级至1.10.13，修复已知问题',
    reviewHistory: [
      { action: '入库', operator: 'admin', timestamp: '2026-03-18 14:30', opinion: '华为Nacos组件，已通过兼容性测试，准予入库' },
    ],
  },
  {
    id: 'comp-3',
    name: 'spring-cloud-starter-alibaba-nacos-discovery',
    version: '2023.0.1.0',
    groupId: 'com.alibaba.cloud',
    lang: 'Java',
    license: 'Apache License V2.0',
    shelfStatus: '已入库',
    reviewOpinion: 'Alibaba Nacos发现组件，许可证合规，准予入库',
    reviewHistory: [
      { action: '入库', operator: 'admin', timestamp: '2026-03-15 16:00', opinion: 'Alibaba Nacos发现组件，许可证合规，准予入库' },
    ],
  },
]

function formatLicense(lic) {
  if (!lic) return 'Apache License V2.0'
  if (lic === 'Apache-2.0') return 'Apache License V2.0'
  if (lic === 'MIT') return 'MIT License'
  if (lic === 'BSD-2-Clause' || lic === 'BSD-3-Clause') return 'BSD License'
  return lic
}

function inferGroupId(software, name) {
  const map = {
    'Spring Boot': 'org.springframework.boot',
    'Apache Kafka': 'org.apache.kafka',
    Elasticsearch: 'org.elasticsearch',
    'Vue.js': 'org.vuejs',
    Nacos: 'com.alibaba.cloud',
    Consul: 'com.ecwid.consul',
  }
  if (map[software]) return map[software]
  const slug = (software || 'lib').toLowerCase().replace(/[^a-z0-9]+/g, '')
  return `com.${slug}.${name.replace(/[^a-z0-9.-]+/gi, '').slice(0, 12) || 'core'}`
}

function collectComponentTemplates() {
  const templates = []
  const seen = new Set()
  for (const train of versionTrains) {
    for (const item of train.softwareList || []) {
      if (item.type !== 'component') continue
      const shortName = item.name.includes(' / ') ? item.name.split(' / ').pop() : item.name
      const key = `${shortName}::${item.version}`
      if (seen.has(key)) continue
      seen.add(key)
      templates.push({
        name: shortName,
        version: item.version,
        groupId: inferGroupId(item.software, shortName),
        lang: item.lang,
        license: formatLicense(item.license),
      })
    }
  }
  return templates
}

function generateComponentData() {
  const list = COMP_SEED.map((r) => ({ ...r }))
  const templates = collectComponentTemplates()
  let seq = list.length

  for (const t of templates) {
    if (list.some((r) => r.name === t.name && r.version === t.version)) continue
    seq += 1
    list.push({
      id: `comp-${seq}`,
      ...t,
      shelfStatus: seq % 7 === 0 ? '已出库' : '已入库',
      reviewHistory: [],
    })
  }

  const TARGET = 19862
  let ti = 0
  while (list.length < TARGET) {
    const t = templates[ti % templates.length] || {
      name: 'spring-cloud-commons',
      version: '4.1.0',
      groupId: 'org.springframework.cloud',
      lang: 'Java',
      license: 'Apache License V2.0',
    }
    ti += 1
    seq += 1
    const patch = Math.floor(list.length / Math.max(templates.length, 1))
    list.push({
      id: `comp-${seq}`,
      name: patch > 0 ? `${t.name}-${patch}` : t.name,
      version: t.version,
      groupId: t.groupId,
      lang: t.lang,
      license: t.license,
      shelfStatus: seq % 8 === 0 ? '已出库' : '已入库',
      reviewHistory: [],
    })
  }
  return list
}

const allSw = softwareShelfRows

let allCompCache = null
const allComp = ref([])

function ensureCompData() {
  if (!allCompCache) {
    allCompCache = generateComponentData()
    allComp.value = allCompCache
  }
}

const swFilters = reactive({ name: '', version: '', lang: '', vuln: '', industry: '', shelf: '', source: '' })
const compFilters = reactive({ name: '', version: '', lang: '', shelf: '' })

const filteredSw = ref(allSw.value)
const filteredComp = ref([])

const filteredList = computed(() =>
  activeTab.value === 'software' ? filteredSw.value : filteredComp.value,
)

const page = ref(1)
const pageSize = ref(10)
const selectedIds = ref([])
const selectedSet = computed(()=>new Set(selectedIds.value))
const allFilteredSelected = computed(()=>filteredList.value.length>0 && filteredList.value.every(row=>selectedSet.value.has(row.id)))
function selectFilteredResults(){selectedIds.value=filteredList.value.map(row=>row.id)}

function filterSoftware() {
  let list = allSw.value
  const n = swFilters.name.trim().toLowerCase()
  const v = swFilters.version.trim().toLowerCase()
  if (n) list = list.filter((s) => s.name.toLowerCase().includes(n))
  if (v) list = list.filter((s) => s.version.toLowerCase().includes(v))
  if (swFilters.source) list = list.filter(s=>s.dataSource===swFilters.source)
  if (swFilters.lang) list = list.filter((s) => s.lang === swFilters.lang)
  if (swFilters.vuln === 'yes') list = list.filter((s) => s.vulnCount > 0)
  else if (swFilters.vuln === 'no') list = list.filter((s) => s.vulnCount === 0)
  if (swFilters.industry) list = list.filter((s) => s.industry.includes(swFilters.industry))
  list = applyShelfFilter(list, swFilters.shelf)
  filteredSw.value = list
}

function filterComponent() {
  ensureCompData()
  let list = allComp.value
  const n = compFilters.name.trim().toLowerCase()
  const v = compFilters.version.trim().toLowerCase()
  if (n) list = list.filter((s) => s.name.toLowerCase().includes(n))
  if (v) list = list.filter((s) => s.version.toLowerCase().includes(v))
  if (compFilters.lang) list = list.filter((s) => s.lang === compFilters.lang)
  list = applyShelfFilter(list, compFilters.shelf)
  filteredComp.value = list
}

function doFilter() {
  if (activeTab.value === 'software') filterSoftware()
  else filterComponent()
  page.value = 1
  selectedIds.value = []
}

function clearFilter() {
  if (activeTab.value === 'software') {
    swFilters.name = ''
    swFilters.version = ''
    swFilters.lang = ''
    swFilters.vuln = ''
    swFilters.industry = ''
    swFilters.shelf = ''
    swFilters.source = ''
  } else {
    compFilters.name = ''
    compFilters.version = ''
    compFilters.lang = ''
    compFilters.shelf = ''
  }
  doFilter()
}

filterSoftware()
if (activeTab.value === 'component') {
  ensureCompData()
  filterComponent()
}

function getShelfStatus(row) {
  return row.shelfStatus || '已入库'
}

function isShelfOnline(row) {
  return getShelfStatus(row) === '已入库'
}

function getShelfLabel(row) {
  return isShelfOnline(row) ? '已入库' : '已出库'
}

function shelfActionLabel(row) {
  return isShelfOnline(row) ? '出库' : '入库'
}

function applyShelfFilter(list, shelf) {
  if (shelf === 'online') return list.filter((s) => isShelfOnline(s))
  if (shelf === 'offline') return list.filter((s) => !isShelfOnline(s))
  return list
}

// 出入库对话框
const showShelfModal = ref(false)
const shelfTarget = ref(null)
const shelfOpinion = ref('')

function openShelfDialog(row) {
  shelfTarget.value = row
  shelfOpinion.value = row.reviewOpinion || ''
  showShelfModal.value = true
}

function confirmShelfDialog() {
  if (!shelfTarget.value || !shelfOpinion.value.trim()) return
  const row = shelfTarget.value
  const newStatus = isShelfOnline(row) ? '已出库' : '已入库'
  const label = newStatus === '已入库' ? '入库' : '出库'
  row.shelfStatus = newStatus
  if (activeTab.value === 'software') rememberShelfStatus(row)
  row.reviewOpinion = shelfOpinion.value
  if (!row.reviewHistory) row.reviewHistory = []
  row.reviewHistory.push({
    action: label,
    opinion: shelfOpinion.value,
    operator: 'admin',
    timestamp: formatDateTime(),
  })
  const kind = activeTab.value === 'software' ? '软件' : '组件'
  showToast(`已${label}${kind}「${row.name}」`, 'success')
  showShelfModal.value = false
  shelfTarget.value = null
}

// 批量出入库对话框
const showBatchShelfModal = ref(false)
const batchShelfTarget = ref('')
const batchShelfOpinion = ref('')

const batchShelfLabel = computed(() => batchShelfTarget.value === '已入库' ? '入库' : '出库')

function openBatchShelfDialog(target) {
  batchShelfTarget.value = target
  batchShelfOpinion.value = ''
  showBatchShelfModal.value = true
}

function confirmBatchShelfDialog() {
  if (!batchShelfTarget.value || !batchShelfOpinion.value.trim() || !selectedIds.value.length) return
  batchShelf(batchShelfTarget.value, batchShelfOpinion.value)
  showBatchShelfModal.value = false
}

function batchShelf(status, opinion) {
  if (activeTab.value === 'component') ensureCompData()
  const label = status === '已入库' ? '入库' : '出库'
  const source = activeTab.value === 'software' ? allSw.value : allComp.value
  let count = 0
  const now = formatDateTime()
  selectedIds.value.forEach((id) => {
    const row = source.find((s) => s.id === id)
    if (row) {
      row.shelfStatus = status
      if (activeTab.value === 'software') rememberShelfStatus(row)
      row.reviewOpinion = opinion
      if (!row.reviewHistory) row.reviewHistory = []
      row.reviewHistory.push({
        action: label,
        opinion,
        operator: 'admin',
        timestamp: now,
      })
      count++
    }
  })
  const kind = activeTab.value === 'software' ? '软件' : '组件'
  showToast(`已批量${label}${count}项${kind}`, 'success')
  selectedIds.value = []
}

// 评审意见历史弹窗
const showOpinionHistoryModal = ref(false)
const opinionHistoryTarget = ref(null)
const opinionHistoryItems = computed(() => {
  const row = opinionHistoryTarget.value
  if (!row) return []
  const history = row.reviewHistory || []
  return [...history].reverse()
})

function openOpinionHistory(row) {
  opinionHistoryTarget.value = row
  showOpinionHistoryModal.value = true
}

const totalPages = computed(() => Math.max(1, Math.ceil(filteredList.value.length / pageSize.value)))

const paginatedList = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredList.value.slice(start, start + pageSize.value)
})

const pageItems = computed(() => {
  const total = totalPages.value
  const cur = page.value
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const items = [1]
  if (cur > 3) items.push('…')
  const start = Math.max(2, cur - 1)
  const end = Math.min(total - 1, cur + 1)
  for (let i = start; i <= end; i++) items.push(i)
  if (cur < total - 2) items.push('…')
  items.push(total)
  return items
})

watch(pageSize, () => {
  page.value = 1
})

watch(
  () => route.query.tab,
  (t) => {
    const next = t === 'component' ? 'component' : 'software'
    if (next !== activeTab.value) {
      activeTab.value = next
      page.value = 1
      selectedIds.value = []
      doFilter()
    }
  },
)

function setTab(next) {
  if (activeTab.value === next) return
  activeTab.value = next
  page.value = 1
  selectedIds.value = []
  router.replace({
    name: 'patch-plan',
    query: next === 'component' ? { tab: 'component' } : {},
  })
  doFilter()
}

const isAllSelected = computed(() => {
  const list = paginatedList.value
  return list.length > 0 && list.every((s) => selectedIds.value.includes(s.id))
})

const isIndeterminate = computed(() => {
  const list = paginatedList.value
  const sel = list.filter((s) => selectedIds.value.includes(s.id))
  return sel.length > 0 && sel.length < list.length
})

function toggleAll(e) {
  if (e.target.checked) {
    const ids = paginatedList.value.map((s) => s.id)
    selectedIds.value = [...new Set([...selectedIds.value, ...ids])]
  } else {
    const pageIds = new Set(paginatedList.value.map((s) => s.id))
    selectedIds.value = selectedIds.value.filter((id) => !pageIds.has(id))
  }
}

function toggleItem(id) {
  const idx = selectedIds.value.indexOf(id)
  if (idx === -1) selectedIds.value.push(id)
  else selectedIds.value.splice(idx, 1)
}


function onSoftwareClick(row) {
  router.push({ name: 'software-library', query: { q: row.name } })
}

function onComponentVersionClick(row) {
  router.push({
    name: 'component-library',
    query: { q: row.name },
  })
}

const toastMsg = ref('')
const toastType = ref('info')

function formatDateTime() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
function showToast(msg, type = 'info') {
  toastMsg.value = msg
  toastType.value = type
  setTimeout(() => {
    toastMsg.value = ''
  }, 2500)
}
</script>

<style scoped>
.shelf-page {
  padding: 0;
  min-height: 100%;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB',
    'Microsoft YaHei', sans-serif;
}

.shelf-tabs {
  display: flex;
  gap: 0;
  margin-bottom: 16px;
  border-bottom: 1px solid #e5e7eb;
  background: transparent;
  padding: 0;
}

.shelf-tab {
  position: relative;
  padding: 12px 24px 14px;
  margin-bottom: -1px;
  border: none;
  background: none;
  font: inherit;
  font-size: 15px;
  font-weight: 500;
  color: #6b7280;
  cursor: pointer;
}

.shelf-tab::after {
  content: '';
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 1px;
  height: 16px;
  background: #e5e7eb;
}

.shelf-tabs .shelf-tab:last-child::after {
  display: none;
}

.shelf-tab.is-active {
  color: #075bd8;
}

.shelf-tab.is-active::after {
  display: none;
}

.shelf-tab.is-active::before {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 12px;
  right: 12px;
  height: 2px;
  background: #075bd8;
}

.shelf-card {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  margin-bottom: 16px;
}

.shelf-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: 1px solid #f0f0f0;
}

.shelf-card-head--table {
  border-bottom: none;
  padding-bottom: 12px;
}

.shelf-card-title-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  cursor: pointer;
  color: #111827;
}

.shelf-card-caret {
  display: inline-block;
  width: 0;
  height: 0;
  border-left: 5px solid transparent;
  border-right: 5px solid transparent;
  border-top: 6px solid #6b7280;
  transition: transform 0.2s;
}

.shelf-card-caret.is-open {
  transform: rotate(180deg);
}

.shelf-card-title {
  font-size: 15px;
  font-weight: 600;
  color: #111827;
}

.shelf-card-title--static {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.shelf-card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.shelf-filter-body {
  padding: 16px 20px 20px;
}

.shelf-filter-grid {
  display: grid;
  gap: 16px 20px;
}

.shelf-filter-grid--software {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.shelf-filter-grid--component {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.shelf-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.shelf-label {
  font-size: 13px;
  color: #374151;
  font-weight: 500;
}

.shelf-input,
.shelf-select {
  width: 100%;
  height: 36px;
  padding: 0 12px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  font-family: inherit;
  font-size: 13px;
  color: #111827;
  background: #fff;
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.shelf-input::placeholder {
  color: #9ca3af;
}

.shelf-input:focus,
.shelf-select:focus {
  border-color: #075bd8;
  box-shadow: 0 0 0 2px rgba(7, 91, 216, 0.12);
}

.shelf-select {
  cursor: pointer;
  color: #6b7280;
}

.shelf-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 72px;
  height: 32px;
  padding: 0 16px;
  border-radius: 4px;
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
  border: 1px solid transparent;
}

.shelf-btn--primary {
  background: #075bd8;
  color: #fff;
  border-color: #075bd8;
}

.shelf-btn--primary:hover {
  background: #c41c37;
  border-color: #c41c37;
}

.shelf-btn--outline {
  background: #fff;
  color: #374151;
  border-color: #d1d5db;
}

.shelf-btn--outline:hover {
  border-color: #075bd8;
  color: #075bd8;
}

.shelf-btn--ghost {
  background: #fff;
  color: #075bd8;
  border-color: #075bd8;
}

.shelf-btn--ghost:hover:not(:disabled) {
  background: #fef2f2;
}

.shelf-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.shelf-select-bar{display:flex;align-items:center;gap:18px;padding:0 24px 16px;font-size:13px;color:#5b6575;flex-wrap:wrap}

.shelf-table-wrap {
  overflow-x: auto;
  padding: 0 20px;
}

.shelf-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.shelf-table th,
.shelf-table td {
  padding: 12px 10px;
  text-align: left;
  border-bottom: 1px solid #f0f0f0;
  vertical-align: middle;
}

.shelf-table th {
  font-weight: 500;
  color: #6b7280;
  background: #fafafa;
  white-space: nowrap;
}

.shelf-table tbody tr:hover {
  background: #fafafa;
}

.shelf-th-chk,
.shelf-td-chk {
  width: 44px;
  text-align: center;
}

.shelf-th-chk input,
.shelf-td-chk input {
  width: 16px;
  height: 16px;
  accent-color: #075bd8;
  cursor: pointer;
}

.shelf-td-op .shelf-op + .shelf-op { margin-left:10px; }
.shelf-th-op,
.shelf-td-op {
  text-align: right;
  white-space: nowrap;
}

.shelf-ver-link {
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  color: #2563eb;
  cursor: pointer;
}

.shelf-ver-link:hover {
  text-decoration: underline;
}

.shelf-comp-name {
  color: #111827;
  font-weight: 500;
}

.shelf-group {
  color: #374151;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.shelf-score {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: #111827;
}

.shelf-score-gauge {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid #075bd8;
  box-shadow: inset 0 0 0 2px #fff;
  flex-shrink: 0;
}

.shelf-score--empty {
  color: #9ca3af;
  font-weight: 400;
}

.shelf-muted {
  color: #374151;
}

.shelf-dev {
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #374151;
}

.shelf-vuln {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.shelf-vuln--zero {
  color: #16a34a;
}

.shelf-vuln--risk {
  color: #075bd8;
}

.shelf-lang {
  color: #374151;
}

.shelf-lang-badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 4px;
  font-size: 12px;
  color: #374151;
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
}

.shelf-status-tag {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.shelf-status-tag--inspection {
  color: var(--color-primary, #005bd4);
  background: #eaf2ff;
}

.shelf-status-tag--online {
  color: #16a34a;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}

.shelf-status-tag--offline {
  color: #6b7280;
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
}

.shelf-op {
  padding: 4px 14px;
  border: 0px solid #e5e7eb;
  border-radius: 6px;
  background: #fff;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  color: #075bd8;
  cursor: pointer;
  transition: all 0.15s;
}

.shelf-op:hover {
  background: #fef2f2;
  border-color: #fecaca;
}

.shelf-op--off {
  color: #6b7280;
}

.shelf-op--off:hover {
  background: #f9fafb;
  border-color: #9ca3af;
}

.shelf-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 20px 16px;
}

.shelf-total {
  font-size: 13px;
  color: #6b7280;
}

.shelf-pager {
  display: flex;
  align-items: center;
  gap: 6px;
}

.shelf-page-btn {
  min-width: 32px;
  height: 32px;
  padding: 0 8px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  background: #fff;
  color: #374151;
  font-size: 13px;
  font-family: inherit;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
}

.shelf-page-btn:hover:not(:disabled):not(.is-active) {
  border-color: #075bd8;
  color: #075bd8;
}

.shelf-page-btn.is-active {
  background: #075bd8;
  border-color: #075bd8;
  color: #fff;
}

.shelf-page-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.shelf-page-ellipsis {
  padding: 0 4px;
  color: #9ca3af;
  font-size: 13px;
  user-select: none;
}

.shelf-page-size {
  margin-left: 4px;
}

.shelf-page-select {
  height: 32px;
  padding: 0 28px 0 10px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  font-size: 13px;
  color: #374151;
  background: #fff;
  cursor: pointer;
  font-family: inherit;
}

/* 评审意见列 */
.shelf-opinion-cell {
  max-width: 180px;
  overflow: hidden;
}

.shelf-opinion-text {
  display: inline-block;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #374151;
  font-size: 13px;
}

.shelf-opinion-link {
  cursor: pointer;
  text-decoration: underline;
  text-decoration-style: dotted;
  text-underline-offset: 2px;
  color: #2563eb;
}

.shelf-opinion-link:hover {
  color: #1d4ed8;
}

.shelf-opinion-empty {
  color: #d1d5db;
}

/* 出入库对话框 */
.shelf-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.shelf-modal {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  width: 440px;
  max-width: 90vw;
  box-shadow: 0 20px 60px rgba(0,0,0,0.15);
}

.shelf-modal-title {
  margin: 0 0 8px;
  font-size: 17px;
  font-weight: 600;
  color: #1f2937;
}

.shelf-modal-desc {
  margin: 0 0 14px;
  font-size: 13px;
  color: #6b7280;
  line-height: 1.5;
}

.shelf-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 13px;
  font-family: inherit;
  resize: vertical;
  box-sizing: border-box;
}

.shelf-textarea:focus {
  outline: none;
  border-color: #2563eb;
  box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
}

.shelf-modal-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
  gap: 8px;
}

.shelf-btn--cancel {
  color: #6b7280;
  background: #fff;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  padding: 5px 14px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.shelf-btn--cancel:hover {
  background: #f9fafb;
}

.shelf-btn--confirm {
  color: #16a34a;
  border-color: #bbf7d0;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 6px;
  padding: 5px 14px;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.shelf-btn--confirm:hover {
  background: #dcfce7;
  border-color: #86efac;
}

.shelf-btn--confirm:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.shelf-toast {
  position: fixed;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 20px;
  border-radius: 6px;
  font-size: 14px;
  z-index: 2000;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  animation: shelfToastIn 0.25s ease;
}

.shelf-toast.success {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  color: #15803d;
}

@keyframes shelfToastIn {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 1100px) {
  .shelf-filter-grid--software,
  .shelf-filter-grid--component {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .shelf-filter-grid--software,
  .shelf-filter-grid--component {
    grid-template-columns: 1fr;
  }

  .shelf-card-actions {
    width: 100%;
    justify-content: flex-end;
  }
}

/* 评审意见历史弹窗 */
.shelf-modal--history {
  width: 560px;
}

.shelf-history-table-wrap {
  max-height: 300px;
  overflow-y: auto;
  margin: 0 -24px;
  padding: 0 24px;
}

.shelf-history-table-wrap .shelf-table th {
  position: sticky;
  top: 0;
  z-index: 1;
}

.shelf-history-opinion {
  max-width: 200px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.shelf-empty-cell {
  padding: 24px 14px;
  text-align: center;
  color: #9ca3af;
  font-size: 13px;
}

.shelf-op-tag {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
}

.shelf-op-tag--in {
  background: #dcfce7;
  color: #16a34a;
}

.shelf-op-tag--out {
  background: #fee2e2;
  color: #dc2626;
}
</style>
