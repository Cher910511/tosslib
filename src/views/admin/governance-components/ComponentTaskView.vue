<template>
  <div class="gov-page">
    <template v-if="!detailItem">
    <!-- ===== KPI 指标条 ===== -->
    <div class="gov-kpi">
      <div class="gov-kpi-item">
        <span class="gov-kpi-num">{{ totalCount }}</span>
        <span class="gov-kpi-label">总计</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--warn">
        <span class="gov-kpi-num">{{ kpiPendingBackup }}</span>
        <span class="gov-kpi-label">待备份</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--blue">
        <span class="gov-kpi-num">{{ kpiPendingAssess }}</span>
        <span class="gov-kpi-label">待扫描</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--purple">
        <span class="gov-kpi-num">{{ kpiPendingReview }}</span>
        <span class="gov-kpi-label">待审核</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--green">
        <span class="gov-kpi-num">{{ kpiPendingWarehouse }}</span>
        <span class="gov-kpi-label">待入库</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--ok">
        <span class="gov-kpi-num">{{ kpiEntered }}</span>
        <span class="gov-kpi-label">已入库</span>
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
          <!-- 步骤1：组件备份 -->
          <template v-if="activeStep === 0">
            <button
              type="button"
              class="gov-btn gov-btn--primary"
              :disabled="!hasSelectedPendingBackup"
              @click="startComponentBackup"
            >
              开始备份{{ selectedPendingBackupCount > 0 ? ' (' + selectedPendingBackupCount + ')' : '' }}
            </button>
            <button
              v-if="selectedAdvanceableCount > 0"
              type="button"
              class="gov-btn gov-btn--advance"
              @click="advanceToStep(1)"
            >
              进入组件扫描 ({{ selectedAdvanceableCount }})
            </button>
          </template>

          <!-- 步骤2：组件扫描 -->
          <template v-if="activeStep === 1">
            <button
              type="button"
              class="gov-btn gov-btn--primary"
              :disabled="!selectedScannableCount"
              @click="startComponentScan"
            >
              开始扫描{{ selectedScannableCount > 0 ? ' (' + selectedScannableCount + ')' : '' }}
            </button>
            <button
              v-if="selectedAdvanceableCount > 0"
              type="button"
              class="gov-btn gov-btn--advance"
              @click="advanceToStep(2)"
            >
              进入组件审核 ({{ selectedAdvanceableCount }})
            </button>
          </template>

          <!-- 步骤3：组件审核 -->
          <template v-if="activeStep === 2">
            <button
              type="button"
              class="gov-btn gov-btn--primary"
              :disabled="selectedCount === 0"
              @click="openBatchReviewDialog('评审通过')"
            >
              批量审核通过{{ selectedCount > 0 ? ' (' + selectedCount + ')' : '' }}
            </button>
            <button
              type="button"
              class="gov-btn gov-btn--danger-fill"
              :disabled="selectedCount === 0"
              @click="openBatchReviewDialog('评审不通过')"
            >
              批量审核不通过{{ selectedCount > 0 ? ' (' + selectedCount + ')' : '' }}
            </button>
            <button
              v-if="selectedApprovedCount > 0"
              type="button"
              class="gov-btn gov-btn--advance"
              @click="advanceToStep(3)"
            >
              提交入库 ({{ selectedApprovedCount }})
            </button>
          </template>

          <!-- 步骤4：组件入库 -->
          <template v-if="activeStep === 3">
            <button
              v-if="selectedAdvanceableCount > 0"
              type="button"
              class="gov-btn gov-btn--primary"
              @click="startComponentStore"
            >
              批量入库 ({{ selectedAdvanceableCount }})
            </button>
          </template>
        </div>
      </div>

      <!-- 筛选：组件名称 / 组件版本 / 当前步骤状态 -->
      <div class="gov-filter-bar">
        <div class="gov-filter-field">
          <label class="gov-filter-label">组件名称</label>
          <span class="gov-filter-wrap">
            <input v-model="filterName" type="text" class="gov-filter-input" placeholder="输入关键词" />
            <button v-if="filterName" type="button" class="gov-filter-clear" @click="filterName = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">组件版本</label>
          <span class="gov-filter-wrap">
            <input v-model="filterVersion" type="text" class="gov-filter-input" placeholder="输入版本号" />
            <button v-if="filterVersion" type="button" class="gov-filter-clear" @click="filterVersion = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">{{ statusFilterMeta.label }}</label>
          <span class="gov-filter-wrap">
            <select v-model="filterStatus" class="gov-filter-input">
              <option value="">全部</option>
              <option v-for="opt in statusFilterMeta.options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
            </select>
          </span>
        </div>
      </div>











      <!-- 全选行 -->
      <div v-if="stepList.length > 0" class="gov-select-all-hint">
        <label class="gov-select-all-label">
          <input type="checkbox" :checked="selectedCount === stepList.length" :indeterminate="selectedCount > 0 && selectedCount < stepList.length" @change="toggleSelectAll" />
          <span>全选所有 <strong>{{ stepList.length }}</strong> 条</span>
        </label>
        <span v-if="selectedCount > 0" class="gov-select-all-count">已选 {{ selectedCount }} 项</span>
      </div>

      <div class="gov-card">
        <div v-if="activeStep !== 4 || inboundTab === 'software'" class="gov-table-wrap">
        <table class="gov-table">
          <thead>
            <tr>
              <th class="col-chk">
                <input type="checkbox" v-model="selectAll" :indeterminate="indeterminate" />
              </th>
              <th>组件名称</th>
              <th>版本</th>
              <th>组织编号</th>
              <template v-if="activeStep === 0">
                <th class="col-repo">PURL</th>
                <th>来源软件</th>
                <th>提交时间</th>
                <th>备份状态</th>
              </template>
              <template v-else-if="activeStep === 1">
                <th>许可证</th>
                <th>扫描时间</th>
                <th>扫描状态</th>
              </template>
              <template v-else-if="activeStep === 2">
                <th>许可证</th>
                <th>审核时间</th>
                <th>审核状态</th>
                <th>审核意见</th>
              </template>
              <template v-else>
                <th>许可证</th>
                <th>审批时间</th>
                <th>入库时间</th>
                <th>入库状态</th>
                <th>审批状态</th>
              </template>
              <th class="col-op">操作</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="item in paginatedList" :key="item.id">
              <tr>
                <td class="col-chk">
                  <input
                    type="checkbox"
                    :checked="selectedIds.includes(item.id)"
                    @change="toggleRow(item.id, $event.target.checked)"
                  />
                </td>
                <td>{{ item.name }}</td>
                <td>
                  <button
                    v-if="scanDone(item)"
                    type="button"
                    class="gov-link"
                    @click="openComponentDetail(item)"
                  >{{ item.version }}</button>
                  <span v-else>{{ item.version }}</span>
                </td>
                <td>{{ groupOf(item.purl) }}</td>
                <template v-if="activeStep === 0">
                  <td class="col-repo"><code class="gov-code">{{ item.purl }}</code></td>
                  <td>
                    <span v-if="item.softwareName">{{ item.softwareName }} {{ item.softwareVersion }}</span>
                    <span v-else class="gov-muted">—</span>
                  </td>
                  <td class="gov-muted">{{ item.submittedAt || '—' }}</td>
                  <td>
                    <span class="gov-badge" :class="backupToneOf(item)">{{ backupLabelOf(item) }}</span>
                  </td>
                </template>
                <template v-else-if="activeStep === 1">
                  <td>{{ item.license || '—' }}</td>
                  <td class="gov-muted">{{ item.scannedAt || '—' }}</td>
                  <td>
                    <span class="gov-badge" :class="scanToneOf(item)">{{ scanLabelOf(item) }}</span>
                  </td>
                </template>
                <template v-else-if="activeStep === 2">
                  <td>{{ item.license || '—' }}</td>
                  <td class="gov-muted">{{ item.reviewedAt || '—' }}</td>
                  <td>
                    <span class="gov-badge" :class="reviewToneOf(item)">{{ reviewLabelOf(item) }}</span>
                  </td>
                  <td class="gov-review-opinion">
                    <span
                      v-if="item.reviewComment"
                      class="gov-opinion-link"
                      @click="openOpinionHistory(item)"
                    >{{ item.reviewComment }}</span>
                    <span v-else class="gov-opinion-empty" @click="openOpinionHistory(item)">--</span>
                  </td>
                </template>
                <template v-else>
                  <td>{{ item.license || '—' }}</td>
                  <td class="gov-muted">{{ item.approveAt || '—' }}</td>
                  <td class="gov-muted">{{ item.warehousedAt || '—' }}</td>
                  <td>
                    <span class="gov-badge" :class="warehouseToneOf(item)">{{ warehouseLabelOf(item) }}</span>
                  </td>
                  <td>
                    <span class="gov-badge" :class="approveToneOf(item)">{{ approveLabelOf(item) }}</span>
                  </td>
                </template>
                <td class="col-op">
                  <button type="button" class="gov-link-sub" @click="viewLog(item)">日志</button>
                  <template v-if="activeStep === 2 && ['review', 'approved', 'rejected'].includes(item.status)">
                    <span class="gov-sep">|</span>
                    <button type="button" class="gov-link-sub" @click="openReviewModal(item)">审核</button>
                  </template>
                  <template v-if="activeStep === 3 && item.status === 'approved'">
                    <span class="gov-sep">|</span>
                    <button type="button" class="gov-link-sub" @click="storeComponent(item)">入库</button>
                  </template>
                  <template v-if="item.status !== 'voided' && item.status !== 'stored'">
                    <span class="gov-sep">|</span>
                    <button type="button" class="gov-link-sub gov-link-sub--danger" @click="openRemoveConfirm(item)">作废</button>
                  </template>
                </td>
              </tr>
            </template>
          <tr v-if="stepList.length === 0">
              <td :colspan="colSpan" class="gov-empty">{{ emptyText }}</td>
            </tr>
          </tbody>
        </table>
        </div>
        <div v-if="stepList.length > 0" class="gov-pagination">
          <span class="gov-page-info">共 {{ stepList.length }} 条</span>
          <div class="gov-page-controls">
            <button type="button" class="gov-page-btn" :disabled="page <= 1" @click="page--">‹</button>
            <button
              v-for="p in displayPages"
              :key="p"
              type="button"
              class="gov-page-btn"
              :class="{ 'is-active': p === page }"
              @click="page = p"
            >{{ p }}</button>
            <button type="button" class="gov-page-btn" :disabled="page >= totalPages" @click="page++">›</button>
          </div>
        </div>
      </div>
    </div>

    </template>

    <!-- ===== 日志侧栏 ===== -->
    <Teleport to="body">
      <div v-if="logItem" class="gov-overlay" @click.self="logItem = null">
        <div class="gov-drawer">
          <div class="gov-drawer-hd">
            <h3 class="gov-drawer-title">执行日志 - {{ logItem.name }}</h3>
            <button type="button" class="gov-drawer-close" @click="logItem = null">&times;</button>
          </div>
          <div class="gov-drawer-body">
            <div v-for="(log, i) in logItem.logs" :key="i" class="gov-log-row">
              <span class="gov-log-time">{{ log.at || '—' }}</span>
              <span class="gov-log-msg">{{ log.text }}</span>
            </div>
            <p v-if="logItem.logs.length === 0" class="gov-empty-sm">暂无日志</p>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ===== 组件详情侧栏 ===== -->
    <Teleport to="body">
      <div v-if="componentDetail" class="gov-overlay" @click.self="componentDetail = null">
        <div class="gov-drawer">
          <div class="gov-drawer-hd">
            <h3 class="gov-drawer-title">{{ componentDetail.name }} {{ componentDetail.version }}</h3>
            <button type="button" class="gov-drawer-close" @click="componentDetail = null">&times;</button>
          </div>
          <div class="gov-drawer-body">
            <h4 class="detail-section-title">基础信息</h4>
            <table class="detail-table detail-table--pairs">
              <tbody>
                <tr><td class="dt-label">组件名称</td><td class="dt-value">{{ componentDetail.name }}</td></tr>
                <tr><td class="dt-label">版本</td><td class="dt-value">{{ componentDetail.version }}</td></tr>
                <tr><td class="dt-label">生态</td><td class="dt-value">{{ componentDetail.eco || '--' }}</td></tr>
                <tr><td class="dt-label">PURL</td><td class="dt-value"><code class="gov-code">{{ componentDetail.purl || '--' }}</code></td></tr>
                <tr><td class="dt-label">许可证</td><td class="dt-value">{{ componentDetail.license || '--' }}</td></tr>
                <tr><td class="dt-label">依赖类型</td><td class="dt-value">{{ componentDetail.depType === 'direct' ? '直接依赖' : '间接依赖' }}</td></tr>
                <tr><td class="dt-label">来源软件</td><td class="dt-value">{{ componentDetail.softwareName || '--' }} {{ componentDetail.softwareVersion || '' }}</td></tr>
                <tr><td class="dt-label">提交人</td><td class="dt-value">{{ componentDetail.submitter || '--' }}</td></tr>
                <tr><td class="dt-label">提交时间</td><td class="dt-value">{{ componentDetail.submittedAt || '--' }}</td></tr>
                <tr><td class="dt-label">治理状态</td><td class="dt-value">{{ TASK_STATUS_LABEL[componentDetail.status] || '--' }}</td></tr>
                <tr><td class="dt-label">扫描时间</td><td class="dt-value">{{ componentDetail.scannedAt || '--' }}</td></tr>
                <tr><td class="dt-label">审核结论</td><td class="dt-value">{{ reviewLabelOf(componentDetail) }}</td></tr>
                <tr><td class="dt-label">审核意见</td><td class="dt-value">{{ componentDetail.reviewComment || '--' }}</td></tr>
                <tr><td class="dt-label">审批时间</td><td class="dt-value">{{ componentDetail.approveAt || '--' }}</td></tr>
                <tr><td class="dt-label">入库时间</td><td class="dt-value">{{ componentDetail.warehousedAt || '--' }}</td></tr>
              </tbody>
            </table>
            <h4 class="detail-section-title">治理日志</h4>
            <div class="gd-log-list">
              <div v-for="(l, i) in componentDetail.logs || []" :key="i" class="gd-log-row">
                <span class="gd-log-time">{{ l.at || '—' }}</span>
                <span class="gd-log-msg">{{ l.text }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>


    <!-- ===== 审核弹窗 ===== -->
    <Teleport to="body">
      <div v-if="reviewItem" class="gov-overlay" @click.self="reviewItem = null">
        <div class="review-modal">
          <div class="review-modal-hd">
            <h3 class="review-modal-title">审核</h3>
            <button type="button" class="review-modal-close" @click="reviewItem = null">&times;</button>
          </div>
          <div class="review-modal-body">
            <div class="review-software-bar">
              <span class="review-software-name">{{ reviewItem.name }}</span>
              <span class="review-software-ver">v{{ reviewItem.version }}</span>
              <span class="review-software-lang">{{ reviewItem.lang }}</span>
            </div>
            <!-- 基线核查结论：作为验收依据展示（未全部合格时提示） -->

            <div class="review-field">
              <label class="review-field-label">审核结果</label>
              <div class="review-radio-group">
                <label class="review-radio" :class="{ 'is-pass': reviewResult === '评审通过' }">
                  <input type="radio" v-model="reviewResult" value="评审通过" />
                  <span class="review-radio-dot" />
                  <span class="review-radio-text">通过</span>
                </label>
                <label class="review-radio" :class="{ 'is-fail': reviewResult === '评审不通过' }">
                  <input type="radio" v-model="reviewResult" value="评审不通过" />
                  <span class="review-radio-dot" />
                  <span class="review-radio-text">不通过</span>
                </label>
              </div>
            </div>
            <div class="review-field">
              <label class="review-field-label">审核意见</label>
              <textarea v-model="reviewComment" class="review-textarea" rows="3" placeholder="请输入审核意见..." />
            </div>
          </div>
          <div class="review-modal-ft">
            <button type="button" class="gov-btn" @click="reviewItem = null">取消</button>
            <button
              type="button"
              class="gov-btn"
              :class="reviewResult === '评审通过' ? 'gov-btn--primary' : 'gov-btn--danger-fill'"
              @click="submitReviewItem"
            >
              确认{{ reviewResult === '评审通过' ? '通过' : '不通过' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ===== 批量审核弹窗 ===== -->
    <Teleport to="body">
      <div v-if="batchReviewTarget" class="gov-overlay" @click.self="batchReviewTarget = null">
        <div class="review-modal">
          <div class="review-modal-hd">
            <h3 class="review-modal-title">批量{{ batchReviewTarget === '评审通过' ? '审核通过' : '审核不通过' }}</h3>
            <button type="button" class="review-modal-close" @click="batchReviewTarget = null">&times;</button>
          </div>
          <div class="review-modal-body">
            <p class="review-modal-desc">
              确定将选中的 <strong>{{ selectedCount }}</strong> 项软件批量{{ batchReviewTarget === '评审通过' ? '通过' : '不通过' }}审核？请填写审核意见：
            </p>
            <div class="review-field">
              <label class="review-field-label">审核意见</label>
              <textarea v-model="batchReviewOpinion" class="review-textarea" rows="4" placeholder="请输入审核意见（必填）" />
            </div>
          </div>
          <div class="review-modal-ft">
            <button type="button" class="gov-btn" @click="batchReviewTarget = null">取消</button>
            <button
              type="button"
              class="gov-btn"
              :class="batchReviewTarget === '评审通过' ? 'gov-btn--primary' : 'gov-btn--danger-fill'"
              :disabled="!batchReviewOpinion.trim()"
              @click="confirmBatchReview"
            >
              确认{{ batchReviewTarget === '评审通过' ? '通过' : '不通过' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ===== 作废确认弹窗 ===== -->
    <Teleport to="body">
      <div v-if="removeConfirmItem" class="gov-overlay" @click.self="cancelRemove">
        <div class="review-modal" style="width:480px;">
          <div class="review-modal-hd">
            <h3 class="review-modal-title">作废软件</h3>
            <button type="button" class="review-modal-close" @click="cancelRemove">&times;</button>
          </div>
          <div class="review-modal-body">
            <p class="review-modal-desc">
              确定作废 <strong>{{ removeConfirmItem.name }} v{{ removeConfirmItem.version }}</strong> 吗？作废后将从治理流程中移除，且<strong>不可恢复</strong>。
            </p>
            <div class="review-field">
              <label class="review-field-label">作废原因 <span style="color:#da203e;">*</span></label>
              <textarea v-model="removeReason" class="review-textarea" rows="3" placeholder="请填写作废原因" />
              <p class="review-modal-desc" style="margin:6px 0 0;color:#d97706;">
                作废原因将展示给提交该软件的用户，请如实填写。
              </p>
            </div>
          </div>
          <div class="review-modal-ft">
            <button type="button" class="gov-btn" @click="cancelRemove">取消</button>
            <button
              type="button"
              class="gov-btn gov-btn--danger-fill"
              :disabled="!removeReason.trim()"
              @click="confirmRemove"
            >确认作废</button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ===== 审核意见历史弹窗 ===== -->
    <Teleport to="body">
      <div v-if="opinionHistoryItem" class="gov-overlay" @click.self="opinionHistoryItem = null">
        <div class="review-modal" style="width:560px;">
          <div class="review-modal-hd">
            <h3 class="review-modal-title">审核意见历史</h3>
            <button type="button" class="review-modal-close" @click="opinionHistoryItem = null">&times;</button>
          </div>
          <div class="review-modal-body">
            <p class="review-modal-desc">
              <strong>{{ opinionHistoryItem.name }} {{ opinionHistoryItem.version }}</strong> 的审核意见修改记录：
            </p>
            <div class="opinion-history-wrap">
              <table class="gov-table">
                <thead>
                  <tr>
                    <th>审核结果</th>
                    <th>审核意见</th>
                    <th>操作人</th>
                    <th>操作时间</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!opinionHistoryItem.reviewHistory || opinionHistoryItem.reviewHistory.length === 0">
                    <td colspan="4" class="gov-empty-sm">暂无审核记录</td>
                  </tr>
                  <tr v-for="(h, idx) in (opinionHistoryItem.reviewHistory || []).slice().reverse()" :key="idx">
                    <td>
                      <span class="gov-op-tag" :class="h.result === '评审通过' ? 'gov-op-tag--pass' : 'gov-op-tag--fail'">{{ h.result === '评审通过' ? '通过' : '不通过' }}</span>
                    </td>
                    <td class="opinion-history-opinion">{{ h.opinion || '--' }}</td>
                    <td>{{ h.operator }}</td>
                    <td class="gov-muted">{{ h.timestamp }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          <div class="review-modal-ft">
            <button type="button" class="gov-btn" @click="opinionHistoryItem = null">关闭</button>
          </div>
        </div>
      </div>
    </Teleport>

  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as XLSX from 'xlsx'
import BaselineCheckDialog from '../governance-latest/components/BaselineCheckDialog.vue'
import { INDICATORS, calcNationalScore, autoScoreRecord } from '../governance-latest/data/govIndicators.js'
import { getInboundRequests, updateInboundStatus } from '../governance-latest/data/inboundRequests.js'
import { SCAN_NODES, groupOfNode, enginesOf, engineDisplayName, normalizeScanConfig } from '../governance-latest/data/scanEngines.js'
import {
  componentDemands,
  DEMAND_STATUS,
  DEMAND_STATUS_LABEL,
  addDemands,
  approveDemand,
  rejectDemand,
  demandStats,
} from './data/componentDemands.js'
import {
  baselineStats,
  baselineBlockReason,
  isBaselinePassed,
  defaultScanConfig,
  setBaselineResult,
  applyScanAutoResults,
  recordScan,
  fmtNow,
} from '../governance-latest/data/governanceStore.js'

/* ===== 软件入库步骤：软件入库清单 / 组件入库需求反馈 ===== */
const inboundTab = ref('software')
const demandSummary = computed(() => demandStats())

/** 需求状态徽标配色 */
function demandBadge(status) {
  if (status === DEMAND_STATUS.APPROVED) return 'badge--ok'
  if (status === DEMAND_STATUS.REJECTED) return 'badge--fail'
  return 'badge--warn'
}

/** 上传组件入库需求 Excel：解析后进入需求清单待核对 */
function handleDemandUpload(e) {
  const file = e.target.files && e.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (ev) => {
    try {
      const wb = XLSX.read(ev.target.result, { type: 'array' })
      const sheet = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(sheet)
      const n = addDemands(rows)
      e.target.value = ''
      if (!n) {
        window.alert('未解析到有效行，请确认表头包含：组件名称、组件版本、PURL、来源软件、用途说明')
        return
      }
      window.alert(`已导入 ${n} 条组件入库需求，待核对`)
    } catch (err) {
      window.alert(`Excel 解析失败：${err.message}`)
    }
  }
  reader.readAsArrayBuffer(file)
}

/** 核对通过：批量创建组件入库任务（备份并生成下载地址） */
function approveDemandRow(id) {
  const { created, skipped } = approveDemand(id)
  window.alert(`已核对通过：创建组件入库任务 ${created} 个${skipped ? `，跳过重复 ${skipped} 个` : ''}`)
}

/** 核对退回：记录退回原因 */
function rejectDemandRow(id) {
  const reason = window.prompt('请输入退回原因', '来源软件 SBOM 中不存在该组件')
  if (reason === null) return
  rejectDemand(id, reason)
}

const logItem = ref(null)
const detailItem = ref(null)
const drawerItem = ref(null)
const reviewItem = ref(null)
const reviewResult = ref('评审通过')
const reviewComment = ref('')
const route = useRoute()
const router = useRouter()

/** URL 参数 ?step=1..5 可直接定位到某一步（内部用 0-based） */
function stepFromQuery() {
  const n = Number(route.query.step)
  if (Number.isInteger(n) && n >= 1 && n <= 5) return n - 1
  return 0
}

const activeStep = ref(stepFromQuery())
const batchReviewTarget = ref(null)
const batchReviewOpinion = ref('')
const opinionHistoryItem = ref(null)
const scoreItem = ref(null)
const uploadMsg = ref('')
const reportUploadMsg = ref('')

// 步骤1筛选
const filterName = ref('')
const filterVersion = ref('')
const filterDate = ref('')
const filterStatus = ref('')

// 步骤2筛选：引入选型
const s1Name = ref('')
const s1Version = ref('')
const s1Date = ref('')
const s1Backup = ref('')

// 步骤3筛选：软件技术评估
const s2Name = ref('')
const s2Version = ref('')
const s2Date = ref('')
const s2Sca = ref('')
const s2Copyright = ref('')
const s2Malware = ref('')
const s2Baseline = ref('')

// 步骤4筛选：治理成果验收
const s3Name = ref('')
const s3Version = ref('')
const s3Date = ref('')
const s3Review = ref('')

// 步骤5筛选：软件入库
const s4Name = ref('')
const s4Version = ref('')
const s4Date = ref('')
const s4Warehouse = ref('')

// ===== 治理流程步骤定义 =====
const steps = [
  { key: 'backup', label: '组件备份' },
  { key: 'scan', label: '组件扫描' },
  { key: 'review', label: '组件审核' },
  { key: 'stored', label: '组件入库' },
]

/** 步骤变化 → 写回 URL，复制地址栏即可直达该步 */
watch(activeStep, (v) => {
  const next = String(v + 1)
  if (route.query.step === next) return
  router.replace({ query: { ...route.query, step: next } })
})

/** 浏览器前进/后退或手工改地址 → 同步当前步骤 */
watch(
  () => route.query.step,
  (val) => {
    const n = Number(val)
    if (!Number.isInteger(n) || n < 1 || n > steps.length) return
    if (n - 1 !== activeStep.value) activeStep.value = n - 1
  },
)

// ===== 数据模型：组件治理任务（备份 → 扫描 → 审核 → 入库）=====
import {
  componentTasks,
  advanceTask,
  voidTask,
  enterScan,
  enterReview,
  approveTasks,
  rejectTasks,
  storeTask,
  langOfEco,
  taskStats,
  TASK_STATUS,
  TASK_STATUS_LABEL,
} from './data/componentTasks.js'

/** 四个步骤各自包含的状态 */
const STEP_STATES = [
  ['backup', 'backing', 'backed'],
  ['scan', 'scanning', 'scanned', 'scanFailed'],
  ['review', 'approved', 'rejected'],
  ['approved', 'stored', 'rejected'],
]

// 软件治理遗留引用：模板中尚未清理的区块仍会用到，保留以免运行时未定义
import { softwareList, genId, voidSoftware } from '../governance-latest/data/governanceStore.js'

/** 当前步骤的状态筛选项 */
const STATUS_FILTER_META = [
  {
    label: '备份状态',
    options: [
      { value: 'backup', label: '待备份' },
      { value: 'backing', label: '备份中' },
      { value: 'backed', label: '已备份' },
    ],
  },
  {
    label: '扫描状态',
    options: [
      { value: 'scan', label: '待扫描' },
      { value: 'scanning', label: '扫描中' },
      { value: 'scanned', label: '扫描成功' },
    ],
  },
  {
    label: '审核状态',
    options: [
      { value: 'review', label: '待审核' },
      { value: 'approved', label: '审核通过' },
      { value: 'rejected', label: '审核不通过' },
    ],
  },
  {
    label: '入库状态',
    options: [
      { value: 'approved', label: '待入库' },
      { value: 'stored', label: '已入库' },
    ],
  },
]
const statusFilterMeta = computed(() => STATUS_FILTER_META[activeStep.value] || STATUS_FILTER_META[0])

/** 扫描成功后各步骤都能看组件详情 */
function scanDone(t) {
  return ['scanned', 'review', 'approved', 'stored'].includes(t.status) || !!t.scannedAt
}

/** 从 PURL 解析组织编号（groupId） */
function groupOf(purl) {
  const m = /^pkg:[^/]+\/([^/]+)\//.exec(purl || '')
  return m ? m[1] : '—'
}

function backupLabelOf(t) {
  if (t.status === TASK_STATUS.BACKUP) return '待备份'
  if (t.status === TASK_STATUS.BACKING) return '备份中'
  if (t.status === TASK_STATUS.VOIDED) return '已作废'
  if (t.status === TASK_STATUS.FAILED) return '备份失败'
  return '已备份'
}
function backupToneOf(t) {
  if (t.status === TASK_STATUS.BACKUP) return 'badge--run'
  if (t.status === TASK_STATUS.BACKING) return 'badge--warn'
  if (t.status === TASK_STATUS.VOIDED || t.status === TASK_STATUS.FAILED) return 'badge--fail'
  return 'badge--ok'
}
function scanLabelOf(t) {
  if (t.status === TASK_STATUS.SCAN) return '待扫描'
  if (t.status === TASK_STATUS.SCANNING) return '扫描中'
  if (t.status === TASK_STATUS.SCAN_FAILED) return '扫描失败'
  if (t.status === TASK_STATUS.VOIDED) return '已作废'
  return '扫描成功'
}
function scanToneOf(t) {
  if (t.status === TASK_STATUS.SCAN) return 'badge--run'
  if (t.status === TASK_STATUS.SCANNING) return 'badge--warn'
  if (t.status === TASK_STATUS.SCAN_FAILED) return 'badge--fail'
  if (t.status === TASK_STATUS.VOIDED) return 'badge--fail'
  return 'badge--ok'
}
function reviewLabelOf(t) {
  if (t.status === TASK_STATUS.REVIEW) return '待审核'
  if (t.status === TASK_STATUS.VOIDED) return '已作废'
  if (t.reviewResult === 'rejected') return '审核不通过'
  if (t.reviewResult === 'passed') return '审核通过'
  return '待审核'
}
function reviewToneOf(t) {
  if (t.status === TASK_STATUS.REVIEW) return 'badge--warn'
  if (t.status === TASK_STATUS.VOIDED) return 'badge--fail'
  if (t.reviewResult === 'rejected') return 'badge--fail'
  return 'badge--ok'
}
function warehouseLabelOf(t) {
  if (t.status === TASK_STATUS.STORED) return '已入库'
  if (t.status === TASK_STATUS.APPROVED) return '待入库'
  if (t.status === TASK_STATUS.REJECTED) return '未通过'
  return '—'
}
function warehouseToneOf(t) {
  if (t.status === TASK_STATUS.STORED) return 'badge--ok'
  if (t.status === TASK_STATUS.APPROVED) return 'badge--warn'
  return 'badge--fail'
}
function approveLabelOf(t) {
  if (t.status === TASK_STATUS.STORED) return '已通过'
  if (t.status === TASK_STATUS.APPROVED) return '待审批'
  if (t.status === TASK_STATUS.REJECTED) return '已拒绝'
  return '—'
}
function approveToneOf(t) {
  if (t.status === TASK_STATUS.STORED) return 'badge--ok'
  if (t.status === TASK_STATUS.APPROVED) return 'badge--warn'
  return 'badge--fail'
}

/** 组件详情 */
const componentDetail = ref(null)
function openComponentDetail(t) {
  componentDetail.value = t
}

/** 单条入库 */
function storeComponent(t) {
  storeTask(t.id, '治理验收通过，确认入库')
}

/** 开始备份：待备份 → 备份中 */
function startComponentBackup() {
  const now = new Date().toLocaleString('zh-CN')
  stepList.value
    .filter((t) => selectedIds.value.includes(t.id) && t.status === TASK_STATUS.BACKUP)
    .forEach((t) => {
      t.status = TASK_STATUS.BACKING
      t.progress = 0
      t.logs = [...t.logs, { at: now, text: '开始源码备份...' }]
    })
  selectedIds.value = []
}

/** 开始扫描：勾选的待扫描 / 扫描成功 / 扫描失败都重新置为扫描中 */
function startComponentScan() {
  const now = new Date().toLocaleString('zh-CN')
  componentTasks.value
    .filter((t) => selectedIds.value.includes(t.id) && SCANNABLE_STATES.includes(t.status))
    .forEach((t) => {
      t.status = TASK_STATUS.SCANNING
      t.progress = 0
      t.logs = [...t.logs, { at: now, text: '启动组件基础信息、SCA 扫描' }]
    })
  selectedIds.value = []
}

/** 批量入库 */
function startComponentStore() {
  stepList.value
    .filter((t) => selectedIds.value.includes(t.id) && t.status === TASK_STATUS.APPROVED)
    .forEach((t) => storeTask(t.id, '治理验收通过，确认入库'))
  selectedIds.value = []
}

/** 推进到下一步：备份完成进扫描、扫描成功进审核、审核通过提交入库 */
function advanceToStep(target) {
  const ids = selectedIds.value.slice()
  if (target === 1) enterScan(ids)
  else if (target === 2) enterReview(ids)
  else if (target === 3) approveTasks(ids, '审核通过，提交入库', true)
  selectedIds.value = []
}

/** 当前步骤的组件列表：先按步骤状态过滤，再按组件名称 / 版本 / 当前步骤状态收窄 */
const stepList = computed(() => {
  const states = STEP_STATES[activeStep.value] || []
  let list = componentTasks.value.filter((t) => states.includes(t.status))
  const name = filterName.value.trim().toLowerCase()
  const version = filterVersion.value.trim().toLowerCase()
  const status = filterStatus.value
  if (name) list = list.filter((t) => (t.name || '').toLowerCase().includes(name))
  if (version) list = list.filter((t) => (t.version || '').toLowerCase().includes(version))
  if (status) list = list.filter((t) => t.status === status)
  return list
})

// ===== KPI 计算（口径与上方四步列表一致）=====
const totalCount = computed(() => componentTasks.value.length)
const kpiPendingBackup = computed(() => componentTasks.value.filter((t) => ['backup', 'backing'].includes(t.status)).length)
const kpiPendingAssess = computed(() => componentTasks.value.filter((t) => ['scan', 'scanning'].includes(t.status)).length)
const kpiPendingReview = computed(() => componentTasks.value.filter((t) => ['scanned', 'review'].includes(t.status)).length)
const kpiPendingWarehouse = computed(() => componentTasks.value.filter((t) => t.status === 'approved').length)
const kpiEntered = computed(() => componentTasks.value.filter((t) => t.status === 'stored').length)


// ===== 选中相关（按任务 id 记录，不改动数据本身）=====
const selectedIds = ref([])
const selectedCount = computed(() => selectedIds.value.length)

const selectAll = computed({
  get: () => paginatedList.value.length > 0 && paginatedList.value.every((t) => selectedIds.value.includes(t.id)),
  set: (val) => {
    const ids = new Set(selectedIds.value)
    paginatedList.value.forEach((t) => {
      if (val) ids.add(t.id)
      else ids.delete(t.id)
    })
    selectedIds.value = [...ids]
  },
})

const indeterminate = computed(() => {
  const sel = paginatedList.value.filter((t) => selectedIds.value.includes(t.id))
  return sel.length > 0 && sel.length < paginatedList.value.length
})

// 本页已全选，且还有未选中的条目时，显示全选所有页的提示
const showSelectAllHint = computed(() =>
  paginatedList.value.length > 0
  && paginatedList.value.every((t) => selectedIds.value.includes(t.id))
  && selectedCount.value < stepList.value.length
)

function toggleSelectAll() {
  if (selectedCount.value === stepList.value.length) selectedIds.value = []
  else selectedIds.value = stepList.value.map((t) => t.id)
}

function toggleRow(id, on) {
  const set = new Set(selectedIds.value)
  if (on) set.add(id)
  else set.delete(id)
  selectedIds.value = [...set]
}

// 分页
const pageSize = 8
const page = ref(1)
watch(activeStep, () => { page.value = 1 })
const totalPages = computed(() => Math.max(1, Math.ceil(stepList.value.length / pageSize)))
const paginatedList = computed(() => {
  const start = (page.value - 1) * pageSize
  return stepList.value.slice(start, start + pageSize)
})
const displayPages = computed(() => {
  const total = totalPages.value
  const cur = page.value
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = []
  if (cur <= 4) {
    for (let i = 1; i <= 5; i++) pages.push(i)
    pages.push(0, total)
  } else if (cur >= total - 3) {
    pages.push(1, 0)
    for (let i = total - 4; i <= total; i++) pages.push(i)
  } else {
    pages.push(1, 0, cur - 1, cur, cur + 1, 0, total)
  }
  return pages
})

// ===== 选中且可推进的数量 =====
const selectedAdvanceableCount = computed(() => {
  const list = stepList.value.filter((t) => selectedIds.value.includes(t.id))
  if (activeStep.value === 0) return list.filter((t) => t.status === TASK_STATUS.BACKED).length
  if (activeStep.value === 1) return list.filter((t) => t.status === TASK_STATUS.SCANNED).length
  if (activeStep.value === 2) return list.filter((t) => t.status === TASK_STATUS.APPROVED).length
  if (activeStep.value === 3) return list.filter((t) => t.status === TASK_STATUS.APPROVED).length
  return 0
})

// 步骤1：选中的待备份数
const selectedPendingBackupCount = computed(() =>
  componentTasks.value.filter((t) => selectedIds.value.includes(t.id) && t.status === TASK_STATUS.BACKUP).length,
)
const hasSelectedPendingBackup = computed(() => selectedPendingBackupCount.value > 0)

// 步骤2：选中的待扫描数
const selectedPendingAssessCount = computed(() =>
  componentTasks.value.filter((t) => selectedIds.value.includes(t.id) && t.status === TASK_STATUS.SCAN).length,
)
const hasSelectedPendingAssess = computed(() => selectedPendingAssessCount.value > 0)

// 步骤2：选中的可扫描数（待扫描 / 扫描成功 / 扫描失败都可重新扫描，扫描中不可）
const SCANNABLE_STATES = [TASK_STATUS.SCAN, TASK_STATUS.SCANNED, TASK_STATUS.SCAN_FAILED]
const selectedScannableCount = computed(() =>
  componentTasks.value.filter((t) => selectedIds.value.includes(t.id) && SCANNABLE_STATES.includes(t.status)).length,
)

// 步骤3/4：选中的审核通过数（可提交入库）
const selectedApprovedCount = computed(() =>
  componentTasks.value.filter((t) => selectedIds.value.includes(t.id) && t.status === TASK_STATUS.APPROVED).length,
)

// 表格列数（按步骤实际列数）
const colSpan = computed(() => {
  const counts = [9, 8, 9, 10]
  return counts[activeStep.value] || 9
})

// 空提示
const emptyText = computed(() => {
  const map = [
    '暂无软件，请到「我的待治理清单」下载预填模板、维护后回传清单，软件将自动进入本列表',
    '暂无待备份软件',
    '暂无待评估软件',
    '暂无待验收软件',
    '暂无待处理意见软件',
    '暂无待审批软件',
  ]
  return map[activeStep.value] || '暂无数据'
})

// ===== 徽标映射 =====
const statusBadgeMap = {
  '待备份': 'warn', '备份中': 'run', '备份成功': 'ok', '备份失败': 'fail',
  '待评估': 'warn', '评估中': 'run', '评估完成': 'ok', '评估失败': 'fail', '待整改': 'warn',
  '待评审': 'warn', '评审通过': 'ok', '评审不通过': 'fail', '有条件通过': 'warn',
  '待处理': 'warn', '已处理': 'ok',
  '待审批': 'warn', '已入库': 'ok', '已拒绝': 'fail', '已作废': 'fail', '待发布': 'ok', '不通过': 'fail',
}

function badgeClass(status) {
  return 'badge--' + (statusBadgeMap[status] || 'pending')
}

// 筛选变化时重置分页
watch([
  filterName, filterVersion, filterDate,
  s1Name, s1Version, s1Date, s1Backup,
  s2Name, s2Version, s2Date, s2Sca, s2Copyright, s2Malware, s2Baseline,
  s3Name, s3Version, s3Date, s3Review,
  s4Name, s4Version, s4Date, s4Warehouse,
], () => {
  page.value = 1
  clearSelection()
})

/** 清空选中态：切换步骤/改筛选后，避免已隐藏的行仍处于选中并被批量操作影响 */
function clearSelection() {
  softwareList.value.forEach((i) => { i.selected = false })
}

// 切换步骤时同样清空选中
watch(activeStep, () => {
  clearSelection()
})


// 步骤1：上传版本更新治理文件（xlsx/xls/csv/zip），解析并记录到软件条目
function handleVersionUpload(e) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  const now = fmtNow()
  const name = file.name.toLowerCase()
  if (name.endsWith('.zip')) {
    // zip 包：作为治理成果附件，记录到当前列表全部条目
    softwareList.value.forEach((item) => {
      if (item.currentStep === 1) item.logs.push({ time: now, level: 'info', msg: `已上传版本更新治理包：${file.name}` })
    })
    uploadMsg.value = `已上传治理包 ${file.name}，并记录到软件获取列表`
    return
  }
  // 表格文件：解析软件名称/版本/许可证，新增或更新条目
  const reader = new FileReader()
  reader.onload = (ev) => {
    try {
      const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' })
      const sheet = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' })
      let added = 0
      rows.forEach((row) => {
        const nm = String(row['软件名称'] || row['名称'] || row.name || '').trim()
        if (!nm) return
        const ver = String(row['版本号'] || row['版本'] || row.version || '').trim()
        const lang = String(row['编程语言'] || row.lang || '').trim()
        const license = String(row['开源许可证'] || row.license || '').trim()
        const exist = softwareList.value.find((s) => s.currentStep === 1 && s.name === nm)
        if (exist) {
          if (ver) exist.version = ver
          if (license) exist.license = license
          exist.logs.push({ time: now, level: 'ok', msg: `版本更新治理：上传 ${file.name}，更新至 v${exist.version}` })
        } else {
          softwareList.value.push({
            id: genId(),
            name: nm,
            version: ver || '—',
            repoUrl: `https://github.com/example/${nm.toLowerCase().replace(/\s+/g, '-')}.git`,
            lang: lang || '—',
            license: license || '—',
            file: `${nm.toLowerCase().replace(/\s+/g, '-')}-${ver || 'latest'}.zip`,
            developer: '—',
            licenseId: license || '—',
            branch: 'main',
            tag: ver ? `v${ver}` : '—',
            commitId: '—',
            codeSize: '—',
            vulnUrl: '—',
            mirrorUrl: 'https://gitcode.com/mirror/' + nm.toLowerCase().replace(/\s+/g, '-'),
            govOwner: '—',
            govOrg: '—',
            currentStep: 1,
            selected: false,
            createdAt: now,
            backupStatus: '待备份',
            assessStatus: '待评估',
            reviewStatus: '待评审',
            warehouseStatus: '待审批',
            riskLevel: null,
            vulnCount: 0,
            logs: [{ time: now, level: 'info', msg: `上传版本更新治理：${file.name}` }],
          })
          added++
        }
      })
      uploadMsg.value = added > 0
        ? `已解析 ${file.name}，新增 ${added} 条、更新匹配条目`
        : `已解析 ${file.name}，未识别到有效软件数据`
    } catch (err) {
      uploadMsg.value = `解析失败：${err.message}`
    }
  }
  reader.readAsArrayBuffer(file)
  setTimeout(() => { uploadMsg.value = '' }, 5000)
}

// 治理负责人上传其他工具治理成果（行内操作：记录到当前行的软件条目）
function handleToolReportUpload(e, item) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file || !item) return
  const now = fmtNow()
  if (!item.toolReports) item.toolReports = []
  item.toolReports.push({ fileName: file.name, time: now })
  item.logs.push({ time: now, level: 'info', msg: `治理负责人上传其他工具治理成果：${file.name}` })
  reportUploadMsg.value = `已上传治理成果 ${file.name} → ${item.name}`
  setTimeout(() => { reportUploadMsg.value = '' }, 5000)
}

// 步骤2：发起源码备份（只改状态，不推进）
function startBackup() {
  const selected = stepList.value.filter(i => i.selected && i.backupStatus === '待备份')
  const now = fmtNow()
  selected.forEach(item => {
    item.selected = false
    item.backupStatus = '备份中'
    item.logs.push({ time: now, level: 'info', msg: '开始源码备份...' })
    setTimeout(() => {
      item.backupStatus = '备份成功'
      item.mirrorUrl = 'https://gitcode.com/mirror/' + item.name.toLowerCase().replace(/\s+/g, '-')
      item.logs.push({ time: fmtNow(), level: 'ok', msg: '源码备份完成，镜像仓已建立' })
    }, 2000)
  })
}

// 步骤3：启动扫描（带进度条动画）
/**
 * 扫描节点：一条进度条上排四个节点（替换原来的三大引擎条与四块卡片）。
 * 整体进度取三类引擎进度的均值；各节点状态按对应引擎完成情况判定。
 */
/** 流程条步进：基础画像 → 软件成分分析 → 代码技术安全 → 合法合规 → 供应韧性 */
const FLOW_STEPS = [
  { key: 'profile', label: '基础画像', data: 'README、开发商、版本描述', icon: 'doc', nodes: ['profile'] },
  { key: 'composition', label: '软件成分分析', data: 'SBOM、SCA、依赖关系', icon: 'deps', nodes: ['sbom'] },
  { key: 'tech', label: '代码技术安全', data: '漏洞、恶意代码、敏感信息', icon: 'shield', nodes: ['vuln', 'malware', 'sensitive'] },
  { key: 'compliance', label: '合法合规', data: '版权、许可证、规则、内容安全', icon: 'rule', nodes: ['copyright', 'license', 'rules', 'content'] },
  { key: 'resilience', label: '供应韧性', data: '代码量、EOL、贡献者', icon: 'clock', nodes: ['codesize', 'eol', 'contributors'] },
]

/** 取某个扫描节点的进度（0-100） */
function nodeProgressOf(item, key) {
  const node = SCAN_NODES.find((n) => n.key === key)
  if (!node) return 0
  return Math.min(item[`${node.progress}Progress`] || 0, 100)
}

/** 流程条五步状态：组内全部完成→ok，有进行或部分完成→run，全部未开始→idle */
function flowStepsOf(item) {
  return FLOW_STEPS.map((step) => {
    const states = step.nodes.map((k) => {
      const p = nodeProgressOf(item, k)
      return p >= 100 ? 'ok' : p > 0 ? 'run' : 'idle'
    })
    let status = 'idle'
    if (states.every((s) => s === 'ok')) status = 'ok'
    else if (states.some((s) => s === 'run' || s === 'ok')) status = 'run'
    return { key: step.key, label: step.label, data: step.data, icon: step.icon, status }
  })
}

function flowPercentOf(item) {
  const steps = flowStepsOf(item)
  const done = steps.filter((s) => s.status === 'ok').length
  return Math.max(0, Math.min(100, Math.round((done / steps.length) * 100)))
}

/** 进度条配色：检测全部通过→绿，未开始检测→灰，进行中→品牌红 */
function flowStateOf(item) {
  const p = flowPercentOf(item)
  if (p >= 100) return 'ok'
  if (p <= 0) return 'idle'
  return 'run'
}

/** 节点图标归属：同一类产出共用一组图标，避免为 12 个节点各画一套 */
const FLOW_ICONS = {
  profile: 'doc',
  copyright: 'doc',
  sbom: 'doc',
  codesize: 'code',
  eol: 'clock',
  rules: 'rule',
  license: 'rule',
  content: 'rule',
  vuln: 'shield',
  malware: 'shield',
  sensitive: 'shield',
  contributors: 'people',
}

/** 12 个扫描节点：上方节点名，下方该节点包含的数据项（工具只在扫描配置弹窗里选） */
function scanFlowNodesOf(item) {
  return SCAN_NODES.map((node) => {
    const p = Math.min(item[`${node.progress}Progress`] || 0, 100)
    return {
      key: node.key,
      label: node.label,
      data: node.data,
      icon: FLOW_ICONS[node.key] || 'doc',
      status: p >= 100 ? 'ok' : p > 0 ? 'run' : 'idle',
    }
  })
}

/** 表格状态列：四大类汇总 12 个节点的完成情况（校验：全绿才绿，有进行中即蓝，全未开始为灰） */
const CATEGORY_NODE_KEYS = {
  profile: ['profile'],
  composition: ['sbom'],
  tech: ['vuln', 'malware', 'sensitive'],
  compliance: ['copyright', 'license', 'rules', 'content'],
  resilience: ['codesize', 'eol', 'contributors'],
}

function scanCategoryColsOf(item) {
  const byKey = new Map(scanFlowNodesOf(item).map((n) => [n.key, n.status]))
  return Object.entries(CATEGORY_NODE_KEYS).map(([key, keys]) => {
    const states = keys.map((k) => byKey.get(k) || 'idle')
    let status = 'idle'
    if (states.every((s) => s === 'ok')) status = 'ok'
    else if (states.some((s) => s === 'run' || s === 'ok')) status = 'run'
    return { key, status }
  })
}

/* ===== 扫描引擎选择：批量统一 + 单条覆盖 ===== */
const scanConfigDialog = ref(null)

/* ===== 扫描配置：选项预计算 + 普通草稿对象（模板里不调用动态函数、不用代理） ===== */
/** 暂不在扫描配置弹窗里开放的节点（敏感信息、内容安全后续再上线） */
const SCAN_CFG_HIDDEN_KEYS = ['sensitive', 'content']
const scanCfgNodeList = SCAN_NODES.filter((node) => !SCAN_CFG_HIDDEN_KEYS.includes(node.key))

/** 每个节点的可选项一次性算好，模板只做 v-for 渲染 */
const scanCfgNodes = computed(() =>
  scanCfgNodeList.map((node) => ({
    key: node.key,
    label: node.label,
    desc: node.desc,
    options: enginesOf(node.key).map((e) => ({ id: e.id, label: engineDisplayName(e.id) })),
  })),
)

/** 弹窗里的配置草稿：节点键 → 工具 id */
const cfgDraft = reactive({})

/** 联动节点改动后，把同组其余节点一起改成同一个工具 */
function syncCfgGroup(nodeKey) {
  const group = groupOfNode(nodeKey)
  if (!group) return
  const value = cfgDraft[nodeKey]
  group.nodes.forEach((key) => { cfgDraft[key] = value })
}



/**
 * 扫描中不允许修改扫描设置。
 * 注意：扫描过程只更新 sca/copyright/malwareProgress，不会写 scanProgress，
 * 因此这里按「评估中状态 + 三项子进度是否处于进行中」判断。
 */
function isScanConfigLocked(item) {
  if (!item) return false
  if (item.assessStatus === '评估中') return true
  return [item.scaProgress, item.copyrightProgress, item.malwareProgress]
    .some((p) => typeof p === 'number' && p > 0 && p < 100)
}

/** 选中项里存在扫描中的条目时，禁用批量扫描 / 批量设置扫描配置 */
const selectedScanLocked = computed(() => stepList.value.some(i => i.selected && isScanConfigLocked(i)))

/** 打开扫描配置弹窗：只负责保存配置，发起扫描由「开始扫描」按钮触发 */
function openScanConfig(item) {
  const items = item ? [item] : stepList.value.filter(i => i.selected)
  if (!items.length) return
  // 以第一条已有的工具配置作为草稿初值（旧的三类字段会自动迁移到节点键）
  const normalized = normalizeScanConfig(items[0].scanConfig)
  Object.keys(cfgDraft).forEach((key) => { delete cfgDraft[key] })
  Object.assign(cfgDraft, normalized)
  scanConfigDialog.value = { items }
}

/** 确认引擎配置 → 仅写入条目并记日志，不发起扫描 */
function confirmScanConfig() {
  const dlg = scanConfigDialog.value
  if (!dlg) return
  const config = normalizeScanConfig({ ...cfgDraft })
  const now = fmtNow()
  dlg.items.forEach((i) => {
    i.scanConfig = { ...config }
    i.logs = i.logs || []
    const prefix = dlg.items.length > 1 ? '批量配置扫描' : '配置扫描引擎'
    i.logs.push({ time: now, level: 'info', msg: `${prefix}：${engineSummary(config)}` })
  })
  scanConfigDialog.value = null
}

/** 开始扫描：直接按各条目已保存的扫描配置发起，不再弹配置框 */
function startScanSelected() {
  const items = stepList.value.filter(i => i.selected)
  if (!items.length) return
  if (items.some(i => isScanConfigLocked(i))) return
  runScan(items)
}

/** 工具说明文案：按节点拼接，例如「漏洞：华科 SCA，依赖：华科 SCA…」 */
function engineSummary(config) {
  return scanCfgNodeList.map((node) => {
    const id = config?.[node.key] || defaultScanConfig()[node.key]
    return `${node.short}：${engineDisplayName(id)}`
  }).join('，')
}

/** 扫描定时器登记：item -> 定时器集合，便于重复扫描或离开页面时统一清理 */
const scanTimers = new Map()

function clearScanTimers(item) {
  const ids = scanTimers.get(item)
  if (!ids) return
  ids.forEach((id) => clearInterval(id))
  scanTimers.delete(item)
}

onUnmounted(() => {
  scanTimers.forEach((ids) => ids.forEach((id) => clearInterval(id)))
  scanTimers.clear()
})

function runScan(items) {
  const selected = items
  const now = fmtNow()

  // 先关闭所有展开行
  softwareList.value.forEach(i => { i._scanOpen = false })

  // 选中1条 → 展开该条进度条；选中多条 → 只展开最上方一条
  selected.forEach((item, idx) => {
    // 重新扫描前先清掉该条目上一轮未跑完的定时器，避免进度被两个循环同时写
    clearScanTimers(item)
    item.selected = false
    item.assessStatus = '评估中'
    item.scaProgress = 0
    item.copyrightProgress = 0
    item.malwareProgress = 0
    if (idx === 0) item._scanOpen = true
    item.logs.push({ time: now, level: 'info', msg: `启动扫描（${engineSummary(item.scanConfig)}）` })

    // 三个并行扫描（不同速度模拟）
    const intervals = []
    intervals.push(setInterval(() => {
      if (item.scaProgress < 100) {
        item.scaProgress = Math.min(100, (item.scaProgress || 0) + Math.floor(Math.random() * 12) + 5)
      } else {
        clearInterval(intervals[0])
      }
    }, 300 + Math.random() * 200))

    intervals.push(setInterval(() => {
      if (item.copyrightProgress < 100) {
        item.copyrightProgress = Math.min(100, (item.copyrightProgress || 0) + Math.floor(Math.random() * 10) + 3)
      } else {
        clearInterval(intervals[1])
      }
    }, 300 + Math.random() * 200))

    intervals.push(setInterval(() => {
      if (item.malwareProgress < 100) {
        item.malwareProgress = Math.min(100, (item.malwareProgress || 0) + Math.floor(Math.random() * 8) + 2)
      } else {
        clearInterval(intervals[2])
      }
    }, 300 + Math.random() * 200))

    // 监听全部完成后更新状态
    const checkDone = setInterval(() => {
      if ((item.scaProgress || 0) >= 100 && (item.copyrightProgress || 0) >= 100 && (item.malwareProgress || 0) >= 100) {
        clearScanTimers(item)
        setTimeout(() => {
          item.assessStatus = '评估完成'
          // 记录本次扫描使用的工具与时间（可追溯），再自动判定可自动化基线项
          SCAN_NODES.forEach((node) => recordScan(item, node.key))
          applyAutoScores(item)
          item.logs.push({ time: fmtNow(), level: 'ok', msg: '评估完成，生成治理报告' })
        }, 500)
      }
    }, 200)

    // 登记本轮定时器，供重复扫描 / 离开页面时统一清理
    scanTimers.set(item, [...intervals, checkDone])
  })
}

// 步骤4：提交评审（只改状态，不推进）
function submitReview() {
  const selected = stepList.value.filter(i => i.selected && i.reviewStatus === '待评审')
  const now = fmtNow()
  selected.forEach(item => {
    item.selected = false
    item.reviewStatus = '评审通过'
    item.logs.push({ time: now, level: 'ok', msg: '评审通过' })
  })
}

function handleReviewUpload(e) {
  e.target.value = ''
}

function openReviewModal(item) {
  reviewItem.value = item
  reviewResult.value = item.reviewResult === 'rejected' ? '评审不通过' : '评审通过'
  reviewComment.value = item.reviewComment || ''
}

function submitReviewItem() {
  const item = reviewItem.value
  if (!item) return
  const opinion = reviewComment.value.trim()
  if (reviewResult.value === '评审通过') approveTasks([item.id], opinion)
  else rejectTasks([item.id], opinion)
  reviewItem.value = null
}

function openBatchReviewDialog(status) {
  batchReviewTarget.value = status
  batchReviewOpinion.value = ''
}

function confirmBatchReview() {
  if (!batchReviewTarget.value || !batchReviewOpinion.value.trim()) return
  const opinion = batchReviewOpinion.value.trim()
  const ids = stepList.value.filter((t) => selectedIds.value.includes(t.id)).map((t) => t.id)
  if (batchReviewTarget.value === '评审通过') approveTasks(ids, opinion, true)
  else rejectTasks(ids, opinion, true)
  selectedIds.value = []
  batchReviewTarget.value = null
}

function openOpinionHistory(item) {
  opinionHistoryItem.value = item
}

function advanceApproved() {
  const now = fmtNow()
  const picked = stepList.value.filter(i => i.selected && i.reviewStatus === '评审通过')
  let blocked = 0
  picked.forEach((item) => {
    // 入库硬门禁：15 项基线指标必须全部合格
    if (!isBaselinePassed(item)) {
      blocked += 1
      item.logs.push({ time: now, level: 'warn', msg: `基线指标未全部合格，无法提交入库：${baselineBlockReason(item)}` })
      return
    }
    item.currentStep = 5
    item.warehouseStatus = '待审批'
    item.selected = false
    item.logs.push({ time: now, level: 'info', msg: '已提交入库审核，等待平台管理员审批' })
  })
  if (blocked) return
  activeStep.value = 4
}


/** 按软件名回写入库需求清单状态：该清单中任一软件被同意入库 → 清单标记已入库 */
function syncInboundStatusBySoftware(item) {
  const list = getInboundRequests()
  list.forEach((r) => {
    if (r.status === '已入库') return
    const hit = (r.items || []).some((x) => x.name && x.name.toLowerCase() === (item.name || '').toLowerCase())
    if (hit) updateInboundStatus(r.id, '已入库')
  })
}

/** 库主：批量提交平台审批（待审批） */
function confirmSubmitApproval() {
  const selected = stepList.value.filter(i => i.selected)
  const now = fmtNow()
  selected.forEach(item => {
    item.selected = false
    item.warehouseStatus = '待审批'
    item.logs.push({ time: now, level: 'info', msg: '已提交平台审批，等待平台管理员审批' })
  })
}

/** 库主：单条提交平台审批（待审批） */
function singleSubmitApproval(item) {
  const now = fmtNow()
  item.warehouseStatus = '待审批'
  item.logs.push({ time: now, level: 'info', msg: '已提交平台审批，等待平台管理员审批' })
}

/** 平台管理员：批量同意入库（回写清单状态） */
function confirmWarehouse(status) {
  const selected = stepList.value.filter(i => i.selected)
  const now = fmtNow()
  selected.forEach(item => {
    // 入库前校验：15 项基线指标必须全部合格
    if (!isBaselinePassed(item)) {
      item.logs.push({ time: now, level: 'warn', msg: `基线指标未全部合格，无法入库：${baselineBlockReason(item)}` })
      return
    }
    item.selected = false
    item.warehouseStatus = status
    item.logs.push({ time: now, level: status === '待发布' ? 'ok' : 'ok', msg: `平台管理员同意入库：${status}` })
    syncInboundStatusBySoftware(item)
  })
}

/** 平台管理员：单条同意入库（回写清单状态） */
function singleWarehouse(item, status) {
  const now = fmtNow()
  // 入库前校验：15 项基线指标必须全部合格
  if (!isBaselinePassed(item)) {
    item.logs.push({ time: now, level: 'warn', msg: `基线指标未全部合格，无法入库：${baselineBlockReason(item)}` })
    return
  }
  item.warehouseStatus = status
  item.logs.push({ time: now, level: 'ok', msg: `平台管理员同意入库：${status}` })
  syncInboundStatusBySoftware(item)
}

// ===== 基线指标核查（替代国标评分） =====
/** 基线核查：留在列表用弹窗快速判定 */
function openScoreDialog(item) {
  if (!item) return
  scoreItem.value = item
}

/** 保存基线核查：15 项判定写回条目，全部合格才允许提交入库 */
function saveBaseline(checks) {
  if (!scoreItem.value) return
  const item = scoreItem.value
  Object.entries(checks || {}).forEach(([id, v]) => {
    setBaselineResult(item, id, { result: v.result, note: v.note, by: '治理负责人' })
  })
  const stats = baselineStats(item)
  // 口径：只有基线全部合格才算评估完成；存在不合格/待判定时置「待整改」，避免状态与准入条件不符
  item.assessStatus = isBaselinePassed(item) ? '评估完成' : '待整改'
  item.logs.push({
    time: fmtNow(),
    level: stats.pass === stats.total ? 'ok' : 'warn',
    msg: `基线核查完成：${stats.pass}/${stats.total} 项合格${stats.fail ? `，${stats.fail} 项不合格` : ''}${stats.pending ? `，${stats.pending} 项待判定` : ''}`,
  })
  // 已在验收/入库的软件被改判为未全合格 → 退回技术评估，不得滞留验收环节
  if (!isBaselinePassed(item) && displayStep(item) >= 4) {
    const from = item.warehouseStatus === '已入库' ? '入库' : '治理成果验收'
    item.currentStep = 3
    item.warehouseStatus = ''
    if (item.reviewStatus === '评审通过') item.reviewStatus = '待评审'
    item.logs.push({
      time: fmtNow(),
      level: 'warn',
      msg: `基线未全部合格，已从${from}退回软件技术评估，需整改后重新提交`,
    })
  }
}

/** 基线展示文案：合格数/总数 */
/** 基线状态文案：不合格 > 待核查 > 合格（列表列只显示结论，不显示 15/15 这类计数） */
function baselineStatusText(item) {
  const s = baselineStats(item)
  if (s.fail) return '不合格'
  if (s.pass === s.total) return '合格'
  return '待核查'
}

// ===== 基线准入判断：15 项基线指标必须全部合格（入库硬门禁） =====
function isBaselineEligible(item) {
  return isBaselinePassed(item)
}

/** 基线列色调：全合格绿 / 有不合格红 / 未完成橙 */
function scoreToneClass(item) {
  const s = baselineStats(item)
  if (s.fail) return 'gov-score-bad'
  if (s.pass === s.total) return 'gov-score-ok'
  return 'gov-score-empty'
}

/** 扫描完成 → 自动回填可自动化基线项的判定（人工项保持待判定） */
function applyAutoScores(item) {
  applyScanAutoResults(item)
  item.logs.push({
    time: fmtNow(),
    level: 'info',
    msg: '扫描完成，可自动化基线项已自动判定',
  })
}

// 日志查看
function viewLog(item) {
  logItem.value = item
}

// 详情跳转：未完成扫描 → 侧栏；已完成扫描 → 全页
/** 点版本：进入软件扫描详情页（可在页内展开基线核查侧栏） */
function goDetail(item) {
  if (!item) return
  router.push({ path: '/software/gov-scan-detail', query: { id: item.id } })
}

/** 技术评估列表：固定打开详情侧边栏（与步骤 1/2 的「详情」一致） */
function openDetailDrawer(item) {
  drawerItem.value = item
}

// 详情页
const detailTab = ref('intro')
const detailTabs = [
  { key: 'intro', label: '软件介绍' },
  { key: 'assess', label: '评估结果' },
  { key: 'log', label: '治理信息' },
]

const assessCards = computed(() => {
  if (!detailItem.value) return []
  const p = detailItem.value.scanProgress || 0
  return [
    { key: 'sca', name: 'SCA 检测', ok: p >= 33 },
    { key: 'copyright', name: '版权检测', ok: p >= 66 },
    { key: 'malware', name: '恶意代码检测', ok: p >= 100 },
    { key: 'sbom', name: '软件物料清单分析', ok: p >= 33 },
    { key: 'vuln', name: '漏洞分析', ok: p >= 66 },
    { key: 'license', name: '许可证分析', ok: p >= 66 },
  ]
})

function copyRepo(url) {
  navigator.clipboard?.writeText(url || '').catch(() => {})
}

function detailTimeline(item) {
  return [
    { action: '软件获取', time: item.createdAt || '--', level: 'info' },
    { action: '源码备份', time: item.backupStatus === '备份成功' ? (item.lastSync || item.createdAt || '--') : '--', level: item.backupStatus === '备份成功' ? 'ok' : 'pending' },
    { action: '技术评估', time: item.assessStatus === '评估完成' ? (item.createdAt || '--') : '--', level: item.assessStatus === '评估完成' ? 'ok' : 'pending' },
    { action: '成果验收', time: item.reviewStatus && item.reviewStatus !== '待评审' ? (item.createdAt || '--') : '--', level: item.reviewStatus === '评审通过' ? 'ok' : item.reviewStatus === '评审不通过' ? 'fail' : 'pending' },
    { action: '软件入库', time: item.warehouseStatus === '已入库' ? (item.warehouseTime || '--') : '--', level: item.warehouseStatus === '已入库' ? 'ok' : 'pending' },
  ]
}

// ===== 作废软件（二次确认 + 必填原因 + 审计记录，不可逆） =====
const removeConfirmItem = ref(null)
const removeReason = ref('')

function openRemoveConfirm(item) {
  removeConfirmItem.value = item
  removeReason.value = ''
}

function cancelRemove() {
  removeConfirmItem.value = null
  removeReason.value = ''
}

function confirmRemove() {
  const item = removeConfirmItem.value
  const reason = removeReason.value.trim()
  if (!item || !reason) return
  // 作废：组件任务转入已作废，审核与入库都不再可见
  voidTask(item.id)
  removeConfirmItem.value = null
  removeReason.value = ''
}

/** 审计记录列表（仅本次会话，前端演示） */
const removedAudit = ref([])

function toggleScan(item) {
  item._scanOpen = !item._scanOpen
}

function scanBadge(progress) {
  if (!progress || progress <= 0) return 'badge--warn'
  if (progress >= 100) return 'badge--ok'
  return 'badge--run'
}

/** 四类节点状态（ok / run / idle）→ 徽标样式与文案 */
function scanBadgeByState(state) {
  if (state === 'ok') return 'badge--ok'
  if (state === 'run') return 'badge--run'
  return 'badge--warn'
}

function statusTextOfState(state) {
  if (state === 'ok') return '成功'
  if (state === 'run') return '扫描中'
  return '待扫描'
}
</script>

<style scoped>
/* ===== 页面 ===== */
.gov-page {
  padding: 0;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* ===== KPI 指标条 ===== */
.gov-kpi {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}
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
.gov-kpi-item:hover {
  border-color: #e5e7eb;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
}
.gov-kpi-num {
  font-size: 32px;
  font-weight: 700;
  color: #1f2937;
  font-variant-numeric: tabular-nums;
  min-width: 26px;
  line-height: 1;
}
.gov-kpi-label {
  font-size: 14px;
  color: #6b7280;
  white-space: nowrap;
}
.gov-kpi-item--warn .gov-kpi-num { color: #d97706; }
.gov-kpi-item--blue .gov-kpi-num { color: #2563eb; }
.gov-kpi-item--purple .gov-kpi-num { color: #7c3aed; }
.gov-kpi-item--orange .gov-kpi-num { color: #ea580c; }
.gov-kpi-item--green .gov-kpi-num { color: #16a34a; }
.gov-kpi-item--ok .gov-kpi-num { color: #da203e; }

/* ===== 步骤卡片 ===== */
.gov-step-cards {
  display: flex;
  gap: 0;
  margin-bottom: 16px;
}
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
.gov-step-card:first-child {
  border-radius: 8px 0 0 8px;
}
.gov-step-card:last-child {
  border-radius: 0 8px 8px 0;
}
.gov-step-card + .gov-step-card {
  margin-left: -1px;
}
.gov-step-card:hover {
  border-color: #da203e;
  z-index: 1;
}
.gov-step-card.is-active {
  border-color: #da203e;
  z-index: 2;
}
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
.gov-step-card.is-active .gov-step-card-num {
  background: #da203e;
  color: #fff;
}
.gov-step-card-body {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.gov-step-card-label {
  font-size: 15px;
  font-weight: 600;
  color: #374151;
  white-space: nowrap;
  transition: color 0.2s;
}

/* ===== 内容区域 ===== */
.gov-content { }

.gov-content-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  gap: 16px;
  flex-wrap: wrap;
}
.gov-content-info {
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.gov-content-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}
.gov-content-desc {
  font-size: 13px;
  color: #9ca3af;
}
.gov-content-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

/* 上传按钮（label 包裹隐藏 input） */
.gov-upload-wrap {
  display: inline-flex;
  cursor: pointer;
}
.gov-upload-wrap input[type="file"] {
  display: none;
}
.gov-upload-msg {
  font-size: 12px;
  color: #16a34a;
  white-space: nowrap;
}
.gov-upload-msg--bar {
  display: block;
  margin: 0 0 10px;
  padding: 8px 12px;
  border-radius: 6px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  white-space: normal;
}
/* 行内上传（操作列） */
.gov-row-upload {
  display: inline-flex;
  cursor: pointer;
}
.gov-row-upload input[type="file"] {
  display: none;
}
.gov-row-upload .gov-link-sub {
  padding: 0;
}

/* ===== 筛选栏 ===== */
.gov-filter-bar {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}
.gov-filter-field {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.gov-filter-label {
  font-size: 13px;
  font-weight: 500;
  color: #374151;
  white-space: nowrap;
  flex-shrink: 0;
}
.gov-filter-wrap {
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
  min-width: 0;
}
.gov-filter-input {
  width: 100%;
  height: 32px;
  padding: 0 28px 0 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  font-family: inherit;
  color: #374151;
  outline: none;
  background: #fff;
  transition: border-color 0.15s;
  box-sizing: border-box;
}
select.gov-filter-input {
  padding-right: 10px;
  cursor: pointer;
  appearance: auto;
}
.gov-filter-input:focus {
  border-color: #da203e;
}
.gov-filter-input::placeholder {
  color: #9ca3af;
}
.gov-filter-clear {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: #9ca3af;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  transition: color 0.15s, background 0.15s;
}
.gov-filter-clear:hover {
  background: #e5e7eb;
  color: #374151;
}

/* ===== 审核意见列 ===== */
.gov-opinion-link {
  display: inline-block;
  max-width: 180px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: #2563eb;
  cursor: pointer;
  text-decoration: underline;
  text-decoration-style: dotted;
  text-underline-offset: 2px;
  font-size: 12px;
}
.gov-opinion-link:hover { color: #1d4ed8; }
.gov-opinion-empty {
  color: #d1d5db;
  cursor: pointer;
  font-size: 12px;
}

/* ===== 审核意见历史 ===== */
.opinion-history-wrap {
  max-height: 300px;
  overflow-y: auto;
  margin: 0 -4px;
  padding: 0 4px;
}
.opinion-history-opinion {
  max-width: 200px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gov-op-tag {
  display: inline-block;
  padding: 1px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 500;
}
.gov-op-tag--pass { background: #dcfce7; color: #16a34a; }
.gov-op-tag--fail { background: #fee2e2; color: #dc2626; }

.review-modal-desc {
  margin: 0 0 14px;
  font-size: 13px;
  color: #6b7280;
  line-height: 1.5;
}

/* ===== 按钮 ===== */
.gov-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 14px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #fff;
  font-size: 13px;
  font-weight: 500;
  color: #374151;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
  white-space: nowrap;
  font-family: inherit;
}
.gov-btn:hover { border-color: #da203e; color: #da203e; }
.gov-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.gov-btn:disabled:hover { border-color: #e5e7eb; color: #374151; }

.gov-btn--primary {
  background: #da203e;
  color: #fff;
  border-color: #da203e;
}
.gov-btn--primary:hover { background: #b81830; border-color: #b81830; color: #fff; }
.gov-btn--primary:disabled { background: #da203e; border-color: #da203e; color: #fff; opacity: 0.4; cursor: not-allowed; }
.gov-btn--primary:disabled:hover { background: #da203e; border-color: #da203e; color: #fff; }
.gov-btn--advance {
  background: #da203e;
  color: #fff;
  border-color: #da203e;
}
.gov-btn--advance:hover { background: #b81830; border-color: #b81830; color: #fff; }

.gov-btn--danger {
  background: #fff;
  color: #dc2626;
  border-color: #fecaca;
}
.gov-btn--danger:hover { background: #fef2f2; border-color: #dc2626; }

/* ===== 卡片 ===== */
.gov-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}

/* ===== 表格 ===== */
/* 窄屏或展开进度节点条时表格会比卡片宽，这里提供横向滚动，避免右侧操作列被裁掉 */
.gov-table-wrap {
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}
.gov-table-wrap::-webkit-scrollbar { height: 8px; }
.gov-table-wrap::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 4px; }
.gov-table-wrap::-webkit-scrollbar-track { background: #f3f4f6; }
.gov-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.gov-table th {
  padding: 10px 14px;
  text-align: left;
  font-weight: 600;
  color: #374151;
  background: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
  white-space: nowrap;
}
/* ===== 审核编辑控件 ===== */
.gov-select {
  padding: 4px 8px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
  font-family: inherit;
  color: #374151;
  background: #fff;
  outline: none;
  cursor: pointer;
  min-width: 80px;
}
.gov-select:focus { border-color: #da203e; }
.gov-textarea {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  font-family: inherit;
  resize: vertical;
  outline: none;
  box-sizing: border-box;
  color: #374151;
}
.gov-textarea:focus { border-color: #da203e; }
.gov-textarea::placeholder { color: #9ca3af; }
.gov-field { margin-bottom: 4px; }
.gov-field-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  margin-bottom: 4px;
}
.gov-review-opinion {
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #6b7280;
  font-size: 12px;
}

.gov-table td {
  padding: 10px 14px;
  border-bottom: 1px solid #f3f4f6;
  color: #374151;
}
.gov-table tbody tr:hover { background: #fafafa; }
.gov-table tbody tr:last-child td { border-bottom: none; }

.col-chk { width: 36px; text-align: center; }
.col-repo { max-width: 160px; }
/* 操作列固定在右侧：横向滚动时始终可见 */
.col-op {
  text-align: right;
  white-space: nowrap;
  position: sticky;
  right: 0;
  background: #fff;
  box-shadow: -6px 0 8px -6px rgba(0, 0, 0, 0.12);
}
.gov-table th.col-op { background: #f9fafb; }
.gov-table tbody tr:hover td.col-op { background: #fafafa; }

.gov-code {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-family: inherit;
  color: #6b7280;
  background: #f9fafb;
  padding: 2px 8px;
  border-radius: 4px;
}

.gov-link {
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  color: #da203e;
  cursor: pointer;
}
.gov-link:hover { text-decoration: underline; }
.gov-link.is-empty { color: #d1d5db; font-weight: 400; }
.gov-link.is-empty:hover { color: #da203e; }

.gov-link-sub {
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  font-size: 12px;
  color: #6b7280;
  cursor: pointer;
}
.gov-link-sub:disabled {
  color: #c3c8cf;
  cursor: not-allowed;
}
.gov-link-sub:hover { color: #da203e; }
.gov-link-sub--danger { color: #dc2626; }
.gov-link-sub--danger:hover { color: #b91c1c; }

.gov-sep { margin: 0 5px; color: #d1d5db; font-size: 11px; user-select: none; }
.gov-muted { color: #9ca3af; }

.gov-empty {
  text-align: center;
  color: #9ca3af;
  padding: 56px 16px !important;
  font-size: 13px;
}

/* ===== 扫描子状态徽标 ===== */
.gov-scan-sub {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}
.gov-scan-sub.badge--ok { background: #dcfce7; color: #16a34a; }
.gov-scan-sub.badge--run { background: #dbeafe; color: #2563eb; }
.gov-scan-sub.badge--pending { background: #f3f4f6; color: #9ca3af; }

/* ===== 扫描进度展开行 ===== */
.gov-scan-detail-row td {
  background: #fafbfc;
  border-bottom: 1px solid #e5e7eb;
  padding: 16px 40px !important;
}
/* ===== 扫描节点：12 个节点横排，名称在上、数据项在下；空间不够时出现横向滑块 ===== */
.gov-scan-flow {
  position: relative;
  padding: 2px 0 6px;
  /* 用视口约束容器宽度，避免被表格单元格撑开，从而在窄屏出现自己的横向滑块 */
  max-width: min(100%, calc(100vw - 360px));
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}
.gov-flow-inner {
  position: relative;
  /* 流程条为五个大步骤（基础画像 / 软件成分分析 / 代码技术安全 / 合法合规 / 供应韧性） */
  min-width: 860px;
}
.gov-flow-bar {
  position: absolute;
  left: 0;
  right: 0;
  top: 24px;
  height: 8px;
  background: #eef0f3;
  border-radius: 4px;
  overflow: hidden;
}
.gov-flow-fill {
  height: 100%;
  background: #da203e;
  border-radius: 4px;
  transition: width 0.3s, background 0.3s;
}
/* 检测全部通过 → 绿；未开始检测 → 灰；进行中保持品牌红 */
.gov-flow-fill.is-ok { background: #16a34a; }
.gov-flow-fill.is-idle { background: #d1d5db; }
.gov-flow-nodes {
  position: relative;
  display: flex;
  width: 100%;
}
.gov-flow-item {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 0 3px;
}
.gov-flow-name {
  max-width: 100%;
  font-size: 10.5px;
  font-weight: 500;
  line-height: 14px;
  color: #374151;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gov-flow-item.is-idle .gov-flow-name { color: #9ca3af; }
.gov-flow-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 20px;
  color: #c3c8cf;
  position: relative;
  z-index: 1;
}
.gov-flow-icon svg {
  display: block;
  padding: 3px;
  box-sizing: content-box;
  background: #fafbfc;
  border-radius: 50%;
}
.gov-flow-item.is-run .gov-flow-icon { color: #2563eb; }
.gov-flow-item.is-ok .gov-flow-icon { color: #16a34a; }
.gov-flow-desc {
  max-width: 100%;
  font-size: 10px;
  line-height: 1.3;
  color: #9ca3af;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* 窄屏：节点名与数据项收起，只留图标，12 个节点依然一屏看全（悬停仍可看到名称） */
@media (max-width: 1400px) {
  /* 窄屏不隐藏文字：保持节点完整可读，由下方 .gov-scan-flow 的横向滑块查看全部节点 */
  .gov-flow-name,
  .gov-flow-desc { font-size: 10px; }
}

/* ===== 徽标 ===== */

/* ===== 徽标 ===== */
.gov-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}
.badge--ok { background: #dcfce7; color: #16a34a; }
.badge--warn { background: #fef3c7; color: #d97706; }
.badge--fail { background: #fee2e2; color: #dc2626; }
.badge--run { background: #dbeafe; color: #2563eb; }
.badge--pending { background: #f3f4f6; color: #6b7280; }

/* 软件入库：审核状态（拒绝原因记录在日志中） */

.gov-risk {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
}
.risk--高 { background: #fee2e2; color: #dc2626; }
.risk--中 { background: #fef3c7; color: #d97706; }
.risk--低 { background: #dcfce7; color: #16a34a; }

/* ===== 分页 ===== */
.gov-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  border-top: 1px solid #e5e7eb;
  background: #fafafa;
}
.gov-page-info {
  font-size: 12px;
  color: #6b7280;
}
.gov-page-selected {
  font-size: 12px;
  color: #da203e;
  font-weight: 500;
  margin-left: 8px;
}
.gov-page-select-all {
  display: inline-block;
  padding: 2px 10px;
  border: 1px solid #da203e;
  background: #fff;
  font: inherit;
  font-size: 12px;
  color: #da203e;
  cursor: pointer;
  border-radius: 4px;
  line-height: 20px;
}
.gov-page-select-all:hover {
  background: #da203e;
  color: #fff;
}

/* 全选行 */
.gov-select-all-hint {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 16px;
  margin-bottom: 8px;
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}
.gov-select-all-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #374151;
  cursor: pointer;
  user-select: none;
}
.gov-select-all-label input[type="checkbox"] {
  margin: 0;
  accent-color: #da203e;
}
.gov-select-all-count {
  font-size: 12px;
  color: #da203e;
  font-weight: 500;
}

.gov-page-controls {
  display: flex;
  align-items: center;
  gap: 2px;
}
.gov-page-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: transparent;
  font-size: 12px;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.gov-page-btn:hover:not(:disabled) {
  border-color: #da203e;
  color: #da203e;
}
.gov-page-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.gov-page-btn.is-active {
  background: #da203e;
  color: #fff;
  border-color: #da203e;
  font-weight: 600;
}

/* ===== 日志侧栏 ===== */
.gov-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
}
.gov-drawer {
  width: 480px;
  max-width: 90vw;
  background: #fff;
  display: flex;
  flex-direction: column;
  animation: govDrawerIn 0.2s ease;
}
.gov-drawer--wide {
  width: 640px;
}
.gov-drawer-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
}
.gov-drawer-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: #1f2937;
}
.gov-drawer-close {
  padding: 4px 8px;
  border: none;
  background: none;
  font-size: 18px;
  color: #9ca3af;
  cursor: pointer;
  border-radius: 4px;
  line-height: 1;
}
.gov-drawer-close:hover { background: #f3f4f6; color: #374151; }
.gov-drawer-back {
  padding: 6px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #fff;
  font-size: 13px;
  color: #374151;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
  font-family: inherit;
  white-space: nowrap;
}
.gov-drawer-back:hover { border-color: #da203e; color: #da203e; }
.gov-drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
}

.gov-log-row {
  display: flex;
  gap: 8px;
  padding: 6px 0;
  border-bottom: 1px solid #f9fafb;
  font-size: 13px;
  align-items: flex-start;
}
.gov-log-time {
  color: #9ca3af;
  white-space: nowrap;
  font-family: inherit;
  font-size: 12px;
  min-width: 90px;
}
.gov-log-level {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 3px;
  min-width: 36px;
  text-align: center;
}
.level--info { background: #f3f4f6; color: #6b7280; }
.level--ok { background: #dcfce7; color: #16a34a; }
.level--warn { background: #fef3c7; color: #d97706; }
.level--fail { background: #fee2e2; color: #dc2626; }
.gov-log-msg { color: #374151; flex: 1;margin-left: 10px; }

.gov-empty-sm {
  color: #9ca3af;
  font-size: 13px;
  text-align: center;
  padding: 32px 0;
  margin: 0;
}

@keyframes govDrawerIn {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}

/* ===== 软件详情页 ===== */
.gov-detail-page { margin: 0 auto; }
.gd-topbar { margin-bottom: 16px; }
.gd-back {
  display: inline-flex;
  padding: 6px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #fff;
  font-size: 13px;
  color: #374151;
  cursor: pointer;
  font-family: inherit;
}
.gd-back:hover { border-color: #da203e; color: #da203e; }

/* Hero 卡片 */
.gd-hero {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
  gap: 12px 16px; padding: 20px 24px;
  background: #fff; border-radius: 10px; border: 1px solid #e5e7eb;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04); margin-bottom: 16px;
}
.gd-hero-lead { flex: 1 1 220px; min-width: 0; }
.gd-hero-title {
  margin: 0 0 8px; font-size: 24px; font-weight: 700; color: #111827; line-height: 1.3;
}
.gd-hero-meta-strip { display: flex; flex-wrap: wrap; align-items: stretch; gap: 0; margin: 0; }
.gd-hero-meta-cell {
  display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 0 18px; min-width: 0;
}
.gd-hero-meta-cell:first-of-type { padding-left: 0; }
.gd-hero-meta-cell--grow { flex: 1 1 180px; }
.gd-hero-meta-k {
  font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #9ca3af; line-height: 1.2;
}
.gd-hero-meta-v { font-size: 17px; font-weight: 800; line-height: 1.25; letter-spacing: -0.02em; color: #374151; }
.gd-hero-meta-v--ver { color: #4571cf; }
.gd-hero-meta-divider {
  width: 1px; flex-shrink: 0; align-self: stretch; min-height: 2.75rem; margin: 2px 0;
  background: linear-gradient(180deg, transparent, #d1d5db 12%, #d1d5db 88%, transparent);
}
.gd-hero-actions { flex: 0 0 auto; }
.gd-hero-time { font-size: 13px; color: #9ca3af; }

/* Tabs */
.gd-tabs {
  display: flex; gap: 4px; margin-bottom: 20px;
  border-bottom: 1px solid #e5e7eb; padding: 0 2px 2px; overflow-x: auto;
}
.gd-tab {
  position: relative; flex-shrink: 0;
  padding: 10px 14px 12px; border: none; background: none;
  font-size: 13px; color: #6b7280; cursor: pointer;
  margin-bottom: -1px; white-space: nowrap; font-family: inherit;
}
.gd-tab:hover { color: #111827; }
.gd-tab.is-active { color: #da203e; font-weight: 600; }
.gd-tab.is-active::after {
  content: ''; position: absolute; left: 12px; right: 12px; bottom: 0;
  height: 3px; background: #da203e; border-radius: 2px 2px 0 0;
}

.gd-tab-panel { margin-top: 20px; }
.gd-tab-panel--pad { padding: 20px 22px 24px; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; }

/* 软件介绍 左右分栏 */
.gd-intro-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 340px);
  gap: 24px; align-items: start;
}
@media (max-width: 960px) { .gd-intro-split { grid-template-columns: 1fr; } }

.gd-readme-col { min-width: 0; }
.gd-readme-block { margin-bottom: 0; }
.gd-readme-title {
  margin: 0 0 16px; font-size: 18px; font-weight: 700; color: #111827; line-height: 1.35;
}
.gd-readme-badges { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.gd-badge-sm {
  display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 12px;
  color: #374151; background: #f3f4f6; border: 1px solid #e5e7eb;
}
.gd-badge-sm--accent { background: rgba(218,32,62,0.08); border-color: rgba(218,32,62,0.25); color: #da203e; font-weight: 600; }
.gd-badge-sm--ok { background: #dcfce7; color: #16a34a; border: 1px solid #bbf7d0; }
.gd-readme-p { margin: 0 0 12px; font-size: 14px; color: #4b5563; line-height: 1.65; }
.gd-readme-h3 { margin: 20px 0 10px; font-size: 15px; font-weight: 700; color: #111827; }
.gd-readme-h3:first-of-type { margin-top: 8px; }
.gd-readme-pre {
  margin: 0; padding: 14px 16px; background: #fafafa; border: 1px solid #e5e7eb;
  border-radius: 8px; overflow-x: auto; font-size: 12px; line-height: 1.5; color: #374151;
}
.gd-readme-pre code { font-family: ui-monospace, monospace; }
.gd-readme-note { font-size: 13px; color: #9ca3af; margin-top: 8px; }

.gd-install-box {
  display: flex; align-items: stretch; gap: 8px;
  padding: 12px 14px; background: #fafafa; border: 1px solid #e5e7eb;
  border-radius: 8px; margin-bottom: 8px;
}
.gd-install-cmd { flex: 1; font-family: ui-monospace, monospace; font-size: 13px; color: #111827; word-break: break-all; }
.gd-install-copy {
  flex-shrink: 0; padding: 0 12px; border: 1px solid #e5e7eb; border-radius: 6px;
  background: #fff; font-size: 13px; color: #374151; cursor: pointer; font-family: inherit;
}
.gd-install-copy:hover { background: #f9fafb; }

/* 右侧栏 */
.gd-meta-col { min-width: 0; }
.gd-meta-col-flat { display: flex; flex-direction: column; gap: 0; padding: 4px 0 8px; }
.gd-link-stack { display: flex; flex-direction: column; }
.gd-link-entry { padding: 12px 0 14px; }
.gd-link-label {
  font-size: 14px; font-weight: 500; color: #9ca3af; letter-spacing: 0.02em; margin-bottom: 8px;
}
.gd-link-row {
  display: flex; align-items: flex-start; gap: 8px; text-decoration: none;
  color: #111827; font-size: 13px; line-height: 1.45;
}
.gd-link-row:hover .gd-link-url { text-decoration: underline; color: #da203e; }
.gd-link-url { word-break: break-all; min-width: 0; }
.gd-link-divider { border: none; border-top: 1px solid #f3f4f6; margin: 0; }
.gd-meta-sep { border: none; border-top: 1px solid #e5e7eb; margin: 8px 0 4px; }
.gd-meta-section { padding: 12px 0 8px; }
.gd-meta-section-title { margin: 0 0 12px; font-size: 15px; font-weight: 700; color: #111827; }
.gd-meta-dl { margin: 0; }
.gd-meta-row {
  display: grid; grid-template-columns: 88px 1fr; gap: 10px;
  padding: 10px 0; border-bottom: 1px solid #f3f4f6; font-size: 14px;
}
.gd-meta-row:last-child { border-bottom: none; }
.gd-meta-row dt { color: #9ca3af; font-weight: 500; }
.gd-meta-row dd { margin: 0; color: #111827; }
.gd-meta-row-license dd { min-width: 0; }
.gd-meta-dd-license { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; }
.gd-license-pill {
  display: inline-block; padding: 3px 9px; font-size: 13px;
  color: #374151; background: #f9fafb; border: 1px solid #e8eaed; border-radius: 6px;
}
.gd-meta-row-full { grid-template-columns: 88px 1fr; }
.mono { font-family: ui-monospace, monospace; font-size: 12px; word-break: break-all; }

.gd-block { padding: 20px 0; }
.gd-section-title { margin: 0 0 12px; font-size: 16px; font-weight: 700; color: #111827; }

/* 评估结果 */
.gd-assess-grid {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;
}
@media (max-width: 700px) { .gd-assess-grid { grid-template-columns: repeat(2, 1fr); } }
.gd-assess-card { border: 1px solid #e5e7eb; border-radius: 8px; transition: border-color 0.15s; }
.gd-assess-card:hover { border-color: #da203e; }
.gd-assess-card-hd {
  display: flex; align-items: center; justify-content: space-between; padding: 14px 16px;
}
.gd-assess-card-name { font-size: 13px; font-weight: 600; color: #374151; }
.gd-assess-card-status { font-size: 12px; padding: 2px 10px; border-radius: 10px; font-weight: 500; }
.gd-assess-card-status.is-ok { background: #dcfce7; color: #16a34a; }
.gd-assess-card-status.is-pending { background: #f3f4f6; color: #9ca3af; }

.gd-report-list { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.gd-report-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 10px 14px; border: 1px solid #e5e7eb; border-radius: 6px; font-size: 13px;
}

/* 时间线 */
.gd-timeline { position: relative; padding-left: 20px; }
.gd-timeline::before {
  content: ''; position: absolute; left: 6px; top: 4px; bottom: 4px;
  width: 2px; background: #e5e7eb; border-radius: 1px;
}
.gd-timeline-item { position: relative; padding: 0 0 16px 16px; }
.gd-timeline-item:last-child { padding-bottom: 0; }
.gd-timeline-dot {
  position: absolute; left: -16px; top: 4px;
  width: 12px; height: 12px; border-radius: 50%;
  background: #e5e7eb; border: 2px solid #fff; z-index: 1;
}
.gd-timeline-body { }
.gd-timeline-action { font-size: 13px; font-weight: 500; color: #374151; }
.gd-timeline-time { font-size: 11px; color: #9ca3af; margin-left: 8px; }

/* 日志 */
.gd-log-list { }
.gd-log-row { display: flex; gap: 8px; padding: 6px 0; border-bottom: 1px solid #f9fafb; font-size: 13px; }
.gd-log-time { color: #9ca3af; white-space: nowrap; font-size: 12px; min-width: 100px; }
.gd-log-level { font-size: 11px; font-weight: 600; padding: 1px 6px; border-radius: 3px; min-width: 36px; text-align: center; }
.gd-log-msg { color: #374151; flex: 1; }
.gd-empty { color: #9ca3af; font-size: 13px; text-align: center; padding: 24px; margin: 0; }

/* 占位 */
.gd-placeholder { padding: 48px 24px; text-align: center; background: #fff; border: 1px dashed #e5e7eb; border-radius: 12px; }
.gd-placeholder-text { margin: 0; color: #9ca3af; font-size: 14px; }

/* 侧栏详情 */
.detail-section-title {
  margin: 0 0 10px;
  font-size: 15px;
  font-weight: 700;
  color: #1f2937;
}
.detail-section-title:not(:first-child) { margin-top: 24px; }
.detail-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.detail-table--pairs tr { border-bottom: 1px solid #f3f4f6; }
.detail-table--pairs td { padding: 8px 10px; text-align: left; }
.dt-label { font-weight: 600; color: #374151; width: 120px; white-space: nowrap; vertical-align: top; }
.dt-value { color: #1f2937; word-break: break-all; }
.detail-desc-block {
  margin-top: 10px;
  padding: 12px 14px;
  background: #f9fafb;
  border-radius: 6px;
  font-size: 13px;
  color: #4b5563;
  line-height: 1.6;
}
.gov-drawer-back {
  padding: 6px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #fff;
  font-size: 13px;
  color: #374151;
  cursor: pointer;
  font-family: inherit;
}
.gov-drawer-back:hover { border-color: #da203e; color: #da203e; }

/* ===== 审核弹窗 ===== */
.review-modal {
  margin: auto;
  background: #fff;
  border-radius: 12px;
  width: 460px;
  max-width: 90vw;
  display: flex;
  flex-direction: column;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
  animation: reviewModalIn 0.2s ease;
}
.review-modal-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 24px;
  border-bottom: 1px solid #f3f4f6;
}
.review-modal-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}
.review-modal-close {
  padding: 4px 8px;
  border: none;
  background: none;
  font-size: 18px;
  color: #9ca3af;
  cursor: pointer;
  border-radius: 4px;
  line-height: 1;
}
.review-modal-close:hover { background: #f3f4f6; color: #374151; }
.review-modal-body {
  padding: 20px 24px;
}
.review-modal-ft {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 24px;
  border-top: 1px solid #f3f4f6;
}

.review-software-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
  padding: 10px 14px;
  background: #f9fafb;
  border-radius: 8px;
}
.review-software-name {
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}
.review-software-ver {
  font-size: 13px;
  color: #6b7280;
}
.review-software-lang {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
  background: #e5e7eb;
  color: #4b5563;
}

/* 审核弹窗：国标评分展示 */
.review-score {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  padding: 10px 14px;
  background: #f9fafb;
  border: 1px solid #eceef2;
  border-left: 3px solid #da203e;
  border-radius: 8px;
}
.review-score-label {
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}
.review-score-val {
  font-size: 18px;
  font-weight: 800;
  color: #16a34a;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.review-score-val.is-empty {
  color: #d1d5db;
}
.review-score-hint {
  margin-left: auto;
  font-size: 11px;
  color: #d97706;
}

.review-field {
  margin-bottom: 16px;
}
.review-field:last-child {
  margin-bottom: 0;
}
.review-field-label {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  margin-bottom: 8px;
}

.review-radio-group {
  display: flex;
  gap: 12px;
}
.review-radio {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;
  flex: 1;
  user-select: none;
}
.review-radio input {
  display: none;
}
.review-radio:hover {
  border-color: #d1d5db;
}
.review-radio.is-pass {
  border-color: #16a34a;
  background: #f0fdf4;
}
.review-radio.is-fail {
  border-color: #dc2626;
  background: #fef2f2;
}
.review-radio-dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid #d1d5db;
  flex-shrink: 0;
  position: relative;
  transition: border-color 0.15s;
}
.review-radio.is-pass .review-radio-dot {
  border-color: #16a34a;
}
.review-radio.is-pass .review-radio-dot::after {
  content: '';
  position: absolute;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #16a34a;
}
.review-radio.is-fail .review-radio-dot {
  border-color: #dc2626;
}
.review-radio.is-fail .review-radio-dot::after {
  content: '';
  position: absolute;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #dc2626;
}
.review-radio-text {
  font-size: 14px;
  font-weight: 500;
  color: #374151;
}
.review-radio.is-pass .review-radio-text { color: #16a34a; }
.review-radio.is-fail .review-radio-text { color: #dc2626; }

.review-textarea {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 13px;
  font-family: inherit;
  resize: vertical;
  outline: none;
  box-sizing: border-box;
  color: #374151;
  transition: border-color 0.15s;
}
.review-textarea:focus { border-color: #da203e; }
.review-textarea::placeholder { color: #9ca3af; }

/* 扫描配置下拉框 */
.gov-native-select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #fff;
  font-size: 13px;
  font-family: inherit;
  color: #374151;
  outline: none;
  box-sizing: border-box;
}
.gov-native-select:focus { border-color: #da203e; }

/* 扫描配置：12 个节点单列逐项列出，名称与说明完整展示不截断 */
.scan-cfg-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  max-height: 56vh;
  overflow-y: auto;
  padding-right: 4px;
}
.scan-cfg-cell {
  min-width: 0;
}
.scan-cfg-cell-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.scan-cfg-label {
  flex-shrink: 0;
  font-size: 12.5px;
  font-weight: 500;
  color: #374151;
  white-space: nowrap;
}
.scan-cfg-desc {
  margin: 2px 0 0;
  font-size: 11.5px;
  line-height: 1.45;
  color: #9ca3af;
}
.scan-cfg-select {
  flex: 0 0 200px;
  width: 200px;
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 12px;
}

/* 不通过填充按钮 */
.gov-btn--danger-fill {
  background: #fff;
  color: #dc2626;
  border-color: #fecaca;
}
.gov-btn--danger-fill:hover { background: #fef2f2; border-color: #dc2626; }
.gov-btn--danger-fill:disabled { opacity: 0.4; cursor: not-allowed; }
.gov-btn--danger-fill:disabled:hover { background: #fff; border-color: #fecaca; color: #dc2626; }

@keyframes reviewModalIn {
  from { transform: scale(0.95); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

/* 漏洞数徽标 */
.gov-vuln-badge {
  display: inline-block;
  min-width: 24px;
  padding: 2px 10px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  line-height: 20px;
}
.gov-vuln-badge.vuln--none {
  background: #dcfce7;
  color: #166534;
}
.gov-vuln-badge.vuln--has {
  background: #fee2e2;
  color: #991b1b;
}
/* 国标评分只读展示（入库阶段不允许修改评分） */
.gov-score-readonly {
  font-size: 13px;
  font-weight: 600;
  color: #16a34a;
  font-variant-numeric: tabular-nums;
  cursor: default;
}
.gov-score-readonly.is-empty {
  color: #d1d5db;
  font-weight: 500;
}
/* 国标评分列色调：达标绿 / 不达标红 / 未评分置灰 */
.gov-link.gov-score-ok,
.gov-score-readonly.gov-score-ok {
  color: #16a34a;
}
.gov-link.gov-score-bad,
.gov-score-readonly.gov-score-bad {
  color: #dc2626;
}
.gov-link.gov-score-empty,
.gov-score-readonly.gov-score-empty {
  color: #d1d5db;
  font-weight: 500;
}
/* 基线指标列：状态文字带下划线，点击进入基线核查 */
.gov-baseline-cell {
  display: inline-flex;
  align-items: center;
  padding: 0;
  border: none;
  background: none;
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
}
.gov-baseline-state {
  font-weight: 500;
  text-decoration: underline dotted;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
}
.gov-baseline-cell.gov-score-ok .gov-baseline-state { color: #15803d; }
.gov-baseline-cell.gov-score-bad .gov-baseline-state { color: #b91c1c; }
.gov-baseline-cell.gov-score-empty .gov-baseline-state { color: #b45309; }
.gov-baseline-cell:hover .gov-baseline-state { text-decoration-style: solid; }
/* ===== 软件入库步骤：Tab 与组件入库需求反馈 ===== */
.gov-inbound-tabs {
  display: flex;
  gap: 24px;
  margin-bottom: 14px;
  border-bottom: 1px solid #e5e7eb;
}
.gov-inbound-tab {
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
.gov-inbound-tab:hover { color: #374151; }
.gov-inbound-tab.is-active { color: #da203e; border-bottom-color: #da203e; font-weight: 600; }
.gov-inbound-badge {
  padding: 0 6px;
  border-radius: 8px;
  background: #da203e;
  color: #fff;
  font-size: 11px;
  line-height: 16px;
}

.gov-demand-panel { display: flex; flex-direction: column; gap: 12px; }
.gov-demand-hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.gov-demand-stats { font-size: 13px; color: #6b7280; }
.gov-demand-hd .gov-btn { cursor: pointer; }
.gov-demand-hint { margin: 0; font-size: 12px; line-height: 1.7; color: #9ca3af; }
.gov-demand-purpose { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gov-demand-reason { margin-left: 6px; font-size: 11.5px; color: #dc2626; cursor: help; }
</style>
