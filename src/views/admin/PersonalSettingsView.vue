<template>
  <div class="settings-page">
    <!-- ========== 标签页导航 ========== -->
    <div class="settings-tabs">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        class="settings-tab"
        :class="{ 'is-active': activeTab === tab.key }"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="settings-card" :class="{'is-profile':activeTab==='profile'}">
      <!-- ========== 个人信息 ========== -->
      <div v-if="activeTab === 'profile'" class="settings-form">
        <div class="form-row profile-avatar-row"><span class="form-label">头像</span><div class="form-control"><div class="avatar-preview"><img v-if="currentUser.avatar" :src="currentUser.avatar" alt="用户头像"><svg v-else width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></div></div></div>
        <div class="form-row"><span class="form-label"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/></svg>昵称 <span class="required">*</span></span><div class="form-control"><div class="form-field-row"><input v-if="editingField==='nickname'" v-model.trim="form.nickname" class="form-input profile-edit" maxlength="32" aria-label="昵称" placeholder="请输入昵称"><span v-else class="profile-value">{{ form.nickname }}</span><button v-if="!editingField" type="button" class="btn-edit-icon" aria-label="编辑昵称" @click="editingField='nickname'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 3 5 5-12 12-6 1 1-6zM14 5l5 5"/></svg></button></div></div></div>
        <div class="form-row"><span class="form-label"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/></svg>邮件 <span class="required">*</span></span><div class="form-control"><div class="form-field-row"><span class="profile-value">{{ maskEmail(form.email) }}</span><button type="button" class="btn-edit-icon" aria-label="编辑邮箱" @click="openEmail"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 3 5 5-12 12-6 1 1-6zM14 5l5 5"/></svg></button></div></div></div>
        <div class="form-row"><span class="form-label"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 3 4 1 2 5-3 2a15 15 0 0 0 6 6l2-3 5 2 1 4c-8 4-21-9-17-17z"/></svg>电话 <span class="required">*</span></span><div class="form-control"><div class="form-field-row"><input v-if="editingField==='phone'" v-model.trim="form.phone" class="form-input profile-edit" maxlength="11" inputmode="tel" aria-label="电话" placeholder="请输入电话"><span v-else class="profile-value">{{ maskPhone(form.phone) }}</span><button v-if="!editingField" type="button" class="btn-edit-icon" aria-label="编辑电话" @click="editingField='phone'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 3 5 5-12 12-6 1 1-6zM14 5l5 5"/></svg></button></div></div></div>
        <div class="form-row"><span class="form-label"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>密码</span><div class="form-control"><button type="button" class="btn-link" @click="handleResetPwd">重置密码</button></div></div>
        <p v-if="profileMessage" class="profile-feedback" :class="{error:profileError}" role="status">{{ profileMessage }}</p>
        <div v-if="editingField" class="form-actions"><button type="button" class="btn btn-ghost" @click="cancelProfileEdit">取消</button><button type="button" class="btn btn-primary" @click="handleSave">保存</button></div>
      </div>

      <!-- ========== 我的治理清单 ========== -->
      <div v-if="activeTab === 'my-governance'" class="mg-card">
        <!-- 筛选信息 -->
        <header class="mg-card-hd">
          <button type="button" class="mg-filter-toggle" :aria-expanded="govFilterOpen" @click="govFilterOpen = !govFilterOpen">
            <span class="mg-caret" :class="{ 'is-open': govFilterOpen }" aria-hidden="true" />
            <span class="mg-filter-title">筛选信息</span>
          </button>
          <div class="mg-filter-actions">
            <button type="button" class="mg-btn mg-btn--outline" @click="clearGovFilter">清空</button>
          </div>
        </header>
        <div v-show="govFilterOpen" class="mg-filter-body">
          <div class="mg-filter-grid">
            <div class="mg-field">
              <label class="mg-label">软件名称</label>
              <input v-model.trim="govFilters.name" type="text" class="mg-input" placeholder="请输入软件名称" />
            </div>
            <div class="mg-field">
              <label class="mg-label">版本</label>
              <input v-model.trim="govFilters.version" type="text" class="mg-input" placeholder="请输入版本号" />
            </div>
            <div class="mg-field">
              <label class="mg-label">审核状态</label>
              <SearchSelect v-model="govFilters.status" class="mg-input" :options="STATUS_OPTIONS" all-label="全部" />
            </div>
            <div class="mg-field">
              <label class="mg-label">治理负责人</label>
              <SearchSelect v-model="govFilters.owner" class="mg-input" :options="OWNER_OPTIONS" all-label="全部" />
            </div>
          </div>
        </div>

        <!-- 数据表格（字段与软件治理最后一步一致） -->
        <div class="mg-table-wrap">
          <table class="mg-table">
            <thead>
              <tr>
                <th>软件名称</th>
                <th>版本</th>
                <th>源码托管地址</th>
                <th>治理负责人</th>
                <th>提交时间</th>
                <th>入库时间</th>
                <th>审核状态</th>
                <th>原因</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in govPaginated" :key="item.id">
                <td class="mg-name">{{ item.name }}</td>
                <td>
                  <button
                    v-if="isScanned(item)"
                    type="button"
                    class="mg-version-link"
                    @click="openComponentGovernance(item)"
                  >{{ item.version }}</button>
                  <span v-else>{{ item.version }}</span>
                </td>
                <td class="mg-url" :title="item.repoUrl">{{ item.repoUrl || '—' }}</td>
                <td>
                  <span class="mg-owner-name">{{ item.govOwner || '—' }}</span>
                </td>
                <td>{{ item.createdAt || '—' }}</td>
                <td>{{ item.warehouseTime || '—' }}</td>
                <td><span class="mg-status" :class="'mg-status--' + item.warehouseStatus">{{ item.warehouseStatus }}</span></td>
                <td class="mg-reject-reason" :title="reasonOf(item)">{{ reasonOf(item) }}</td>
              </tr>
              <tr v-if="!govPaginated.length">
                <td colspan="8" class="mg-empty">暂无治理清单数据</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- 分页器 -->
        <footer v-if="filteredItems.length" class="mg-footer">
          <span class="mg-total">共计 {{ filteredItems.length }} 条</span>
          <div class="mg-pager">
            <button type="button" class="mg-page-btn" :disabled="govPage <= 1" aria-label="上一页" @click="govPage = Math.max(1, govPage - 1)">‹</button>
            <template v-for="(p, idx) in govPageItems" :key="`${p}-${idx}`">
              <span v-if="p === '…'" class="mg-page-ellipsis">…</span>
              <button v-else type="button" class="mg-page-btn" :class="{ 'is-active': p === govPage }" @click="govPage = p">{{ p }}</button>
            </template>
            <button type="button" class="mg-page-btn" :disabled="govPage >= govTotalPages" aria-label="下一页" @click="govPage = Math.min(govTotalPages, govPage + 1)">›</button>
            <label class="mg-page-size">
              <span class="visually-hidden">每页条数</span>
              <SearchSelect v-model="govPageSize" class="mg-page-select" :options="PAGE_SIZE_OPTIONS" number />
            </label>
          </div>
        </footer>
      </div>

      <!-- ========== 组件入库：从已扫描完成的软件中选择组件 ========== -->
      <div v-if="componentPicker" class="mg-dialog-mask" @click.self="closeComponentPicker">
        <div class="mg-dialog mg-dialog--wide" role="dialog" aria-modal="true">
          <h3 class="mg-dialog-title">
            {{ componentPicker.name }} {{ componentPicker.version }} · 选择入库组件
          </h3>
          <p class="mg-dialog-text">
            扫描出 {{ componentRows.length }} 个组件，已选 {{ selectedComponentIds.length }} 个。提交后进入组件治理任务（备份 → 扫描 → 审核 → 入库）。
          </p>
          <div class="mg-comp-bar">
            <button type="button" class="mg-btn mg-btn--outline" @click="selectAllComponents">全选组件</button>
            <button type="button" class="mg-btn mg-btn--outline" @click="clearComponentSelection">清空选择</button>
          </div>
          <div class="mg-table-wrap mg-comp-table">
            <table class="mg-table">
              <thead>
                <tr>
                  <th class="mg-comp-check-col">选</th>
                  <th>组件名称</th>
                  <th>版本</th>
                  <th>生态</th>
                  <th>许可证</th>
                  <th>依赖类型</th>
                  <th>漏洞数</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in componentPageItems" :key="c.id" class="mg-comp-row" @click="toggleComponent(c.id)">
                  <td>
                    <span class="mg-comp-check" :class="{ 'is-on': selectedComponentIds.includes(c.id) }">
                      {{ selectedComponentIds.includes(c.id) ? '✓' : '○' }}
                    </span>
                  </td>
                  <td class="mg-name">{{ c.name }}</td>
                  <td>{{ c.version }}</td>
                  <td>{{ c.eco }}</td>
                  <td>{{ c.license }}</td>
                  <td>{{ c.depType === 'direct' ? '直接依赖' : '间接依赖' }}</td>
                  <td>{{ c.vulnCount || 0 }}</td>
                </tr>
                <tr v-if="!componentRows.length">
                  <td colspan="7" class="mg-empty">该软件暂无扫描组件</td>
                </tr>
              </tbody>
            </table>
          </div>
          <footer class="mg-comp-pager">
            <span class="mg-total">共 {{ componentRows.length }} 条</span>
            <div class="mg-pager">
              <button type="button" class="mg-page-btn" :disabled="componentPage <= 1" @click="componentPage -= 1">‹</button>
              <span class="mg-page-btn is-active">{{ componentPage }}</span>
              <button type="button" class="mg-page-btn" :disabled="componentPage >= componentPageCount" @click="componentPage += 1">›</button>
            </div>
          </footer>
          <div class="mg-dialog-ft">
            <button type="button" class="mg-dialog-btn" @click="closeComponentPicker">取消</button>
            <button
              type="button"
              class="mg-dialog-btn mg-dialog-btn--primary"
              :disabled="!selectedComponentIds.length"
              @click="submitComponents"
            >提交到组件治理任务 ({{ selectedComponentIds.length }})</button>
          </div>
        </div>
      </div>

      <!-- ========== 重新发起治理确认 ========== -->
      <div v-if="reopenTarget" class="mg-dialog-mask" @click.self="cancelReopen">
        <div class="mg-dialog" role="dialog" aria-modal="true" aria-labelledby="mg-reopen-title">
          <h3 id="mg-reopen-title" class="mg-dialog-title">重新发起治理</h3>
          <p class="mg-dialog-text">
            将为 <strong>{{ reopenTarget.name }} v{{ reopenTarget.version }}</strong>
            发起新一轮治理（第 {{ (reopenTarget.round || 1) + 1 }} 轮）。原已作废记录保持不可恢复，作为历史保留可查。
          </p>
          <div class="mg-dialog-field">
            <label class="mg-dialog-label">重新治理原因</label>
            <textarea
              v-model="reopenReason"
              class="mg-dialog-textarea"
              rows="3"
              placeholder="请说明重新发起治理的原因（选填），将记入治理日志"
            />
          </div>
          <div class="mg-dialog-ft">
            <button type="button" class="mg-dialog-btn" @click="cancelReopen">取消</button>
            <button type="button" class="mg-dialog-btn mg-dialog-btn--primary" @click="confirmReopen">确认发起</button>
          </div>
        </div>
      </div>

      <!-- ========== 订阅列表 ========== -->
      <div v-if="activeTab === 'subscription'" class="settings-empty">
        <p class="empty-text">暂无订阅列表内容</p>
      </div>

      <!-- ========== 预警信息 ========== -->
      <div v-if="activeTab === 'alert'" class="settings-empty">
        <p class="empty-text">暂无预警信息</p>
      </div>

      <!-- ========== 预警信息设置 ========== -->
      <div v-if="activeTab === 'alert-settings'" class="settings-empty">
        <p class="empty-text">暂无预警信息设置</p>
      </div>
    </div>
    <AccountSecurityDialog :open="!!securityMode" :mode="securityMode || 'password'" :user="currentUser" @close="securityMode=''" @updated="refreshProfile" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getInboundRequests } from '../../data/inboundRequests.js'
