<template>
  <div class="wav-page">
    <!-- 待入库类型切换：软件 / 组件 -->
    <div v-if="!inspectionMode" class="wav-tabs">
      <button
        type="button"
        class="wav-tab"
        :class="{ 'is-active': activeTab === 'software' }"
        @click="activeTab = 'software'"
      >软件入库</button>
      <button
        type="button"
        class="wav-tab"
        :class="{ 'is-active': activeTab === 'component' }"
        @click="activeTab = 'component'"
      >组件入库</button>
    </div>

    <p v-if="inspectionMode && !inspectionAuthorized" class="wav-confirm-hint wav-confirm-hint--warn">当前账号无权查看更新审批。</p>
    <!-- 筛选信息 -->
    <section class="wav-card wav-filter-card">
      <header class="wav-card-hd">
        <button type="button" class="wav-filter-toggle" :aria-expanded="filterOpen" @click="filterOpen = !filterOpen">
          <span class="wav-caret" :class="{ 'is-open': filterOpen }" aria-hidden="true" />
          <span class="wav-filter-title">筛选信息</span>
        </button>
        <div class="wav-filter-actions">
          <button type="button" class="wav-btn wav-btn--outline" @click="clearFilter">清空</button>
          <button type="button" class="wav-btn wav-btn--primary" @click="doFilter">筛选</button>
        </div>
      </header>
      <div v-show="filterOpen" class="wav-filter-body">
        <div class="wav-filter-grid">
          <template v-if="activeTab === 'software'">
            <div class="wav-field">
              <label class="wav-label">软件名称</label>
              <input v-model.trim="filters.name" type="text" class="wav-input" placeholder="请输入软件名称" />
            </div>
            <div class="wav-field">
              <label class="wav-label">治理负责人</label>
              <input v-model.trim="filters.owner" type="text" class="wav-input" placeholder="请输入库主姓名" />
            </div>
            <div class="wav-field">
              <label class="wav-label">审核状态</label>
              <SearchSelect v-model="filters.status" class="wav-input" :options="STATUS_OPTIONS" all-label="全部" />
            </div>
          </template>
          <template v-else>
            <div class="wav-field">
              <label class="wav-label">组件名称</label>
              <input v-model.trim="componentFilters.name" type="text" class="wav-input" placeholder="请输入组件名称" />
            </div>
            <div class="wav-field">
              <label class="wav-label">组件版本</label>
              <input v-model.trim="componentFilters.version" type="text" class="wav-input" placeholder="请输入组件版本" />
            </div>
            <div class="wav-field">
              <label class="wav-label">审核状态</label>
              <SearchSelect v-model="componentFilters.status" class="wav-input" :options="COMPONENT_STATUS_OPTIONS" all-label="全部" />
            </div>
            <div class="wav-field">
              <label class="wav-label">治理负责人</label>
              <input v-model.trim="componentFilters.owner" type="text" class="wav-input" placeholder="请输入治理负责人" />
            </div>
          </template>
        </div>
      </div>
    </section>

    <!-- 审批列表 -->
    <section v-if="activeTab === 'software'" class="wav-card wav-table-card">
      <header class="wav-card-hd wav-table-hd">
        <h2 class="wav-table-title">{{ inspectionMode ? '更新审批列表' : '审批入库列表' }}</h2>
        <div class="wav-table-actions">
          <span v-if="selectedCount > 0" class="wav-selected-tip">已选 {{ selectedCount }} 项</span>
          <button
            type="button"
            class="wav-btn wav-btn--primary"
            :disabled="inspectionMode ? approvableItems.length === 0 : selectedCount === 0"
            @click="askBatchApprove"
          >{{ inspectionMode ? '批量审核更新' : '批量审核入库' }}</button>
          <button
            type="button"
            class="wav-btn wav-btn--danger"
            :disabled="selectedCount === 0"
            @click="askBatchReject"
          >{{ inspectionMode ? '批量退回治理' : '批量拒绝' }}</button>
        </div>
      </header>

      <div class="wav-table-wrap">
        <table class="wav-table">
          <thead>
            <tr>
              <th class="wav-th-chk">
                <input
                  type="checkbox"
                  :checked="isAllSelected"
                  :indeterminate="isIndeterminate"
                  @change="toggleAll"
                />
              </th>
              <th>软件名称</th>
              <th>版本</th>
              <th>编程语言</th>
              <th>开源许可证</th>
              <th>治理负责人</th>
              <th>漏洞数</th>
              <th>基线指标</th>
              <th>提交时间</th>
              <th>{{ inspectionMode ? '更新入库时间' : '入库时间' }}</th>
              <th>审核状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in paginatedList" :key="item.id">
              <td class="wav-td-chk">
                <input
                  type="checkbox"
                  :disabled="!isSelectable(item)"
                  :checked="selectedIds.includes(item.id)"
                  @change="toggleSelect(item)"
                />
              </td>
              <td class="wav-name">{{ item.name }}</td>
              <td>
                <button type="button" class="wav-version-link" @click="goSoftwareDetail(item)">
                  {{ item.version }}
                </button>
              </td>
              <td>{{ item.lang || '—' }}</td>
              <td>{{ item.license || '—' }}</td>
              <td>
                <span class="wav-owner-name">{{ item.govOwner || '—' }}</span>
              </td>
              <td>
                <span class="wav-vuln" :class="(item.vulnCount || 0) > 0 ? 'wav-vuln--risk' : 'wav-vuln--none'">{{ item.vulnCount ?? 0 }}</span>
              </td>
              <td>
                <button
                  type="button"
                  class="wav-score wav-score--link"
                  :class="scoreTone(item)"
                  :title="baselineHint(item)"
                  @click="openScore(item)"
                >
                  {{ baselineStatusText(item) }}
                </button>
              </td>
              <td>{{ item.createdAt || '—' }}</td>
              <td>{{ item.warehouseTime || '—' }}</td>
              <td><span class="wav-status" :class="'wav-status--' + item.warehouseStatus">{{ item.warehouseStatus }}</span></td>
              <td class="wav-td-op">
                <template v-if="inspectionMode">
                  <template v-if="item.warehouseStatus === '待审批'">
                    <button type="button" class="wav-op wav-op--approve" @click="askApprove(item)">审核更新</button>
                    <span class="wav-sep">|</span>
                    <button type="button" class="wav-op" @click="askReturn(item)">退回治理</button>
                    <span class="wav-sep">|</span>
                  </template>
                  <button type="button" class="wav-op" @click="historyItem={name:item.name,version:item.version}">治理历史</button>
                </template>
                <template v-else>
                <template v-if="item.warehouseStatus === '待审批'">
                  <button type="button" class="wav-op wav-op--approve" @click="askApprove(item)">审核入库</button>
                  <span class="wav-sep">|</span>
                  <button type="button" class="wav-op wav-op--danger" @click="askReject(item)">拒绝</button>
                  <span class="wav-sep">|</span>
                  <button type="button" class="wav-op" @click="askReturn(item)">退回治理</button>
                </template>
                <template v-else-if="item.warehouseStatus === '已拒绝'">
                  <button type="button" class="wav-op wav-op--approve" @click="askReapprove(item)">重新审核入库</button>
                </template>
                <span v-else class="wav-muted">—</span>
                </template>
              </td>
            </tr>
            <tr v-if="!paginatedList.length">
              <td colspan="12" class="wav-empty">{{ inspectionMode ? '暂无符合条件的更新申请，治理人员提交更新审批后会在此展示' : '暂无符合条件的软件，库主在软件治理中提交入库审核后会在此展示' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分页器 -->
      <footer v-if="filteredList.length" class="wav-footer">
        <span class="wav-total">共计 {{ filteredList.length }} 条</span>
        <div class="wav-pager">
          <button type="button" class="wav-page-btn" :disabled="page <= 1" aria-label="上一页" @click="page = Math.max(1, page - 1)">‹</button>
          <template v-for="(p, idx) in pageItems" :key="`${p}-${idx}`">
            <span v-if="p === '…'" class="wav-page-ellipsis">…</span>
            <button v-else type="button" class="wav-page-btn" :class="{ 'is-active': p === page }" @click="page = p">{{ p }}</button>
          </template>
          <button type="button" class="wav-page-btn" :disabled="page >= totalPages" aria-label="下一页" @click="page = Math.min(totalPages, page + 1)">›</button>
          <label class="wav-page-size">
            <span class="visually-hidden">每页条数</span>
            <SearchSelect v-model="pageSize" class="wav-page-select" :options="PAGE_SIZE_OPTIONS" number />
          </label>
        </div>
      </footer>
    </section>

    <!-- 组件待入库列表：治理人员审核通过后进入平台管理员入库审批 -->
    <section v-else class="wav-card wav-table-card">
      <header class="wav-card-hd wav-table-hd">
        <h2 class="wav-table-title">组件入库列表</h2>
      </header>
      <div class="wav-table-wrap">
        <table class="wav-table">
          <thead>
            <tr>
              <th>组件名称</th>
              <th>版本</th>
              <th>主语言</th>
              <th>许可证</th>
              <th>治理负责人</th>
              <th>审批时间</th>
              <th>入库时间</th>
              <th>原因</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in componentFiltered" :key="c.id">
              <td>{{ c.name }}</td>
              <td>
                <button type="button" class="wav-link" @click="openComponentDetail(c)">{{ c.version }}</button>
              </td>
              <td>{{ c.lang || '—' }}</td>
              <td>{{ c.license || '—' }}</td>
              <td>{{ c.govOwner || '—' }}</td>
              <td>{{ c.approveAt || '—' }}</td>
              <td>{{ c.warehousedAt || '—' }}</td>
              <td class="wav-cause" :title="c.warehouseCause || c.rejectCause || ''">
                {{ c.warehouseCause || c.rejectCause || '—' }}
              </td>
              <td>
                <span class="wav-component-state" :class="`is-${c.status}`">{{ componentStateLabel(c) }}</span>
              </td>
              <td>
                <template v-if="c.status !== 'stored'">
                  <button type="button" class="wav-op wav-op--approve" @click="doStoreComponent(c)">入库</button>
                  <button type="button" class="wav-op wav-op--danger" @click="doRejectComponent(c)">拒绝</button>
                </template>
                <span v-else class="wav-muted">—</span>
              </td>
            </tr>
            <tr v-if="!componentFiltered.length">
              <td colspan="10" class="wav-empty">暂无符合条件的组件，治理人员审核通过后会在此展示</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- 只读基线核查弹窗：查看 15 项基线是否全部合格 -->
    <BaselineCheckDialog
      v-if="!inspectionMode"
      :visible="!!scoreViewItem"
      :item="scoreViewItem"
      readonly
      @update:visible="(v) => { if (!v) scoreViewItem = null }"
    />

    <InspectionBaselineCheckDialog v-if="inspectionMode" :visible="!!scoreViewItem" :item="scoreViewItem" readonly inspect-locally
      @update:visible="!$event && (scoreViewItem=null)" @inspect="inspectBaselineDetail" />
    <InspectionHistoryDialog v-if="inspectionMode" :row="historyItem" @close="historyItem=null" />

    <!-- 二次确认弹窗 -->
    <div v-if="confirmTarget" class="wav-overlay" @click.self="cancelConfirm">
      <div class="wav-modal wav-modal--sm" role="dialog" aria-modal="true" aria-labelledby="wav-confirm-title">
        <header class="wav-modal-hd">
          <h3 id="wav-confirm-title" class="wav-modal-title">
            {{ confirmationTitle }}
          </h3>
          <button type="button" class="wav-modal-close" aria-label="关闭" @click="cancelConfirm">✕</button>
        </header>
        <div class="wav-confirm-body">
          <p v-if="confirmationError" role="alert" class="wav-confirm-hint wav-confirm-hint--warn">{{ confirmationError }}</p>
          <template v-if="confirmTarget.batch">
            <p class="wav-confirm-text">
              确定要<strong>{{ confirmationVerb }}</strong>选中的
              <strong>{{ confirmTarget.items.length }} 个软件</strong> 吗？
            </p>
            <p class="wav-confirm-sub">{{ confirmTarget.items.map((i) => i.name).join('、') }}</p>
          </template>
          <p v-else class="wav-confirm-text">
            确定要<strong>{{ confirmationVerb }}</strong>软件
            <strong>{{ confirmTarget.items[0].name }} v{{ confirmTarget.items[0].version }}</strong> 吗？
          </p>
          <template v-if="inspectionMode">
            <p class="wav-confirm-hint">{{ confirmTarget.action === 'approve' ? '通过后发布本轮治理结果，更新对应软件版本，并保留历史入库数据。' : '退回后由治理负责人补充处理，再次提交更新审批。' }}</p>
            <div class="wav-field wav-confirm-reason">
              <label class="wav-label">{{ confirmTarget.action === 'approve' ? '审批意见' : '退回原因' }} <span class="wav-required">*</span></label>
              <textarea v-model.trim="rejectReasonInput" class="wav-input wav-textarea" rows="3" maxlength="500"
                :placeholder="confirmTarget.action === 'approve' ? '请填写审批意见' : '请填写退回原因'"></textarea>
            </div>
          </template>
          <template v-else>
          <template v-if="confirmTarget.action === 'return'">
            <p class="wav-confirm-hint">
              退回后该软件回到「待提交审批」，对应入库需求清单解除锁定，治理负责人可修正回传数据后重新提交审核。
            </p>
            <div class="wav-field wav-confirm-reason">
              <label class="wav-label">退回原因</label>
              <textarea
                v-model.trim="rejectReasonInput"
                class="wav-input wav-textarea"
                rows="3"
                placeholder="请填写退回原因（选填），将记入治理日志"
              ></textarea>
            </div>
          </template>
          <p v-else-if="confirmTarget.action === 'approve'" class="wav-confirm-hint">
            审核通过后软件将正式入库，并回写对应入库需求清单状态。
          </p>
          <template v-else>
            <p class="wav-confirm-hint">
              拒绝后该软件将标记为「已拒绝」，库主需重新处理后再次提交。
            </p>
            <p class="wav-confirm-hint wav-confirm-hint--warn">
              拒绝后该软件将<strong>加入黑名单</strong>，此后该软件名称和版本<strong>不能再次入库</strong>。
            </p>
            <div class="wav-field wav-confirm-reason">
              <label class="wav-label">拒绝原因 <span class="wav-required">*</span></label>
              <textarea
                v-model.trim="rejectReasonInput"
                class="wav-input wav-textarea"
                rows="3"
                placeholder="请填写拒绝原因"
              ></textarea>
            </div>
          </template>          </template>
        </div>
        <footer class="wav-modal-ft">
          <button
            type="button"
            class="wav-btn"
            :class="confirmTarget.action === 'approve' ? 'wav-btn--primary' : 'wav-btn--danger'"
            :disabled="(inspectionMode || confirmTarget.action === 'reject') && !rejectReasonInput.trim()"
            @click="confirmAction"
          >{{ confirmTarget.action === 'approve' ? (inspectionMode ? '确认更新' : '确认入库') : confirmTarget.action === 'return' ? '确认退回' : '确认拒绝' }}</button>
          <button type="button" class="wav-btn wav-btn--outline" @click="cancelConfirm">取消</button>
        </footer>
      </div>
    </div>

    <!-- 组件入库 / 拒绝：都要填写原因 -->
    <div v-if="componentConfirm" class="wav-overlay" @click.self="cancelComponentConfirm">
      <div class="wav-modal">
        <header class="wav-modal-hd">
          <h3 class="wav-modal-title">
            {{ componentConfirm.action === 'store' ? '确认入库' : '确认拒绝' }}
          </h3>
        </header>
        <div class="wav-confirm-body">
          <p class="wav-confirm-text">
            确定要<strong>{{ componentConfirm.action === 'store' ? '入库' : '拒绝' }}</strong>组件
            <strong>{{ componentConfirm.item.name }} v{{ componentConfirm.item.version }}</strong> 吗？
          </p>
          <p class="wav-confirm-hint">
            {{ componentConfirm.action === 'store'
              ? '入库后该组件正式进入组件资产库，可被其他软件直接引用。'
              : '拒绝后该组件标记为「已拒绝」，后续仍可重新入库或再次拒绝。' }}
          </p>
          <div class="wav-field wav-confirm-reason">
            <label class="wav-label">
              {{ componentConfirm.action === 'store' ? '入库原因' : '拒绝原因' }}
              <span class="wav-required">*</span>
            </label>
            <textarea
              v-model.trim="componentReason"
              class="wav-input wav-textarea"
              rows="3"
              :placeholder="componentConfirm.action === 'store' ? '请填写入库原因' : '请填写拒绝原因'"
            ></textarea>
          </div>
        </div>
        <footer class="wav-modal-ft">
          <button
            type="button"
            class="wav-btn"
            :class="componentConfirm.action === 'store' ? 'wav-btn--primary' : 'wav-btn--danger'"
            :disabled="!componentReason.trim()"
            @click="confirmComponentAction"
          >{{ componentConfirm.action === 'store' ? '确认入库' : '确认拒绝' }}</button>
          <button type="button" class="wav-btn wav-btn--outline" @click="cancelComponentConfirm">取消</button>
        </footer>
      </div>
    </div>

    <!-- 组件详情：点击版本查看 -->
    <div v-if="componentDetail" class="wav-overlay" @click.self="closeComponentDetail">
      <div class="wav-modal">
        <header class="wav-modal-hd">
          <h3 class="wav-modal-title">{{ componentDetail.name }} {{ componentDetail.version }}</h3>
        </header>
        <div class="wav-confirm-body">
          <dl class="wav-detail-kv">
            <div><dt>组件名称</dt><dd>{{ componentDetail.name }}</dd></div>
            <div><dt>版本</dt><dd>{{ componentDetail.version }}</dd></div>
            <div><dt>PURL</dt><dd class="wav-code">{{ componentDetail.purl || '—' }}</dd></div>
            <div><dt>主语言</dt><dd>{{ componentDetail.lang || '—' }}</dd></div>
            <div><dt>许可证</dt><dd>{{ componentDetail.license || '—' }}</dd></div>
            <div><dt>治理负责人</dt><dd>{{ componentDetail.govOwner || '—' }}</dd></div>
            <div><dt>来源软件</dt><dd>{{ componentDetail.softwareName }} {{ componentDetail.softwareVersion }}</dd></div>
            <div><dt>状态</dt><dd>{{ componentStateLabel(componentDetail) }}</dd></div>
            <div><dt>入库/拒绝原因</dt><dd>{{ componentDetail.warehouseCause || componentDetail.rejectCause || '—' }}</dd></div>
            <div><dt>审批时间</dt><dd>{{ componentDetail.approveAt || '—' }}</dd></div>
            <div><dt>入库时间</dt><dd>{{ componentDetail.warehousedAt || '—' }}</dd></div>
            <div><dt>提交时间</dt><dd>{{ componentDetail.submittedAt || '—' }}</dd></div>
          </dl>
          <h4 class="wav-detail-sub">治理日志</h4>
          <ul class="wav-detail-logs">
            <li v-for="(l, i) in componentDetail.logs" :key="i">{{ l.text }}</li>
            <li v-if="!componentDetail.logs || !componentDetail.logs.length">暂无日志记录</li>
          </ul>
        </div>
        <footer class="wav-modal-ft">
          <button type="button" class="wav-btn wav-btn--outline" @click="closeComponentDetail">关闭</button>
        </footer>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { softwareList, approveWarehouse, rejectWarehouse, baselineStats, isBaselinePassed, baselineBlockReason } from '../../data/governanceStore.js'
import { componentTasks, storeTask, rejectWarehouse as rejectComponentWarehouse } from './governance-components/data/componentTasks.js'
import { getInboundRequests, updateInboundStatus, lockInboundReview, unlockInboundReview } from '../../data/inboundRequests.js'
import { sendMessage } from '../../data/messagesStore.js'
import { USERS } from '../../data/orgData.js'
import BaselineCheckDialog from '../../components/gov/BaselineCheckDialog.vue'
import InspectionHistoryDialog from '../../components/gov/InspectionHistoryDialog.vue'
import InspectionBaselineCheckDialog from './governance-latest/components/BaselineCheckDialog.vue'
import { inspectionScanReady, inspections, copy, canApprove, reviewInspections } from '../../data/inspectionStore.js'
import { isBaselinePassed as inspectionBaselinePassed, baselineStats as inspectionBaselineStats, baselineBlockReason as inspectionBaselineHint } from './governance-latest/data/governanceStore.js'
import SearchSelect from '../../components/common/SearchSelect.vue'

const props = defineProps({ inspectionMode: Boolean })
const route = useRoute()
const inspectionActor = computed(() => USERS.find(user => user.id === route.query.user) || USERS[0])
const inspectionAuthorized = computed(() => canApprove(inspectionActor.value))
const historyItem = ref(null)
const confirmationError = ref('')

/** 待入库类型：软件 / 组件 */
const activeTab = ref('software')

/** 组件入库审批列表：待审批 + 已入库/已拒绝（保留审批与入库时间） */
const componentWarehouseList = computed(() =>
  componentTasks.value.filter((t) => ['approved', 'stored', 'rejected'].includes(t.status)),
)

/** 组件筛选条件（即时生效） */
const componentFilters = reactive({ name: '', version: '', status: '', owner: '' })

const COMPONENT_STATUS_OPTIONS = [
  { value: '待审批', label: '待审批' },
  { value: '已入库', label: '已入库' },
  { value: '已拒绝', label: '已拒绝' },
]

const componentFiltered = computed(() =>
  componentWarehouseList.value.filter((t) => {
    const f = componentFilters
    if (f.name && !(t.name || '').toLowerCase().includes(f.name.toLowerCase())) return false
    if (f.version && !(t.version || '').toLowerCase().includes(f.version.toLowerCase())) return false
    if (f.status && componentStateLabel(t) !== f.status) return false
    if (f.owner && !(t.govOwner || '').includes(f.owner)) return false
    return true
  }),
)

function componentStateLabel(t) {
  if (t.status === 'approved') return '待审批'
  if (t.status === 'stored') return '已入库'
  return '已拒绝'
}

/** 组件入库审批：入库/拒绝都要填原因（参考软件入库） */
const componentConfirm = ref(null)
const componentReason = ref('')

function doStoreComponent(t) {
  componentConfirm.value = { action: 'store', item: t }
  componentReason.value = ''
}

function doRejectComponent(t) {
  componentConfirm.value = { action: 'reject', item: t }
  componentReason.value = ''
}

function cancelComponentConfirm() {
  componentConfirm.value = null
  componentReason.value = ''
}

function confirmComponentAction() {
  const c = componentConfirm.value
  if (!c) return
  const reason = componentReason.value.trim()
  if (!reason) return
  const ok = c.action === 'store'
    ? storeTask(c.item.id, reason)
    : rejectComponentWarehouse(c.item.id, reason)
  cancelComponentConfirm()
  if (ok) {
    window.alert(c.action === 'store' ? `「${c.item.name} ${c.item.version}」已入库` : '已拒绝该组件的入库申请')
  }
}

/** 组件详情：点击版本查看 */
const componentDetail = ref(null)

function openComponentDetail(t) {
  componentDetail.value = t
}

function closeComponentDetail() {
  componentDetail.value = null
}

/* —— 筛选 —— */
const filterOpen = ref(true)
const filters = reactive({ name: '', owner: '', status: '' })

const ENTRY_STATUS_OPTIONS = [
  { value: '待审批', label: '待审批' },
  { value: '已入库', label: '已入库' },
  { value: '已拒绝', label: '已拒绝' },
  { value: '已作废', label: '已作废' },
]
const STATUS_OPTIONS = computed(() => props.inspectionMode
  ? ['待审批','已更新','已退回'].map(value => ({ value, label: value }))
  : ENTRY_STATUS_OPTIONS)

const PAGE_SIZE_OPTIONS = [
  { value: 10, label: '10条/页' },
  { value: 20, label: '20条/页' },
  { value: 50, label: '50条/页' },
]

/** 审批列表：软件治理中已进入第 2 步（软件入库）的全部软件（新流程：治理结果随模板回传并提交审批后进入） */
const allApprovalItems = computed(() => {
  if (!props.inspectionMode) return softwareList.value.filter(item => item.currentStep === 4)
  if (!inspectionAuthorized.value) return []
  return inspections.rounds.filter(round => round.submission).map(round => ({
    ...copy(round.submission.snapshot),
    id:round.id,
    govOwner:round.owner,
    createdAt:round.submission.at,
    warehouseTime:round.status === '已更新' ? round.review?.at : '',
    warehouseStatus:round.status,
  }))
})

const filteredList = computed(() => {
  let list = allApprovalItems.value
  const n = filters.name.trim().toLowerCase()
  const o = filters.owner.trim().toLowerCase()
  if (n) list = list.filter((i) => i.name.toLowerCase().includes(n))
  if (o) list = list.filter((i) => (i.govOwner || '').toLowerCase().includes(o))
  if (filters.status) list = list.filter((i) => i.warehouseStatus === filters.status)
  return list
})

function doFilter() {
  page.value = 1
}
function clearFilter() {
  if (activeTab.value === 'component') {
    componentFilters.name = ''
    componentFilters.version = ''
    componentFilters.status = ''
    componentFilters.owner = ''
    return
  }
  filters.name = ''
  filters.owner = ''
  filters.status = ''
  page.value = 1
}

/* —— 分页 —— */
const page = ref(1)
const pageSize = ref(10)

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

/** 基线列色调：全合格绿 / 有不合格红 / 未完成灰 */
function scoreTone(item) {
  const s = props.inspectionMode ? inspectionBaselineStats(item) : baselineStats(item)
  if (s.fail) return 'wav-score--bad'
  if (s.pass === s.total) return 'wav-score--ok'
  return 'wav-score--empty'
}

/** 基线状态文案：不合格 > 待核查 > 合格（列表只显示结论，不显示计数） */
function baselineStatusText(item) {
  const s = props.inspectionMode ? inspectionBaselineStats(item) : baselineStats(item)
  if (s.fail) return '不合格'
  if (s.pass === s.total) return '合格'
  return '待核查'
}

/* —— 只读基线核查弹窗：点击基线列查看 15 项结论 —— */
const scoreViewItem = ref(null)
function openScore(item) {
  scoreViewItem.value = props.inspectionMode ? copy(item) : item
}

/* —— 版本跳转软件详情 —— */
const router = useRouter()
function baselineHint(item) {
  return (props.inspectionMode ? inspectionBaselineHint(item) : baselineBlockReason(item)) || '基线指标全部合格'
}
function inspectBaselineDetail(jump) {
  const item=scoreViewItem.value
  scoreViewItem.value=null
  goSoftwareDetail(item,jump?.tab || 'intro')
}
function goSoftwareDetail(item,tab='intro') {
  if (props.inspectionMode) {
    router.push({name:'inspection-software-detail',query:{round:item.id,source:'submitted',from:'approval',user:inspectionActor.value.id,tab}})
    return
  }
  router.push({ name: 'software-detail', query: { name: item.name, version: item.version } })
}

/* —— 多选（待审批 / 已拒绝可选，均可批量审核入库） —— */
const selectedIds = ref([])

const selectedItems = computed(() =>
  allApprovalItems.value.filter((i) => selectedIds.value.includes(i.id) && isSelectable(i)),
)
const selectedCount = computed(() => selectedItems.value.length)
function inspectionApprovable(item) {
  const round=inspections.rounds.find(round=>round.id===item.id)
  const asset=round && inspections.assets[round.key]
  return item.warehouseStatus==='待审批' && inspectionScanReady(round) && inspectionBaselinePassed(item)
    && asset?.shelfStatus==='已入库' && asset.revision===round.baseRevision
}
const approvableItems = computed(() => props.inspectionMode ? selectedItems.value.filter(inspectionApprovable) : selectedItems.value)

const pageSelectable = computed(() => paginatedList.value.filter((i) => isSelectable(i)))
const isAllSelected = computed(() =>
  pageSelectable.value.length > 0 && pageSelectable.value.every((i) => selectedIds.value.includes(i.id)),
)
const isIndeterminate = computed(() => {
  const sel = pageSelectable.value.filter((i) => selectedIds.value.includes(i.id))
  return sel.length > 0 && sel.length < pageSelectable.value.length
})

function toggleAll(e) {
  if (e.target.checked) {
    const ids = pageSelectable.value.map((i) => i.id)
    selectedIds.value = [...new Set([...selectedIds.value, ...ids])]
  } else {
    const pageIds = new Set(pageSelectable.value.map((i) => i.id))
    selectedIds.value = selectedIds.value.filter((id) => !pageIds.has(id))
  }
}

function isSelectable(item) {
  return props.inspectionMode ? inspectionAuthorized.value && item.warehouseStatus === '待审批' : item.warehouseStatus !== '已入库'
}
function toggleSelect(item) {
  if (!isSelectable(item)) return
  const idx = selectedIds.value.indexOf(item.id)
  if (idx === -1) selectedIds.value.push(item.id)
  else selectedIds.value.splice(idx, 1)
}

function clearSelection() {
  selectedIds.value = []
}

/** 站内信接收人：需求提出方（submitter）。治理负责人通过「我的待治理清单」查看审核状态，不发站内信 */
function messageRecipientsOf(item) {
  const submitter = USERS.find((x) => x.name === item.submitter)
  return submitter ? [submitter.id] : ['user-super-1']
}

/** 审核入库：待审批 → 已入库，并回写入库需求清单状态，同时发送站内信 */
function approveItem(item) {
  lockInboundOf(item)
  approveWarehouse(item)
  syncInboundStatus(item)
  messageRecipientsOf(item).forEach((id) => sendMessage(id, 'approved', item.name))
}

/** 拒绝：待审批 → 已拒绝（记录原因）；高危漏洞软件加入黑名单，否则答疑联系管理员 */
function rejectItem(item, reason) {
  lockInboundOf(item)
  rejectWarehouse(item, reason)
  const type = (item.vulnCount || 0) > 0 ? 'blacklisted' : 'question'
  messageRecipientsOf(item).forEach((id) => sendMessage(id, type, item.name))
}

/**
 * 退回治理：把已进入审核的软件退回治理负责人，解除清单锁定以便重新回传。
 * 用于「回传后发现数据有误」但审批已开始的场景。
 */
function returnToGovernance(item, reason) {
  unlockInboundOf(item, reason)
  item.warehouseStatus = '待提交审批'
  item.rejectReason = ''
  if (!item.logs) item.logs = []
  item.logs.push({
    time: new Date().toLocaleString('zh-CN'),
    level: 'warn',
    msg: `平台管理员退回治理${reason ? `，原因：${reason}` : ''}`,
  })
  messageRecipientsOf(item).forEach((id) => sendMessage(id, 'question', item.name))
}

/** 命中该软件的所有入库需求清单（按软件名匹配，与回写入库状态同口径） */
function inboundListsOf(item) {
  const name = (item.name || '').toLowerCase()
  return getInboundRequests().filter((r) => (r.items || []).some((x) => x.name && x.name.toLowerCase() === name))
}

/** 审批动作发生即锁定清单，治理负责人不能再覆盖回传 */
function lockInboundOf(item) {
  inboundListsOf(item).forEach((r) => lockInboundReview(r.id, '平台管理员'))
}

/** 退回治理：解锁清单，允许治理负责人重新回传 */
function unlockInboundOf(item, reason) {
  inboundListsOf(item).forEach((r) => unlockInboundReview(r.id, { by: '平台管理员', reason }))
}

/* —— 二次确认（审核入库 / 拒绝） —— */
const confirmTarget = ref(null) // { items, action: 'approve' | 'reject', batch }
const rejectReasonInput = ref('')

function askApprove(item) {
  rejectReasonInput.value = ''
  confirmationError.value = ''
  confirmTarget.value = { items: [item], action: 'approve', batch: false }
}
function askReject(item) {
  rejectReasonInput.value = ''
  confirmTarget.value = { items: [item], action: 'reject', batch: false }
}
/** 拒绝后重新审核入库：走审核通过流程 */
function askReapprove(item) {
  confirmTarget.value = { items: [item], action: 'approve', batch: false }
}
/** 退回治理：退回后解除清单锁定，治理负责人可修正回传数据后再次提交 */
function askReturn(item) {
  confirmationError.value = ''
  rejectReasonInput.value = ''
  confirmTarget.value = { items: [item], action: 'return', batch: false }
}
/** 批量审核入库 */
function askBatchApprove() {
  rejectReasonInput.value = ''
  confirmationError.value = ''
  if (!approvableItems.value.length) return
  confirmTarget.value = { items: approvableItems.value, action: 'approve', batch: true }
}
/** 批量拒绝（仅对待审批生效，已拒绝的无需重复拒绝） */
function askBatchReject() {
  confirmationError.value = ''
  if (props.inspectionMode) {
    if (!selectedCount.value) return
    rejectReasonInput.value = ''
    confirmTarget.value = {items:selectedItems.value, action:'return', batch:true}
    return
  }
  const items = selectedItems.value.filter((i) => i.warehouseStatus === '待审批')
  if (!items.length) return
  rejectReasonInput.value = ''
  confirmTarget.value = { items, action: 'reject', batch: true }
}
function cancelConfirm() {
  confirmationError.value = ''
  confirmTarget.value = null
  rejectReasonInput.value = ''
}
function confirmAction() {
  if (!confirmTarget.value) return
  const { items, action } = confirmTarget.value
  if (props.inspectionMode) {
    try {
      const selected=new Set(items.map(item=>item.id))
      const eligible=allApprovalItems.value.filter(item=>selected.has(item.id)
        && (action==='approve'?inspectionApprovable(item):isSelectable(item)))
      if(!eligible.length)throw new Error('申请状态已变化，暂无符合条件的数据。')
      reviewInspections(eligible.map(item=>item.id),action === 'approve',rejectReasonInput.value,inspectionActor.value)
      cancelConfirm()
      clearSelection()
    } catch (error) {
      confirmationError.value = error.message
    }
    return
  }
  if (action === 'reject' && !rejectReasonInput.value.trim()) return
  if (action === 'approve') items.forEach((item) => approveItem(item))
  else if (action === 'return') items.forEach((item) => returnToGovernance(item, rejectReasonInput.value.trim()))
  else items.forEach((item) => rejectItem(item, rejectReasonInput.value.trim()))
  confirmTarget.value = null
  rejectReasonInput.value = ''
  clearSelection()
}

/** 按软件名回写入库需求清单状态：该清单中任一软件被审核通过 → 清单标记已入库 */
function syncInboundStatus(item) {
  const list = getInboundRequests()
  list.forEach((r) => {
    if (r.status === '已入库') return
    const hit = (r.items || []).some((x) => x.name && x.name.toLowerCase() === (item.name || '').toLowerCase())
    if (hit) updateInboundStatus(r.id, '已入库')
  })
}

const confirmationVerb = computed(() => {
  if (confirmTarget.value?.action === 'approve') return props.inspectionMode ? '更新入库' : '审核入库'
  return confirmTarget.value?.action === 'return' ? '退回治理' : '拒绝'
})
const confirmationTitle = computed(() => (confirmTarget.value?.batch ? '批量' : '确认') + confirmationVerb.value)
watch([() => props.inspectionMode, () => route.query.user], () => {
  activeTab.value='software'
  clearFilter()
  clearSelection()
  cancelConfirm()
  scoreViewItem.value=null
})
watch([() => filters.name, () => filters.owner, () => filters.status], () => {
  if (props.inspectionMode) { page.value=1; clearSelection() }
})
watch(totalPages, total => { if (page.value>total) page.value=total })
</script>

<style scoped>
/* 待入库类型切换：下划线 Tab */
.wav-tabs { display: flex; gap: 24px; margin-bottom: 14px; border-bottom: 1px solid #e5e7eb; }
.wav-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 0;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  font-family: inherit;
  font-size: 13px;
  color: #6b7280;
  cursor: pointer;
}
.wav-tab:hover { color: #374151; }
.wav-tab.is-active { color: #075bd8; border-bottom-color: #075bd8; font-weight: 600; }
.wav-component-state { padding: 1px 8px; border-radius: 9px; font-size: 12px; background: #f3f4f6; color: #6b7280; }
.wav-component-state.is-approved { background: #fffbeb; color: #b45309; }
.wav-component-state.is-stored { background: #ecfdf5; color: #059669; }
.wav-component-state.is-rejected { background: #fef2f2; color: #dc2626; }
/* 原因列：超长省略，悬停看全文 */
.wav-cause {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 版本可点击 */
.wav-link {
  padding: 0;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: inherit;
  color: #2563eb;
  cursor: pointer;
}
.wav-link:hover { text-decoration: underline; }
/* 组件详情 */
.wav-detail-kv { margin: 0 0 12px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 18px; }
.wav-detail-kv > div { display: flex; gap: 10px; font-size: 12.5px; min-width: 0; }
.wav-detail-kv dt { width: 84px; flex-shrink: 0; color: #9ca3af; }
.wav-detail-kv dd { margin: 0; color: #374151; min-width: 0; word-break: break-all; }
.wav-code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
.wav-detail-sub { margin: 0 0 8px; font-size: 13px; font-weight: 600; color: #111827; }
.wav-detail-logs { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; color: #6b7280; }

.wav-page {
  padding: 8px 24px 32px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
}

/* 卡片 */
.wav-card {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
  margin-bottom: 16px;
}
.wav-card-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: 1px solid #f0f0f0;
}
.wav-table-hd {
  border-bottom: none;
  padding-bottom: 12px;
}
.wav-table-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #111827;
}
.wav-table-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.wav-selected-tip {
  font-size: 12px;
  font-weight: 600;
  color: #075bd8;
}
/* 筛选信息卡 */
.wav-filter-toggle {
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
.wav-caret {
  display: inline-block;
  width: 0;
  height: 0;
  border-left: 5px solid transparent;
  border-right: 5px solid transparent;
  border-top: 6px solid #6b7280;
  transition: transform 0.2s;
}
.wav-caret.is-open {
  transform: rotate(180deg);
}
.wav-filter-title {
  font-size: 15px;
  font-weight: 600;
  color: #111827;
}
.wav-filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.wav-filter-body {
  padding: 16px 20px 20px;
}
.wav-filter-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px 20px;
}
.wav-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.wav-label {
  font-size: 13px;
  color: #374151;
  font-weight: 500;
}
.wav-input {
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
.wav-input::placeholder {
  color: #9ca3af;
}
.wav-input:focus {
  border-color: #075bd8;
  box-shadow: 0 0 0 2px rgba(7, 91, 216, 0.12);
}

/* 表格 */
.wav-table-wrap {
  overflow-x: auto;
  padding: 0 20px;
}
.wav-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.wav-table th,
.wav-table td {
  padding: 12px 10px;
  text-align: left;
  border-bottom: 1px solid #f0f0f0;
  vertical-align: middle;
  white-space: nowrap;
}
.wav-table th {
  font-weight: 500;
  color: #6b7280;
  background: #fafafa;
}
.wav-table tbody tr:hover {
  background: #fafafa;
}
/* 多选复选框列 */
.wav-th-chk,
.wav-td-chk {
  width: 40px;
  text-align: center;
}
.wav-th-chk input,
.wav-td-chk input {
  width: 16px;
  height: 16px;
  accent-color: #075bd8;
  cursor: pointer;
}
.wav-td-chk input:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
/* 确认弹窗：拒绝原因输入 */
.wav-confirm-sub {
  margin: 4px 0 6px;
  font-size: 12px;
  color: #6b7280;
  word-break: break-all;
}
.wav-confirm-reason {
  margin-top: 10px;
}
.wav-textarea {
  min-height: 76px;
  padding: 8px 12px;
  resize: vertical;
  line-height: 1.5;
  font-family: inherit;
}
.wav-required {
  margin-left: 2px;
  color: #075bd8;
}
.wav-name {
  color: #111827;
  font-weight: 500;
}
/* 版本链接：点击跳转软件详情 */
.wav-version-link {
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  color: #2563eb;
  cursor: pointer;
  transition: color 0.12s;
}
.wav-version-link:hover {
  color: #075bd8;
  text-decoration: underline;
}
.wav-empty {
  text-align: center;
  color: #9ca3af;
  padding: 24px 12px;
}
.wav-td-op {
  text-align: right;
}

/* 治理负责人 */
.wav-owner-name {
  font-weight: 600;
  color: #374151;
}

/* 漏洞数标签 */
.wav-vuln {
  display: inline-block;
  min-width: 24px;
  text-align: center;
  padding: 1px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 18px;
}
.wav-vuln--none {
  color: #166534;
  background: #f0fdf4;
}
.wav-vuln--risk {
  color: #991b1b;
  background: #fef2f2;
}

/* 状态 / 评分 */
.wav-score {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
/* 评分列可点击 */
.wav-score--link {
  border: none;
  font-family: inherit;
  cursor: pointer;
  transition: filter 0.15s, opacity 0.15s;
}
.wav-score--link:hover {
  filter: brightness(0.92);
  opacity: 0.85;
}
.wav-score--ok {
  color: #16a34a;
  background: #f0fdf4;
}
.wav-score--bad {
  color: #dc2626;
  background: #fef2f2;
}
.wav-score--empty {
  color: #9ca3af;
  background: #f3f4f6;
}
.wav-status {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}
.wav-status--待审批 {
  color: #b45309;
  background: #fef3c7;
  border: 1px solid #fde68a;
}
.wav-status--已入库 {
  color: #16a34a;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}
.wav-status--已拒绝 {
  color: #dc2626;
  background: #fef2f2;
  border: 1px solid #fecaca;
}
.wav-status--已作废 {
  color: #6b7280;
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
}

/* 操作按钮（统一：白底红字文字按钮，语义靠 hover 区分） */
.wav-op {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 10px;
  border: 0 solid #e5e7eb;
  border-radius: 6px;
  background: #fff;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  color: #075bd8;
  cursor: pointer;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}
.wav-op:hover {
  background: #fef2f2;
  border-color: #fecaca;
}
/* 审核入库：主操作，hover 红底白字突出 */
.wav-op--approve {
  font-weight: 600;
}
.wav-op--approve:hover {
  background: #075bd8;
  color: #fff;
  border-color: #075bd8;
}
/* 拒绝：危险操作，hover 深红底白字 */
.wav-op--danger {
  color: #dc2626;
}
.wav-op--danger:hover {
  background: #dc2626;
  color: #fff;
  border-color: #dc2626;
}
.wav-sep {
  margin: 0 6px;
  color: #e5e7eb;
  font-size: 12px;
  user-select: none;
}

/* 通用按钮 */
.wav-btn {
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
.wav-btn--primary {
  background: #075bd8;
  color: #fff;
  border-color: #075bd8;
}
.wav-btn--primary:hover {
  background: #064fba;
  border-color: #064fba;
}
.wav-btn--danger {
  background: #fff;
  color: #dc2626;
  border-color: #dc2626;
}
.wav-btn--danger:hover {
  background: #dc2626;
  color: #fff;
}
.wav-btn--outline {
  background: #fff;
  color: #374151;
  border-color: #d1d5db;
}
.wav-btn--outline:hover {
  border-color: #075bd8;
  color: #075bd8;
}

/* 页脚分页 */
.wav-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 20px 16px;
  border-top: 1px solid #f0f0f0;
}
.wav-total {
  font-size: 12px;
  color: #6b7280;
}
.wav-pager {
  display: flex;
  align-items: center;
  gap: 6px;
}
.wav-page-btn {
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
.wav-page-btn:hover:not(:disabled):not(.is-active) {
  border-color: #075bd8;
  color: #075bd8;
}
.wav-page-btn.is-active {
  background: #075bd8;
  border-color: #075bd8;
  color: #fff;
}
.wav-page-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.wav-page-ellipsis {
  padding: 0 4px;
  color: #9ca3af;
  font-size: 13px;
  user-select: none;
}
.wav-page-size {
  margin-left: 4px;
}
.wav-page-select {
  height: 32px;
  padding: 0 28px 0 10px;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  font-size: 12px;
  color: #374151;
  background: #fff;
  cursor: pointer;
  font-family: inherit;
}

/* 弹窗 */
.wav-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(17, 24, 39, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.wav-modal {
  width: min(760px, 100%);
  max-height: 88vh;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.18);
  overflow: hidden;
}

/* 二次确认弹窗：窄版 */
.wav-modal--sm {
  width: min(420px, 100%);
}

.wav-confirm-body {
  padding: 18px 20px 20px;
}

.wav-confirm-text {
  margin: 0 0 6px;
  font-size: 14px;
  line-height: 1.6;
  color: #374151;
}

.wav-confirm-text strong {
  color: #111827;
}

.wav-confirm-hint {
  margin: 0;
  font-size: 12px;
  color: #9ca3af;
  line-height: 1.5;
}
.wav-confirm-hint--warn {
  color: #b45309;
  background: #fef3c7;
  border: 1px solid #fde68a;
  border-radius: 6px;
  padding: 8px 10px;
  margin-top: 8px;
}
.wav-confirm-hint--warn strong {
  color: #b91c1c;
}
.wav-modal-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-bottom: 1px solid #f0f0f0;
  flex-shrink: 0;
}
.wav-modal-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #111827;
}
.wav-modal-close {
  border: none;
  background: none;
  font-size: 16px;
  color: #9ca3af;
  cursor: pointer;
  padding: 4px;
}
.wav-modal-close:hover {
  color: #dc2626;
}
.wav-modal-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  padding: 12px 20px;
  background: #fafafa;
  border-bottom: 1px solid #f0f0f0;
  font-size: 12px;
  color: #6b7280;
  flex-shrink: 0;
}
.wav-modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.wav-muted {
  margin: 0;
  font-size: 12px;
  color: #9ca3af;
}
.wav-modal-ft {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px;
  border-top: 1px solid #f0f0f0;
  flex-shrink: 0;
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

.wav-status--已更新 { color:#16a34a; background:#f0fdf4; border:1px solid #bbf7d0; }
.wav-status--已退回 { color:#dc2626; background:#fef2f2; border:1px solid #fecaca; }
</style>