import { softwareList, voidedList, reopenGovernance } from '../../data/governanceStore.js'
import { sbomOf, dedupeByPurl } from './governance-components/data/componentSbom.js'
import { createTasks } from './governance-components/data/componentTasks.js'
import { USERS } from '../../data/orgData.js'
import AccountSecurityDialog from '../../components/gov/AccountSecurityDialog.vue'
import {accounts,saveDemoProfile} from '../../data/emailAuth.js'
import {maskEmail,maskPhone} from '../../data/securityPolicy.js'
import SearchSelect from '../../components/common/SearchSelect.vue'

const route = useRoute()
const router = useRouter()
const profileVersion=ref(0)
const currentUser=computed(()=>{void profileVersion.value;return accounts().find(u=>u.id===(route.query.user||sessionStorage.getItem('tosslib-auth-user'))) || accounts()[0]})

const activeTab = ref('profile')

const tabs = [
  { key: 'profile', label: '个人信息' },
  { key: 'subscription', label: '订阅列表' },
  { key: 'alert', label: '预警信息' },
  { key: 'alert-settings', label: '预警信息设置' },
  { key: 'my-governance', label: '我的治理清单' },
]

const form=reactive({nickname:'',email:'',phone:''})
const editingField=ref(''),securityMode=ref(''),profileMessage=ref(''),profileError=ref(false)
function loadProfile(){form.nickname=currentUser.value.name || currentUser.value.username;form.email=currentUser.value.email || '';form.phone=currentUser.value.phone || ''}
watch(()=>currentUser.value.id,()=>{loadProfile();editingField.value='';securityMode.value='';profileMessage.value=''}, {immediate:true})
function refreshProfile(){profileVersion.value++;loadProfile()}
function cancelProfileEdit(){loadProfile();editingField.value='';profileMessage.value=''}
function handleResetPwd(){profileMessage.value='';securityMode.value='password'}
function openEmail(){profileMessage.value='';securityMode.value='email'}
function handleSave(){
 profileError.value=false;profileMessage.value=''
 if(!form.nickname || form.nickname.length>32){profileError.value=true;profileMessage.value='昵称需为1–32个字符';return}
 if(editingField.value==='phone'&&!/^1\d{10}$/.test(form.phone)){profileError.value=true;profileMessage.value='请输入正确的11位手机号码';return}
 saveDemoProfile(currentUser.value.id,{name:form.nickname,phone:form.phone})
 refreshProfile();editingField.value='';profileMessage.value='已保存'
}

/* —— 我的治理清单：当前用户上传的清单及其中软件数据情况 —— */
const isSuperAdmin = computed(() => currentUser.value?.role === 'superadmin')

const userOrgIds = computed(() => {
  const u = currentUser.value
  if (!u) return []
  if (Array.isArray(u.orgIds) && u.orgIds.length) return u.orgIds.filter(Boolean)
  if (u.orgId) return [u.orgId]
  return []
})

/** 当前用户相关的入库需求清单：平台管理员看全部，库主看本组织被分配的，成员看自己提交的 */
const myInboundLists = computed(() => {
  const list = getInboundRequests()
  if (isSuperAdmin.value) return list
  if (currentUser.value?.role === 'owner') {
    return list.filter((r) => r.assignedOrgId && userOrgIds.value.includes(r.assignedOrgId))
  }
  return list.filter((r) => (r.submitter || r.reporter) === currentUser.value?.name)
})

/** 当前用户治理的软件：治理列表 + 已作废记录（作废后从治理列表移除，记录保留展示） */
const myGovernanceItems = computed(() => {
  const merged = [...voidedList.value, ...softwareList.value]
  if (isSuperAdmin.value) return merged
  if (currentUser.value?.role === 'owner') {
    return merged.filter((i) => i.govOwner === currentUser.value.name)
  }
  return merged.filter((i) => (i.submitter || i.govOwner) === currentUser.value.name)
})

/* —— 筛选 —— */
const govFilterOpen = ref(true)
const govFilters = reactive({ name: '', version: '', status: '', owner: '' })

/** 治理负责人选项：取当前清单中出现过的负责人去重 */
const OWNER_OPTIONS = computed(() =>
  [...new Set(myGovernanceItems.value.map((i) => i.govOwner).filter(Boolean))]
    .map((o) => ({ value: o, label: o })),
)

const STATUS_OPTIONS = [
  { value: '已扫描', label: '已扫描' },
  { value: '待审批', label: '待审批' },
  { value: '已入库', label: '已入库' },
  { value: '已拒绝', label: '已拒绝' },
  { value: '已作废', label: '已作废' },
]
const PAGE_SIZE_OPTIONS = [
  { value: 10, label: '10条/页' },
  { value: 20, label: '20条/页' },
  { value: 50, label: '50条/页' },
]

const filteredItems = computed(() => {
  let list = myGovernanceItems.value
  const name = govFilters.name.trim().toLowerCase()
  const version = govFilters.version.trim().toLowerCase()
  if (name) list = list.filter((i) => i.name.toLowerCase().includes(name))
  if (version) list = list.filter((i) => (i.version || '').toLowerCase().includes(version))
  if (govFilters.status) list = list.filter((i) => i.warehouseStatus === govFilters.status)
  if (govFilters.owner) list = list.filter((i) => (i.govOwner || '') === govFilters.owner)
  // 审核状态轮转排序：已扫描 → 待审批 → 已入库 → 已拒绝 → 已作废 各取一条循环，
  // 首屏即可看到全部状态，同类记录之间保持原有顺序
  const statusOrder = ['已扫描', '待审批', '已入库', '已拒绝', '已作废']
  const buckets = statusOrder.map((s) => list.filter((i) => i.warehouseStatus === s))
  const others = list.filter((i) => !statusOrder.includes(i.warehouseStatus))
  const out = []
  const grouped = buckets.reduce((sum, b) => sum + b.length, 0)
  for (let idx = 0; out.length < grouped; idx += 1) {
    let pushed = false
    buckets.forEach((b) => {
      if (b[idx]) {
        out.push(b[idx])
        pushed = true
      }
    })
    if (!pushed) break
  }
  return [...out, ...others]
})

/* —— 组件入库：提交人从已扫描完成的软件中挑选需要治理入库的组件 —— */
const componentPicker = ref(null)
const componentRows = ref([])
const selectedComponentIds = ref([])
const componentPage = ref(1)
const COMPONENT_PAGE_SIZE = 10

const componentPageCount = computed(() => Math.max(1, Math.ceil(componentRows.value.length / COMPONENT_PAGE_SIZE)))
const componentPageItems = computed(() => {
  const start = (componentPage.value - 1) * COMPONENT_PAGE_SIZE
  return componentRows.value.slice(start, start + COMPONENT_PAGE_SIZE)
})

/** 能否进入组件遴选：只有已拒绝、已作废的软件不可点，其余状态均可 */
function isScanned(item) {
  if (!item) return false
  return item.warehouseStatus !== '已拒绝' && item.warehouseStatus !== '已作废'
}

/** 打开组件选择：展示该软件扫描出的组件清单 */
function openComponentPicker(item) {
  if (!isScanned(item)) {
    window.alert('该软件尚未完成扫描，暂无组件可入库')
    return
  }
  componentPicker.value = item
  componentRows.value = dedupeByPurl(sbomOf(item))
  selectedComponentIds.value = []
  componentPage.value = 1
}

function closeComponentPicker() {
  componentPicker.value = null
  componentRows.value = []
  selectedComponentIds.value = []
}

function toggleComponent(id) {
  const set = new Set(selectedComponentIds.value)
  if (set.has(id)) set.delete(id)
  else set.add(id)
  selectedComponentIds.value = [...set]
}

function selectAllComponents() {
  selectedComponentIds.value = componentRows.value.map((c) => c.id)
}

function clearComponentSelection() {
  selectedComponentIds.value = []
}

/** 提交到组件治理任务：备份 → 扫描 → 审核 → 入库 */
function submitComponents() {
  if (!componentPicker.value || !selectedComponentIds.value.length) return
  const chosen = componentRows.value.filter((c) => selectedComponentIds.value.includes(c.id))
  const { created, skipped } = createTasks(chosen, componentPicker.value)
  window.alert(`已提交 ${created} 个组件进入组件治理任务${skipped ? `，跳过重复 ${skipped} 个` : ''}`)
  closeComponentPicker()
}

function clearGovFilter() {
  govFilters.name = ''
  govFilters.version = ''
  govFilters.status = ''
  govFilters.owner = ''
  govPage.value = 1
}

/** 「原因」列：已拒绝→拒绝原因，已作废→作废原因，必须存在；缺失时显式警示 */
function reasonOf(item) {
  if (item.warehouseStatus === '已拒绝') return item.rejectReason || '未填写原因'
  if (item.warehouseStatus === '已作废') return item.voidReason || '未填写原因'
  return '—'
}

/** 已入库软件版本点击 → 软件详情 */
function goSoftwareDetail(item) {
  router.push({ name: 'software-detail', query: { name: item.name, version: item.version } })
}

/** 已扫描完成 → 进入组件遴选页（原侧栏选择器整页化），勾选组件后提交组件治理 */
function openComponentGovernance(item) {
  router.push({
    name: 'admin-gov-components',
    query: { software: String(item.id), name: item.name, version: item.version },
  })
}

/* ===== 重新发起治理：原作废记录保持终态，另起一轮新治理 ===== */
const reopenTarget = ref(null)
const reopenReason = ref('')
const reopenDone = ref(null)

/** 可重新发起：已作废且作废类型不是「永久拉黑」 */
function canReopen(item) {
  return item && item.warehouseStatus === '已作废' && item.voidType !== 'permanent'
}

function openReopen(item) {
  reopenTarget.value = item
  reopenReason.value = ''
  reopenDone.value = null
}

function cancelReopen() {
  reopenTarget.value = null
  reopenReason.value = ''
}

function confirmReopen() {
  const record = reopenTarget.value
  if (!record) return
  const created = reopenGovernance(record, {
    reason: reopenReason.value.trim(),
    by: currentUser.value?.name || '',
  })
  reopenDone.value = created ? `已发起第 ${created.round} 轮治理，可在「软件治理」中继续处理` : null
  reopenTarget.value = null
  reopenReason.value = ''
}

/* —— 分页 —— */
const govPage = ref(1)
const govPageSize = ref(10)
const govTotalPages = computed(() => Math.max(1, Math.ceil(filteredItems.value.length / govPageSize.value)))
const govPaginated = computed(() => {
  const start = (govPage.value - 1) * govPageSize.value
  return filteredItems.value.slice(start, start + govPageSize.value)
})
const govPageItems = computed(() => {
  const total = govTotalPages.value
  const cur = govPage.value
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
watch(govPageSize, () => { govPage.value = 1 })
</script>

<style scoped>
.settings-page {
  min-height: 100%;
}

.page-header {
  margin-bottom: 20px;
}

.page-title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: var(--admin-text, #1a1a1a);
}

/* ========== 标签页 ========== */
.settings-tabs {
  display: flex;
  gap: 0;
  border-bottom: 1px solid var(--admin-border, #e5e7eb);
  margin-bottom: 24px;
}

.settings-tab {
  padding: 12px 24px;
  font-size: 14px;
  font-weight: 500;
  color: var(--admin-muted, #6b7280);
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;
  font-family: inherit;
  letter-spacing: 0.5px;
}

.settings-tab:hover {
  color: var(--admin-text, #1a1a1a);
}

.settings-tab.is-active {
  color: var(--admin-primary, #075bd8);
  border-bottom-color: var(--admin-primary, #075bd8);
}

/* ========== 卡片容器 ========== */
.settings-card {
  background: var(--admin-card, #fff);
  border: 1px solid var(--admin-border, #e5e7eb);
  border-radius: 12px;
  padding: 8px 28px 28px;
}

/* ========== 表单 ========== */
.settings-form {
  display: flex;
  flex-direction: column;
}

.form-row {
  display: flex;
  align-items: flex-start;
  padding: 20px 0;
  border-bottom: 1px solid var(--admin-border, #e5e7eb);
}

.form-row:last-of-type {
  border-bottom: none;
}

.form-label {
  width: 120px;
  flex-shrink: 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--admin-text, #1a1a1a);
  line-height: 36px;
}

.required {
  color: #dc2626;
  margin-left: 2px;
}

.form-control {
  flex: 1;
  min-width: 0;
}

.form-field-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.form-input {
  flex: 1;
  min-width: 0;
  max-width: 360px;
  padding: 8px 12px;
  font-size: 14px;
  border: 1px solid var(--admin-border, #e5e7eb);
  border-radius: 6px;
  background: var(--admin-bg, #fafafa);
  color: var(--admin-text, #1a1a1a);
  font-family: inherit;
  transition: border-color 0.15s, background 0.15s;
}

.form-input:focus {
  outline: none;
  border-color: var(--admin-primary, #075bd8);
  background: #fff;
}

/* ========== 编辑图标按钮 ========== */
.btn-edit-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--admin-border, #e5e7eb);
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  color: #9ca3af;
  transition: color 0.15s, border-color 0.15s;
  flex-shrink: 0;
}

.btn-edit-icon:hover {
  color: var(--admin-primary, #075bd8);
  border-color: var(--admin-primary, #075bd8);
}

/* ========== 头像上传 ========== */
.avatar-upload {
  display: flex;
  align-items: center;
  gap: 16px;
}

.avatar-preview {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--admin-bg, #f3f4f6);
  border: 1px solid var(--admin-border, #e5e7eb);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #9ca3af;
  overflow: hidden;
}

/* ========== 按钮（复用项目已有 btn 体系） ========== */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 20px;
  font-size: 14px;
  font-weight: 500;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
  font-family: inherit;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}

.btn-sm {
  padding: 6px 14px;
  font-size: 13px;
}

.btn-primary {
  background: var(--admin-primary, #075bd8);
  color: #fff;
  border-color: var(--admin-primary, #075bd8);
}

.btn-primary:hover {
  background: #064fba;
  border-color: #064fba;
}

.btn-ghost {
  background: transparent;
  color: var(--admin-muted, #6b7280);
  border-color: var(--admin-border, #e5e7eb);
}

.btn-ghost:hover {
  background: #f3f4f6;
  color: var(--admin-text, #1a1a1a);
}

/* ========== 链接样式按钮 ========== */
.btn-link {
  background: none;
  border: none;
  padding: 0;
  font-size: 14px;
  color: var(--admin-primary, #075bd8);
  cursor: pointer;
  font-family: inherit;
  line-height: 36px;
  font-weight: 500;
}

.btn-link:hover {
  text-decoration: underline;
}

.form-actions {
  padding-top: 24px;
  display: flex;
  gap: 12px;
}

/* ========== 空状态 ========== */
.settings-empty {
  padding: 48px 0;
  text-align: center;
}

.empty-text {
  margin: 0;
  font-size: 14px;
  color: var(--admin-muted, #9ca3af);
}

/* ========== 我的治理清单（软件库风格） ========== */
.mg-card {
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.mg-card-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: 1px solid #f0f0f0;
}
.mg-filter-toggle {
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
.mg-caret {
  display: inline-block;
  width: 0;
  height: 0;
  border-left: 5px solid transparent;
  border-right: 5px solid transparent;
  border-top: 6px solid #6b7280;
  transition: transform 0.2s;
}
.mg-caret.is-open {
  transform: rotate(180deg);
}
.mg-filter-title {
  font-size: 15px;
  font-weight: 600;
  color: #111827;
}
.mg-filter-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.mg-btn {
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
.mg-btn--outline {
  background: #fff;
  color: #374151;
  border-color: #d1d5db;
}
.mg-btn--outline:hover {
  border-color: #075bd8;
  color: #075bd8;
}
.mg-filter-body {
  padding: 16px 20px 20px;
  border-bottom: 1px solid #f0f0f0;
}
.mg-filter-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px 20px;
}
.mg-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.mg-label {
  font-size: 13px;
  color: #374151;
  font-weight: 500;
}
.mg-input {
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
.mg-input::placeholder {
  color: #9ca3af;
}
.mg-input:focus {
  border-color: #075bd8;
  box-shadow: 0 0 0 2px rgba(7, 91, 216, 0.12);
}
.mg-table-wrap {
  overflow-x: auto;
  padding: 0 20px;
}
.mg-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  /* 固定列宽，避免各列随内容宽窄不一 */
  table-layout: fixed;
}
.mg-table th:nth-child(1) { width: 13%; }
.mg-table th:nth-child(2) { width: 9%; }
.mg-table th:nth-child(3) { width: 22%; }
.mg-table th:nth-child(4) { width: 11%; }
.mg-table th:nth-child(5) { width: 12%; }
.mg-table th:nth-child(6) { width: 12%; }
.mg-table th:nth-child(7) { width: 8%; }
.mg-table th:nth-child(8) { width: 13%; }
.mg-table th,
.mg-table td {
  padding: 12px 10px;
  text-align: left;
  border-bottom: 1px solid #f0f0f0;
  vertical-align: middle;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mg-table th {
  font-weight: 500;
  color: #6b7280;
  background: #fafafa;
}
.mg-table tbody tr:hover {
  background: #fafafa;
}
.mg-name {
  color: #111827;
  font-weight: 500;
}

/* 重新发起治理入口 + 确认弹窗 */
.mg-op-link {
  border: none;
  background: none;
  padding: 0;
  color: #075bd8;
  font-size: 12.5px;
  cursor: pointer;
}
.mg-op-link:hover { text-decoration: underline; }
.mg-muted { color: #b8bec7; }
.mg-dialog-mask {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(17, 24, 39, 0.45);
}
.mg-dialog {
  width: 480px;
  max-width: calc(100vw - 32px);
  background: #fff;
  border-radius: 12px;
  padding: 20px 22px 16px;
  box-shadow: 0 18px 48px rgba(15, 23, 42, 0.22);
}
.mg-dialog-title {
  margin: 0 0 10px;
  font-size: 15px;
  font-weight: 600;
  color: #111827;
}
.mg-dialog-text {
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 1.6;
  color: #4b5563;
}
.mg-dialog-field { margin-bottom: 14px; }
.mg-dialog-label {
  display: block;
  margin-bottom: 6px;
  font-size: 12.5px;
  color: #6b7280;
}
.mg-dialog-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border: 1px solid #dfe3e8;
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.55;
  resize: vertical;
}
.mg-dialog-textarea:focus {
  outline: none;
  border-color: #075bd8;
}
.mg-dialog-ft {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.mg-dialog-btn {
  padding: 7px 16px;
  border: 1px solid #dfe3e8;
  border-radius: 6px;
  background: #fff;
  color: #374151;
  font-size: 13px;
  cursor: pointer;
}
.mg-dialog-btn--primary {
  background: #075bd8;
  border-color: #075bd8;
  color: #fff;
}
.mg-dialog-btn--primary:hover { background: #c01b36; }
.mg-url {
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #4b5563;
  font-size: 12px;
}
.mg-version-link {
  border: none;
  background: none;
  padding: 0;
  font-family: inherit;
  font-size: inherit;
  color: #2563eb;
  cursor: pointer;
  text-decoration: underline;
}
.mg-version-link:hover {
  color: #1d4ed8;
}
.mg-empty {
  text-align: center;
  color: #9ca3af;
  padding: 24px 12px;
}
.mg-owner {
  display: flex;
  flex-direction: column;
  line-height: 1.35;
}
.mg-owner-name {
  font-weight: 600;
  color: #374151;
}
.mg-owner-org {
  font-size: 11px;
  color: #9ca3af;
}
.mg-vuln {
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
.mg-vuln--none {
  color: #166534;
  background: #f0fdf4;
}
.mg-vuln--risk {
  color: #991b1b;
  background: #fef2f2;
}
.mg-score {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.mg-score--ok {
  color: #16a34a;
  background: #f0fdf4;
}
.mg-score--bad {
  color: #dc2626;
  background: #fef2f2;
}
.mg-score--empty {
  color: #9ca3af;
  background: #f3f4f6;
}
.mg-status {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}
.mg-status--已扫描 {
  color: #1d4ed8;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
}
.mg-status--待审批 {
  color: #b45309;
  background: #fef3c7;
  border: 1px solid #fde68a;
}
.mg-status--已入库 {
  color: #16a34a;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}
.mg-status--已拒绝 {
  color: #dc2626;
  background: #fef2f2;
  border: 1px solid #fecaca;
}
.mg-status--已作废 {
  color: #6b7280;
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
}
.mg-reject-reason {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #b91c1c;
  font-size: 12px;
}
.mg-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 20px 16px;
  border-top: 1px solid #f0f0f0;
}
.mg-total {
  font-size: 12px;
  color: #6b7280;
}
.mg-pager {
  display: flex;
  align-items: center;
  gap: 6px;
}
.mg-page-btn {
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
.mg-page-btn:hover:not(:disabled):not(.is-active) {
  border-color: #075bd8;
  color: #075bd8;
}
.mg-page-btn.is-active {
  background: #075bd8;
  border-color: #075bd8;
  color: #fff;
}
.mg-page-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.mg-page-ellipsis {
  padding: 0 4px;
  color: #9ca3af;
  font-size: 13px;
  user-select: none;
}
.mg-page-size {
  margin-left: 4px;
}
.mg-page-select {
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
/* ===== 组件入库选择弹窗 ===== */
.mg-ops { white-space: nowrap; }
.mg-op-link--comp { margin-left: 10px; }
.mg-dialog--wide { width: 860px; max-width: 92vw; }
.mg-comp-bar { display: flex; gap: 8px; margin-bottom: 8px; }
.mg-comp-table { max-height: 360px; overflow-y: auto; }
.mg-comp-check-col { width: 36px; text-align: center; }
.mg-comp-row { cursor: pointer; }
.mg-comp-row:hover { background: #f9fafb; }
.mg-comp-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1px solid #d1d5db;
  font-size: 10px;
  color: transparent;
}
.mg-comp-check.is-on { background: #075bd8; border-color: #075bd8; color: #fff; }
.mg-comp-pager { display: flex; align-items: center; justify-content: space-between; margin-top: 10px; }
.settings-card.is-profile{padding:24px 32px 30px}
.is-profile .form-row{align-items:center;border:0;padding:20px 0;min-height:36px}
.is-profile .profile-avatar-row{align-items:flex-start;padding:0 0 26px}
.is-profile .form-label{width:128px;display:flex;align-items:center;gap:8px;color:#606266;font-weight:600;font-size:14px;line-height:36px}
.is-profile .form-label svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.is-profile .avatar-preview{width:72px;height:72px;border:0;background:#edf4fb}.avatar-preview img{width:100%;height:100%;object-fit:cover}
.profile-value{font-size:15px;line-height:36px;color:#1f2329;overflow-wrap:anywhere}
.is-profile .btn-edit-icon{border:0;border-radius:0;background:none;width:28px;height:30px;padding:5px}
.is-profile .btn-edit-icon svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.is-profile .profile-edit{max-width:none;width:100%;height:36px;background:white;box-sizing:border-box}
.is-profile .form-actions{justify-content:flex-end;border-top:1px solid #edf0f5;margin-top:16px}
.profile-feedback{font-size:13px;color:#059669}.profile-feedback.error{color:#c7334b}
@media(max-width:640px){.settings-tabs{overflow-x:auto}.settings-tab{white-space:nowrap;padding:12px 16px}.settings-card.is-profile{padding:20px 16px}.is-profile .form-label{width:88px}.profile-value{font-size:13px}}
</style>