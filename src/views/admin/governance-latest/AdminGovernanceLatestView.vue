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
        <span class="gov-kpi-label">待评估</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--purple">
        <span class="gov-kpi-num">{{ kpiPendingReview }}</span>
        <span class="gov-kpi-label">待评审</span>
      </div>
      <div class="gov-kpi-item gov-kpi-item--green">
        <span class="gov-kpi-num">{{ kpiPendingWarehouse }}</span>
        <span class="gov-kpi-label">待审批</span>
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
          <!-- 步骤1：软件获取 -->
          <template v-if="activeStep === 0">
            <label class="gov-upload-wrap">
              <input type="file" accept=".xlsx,.xls,.csv,.zip" hidden @change="handleVersionUpload" />
              <span class="gov-btn">上传版本更新治理</span>
            </label>
            <span v-if="uploadMsg" class="gov-upload-msg">{{ uploadMsg }}</span>
            <button
              v-if="selectedAdvanceableCount > 0"
              type="button"
              class="gov-btn gov-btn--advance"
              @click="advanceToStep(1)"
            >
              引入选型 ({{ selectedAdvanceableCount }})
            </button>
          </template>

          <!-- 步骤2：引入选型 -->
          <template v-if="activeStep === 1">
            <button
              type="button"
              class="gov-btn gov-btn--primary"
              :disabled="stepList.length === 0 || selectedCount === 0"
              @click="startBackup"
            >
              备份软件源码{{ selectedCount > 0 ? ' (' + selectedCount + ')' : '' }}
            </button>
            <button
              v-if="selectedAdvanceableCount > 0"
              type="button"
              class="gov-btn gov-btn--advance"
              @click="advanceToStep(2)"
            >
              进入技术评估 ({{ selectedAdvanceableCount }})
            </button>
          </template>

          <!-- 步骤3：软件技术评估 -->
          <template v-if="activeStep === 2">
            <button
              type="button"
              class="gov-btn gov-btn--primary"
              :disabled="selectedCount === 0 || selectedScanLocked"
              :title="selectedScanLocked ? '选中项存在扫描中的软件，需等待扫描完成后再开始扫描' : ''"
              @click="startScanSelected"
            >
              配置并开始扫描{{ selectedCount > 0 ? ' (' + selectedCount + ')' : '' }}
            </button>
            <button
              v-if="selectedAdvanceableCount > 0"
              type="button"
              class="gov-btn gov-btn--advance"
              @click="advanceToStep(3)"
            >
              进入成果验收 ({{ selectedAdvanceableCount }})
            </button>
          </template>

          <!-- 步骤4：可信开源治理成果验收 -->
          <template v-if="activeStep === 3">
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
              @click="advanceApproved"
            >
              提交入库审核 ({{ selectedApprovedCount }})
            </button>
          </template>

          <!-- 步骤5：软件入库（只读审核状态，审核统一在后台管理「审批入库」；可在行内上传其他工具治理成果） -->
          <template v-if="activeStep === 4">
          </template>
        </div>
      </div>

      <!-- 步骤1筛选栏 -->
      <div v-if="activeStep === 0" class="gov-filter-bar">
        <div class="gov-filter-field">
          <label class="gov-filter-label">软件名称</label>
          <span class="gov-filter-wrap">
            <input v-model="filterName" type="text" class="gov-filter-input" placeholder="输入关键词" />
            <button v-if="filterName" type="button" class="gov-filter-clear" @click="filterName = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">软件版本</label>
          <span class="gov-filter-wrap">
            <input v-model="filterVersion" type="text" class="gov-filter-input" placeholder="输入版本号" />
            <button v-if="filterVersion" type="button" class="gov-filter-clear" @click="filterVersion = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">导入时间</label>
          <span class="gov-filter-wrap">
            <input v-model="filterDate" type="date" class="gov-filter-input" />
            <button v-if="filterDate" type="button" class="gov-filter-clear" @click="filterDate = ''">&times;</button>
          </span>
        </div>
      </div>

      <!-- 步骤2筛选栏：引入选型 -->
      <div v-if="activeStep === 1" class="gov-filter-bar">
        <div class="gov-filter-field">
          <label class="gov-filter-label">软件名称</label>
          <span class="gov-filter-wrap">
            <input v-model="s1Name" type="text" class="gov-filter-input" placeholder="输入关键词" />
            <button v-if="s1Name" type="button" class="gov-filter-clear" @click="s1Name = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">软件版本</label>
          <span class="gov-filter-wrap">
            <input v-model="s1Version" type="text" class="gov-filter-input" placeholder="输入版本号" />
            <button v-if="s1Version" type="button" class="gov-filter-clear" @click="s1Version = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">选型时间</label>
          <span class="gov-filter-wrap">
            <input v-model="s1Date" type="date" class="gov-filter-input" />
            <button v-if="s1Date" type="button" class="gov-filter-clear" @click="s1Date = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">备份状态</label>
          <span class="gov-filter-wrap">
            <select v-model="s1Backup" class="gov-filter-input">
              <option value="">全部</option>
              <option value="待备份">待备份</option>
              <option value="备份中">备份中</option>
              <option value="备份成功">备份成功</option>
              <option value="备份失败">备份失败</option>
            </select>
          </span>
        </div>
      </div>

      <!-- 步骤3筛选栏：软件技术评估 -->
      <div v-if="activeStep === 2" class="gov-filter-bar">
        <div class="gov-filter-field">
          <label class="gov-filter-label">软件名称</label>
          <span class="gov-filter-wrap">
            <input v-model="s2Name" type="text" class="gov-filter-input" placeholder="输入关键词" />
            <button v-if="s2Name" type="button" class="gov-filter-clear" @click="s2Name = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">软件版本</label>
          <span class="gov-filter-wrap">
            <input v-model="s2Version" type="text" class="gov-filter-input" placeholder="输入版本号" />
            <button v-if="s2Version" type="button" class="gov-filter-clear" @click="s2Version = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">SCA检测</label>
          <span class="gov-filter-wrap">
            <select v-model="s2Sca" class="gov-filter-input">
              <option value="">全部</option>
              <option value="待扫描">待扫描</option>
              <option value="扫描中">扫描中</option>
              <option value="成功">成功</option>
            </select>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">版权检测</label>
          <span class="gov-filter-wrap">
            <select v-model="s2Copyright" class="gov-filter-input">
              <option value="">全部</option>
              <option value="待扫描">待扫描</option>
              <option value="扫描中">扫描中</option>
              <option value="成功">成功</option>
            </select>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">恶意代码检测</label>
          <span class="gov-filter-wrap">
            <select v-model="s2Malware" class="gov-filter-input">
              <option value="">全部</option>
              <option value="待扫描">待扫描</option>
              <option value="扫描中">扫描中</option>
              <option value="成功">成功</option>
            </select>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">基线指标</label>
          <span class="gov-filter-wrap">
            <select v-model="s2Baseline" class="gov-filter-input">
              <option value="">全部</option>
              <option value="合格">合格</option>
              <option value="不合格">不合格</option>
              <option value="待核查">待核查</option>
            </select>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">扫描时间</label>
          <span class="gov-filter-wrap">
            <input v-model="s2Date" type="date" class="gov-filter-input" />
            <button v-if="s2Date" type="button" class="gov-filter-clear" @click="s2Date = ''">&times;</button>
          </span>
        </div>
      </div>

      <!-- 步骤4筛选栏：治理成果验收 -->
      <div v-if="activeStep === 3" class="gov-filter-bar">
        <div class="gov-filter-field">
          <label class="gov-filter-label">软件名称</label>
          <span class="gov-filter-wrap">
            <input v-model="s3Name" type="text" class="gov-filter-input" placeholder="输入关键词" />
            <button v-if="s3Name" type="button" class="gov-filter-clear" @click="s3Name = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">软件版本</label>
          <span class="gov-filter-wrap">
            <input v-model="s3Version" type="text" class="gov-filter-input" placeholder="输入版本号" />
            <button v-if="s3Version" type="button" class="gov-filter-clear" @click="s3Version = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">审核状态</label>
          <span class="gov-filter-wrap">
            <select v-model="s3Review" class="gov-filter-input">
              <option value="">全部</option>
              <option value="待评审">待评审</option>
              <option value="评审通过">评审通过</option>
              <option value="评审不通过">评审不通过</option>
            </select>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">验收时间</label>
          <span class="gov-filter-wrap">
            <input v-model="s3Date" type="date" class="gov-filter-input" />
            <button v-if="s3Date" type="button" class="gov-filter-clear" @click="s3Date = ''">&times;</button>
          </span>
        </div>
      </div>

      <!-- 步骤5：Tab 切换（软件入库清单 / 组件入库需求反馈） -->
      <div v-if="activeStep === 4" class="gov-inbound-tabs">
        <button
          type="button"
          class="gov-inbound-tab"
          :class="{ 'is-active': inboundTab === 'software' }"
          @click="inboundTab = 'software'"
        >软件入库清单</button>
        <button
          type="button"
          class="gov-inbound-tab"
          :class="{ 'is-active': inboundTab === 'component' }"
          @click="inboundTab = 'component'"
        >
          组件入库需求反馈
          <span v-if="demandSummary.pending" class="gov-inbound-badge">{{ demandSummary.pending }}</span>
        </button>
      </div>

      <!-- 组件入库需求反馈：Excel 上传 → 核对 → 通过建任务 / 退回 -->
      <section v-if="activeStep === 4 && inboundTab === 'component'" class="gov-demand-panel">
        <div class="gov-demand-hd">
          <span class="gov-demand-stats">
            待核对 {{ demandSummary.pending }} · 已通过 {{ demandSummary.approved }} · 已退回 {{ demandSummary.rejected }}
          </span>
          <label class="gov-btn gov-btn--primary">
            上传需求 Excel
            <input type="file" accept=".xlsx,.xls,.csv" hidden @change="handleDemandUpload" />
          </label>
        </div>
        <p class="gov-demand-hint">
          模板字段：组件名称、组件版本、PURL、来源软件、用途说明。上传后进入需求清单，核对通过将批量创建组件入库任务（备份并生成下载地址），不通过则退回并说明原因。
        </p>
        <div class="gov-table-wrap">
          <table class="gov-table">
            <thead>
              <tr>
                <th>组件名称</th>
                <th>版本</th>
                <th>PURL</th>
                <th>来源软件</th>
                <th>用途说明</th>
                <th>提交人</th>
                <th>提交时间</th>
                <th>状态</th>
                <th class="col-op">操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in componentDemands" :key="d.id">
                <td>{{ d.name }}</td>
                <td>{{ d.version }}</td>
                <td class="gov-code">{{ d.purl || '—' }}</td>
                <td>{{ d.softwareName }} {{ d.softwareVersion }}</td>
                <td class="gov-demand-purpose" :title="d.purpose">{{ d.purpose || '—' }}</td>
                <td>{{ d.submitter }}</td>
                <td class="gov-muted">{{ d.submittedAt }}</td>
                <td>
                  <span class="gov-badge" :class="demandBadge(d.status)">{{ DEMAND_STATUS_LABEL[d.status] }}</span>
                  <span v-if="d.rejectReason" class="gov-demand-reason" :title="d.rejectReason">退回原因</span>
                </td>
                <td class="col-op">
                  <template v-if="d.status === 'pending'">
                    <button type="button" class="gov-link-sub" @click="approveDemandRow(d.id)">核对通过</button>
                    <button type="button" class="gov-link-sub" @click="rejectDemandRow(d.id)">退回</button>
                  </template>
                  <span v-else class="gov-muted">—</span>
                </td>
              </tr>
              <tr v-if="!componentDemands.length">
                <td colspan="9" class="gov-empty">暂无组件入库需求</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 步骤5筛选栏：软件入库 -->
      <div v-if="activeStep === 4 && inboundTab === 'software'" class="gov-filter-bar">
        <div class="gov-filter-field">
          <label class="gov-filter-label">软件名称</label>
          <span class="gov-filter-wrap">
            <input v-model="s4Name" type="text" class="gov-filter-input" placeholder="输入关键词" />
            <button v-if="s4Name" type="button" class="gov-filter-clear" @click="s4Name = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">软件版本</label>
          <span class="gov-filter-wrap">
            <input v-model="s4Version" type="text" class="gov-filter-input" placeholder="输入版本号" />
            <button v-if="s4Version" type="button" class="gov-filter-clear" @click="s4Version = ''">&times;</button>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">审核状态</label>
          <span class="gov-filter-wrap">
            <select v-model="s4Warehouse" class="gov-filter-input">
              <option value="">全部</option>
              <option value="待审批">待审批</option>
              <option value="已入库">已入库</option>
            </select>
          </span>
        </div>
        <div class="gov-filter-field">
          <label class="gov-filter-label">审核时间</label>
          <span class="gov-filter-wrap">
            <input v-model="s4Date" type="date" class="gov-filter-input" />
            <button v-if="s4Date" type="button" class="gov-filter-clear" @click="s4Date = ''">&times;</button>
          </span>
        </div>
      </div>

      <!-- 上传治理成果提示 -->
      <div v-if="reportUploadMsg" class="gov-upload-msg gov-upload-msg--bar">{{ reportUploadMsg }}</div>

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
              <th v-if="activeStep === 0">名称 *</th>
              <th v-if="activeStep === 0">版本 *</th>
              <th v-if="activeStep === 0">主语言 *</th>
              <th v-if="activeStep === 0">开源许可证 *</th>
              <th v-if="activeStep === 0">源码托管地址 *</th>
              <th v-if="activeStep === 0">提交人</th>
              <th v-if="activeStep === 0">提交组织</th>
              <th v-if="activeStep === 0">导入时间</th>
              <th v-if="activeStep !== 0">名称</th>
              <th v-if="activeStep !== 0">版本</th>
              <th v-if="activeStep !== 0">主语言</th>
              <th v-if="activeStep !== 0">开源许可证</th>
              <th v-if="activeStep === 4">漏洞数</th>
              <th v-if="activeStep === 4">基线指标</th>
              <th v-if="activeStep === 2">基线指标</th>
              <th v-if="activeStep === 3">基线指标</th>
              <th v-if="activeStep !== 0 && activeStep !== 2 && activeStep !== 3" class="col-repo">仓库地址</th>
              <th v-if="activeStep !== 0 && activeStep !== 2 && activeStep !== 3 && activeStep !== 4" class="col-repo">备份仓库地址</th>
              <th v-if="activeStep === 1">选型时间</th>
              <th v-if="activeStep === 2">扫描时间</th>
              <th v-if="activeStep === 3">验收时间</th>
              <th v-if="activeStep === 4">审核时间</th>
              <th v-if="activeStep === 1">备份状态</th>
              <th v-if="activeStep === 2">基础画像</th>
              <th v-if="activeStep === 2">软件成分分析</th>
              <th v-if="activeStep === 2">代码技术安全</th>
              <th v-if="activeStep === 2">合法合规</th>
              <th v-if="activeStep === 2">供应链韧性</th>
              <th v-if="activeStep === 3">审核状态</th>
              <th v-if="activeStep === 3">审核意见</th>
              <th v-if="activeStep === 4">审核状态</th>
              <th class="col-op">操作</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="item in paginatedList" :key="item.id">
              <tr>
                <td class="col-chk">
                  <input type="checkbox" v-model="item.selected" />
                </td>
                <td v-if="activeStep === 0">{{ item.name }}</td>
                <td v-if="activeStep === 0">
                  <button type="button" class="gov-link" @click="goDetail(item)">{{ item.version }}</button>
                </td>
                <td v-if="activeStep === 0">{{ item.lang || '—' }}</td>
                <td v-if="activeStep === 0">{{ item.license || '—' }}</td>
                <td v-if="activeStep === 0" class="col-repo">
                  <code class="gov-code">{{ item.repoUrl }}</code>
                </td>
                <td v-if="activeStep === 0">{{ item.submitter || '—' }}</td>
                <td v-if="activeStep === 0">{{ item.submitOrg || '—' }}</td>
                <td v-if="activeStep === 0" class="gov-muted">{{ item.createdAt }}</td>
                <td v-if="activeStep !== 0 && activeStep !== 3 && activeStep !== 4 && activeStep !== 2">{{ item.name }}</td>
                <td v-if="activeStep !== 0 && activeStep !== 3 && activeStep !== 4 && activeStep !== 2">
                  <button type="button" class="gov-link" @click="goDetail(item)">{{ item.version }}</button>
                </td>
                <td v-if="activeStep === 2">{{ item.name }}</td>
                <td v-if="activeStep === 2">
                  <button type="button" class="gov-link" @click="goDetail(item)">{{ item.version }}</button>
                </td>
                <td v-if="activeStep === 3 || activeStep === 4">{{ item.name }}</td>
                <td v-if="activeStep === 3 || activeStep === 4">
                  <button type="button" class="gov-link" @click="goDetail(item)">{{ item.version }}</button>
                </td>
                <td v-if="activeStep !== 0">{{ item.lang || '—' }}</td>
                <td v-if="activeStep !== 0">{{ item.license || '—' }}</td>
                <td v-if="activeStep === 2">
                  <button
                    type="button"
                    class="gov-baseline-cell"
                    :class="scoreToneClass(item)"
                    :title="baselineBlockReason(item) || '基线指标全部合格'"
                    @click="openScoreDialog(item)"
                  >
                    <span class="gov-baseline-state">{{ baselineStatusText(item) }}</span>
                  </button>
                </td>
                <td v-if="activeStep === 4">
                  <span class="gov-vuln-badge" :class="(item.vulnCount || 0) > 0 ? 'vuln--has' : 'vuln--none'">{{ item.vulnCount ?? 0 }}</span>
                </td>
                <td v-if="activeStep === 4">
                  <button
                    type="button"
                    class="gov-baseline-cell"
                    :class="scoreToneClass(item)"
                    :title="baselineBlockReason(item) || '基线指标全部合格'"
                    @click="openScoreDialog(item, true)"
                  >
                    <span class="gov-baseline-state">{{ baselineStatusText(item) }}</span>
                  </button>
                </td>
                <td v-if="activeStep === 3">
                  <button
                    type="button"
                    class="gov-baseline-cell"
                    :class="scoreToneClass(item)"
                    :title="baselineBlockReason(item) || '基线指标全部合格'"
                    @click="openScoreDialog(item, true)"
                  >
                    <span class="gov-baseline-state">{{ baselineStatusText(item) }}</span>
                  </button>
                </td>
                <td v-if="activeStep !== 0 && activeStep !== 2 && activeStep !== 3" class="col-repo">
                  <code class="gov-code">{{ item.repoUrl }}</code>
                </td>
                <td v-if="activeStep !== 0 && activeStep !== 2 && activeStep !== 3 && activeStep !== 4" class="col-repo">
                  <code class="gov-code">{{ item.backupStatus === '待备份' ? '--' : (item.mirrorUrl || '--') }}</code>
                </td>
                <td v-if="activeStep !== 0" class="gov-muted">{{ item.createdAt }}</td>
                <td v-if="activeStep === 1">
                  <span class="gov-badge" :class="badgeClass(item.backupStatus)">{{ item.backupStatus }}</span>
                </td>
                <template v-if="activeStep === 2">
                  <td v-for="c in scanCategoryColsOf(item)" :key="'st-' + c.key">
                    <span class="gov-scan-sub" :class="scanBadgeByState(c.status)">{{ statusTextOfState(c.status) }}</span>
                  </td>
                </template>
              <td v-if="activeStep === 3">
                <span class="gov-badge" :class="badgeClass(item.reviewStatus)">{{ item.reviewStatus }}</span>
              </td>
              <td v-if="activeStep === 3" class="gov-review-opinion">
                <span v-if="item.reviewComment" class="gov-opinion-link" @click="openOpinionHistory(item)">{{ item.reviewComment }}</span>
                <span v-else class="gov-opinion-empty" @click="openOpinionHistory(item)">--</span>
              </td>
              <td v-if="activeStep === 4">
                <span class="gov-badge" :class="badgeClass(item.warehouseStatus)">{{ item.warehouseStatus }}</span>
              </td>
              <td class="col-op">
                <!-- 第三步（软件技术评估）：扫描 / 详情 / 日志 / 作废 -->
                <template v-if="activeStep === 2">
                  <button
                    type="button"
                    class="gov-link-sub"
                    :disabled="isScanConfigLocked(item)"
                    :title="isScanConfigLocked(item) ? '扫描中不可修改扫描设置，请等待扫描完成' : ''"
                    @click="openScanConfig(item)"
                  >扫描</button>
                  <span class="gov-sep">|</span>
                  <button type="button" class="gov-link-sub" @click="openDetailDrawer(item)">详情</button>
                  <span class="gov-sep">|</span>
                  <button type="button" class="gov-link-sub" @click="viewLog(item)">日志</button>
                  <span class="gov-sep">|</span>
                  <button type="button" class="gov-link-sub gov-link-sub--danger" @click="openRemoveConfirm(item)">作废</button>
                  <span class="gov-sep">|</span>
                  <button type="button" class="gov-link-sub" @click="toggleScan(item)">{{ item._scanOpen ? '▾' : '▸' }}</button>
                </template>
                <template v-else>
                  <button type="button" class="gov-link-sub" @click="viewLog(item)">日志</button>
                  <template v-if="activeStep === 0 || activeStep === 1">
                    <span class="gov-sep">|</span>
                    <button type="button" class="gov-link-sub" @click="goDetail(item)">详情</button>
                  </template>
                  <template v-if="!(activeStep === 4 && item.warehouseStatus === '已入库')">
                    <span class="gov-sep">|</span>
                    <button type="button" class="gov-link-sub gov-link-sub--danger" @click="openRemoveConfirm(item)">作废</button>
                  </template>
                  <template v-if="activeStep === 3">
                    <span class="gov-sep">|</span>
                    <button type="button" class="gov-link-sub" @click="openReviewModal(item)">审核</button>
                  </template>
                </template>
              </td>
            </tr>
            <!-- 扫描进度展开行 -->
            <tr v-if="item._scanOpen && activeStep === 2" class="gov-scan-detail-row">
              <td :colspan="colSpan" style="padding: 12px 40px;">
                <!-- 扫描节点：整行进度条 + 五个环节 -->
                <div class="gov-scan-flow">
                  <div class="gov-flow-inner">
                  <div class="gov-flow-bar">
                    <div
                      class="gov-flow-fill"
                      :class="'is-' + flowStateOf(item)"
                      :style="{ width: flowPercentOf(item) + '%' }"
                    />
                  </div>
                  <div class="gov-flow-nodes">
                    <div
                      v-for="n in flowStepsOf(item)"
                      :key="n.key"
                      class="gov-flow-item"
                      :class="'is-' + n.status"
                      :title="n.label + '：' + n.data"
                    >
                      <span class="gov-flow-name" :title="n.label">{{ n.label }}</span>
                      <span class="gov-flow-icon">
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                          <template v-if="n.icon === 'doc'">
                            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                            <path d="M14 3v5h5M9 13h6M9 17h4" />
                          </template>
                          <template v-else-if="n.icon === 'code'">
                            <path d="M9 8l-4 4 4 4M15 8l4 4-4 4" />
                          </template>
                          <template v-else-if="n.icon === 'clock'">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                          </template>
                          <template v-else-if="n.icon === 'rule'">
                            <path d="M12 4v16M6 8h12" />
                            <path d="M6 8l-3 6h6zM18 8l-3 6h6z" />
                          </template>
                          <template v-else-if="n.icon === 'shield'">
                            <path d="M12 3l7 4v5c0 4-3 6.5-7 9-4-2.5-7-5-7-9V7z" />
                            <path d="M12 9v4M12 16h.01" />
                          </template>
                          <template v-else-if="n.icon === 'deps'">
                            <rect x="3" y="4" width="7" height="6" rx="1.5" />
                            <rect x="14" y="14" width="7" height="6" rx="1.5" />
                            <path d="M6.5 10v4a2 2 0 0 0 2 2H14" />
                          </template>
                          <template v-else>
                            <circle cx="9" cy="9" r="3" />
                            <path d="M3 20a6 6 0 0 1 12 0M16 6a3 3 0 0 1 0 6M18 20a6 6 0 0 0-3-5.2" />
                          </template>
                        </svg>
                      </span>
                      <span class="gov-flow-desc" :title="n.data">{{ n.data }}</span>
                    </div>
                  </div>
                  </div>
                </div>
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
              <span class="gov-log-time">{{ log.time }}</span>
              <span class="gov-log-msg">{{ log.msg }}</span>
            </div>
            <p v-if="logItem.logs.length === 0" class="gov-empty-sm">暂无日志</p>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ===== 详情侧栏（未扫描完成） ===== -->
    <Teleport to="body">
      <div v-if="drawerItem" class="gov-overlay" @click.self="drawerItem = null">
        <div class="gov-drawer">
          <div class="gov-drawer-hd">
            <button type="button" class="gov-drawer-back" @click="drawerItem = null">&larr; 返回</button>
            <h3 class="gov-drawer-title">{{ drawerItem.name }} v{{ drawerItem.version }}</h3>
            <button type="button" class="gov-drawer-close" @click="drawerItem = null">&times;</button>
          </div>
          <div class="gov-drawer-body">
            <h4 class="detail-section-title">版本信息</h4>
            <table class="detail-table detail-table--pairs">
              <tbody>
              <tr><td class="dt-label">软件名称</td><td class="dt-value">{{ drawerItem.name }}</td></tr>
              <tr><td class="dt-label">版本号</td><td class="dt-value">{{ drawerItem.version }}</td></tr>
              <tr><td class="dt-label">主语言</td><td class="dt-value">{{ drawerItem.lang || '--' }}</td></tr>
              <tr><td class="dt-label">开源许可证</td><td class="dt-value">{{ drawerItem.license || '--' }}</td></tr>
              <tr><td class="dt-label">发布日期</td><td class="dt-value">{{ drawerItem.createdAt ? drawerItem.createdAt.slice(0, 10) : '--' }}</td></tr>
              <tr><td class="dt-label">开发商</td><td class="dt-value">{{ drawerItem.developer || '--' }}</td></tr>
              <tr><td class="dt-label">许可证ID</td><td class="dt-value">{{ drawerItem.licenseId || '--' }}</td></tr>
              </tbody>
            </table>
            <div class="detail-desc-block">
              {{ drawerItem.desc || '暂无描述信息' }}
            </div>
            <h4 class="detail-section-title">参考信息</h4>
            <table class="detail-table detail-table--pairs">
              <tbody>
              <tr><td class="dt-label">官网地址</td><td class="dt-value">{{ drawerItem.repoUrl || '--' }}</td></tr>
              <tr><td class="dt-label">分支</td><td class="dt-value">{{ drawerItem.branch || '--' }}</td></tr>
              <tr><td class="dt-label">社区标签 (Tag)</td><td class="dt-value">{{ drawerItem.tag || '--' }}</td></tr>
              <tr><td class="dt-label">Commit ID</td><td class="dt-value"><code class="gov-code">{{ drawerItem.commitId || '--' }}</code></td></tr>
              <tr><td class="dt-label">软件文件</td><td class="dt-value">{{ drawerItem.file || '--' }}</td></tr>
              <tr><td class="dt-label">代码量 (KL)</td><td class="dt-value">{{ drawerItem.codeSize || '--' }}</td></tr>
              <tr><td class="dt-label">源码托管地址</td><td class="dt-value">{{ drawerItem.repoUrl || '--' }}</td></tr>
              <tr><td class="dt-label">备份仓库地址</td><td class="dt-value">{{ drawerItem.mirrorUrl || '--' }}</td></tr>
              <tr><td class="dt-label">漏洞披露地址</td><td class="dt-value">{{ drawerItem.vulnUrl || '--' }}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ===== 软件详情页（扫描完成） ===== -->
    <div v-if="detailItem" class="gov-detail-page">
      <div class="gd-topbar">
        <button type="button" class="gd-back" @click="detailItem = null">&larr; 返回工作台</button>
      </div>

      <section class="gd-hero">
        <div class="gd-hero-lead">
          <h1 class="gd-hero-title">{{ detailItem.name }}</h1>
          <div class="gd-hero-meta-strip">
            <div class="gd-hero-meta-cell">
              <span class="gd-hero-meta-k">版本</span>
              <span class="gd-hero-meta-v gd-hero-meta-v--ver">v{{ detailItem.version }}</span>
            </div>
            <span class="gd-hero-meta-divider" />
            <div class="gd-hero-meta-cell">
              <span class="gd-hero-meta-k">语言</span>
              <span class="gd-hero-meta-v">{{ detailItem.lang || '--' }}</span>
            </div>
            <span class="gd-hero-meta-divider" />
            <div class="gd-hero-meta-cell gd-hero-meta-cell--grow">
              <span class="gd-hero-meta-k">许可证</span>
              <span class="gd-hero-meta-v">{{ detailItem.license || '--' }}</span>
            </div>
          </div>
        </div>
        <div class="gd-hero-actions">
          <span class="gd-hero-time">导入时间：{{ detailItem.createdAt || '--' }}</span>
        </div>
      </section>

      <div class="gd-tabs">
        <button
          v-for="t in detailTabs"
          :key="t.key"
          type="button"
          class="gd-tab"
          :class="{ 'is-active': detailTab === t.key }"
          @click="detailTab = t.key"
        >{{ t.label }}</button>
      </div>

      <!-- Tab: 软件介绍 -->
      <div v-show="detailTab === 'intro'" class="gd-intro-split">
        <div class="gd-readme-col">
          <section class="gd-block gd-readme-block">
            <h2 class="gd-readme-title">{{ detailItem.name }} — {{ detailItem.lang || '未知' }} 开源项目</h2>
            <div class="gd-readme-badges">
              <span class="gd-badge-sm">v{{ detailItem.version }}</span>
              <span class="gd-badge-sm gd-badge-sm--accent">{{ detailItem.license || '--' }}</span>
              <span class="gd-badge-sm">{{ detailItem.lang || '--' }}</span>
            </div>
            <p class="gd-readme-p">{{ detailItem.desc || (detailItem.name + ' 是一个开源软件项目，采用 ' + (detailItem.license || '--') + ' 许可证，由 ' + (detailItem.developer || '未知开发者') + ' 维护。') }}</p>
            <p class="gd-readme-p">本项目已在可信开源代码库中标记治理，代码量约 {{ detailItem.codeSize || '--' }} KL。</p>
            <h3 class="gd-readme-h3">仓库地址</h3>
            <div class="gd-install-box">
              <code class="gd-install-cmd">{{ detailItem.repoUrl }}</code>
              <button type="button" class="gd-install-copy" @click="copyRepo(detailItem.repoUrl)">复制</button>
            </div>
            <h3 class="gd-readme-h3">基本信息</h3>
            <pre class="gd-readme-pre"><code>名称：{{ detailItem.name }}
版本：{{ detailItem.version }}
分支：{{ detailItem.branch || '--' }}
Tag：{{ detailItem.tag || '--' }}
Commit：{{ detailItem.commitId || '--' }}
文件：{{ detailItem.file || '--' }}</code></pre>
            <p class="gd-readme-note">以上为治理流程中获取的软件信息。</p>
          </section>
        </div>

        <aside class="gd-meta-col gd-meta-col-flat">
          <div class="gd-link-stack">
            <div class="gd-link-entry">
              <div class="gd-link-label">源码地址</div>
              <a class="gd-link-row" :href="detailItem.repoUrl" target="_blank" rel="noopener noreferrer">
                <span class="gd-link-url">{{ detailItem.repoUrl || '--' }}</span>
              </a>
            </div>
            <hr class="gd-link-divider" />
            <div class="gd-link-entry">
              <div class="gd-link-label">镜像仓库</div>
              <div class="gd-link-row">
                <span class="gd-link-url">{{ detailItem.mirrorUrl || '--' }}</span>
              </div>
            </div>
            <hr class="gd-link-divider" />
            <div class="gd-link-entry">
              <div class="gd-link-label">官网地址</div>
              <a class="gd-link-row" :href="detailItem.repoUrl" target="_blank" rel="noopener noreferrer">
                <span class="gd-link-url">{{ detailItem.repoUrl || '--' }}</span>
              </a>
            </div>
          </div>

          <hr class="gd-meta-sep" />

          <section class="gd-meta-section">
            <h2 class="gd-meta-section-title">基本信息</h2>
            <dl class="gd-meta-dl">
              <div class="gd-meta-row"><dt>主语言类型</dt><dd>{{ detailItem.lang || '--' }}</dd></div>
              <div class="gd-meta-row"><dt>开发商</dt><dd>{{ detailItem.developer || '--' }}</dd></div>
              <div class="gd-meta-row"><dt>发布日期</dt><dd>{{ detailItem.createdAt ? detailItem.createdAt.slice(0, 10) : '--' }}</dd></div>
              <div class="gd-meta-row gd-meta-row-license">
                <dt>开源许可证</dt>
                <dd class="gd-meta-dd-license">
                  <span class="gd-license-pill">{{ detailItem.license || '--' }}</span>
                </dd>
              </div>
            </dl>
          </section>

          <hr class="gd-meta-sep" />

          <section class="gd-meta-section">
            <h2 class="gd-meta-section-title">参考信息</h2>
            <dl class="gd-meta-dl">
              <div class="gd-meta-row"><dt>代码量</dt><dd>{{ detailItem.codeSize || '--' }} KL</dd></div>
              <div class="gd-meta-row"><dt>许可证ID</dt><dd>{{ detailItem.licenseId || '--' }}</dd></div>
              <div class="gd-meta-row gd-meta-row-full"><dt>版本描述</dt><dd class="mono">{{ detailItem.desc || '暂无描述' }}</dd></div>
            </dl>
          </section>
        </aside>
      </div>

      <!-- Tab: 评估结果 -->
      <div v-show="detailTab === 'assess'" class="gd-tab-panel">
        <div class="gd-assess-grid">
          <div class="gd-assess-card" v-for="ac in assessCards" :key="ac.key">
            <div class="gd-assess-card-hd">
              <span class="gd-assess-card-name">{{ ac.name }}</span>
              <span class="gd-assess-card-status" :class="ac.ok ? 'is-ok' : 'is-pending'">{{ ac.ok ? '已完成' : '--' }}</span>
            </div>
          </div>
        </div>
        <section class="gd-block" style="margin-top:20px">
          <h2 class="gd-section-title">治理报告</h2>
          <div class="gd-report-list">
            <div class="gd-report-item"><span>软件物料清单报告</span><span class="gd-badge-sm gd-badge-sm--ok">已生成</span></div>
            <div class="gd-report-item"><span>漏洞扫描报告</span><span class="gd-badge-sm gd-badge-sm--ok">已生成</span></div>
            <div class="gd-report-item"><span>许可证分析报告</span><span class="gd-badge-sm gd-badge-sm--ok">已生成</span></div>
          </div>
        </section>
      </div>

      <!-- Tab: 治理信息 -->
      <div v-show="detailTab === 'log'" class="gd-tab-panel gd-tab-panel--pad">
        <div class="gd-timeline">
          <div v-for="(t, i) in detailTimeline(detailItem)" :key="i" class="gd-timeline-item">
            <div class="gd-timeline-dot" :class="'dot--' + t.level" />
            <div class="gd-timeline-body">
              <span class="gd-timeline-action">{{ t.action }}</span>
              <span class="gd-timeline-time">{{ t.time }}</span>
            </div>
          </div>
        </div>
        <section class="gd-block" style="margin-top:24px">
          <h2 class="gd-section-title">执行日志</h2>
          <div class="gd-log-list">
            <div v-for="(l, i) in (detailItem.logs || [])" :key="i" class="gd-log-row">
              <span class="gd-log-time">{{ l.time }}</span>
              <span class="gd-log-level" :class="'level--' + l.level">{{ l.level }}</span>
              <span class="gd-log-msg">{{ l.msg }}</span>
            </div>
            <p v-if="!(detailItem.logs || []).length" class="gd-empty">暂无日志</p>
          </div>
        </section>
      </div>

      <!-- 占位 tabs -->
      <div v-show="!['intro','assess','log'].includes(detailTab)" class="gd-tab-panel gd-placeholder">
        <p class="gd-placeholder-text">「{{ detailTabs.find(t => t.key === detailTab)?.label }}」内容占位，可后续接入。</p>
      </div>
    </div>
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
            <div class="review-score">
              <span class="review-score-label">基线指标</span>
              <span class="review-score-val" :class="scoreToneClass(reviewItem)">
                {{ baselineStatusText(reviewItem) }}
              </span>
              <span class="review-score-hint" v-if="!isBaselinePassed(reviewItem)">{{ baselineBlockReason(reviewItem) }}</span>
            </div>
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
              <label class="review-field-label">作废原因 <span style="color:#075bd8;">*</span></label>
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

    <!-- ===== 扫描引擎选择弹窗（三类扫描各自选择引擎） ===== -->
    <Teleport to="body">
      <div v-if="scanConfigDialog" class="gov-overlay" @click.self="scanConfigDialog = null">
        <div class="review-modal" style="width:640px;">
          <div class="review-modal-hd">
            <h3 class="review-modal-title">扫描配置</h3>
            <button type="button" class="review-modal-close" @click="scanConfigDialog = null">&times;</button>
          </div>
          <div class="review-modal-body">
            <p class="scan-cfg-intro">按扫描流程节点选择本次范围并配置对应工具。未勾选节点不会重新扫描，已有结果保持不变。</p>
            <div class="scan-cfg-run-head">
              <strong>本次扫描范围</strong>
              <div>
                <button type="button" class="scan-cfg-text-btn" @click="cfgSelectedNodes = scanCfgNodeList.map(node => node.key)">全选节点</button>
                <button type="button" class="scan-cfg-text-btn" @click="cfgSelectedNodes = []">清空选择</button>
              </div>
            </div>
            <div class="scan-cfg-selection-count">已选择 {{ cfgSelectedNodes.length }} 个扫描节点</div>
            <div class="scan-cfg-sections">
              <section v-for="section in scanCfgSections" :key="section.key" class="scan-cfg-section">
                <button type="button" class="scan-cfg-section-hd" :class="{ 'is-selected': isCfgSectionSelected(section), 'is-partial': selectedNodeCount(section) > 0 && !isCfgSectionSelected(section) }" :aria-pressed="isCfgSectionSelected(section)" @click="toggleCfgSection(section, !isCfgSectionSelected(section))">
                  <span class="scan-cfg-selection-mark" aria-hidden="true"></span>
                  <span class="scan-cfg-section-title">{{ section.label }}</span>
                  <span class="scan-cfg-section-data">{{ section.data }}</span>
                  <span class="scan-cfg-section-count">{{ selectedNodeCount(section) }}/{{ section.nodes.length }}</span>
                </button>
                <div class="scan-cfg-section-nodes">
                  <div v-for="node in section.nodes" :key="node.key" class="scan-cfg-node" :class="{ 'is-selected': cfgSelectedNodes.includes(node.key) }">
                    <button type="button" class="scan-cfg-node-main" :aria-pressed="cfgSelectedNodes.includes(node.key)" @click="toggleCfgNode(node.key)">
                      <span class="scan-cfg-selection-mark" aria-hidden="true"></span>
                      <span><strong>{{ node.label }}</strong><small>{{ node.desc }}</small></span>
                    </button>
                    <select v-model="cfgDraft[node.key]" class="gov-native-select scan-cfg-select" :aria-label="`${node.label}扫描引擎`" @change="syncCfgGroup(node.key)">
                      <option v-for="opt in node.options" :key="opt.id" :value="opt.id">{{ opt.label }}</option>
                    </select>
                  </div>
                </div>
              </section>
            </div>
          </div>
          <div class="review-modal-ft">
            <button type="button" class="gov-btn" @click="scanConfigDialog = null">取消</button>
            <button type="button" class="gov-btn" @click="confirmScanConfig(false)">仅保存配置</button>
            <button type="button" class="gov-btn gov-btn--danger-fill" :disabled="cfgSelectedNodes.length === 0" @click="confirmScanConfig(true)">保存并扫描选中节点<span v-if="cfgSelectedNodes.length">（{{ cfgSelectedNodes.length }}）</span></button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- ===== 基线指标核查弹窗（替代原国标评分） ===== -->
    <BaselineCheckDialog
      :visible="!!scoreItem"
      :item="scoreItem"
      :readonly="scoreReadonly"
      @update:visible="(v) => { if (!v) { scoreItem = null; scoreReadonly = false } }"
      @save="saveBaseline"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as XLSX from 'xlsx'
import BaselineCheckDialog from './components/BaselineCheckDialog.vue'
import { INDICATORS, calcNationalScore, autoScoreRecord } from './data/govIndicators.js'
import { getInboundRequests, updateInboundStatus } from './data/inboundRequests.js'
import { SCAN_NODES, groupOfNode, enginesOf, engineDisplayName, normalizeScanConfig } from './data/scanEngines.js'
import {
  componentDemands,
  DEMAND_STATUS,
  DEMAND_STATUS_LABEL,
  addDemands,
  approveDemand,
  rejectDemand,
  demandStats,
} from '../governance-components/data/componentDemands.js'
import {
  baselineStats,
  baselineBlockReason,
  baselineChecksOf,
  isBaselinePassed,
  defaultScanConfig,
  setBaselineResult,
  pushBaselineLog,
  applyScanAutoResults,
  recordScan,
  logBaselineSubmit,
  fmtNow,
} from './data/governanceStore.js'
import { BASELINE_SPEC } from './data/baselineSpec.js'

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
/** 弹窗只读：进入成果验收、软件入库后只允许查看 */
const scoreReadonly = ref(false)
const uploadMsg = ref('')
const reportUploadMsg = ref('')

// 步骤1筛选
const filterName = ref('')
const filterVersion = ref('')
const filterDate = ref('')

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
  { key: 'acquire', label: '软件获取'},
  { key: 'select', label: '引入选型'},
  { key: 'assess', label: '软件技术评估'},
  { key: 'review', label: '治理成果验收'},
  { key: 'warehouse', label: '软件入库'},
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

// ===== 数据模型：使用共享 store（审批入库页复用同一份软件列表） =====
import { softwareList, genId, voidSoftware } from './data/governanceStore.js'

// 当前步骤的列表
function scanStage(progress, threshold) {
  if (progress === undefined || progress === null) return '待扫描'
  if (progress < threshold) return '扫描中'
  return '成功'
}

/**
 * 五步模型下的步骤号（仅用于本页展示，不改动共享 store 数据）。
 * 当前 store 为四步模型（currentStep 1..4），这里把「已入库」归到第 5 步「软件入库」，
 * 使历史五步视图的每一步都有对应数据。
 */
function displayStep(item) {
  if (item.warehouseStatus === '已入库') return 5
  return Math.min(item.currentStep || 1, 4)
}

const stepList = computed(() => {
  let list = softwareList.value.filter(item => displayStep(item) === activeStep.value + 1)

  // 步骤4：治理成果验收——基线未全部合格的软件不能进入，必须先回技术评估整改
  if (activeStep.value === 3) {
    list = list.filter(i => isBaselinePassed(i))
  }

  // 步骤1：软件获取
  if (activeStep.value === 0) {
    const name = filterName.value.trim().toLowerCase()
    const version = filterVersion.value.trim().toLowerCase()
    const date = filterDate.value
    if (name) list = list.filter(i => i.name.toLowerCase().includes(name))
    if (version) list = list.filter(i => i.version.toLowerCase().includes(version))
    if (date) list = list.filter(i => i.createdAt && i.createdAt.startsWith(date))
  }

  // 步骤2：引入选型
  if (activeStep.value === 1) {
    const name = s1Name.value.trim().toLowerCase()
    const version = s1Version.value.trim().toLowerCase()
    const date = s1Date.value
    const backup = s1Backup.value
    if (name) list = list.filter(i => i.name.toLowerCase().includes(name))
    if (version) list = list.filter(i => i.version.toLowerCase().includes(version))
    if (date) list = list.filter(i => i.createdAt && i.createdAt.startsWith(date))
    if (backup) list = list.filter(i => i.backupStatus === backup)
  }

  // 步骤3：软件技术评估
  if (activeStep.value === 2) {
    const name = s2Name.value.trim().toLowerCase()
    const version = s2Version.value.trim().toLowerCase()
    const date = s2Date.value
    const sca = s2Sca.value
    const copyright = s2Copyright.value
    const malware = s2Malware.value
    const baseline = s2Baseline.value
    if (name) list = list.filter(i => i.name.toLowerCase().includes(name))
    if (version) list = list.filter(i => i.version.toLowerCase().includes(version))
    if (date) list = list.filter(i => i.createdAt && i.createdAt.startsWith(date))
    if (sca) list = list.filter(i => scanStage(i.scanProgress, 33) === sca)
    if (copyright) list = list.filter(i => scanStage(i.scanProgress, 66) === copyright)
    if (malware) list = list.filter(i => scanStage(i.scanProgress, 100) === malware)
    if (baseline) list = list.filter(i => baselineStatusText(i) === baseline)
  }

  // 步骤4：治理成果验收
  if (activeStep.value === 3) {
    const name = s3Name.value.trim().toLowerCase()
    const version = s3Version.value.trim().toLowerCase()
    const date = s3Date.value
    const review = s3Review.value
    if (name) list = list.filter(i => i.name.toLowerCase().includes(name))
    if (version) list = list.filter(i => i.version.toLowerCase().includes(version))
    if (date) list = list.filter(i => i.createdAt && i.createdAt.startsWith(date))
    if (review) list = list.filter(i => i.reviewStatus === review)
  }

  // 步骤5：软件入库
  if (activeStep.value === 4) {
    const name = s4Name.value.trim().toLowerCase()
    const version = s4Version.value.trim().toLowerCase()
    const date = s4Date.value
    const warehouse = s4Warehouse.value
    if (name) list = list.filter(i => i.name.toLowerCase().includes(name))
    if (version) list = list.filter(i => i.version.toLowerCase().includes(version))
    if (warehouse) list = list.filter(i => i.warehouseStatus === warehouse)
  }

  return list
})

// ===== KPI 计算（口径与上方五步列表一致）=====
const totalCount = computed(() => softwareList.value.length)
const kpiPendingBackup = computed(() => softwareList.value.filter(i => displayStep(i) === 2 && i.backupStatus !== '备份成功').length)
const kpiPendingAssess = computed(() => softwareList.value.filter(i => displayStep(i) === 3 && i.assessStatus !== '评估完成').length)
const kpiPendingReview = computed(() => softwareList.value.filter(i => displayStep(i) === 4 && i.reviewStatus === '待评审').length)
const kpiPendingWarehouse = computed(() => softwareList.value.filter(i => displayStep(i) === 5 && i.warehouseStatus === '待审批').length)
const kpiEntered = computed(() => softwareList.value.filter(i => displayStep(i) === 5 && i.warehouseStatus === '已入库').length)


// 选中相关
const selectedCount = computed(() => stepList.value.filter(i => i.selected).length)

const selectAll = computed({
  get: () => paginatedList.value.length > 0 && paginatedList.value.every(i => i.selected),
  set: val => paginatedList.value.forEach(i => { i.selected = val }),
})

const indeterminate = computed(() => {
  const sel = paginatedList.value.filter(i => i.selected)
  return sel.length > 0 && sel.length < paginatedList.value.length
})

// 本页已全选，且还有未选中的条目时，显示全选所有页的提示
const showSelectAllHint = computed(() =>
  paginatedList.value.length > 0
  && paginatedList.value.every(i => i.selected)
  && selectedCount.value < stepList.value.length
)

function toggleSelectAll() {
  if (selectedCount.value === stepList.value.length) {
    stepList.value.forEach(i => { i.selected = false })
  } else {
    stepList.value.forEach(i => { i.selected = true })
  }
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

// ===== 选中的且可推进的数量（选中 + 状态已完成） =====
const selectedAdvanceableCount = computed(() => {
  const list = stepList.value.filter(i => i.selected)
  if (list.length === 0) return 0
  if (activeStep.value === 0) return list.length
  if (activeStep.value === 1) return list.filter(i => i.backupStatus === '备份成功').length
  // 步骤3 → 4：需评估完成且已完成国标评分（评分是准入必要条件）
  if (activeStep.value === 2) return list.filter(i => i.assessStatus === '评估完成' && isBaselineEligible(i)).length
  if (activeStep.value === 3) return list.filter(i => i.reviewStatus === '评审通过').length
  if (activeStep.value === 4) return list.length
  return 0
})

// 步骤2：选中的待备份数
const selectedPendingBackupCount = computed(() =>
  stepList.value.filter(i => i.selected && i.backupStatus === '待备份').length,
)
const hasSelectedPendingBackup = computed(() => selectedPendingBackupCount.value > 0)

// 步骤3：选中的待评估数
const selectedPendingAssessCount = computed(() =>
  stepList.value.filter(i => i.selected && i.assessStatus === '待评估').length,
)
const hasSelectedPendingAssess = computed(() => selectedPendingAssessCount.value > 0)

// 步骤4：选中的且审核通过的数量
const selectedApprovedCount = computed(() =>
  stepList.value.filter(i => i.selected && i.reviewStatus === '评审通过').length,
)

// 表格列数（步骤3 技术评估、步骤5 入库均含「国标评分」列）
const colSpan = computed(() => {
  // 各步骤实际列数（步骤 3 多出「软件成分分析」，共 15 列）
  const counts = [10, 10, 15, 10, 11]
  return counts[activeStep.value] || 10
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
  if (item?.scanNodeProgress && Object.prototype.hasOwnProperty.call(item.scanNodeProgress, key)) {
    return Math.min(item.scanNodeProgress[key] || 0, 100)
  }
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
    const p = nodeProgressOf(item, node.key)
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
    progress: node.progress,
    options: enginesOf(node.key).map((e) => ({ id: e.id, label: engineDisplayName(e.id) })),
  })),
)
const scanCfgSections = computed(() => FLOW_STEPS
  .map((step) => ({ ...step, nodes: scanCfgNodes.value.filter((node) => step.nodes.includes(node.key)) }))
  .filter((step) => step.nodes.length > 0))

/** 弹窗里的配置草稿：节点键 → 工具 id */
const cfgDraft = reactive({})
const cfgSelectedNodes = ref(scanCfgNodeList.map((node) => node.key))

function selectedNodeCount(section) {
  return section.nodes.filter((node) => cfgSelectedNodes.value.includes(node.key)).length
}
function isCfgSectionSelected(section) {
  return selectedNodeCount(section) === section.nodes.length
}
function toggleCfgSection(section, checked) {
  const keys = new Set(cfgSelectedNodes.value)
  section.nodes.forEach((node) => checked ? keys.add(node.key) : keys.delete(node.key))
  cfgSelectedNodes.value = [...keys]
}
function toggleCfgNode(nodeKey) {
  const keys = new Set(cfgSelectedNodes.value)
  if (keys.has(nodeKey)) keys.delete(nodeKey)
  else keys.add(nodeKey)
  cfgSelectedNodes.value = [...keys]
}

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
  // 默认完整扫描；用户可按五个流程节点及节点内的工具选择本次范围。
  cfgSelectedNodes.value = scanCfgNodeList.map((node) => node.key)
  scanConfigDialog.value = { items }
}

/** 保存引擎配置，并按勾选范围选择是否启动扫描 */
function confirmScanConfig(scanNow = true) {
  const dlg = scanConfigDialog.value
  if (!dlg) return
  const config = normalizeScanConfig({ ...cfgDraft })
  const now = fmtNow()
  dlg.items.forEach((i) => {
    i.scanConfig = { ...config }
    i.logs = i.logs || []
    const prefix = dlg.items.length > 1 ? '批量配置扫描' : '配置扫描引擎'
    const scope = scanNow ? cfgSelectedNodes.value.map((key) => scanCfgNodeList.find((node) => node.key === key)?.label).filter(Boolean).join('、') : '仅保存配置'
    i.logs.push({ time: now, level: 'info', msg: `${prefix}：${engineSummary(config)}；本次范围：${scope}` })
  })
  const items = dlg.items.slice()
  const nodes = cfgSelectedNodes.value.slice()
  scanConfigDialog.value = null
  if (!scanNow || !nodes.length) return
  const scannable = items.filter((i) => !isScanConfigLocked(i))
  if (scannable.length) runScan(scannable, nodes)
}

/** 先选择本次扫描范围和引擎，再发起扫描 */
function startScanSelected() {
  const items = stepList.value.filter(i => i.selected)
  if (!items.length) return
  if (items.some(i => isScanConfigLocked(i))) return
  openScanConfig()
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

function runScan(items, nodeKeys = scanCfgNodeList.map((node) => node.key)) {
  const selected = items
  const selectedNodes = nodeKeys.slice()
  const selectedProgress = [...new Set(scanCfgNodeList.filter((node) => selectedNodes.includes(node.key)).map((node) => node.progress))]
  const now = fmtNow()

  // 先关闭所有展开行
  softwareList.value.forEach(i => { i._scanOpen = false })

  // 选中1条 → 展开该条进度条；选中多条 → 只展开最上方一条
  selected.forEach((item, idx) => {
    // 重新扫描前先清掉该条目上一轮未跑完的定时器，避免进度被两个循环同时写
    clearScanTimers(item)
    item.selected = false
    item.assessStatus = '评估中'
    if (!item.scanNodeProgress) {
      item.scanNodeProgress = Object.fromEntries(SCAN_NODES.map((node) => [node.key, nodeProgressOf(item, node.key)]))
    }
    selectedProgress.forEach((progress) => { item[`${progress}Progress`] = 0 })
    selectedNodes.forEach((nodeKey) => { item.scanNodeProgress[nodeKey] = 0 })
    if (idx === 0) item._scanOpen = true
    item.logs.push({ time: now, level: 'info', msg: `启动扫描节点（${selectedNodes.map((key) => scanCfgNodeList.find((node) => node.key === key)?.label).filter(Boolean).join('、')}；${engineSummary(item.scanConfig)}）` })

    // 仅启动本次勾选的扫描类型；其余进度与历史结果不动。
    const intervals = []
    selectedProgress.forEach((progress, progressIndex) => {
      const progressNodes = selectedNodes.filter((nodeKey) => scanCfgNodeList.find((node) => node.key === nodeKey)?.progress === progress)
      const timer = setInterval(() => {
        const key = `${progress}Progress`
        if (item[key] < 100) {
          item[key] = Math.min(100, (item[key] || 0) + Math.floor(Math.random() * (progressIndex === 0 ? 12 : 9)) + 4)
          progressNodes.forEach((nodeKey) => { item.scanNodeProgress[nodeKey] = item[key] })
        } else clearInterval(timer)
      }, 300 + Math.random() * 200)
      intervals.push(timer)
    })

    // 监听全部完成后更新状态
    const checkDone = setInterval(() => {
      if (selectedProgress.every((progress) => (item[`${progress}Progress`] || 0) >= 100)) {
        clearScanTimers(item)
        setTimeout(() => {
          const allDone = ['sca', 'copyright', 'malware'].every((progress) => (item[`${progress}Progress`] || 0) >= 100)
          item.assessStatus = allDone ? '评估完成' : '待评估'
          // 只记录本次实际执行的工具，并只更新对应扫描类型的自动判定。
          selectedNodes.forEach((nodeKey) => recordScan(item, nodeKey))
          applyAutoScores(item, selectedNodes)
          item.logs.push({ time: fmtNow(), level: 'ok', msg: allDone ? '评估完成，生成治理报告' : '本次选中扫描节点已完成，其他节点结果保持不变' })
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
  reviewResult.value = item.reviewStatus === '评审不通过' ? '评审不通过' : '评审通过'
  reviewComment.value = item.reviewComment || ''
}

function submitReviewItem() {
  if (!reviewItem.value) return
  reviewItem.value.reviewStatus = reviewResult.value
  reviewItem.value.reviewComment = reviewComment.value
  const now = fmtNow()
  if (!reviewItem.value.reviewHistory) reviewItem.value.reviewHistory = []
  reviewItem.value.reviewHistory.push({
    result: reviewResult.value,
    opinion: reviewComment.value || '无',
    operator: '当前用户',
    timestamp: now,
  })
  reviewItem.value.logs.push({ time: now, level: reviewResult.value === '评审通过' ? 'ok' : 'warn', msg: `审核结果：${reviewResult.value}，意见：${reviewComment.value || '无'}` })
  reviewItem.value = null
}

function openBatchReviewDialog(status) {
  batchReviewTarget.value = status
  batchReviewOpinion.value = ''
}

function confirmBatchReview() {
  if (!batchReviewTarget.value || !batchReviewOpinion.value.trim()) return
  const status = batchReviewTarget.value
  const opinion = batchReviewOpinion.value.trim()
  const now = fmtNow()
  stepList.value.filter(i => i.selected).forEach(item => {
    item.reviewStatus = status
    item.reviewComment = opinion
    if (!item.reviewHistory) item.reviewHistory = []
    item.reviewHistory.push({
      result: status,
      opinion,
      operator: '当前用户',
      timestamp: now,
    })
    item.logs.push({ time: now, level: status === '评审通过' ? 'ok' : 'warn', msg: `批量审核：${status}，意见：${opinion}` })
    item.selected = false
  })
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
/** 基线核查：留在列表用弹窗快速判定；后续步骤只读查看 */
function openScoreDialog(item, readonly = false) {
  if (!item) return
  scoreItem.value = item
  scoreReadonly.value = !!readonly
}

/** 保存基线核查：15 项判定写回条目，全部合格才允许提交入库 */
function saveBaseline(checks) {
  if (!scoreItem.value) return
  const item = scoreItem.value
  const entries = Object.entries(checks || {})
  // 落库前快照，用于算出本次真正改动的指标名
  const prev = baselineChecksOf(item)
  const nameOf = (id) => (BASELINE_SPEC.find((s) => s.id === id) || {}).name || id
  const changed = entries
    .filter(([id, v]) => ((prev[id] || {}).result || 'pending') !== (v.result || 'pending'))
    .map(([id]) => nameOf(id))
  entries.forEach(([id, v]) => {
    // 弹窗是批量保存：逐项静默落库，核查日志统一写一条汇总，避免一次刷出十几条
    setBaselineResult(item, id, { result: v.result, note: v.note, by: '治理负责人', silent: true })
  })
  const stats = baselineStats(item)
  // 弹窗点「保存结果」只留一条汇总核查日志，并列出本次真正改动的指标
  if (entries.length) {
    const suffix = changed.length ? `（本次修改：${changed.join('、')}）` : '（本次未修改判定）'
    pushBaselineLog(item, {
      actor: '治理负责人',
      action: 'batch',
      text: `保存基线核查结果：合格 ${stats.pass} 项，不合格 ${stats.fail} 项，未判定 ${stats.pending} 项${suffix}`,
    })
  }
  // 口径：只有基线全部合格才算评估完成；存在不合格/未判定时置「待整改」，避免状态与准入条件不符
  item.assessStatus = isBaselinePassed(item) ? '评估完成' : '待整改'
  item.logs.push({
    time: fmtNow(),
    level: stats.pass === stats.total ? 'ok' : 'warn',
    msg: `基线核查完成：${stats.pass}/${stats.total} 项合格${stats.fail ? `，${stats.fail} 项不合格` : ''}${stats.pending ? `，${stats.pending} 项未判定` : ''}`,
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

/** 扫描完成 → 自动回填可自动化基线项的判定（人工项保持未判定） */
function applyAutoScores(item, scannedNodeKeys = null) {
  applyScanAutoResults(item, scannedNodeKeys)
  item.logs.push({
    time: fmtNow(),
    level: 'info',
    msg: Array.isArray(scannedNodeKeys)
      ? `本次扫描完成，已更新对应自动判定项（${scannedNodeKeys.join('、')}）`
      : '扫描完成，可自动化基线项已自动判定',
  })
}

// ===== 推进到下一步（只推进选中的且状态已完成的条目） =====
function advanceToStep(targetStepIndex) {
  const list = stepList.value.filter(i => i.selected)
  let eligible = []
  if (activeStep.value === 0) {
    eligible = list
  } else if (activeStep.value === 1) {
    eligible = list.filter(i => i.backupStatus === '备份成功')
  } else if (activeStep.value === 2) {
    // 步骤3 → 4：需评估完成且基线准入通过（基线全部合格 + bl-14 ≥ 6）
    eligible = list.filter(i => i.assessStatus === '评估完成' && isBaselineEligible(i))
  } else if (activeStep.value === 3) {
    eligible = list.filter(i => i.reviewStatus === '评审通过')
  }

  const now = fmtNow()
  eligible.forEach(item => {
    item.currentStep = targetStepIndex + 1
    item.selected = false
    item.logs.push({ time: now, level: 'info', msg: `推进至「${steps[targetStepIndex].label}」` })
    // 进入成果验收＝用户本次提交，此刻才写核查日志
    if (targetStepIndex === 3) logBaselineSubmit(item)
  })
  activeStep.value = targetStepIndex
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
  // 作废：从软件治理列表移除，记录到已作废清单（审核入库不再可见，原因保留展示）
  voidSoftware(item, reason)
  const now = fmtNow()
  removedAudit.value.unshift({
    time: now,
    name: item.name,
    version: item.version,
    action: '作废',
    reason,
  })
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
.gov-kpi-item--ok .gov-kpi-num { color: #075bd8; }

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
  border-color: #075bd8;
  z-index: 1;
}
.gov-step-card.is-active {
  border-color: #075bd8;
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
  background: #075bd8;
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
  border-color: #075bd8;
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
.gov-btn:hover { border-color: #075bd8; color: #075bd8; }
.gov-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.gov-btn:disabled:hover { border-color: #e5e7eb; color: #374151; }

.gov-btn--primary {
  background: #075bd8;
  color: #fff;
  border-color: #075bd8;
}
.gov-btn--primary:hover { background: #064fba; border-color: #064fba; color: #fff; }
.gov-btn--primary:disabled { background: #075bd8; border-color: #075bd8; color: #fff; opacity: 0.4; cursor: not-allowed; }
.gov-btn--primary:disabled:hover { background: #075bd8; border-color: #075bd8; color: #fff; }
.gov-btn--advance {
  background: #075bd8;
  color: #fff;
  border-color: #075bd8;
}
.gov-btn--advance:hover { background: #064fba; border-color: #064fba; color: #fff; }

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
.gov-select:focus { border-color: #075bd8; }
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
.gov-textarea:focus { border-color: #075bd8; }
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
  color: #075bd8;
  cursor: pointer;
}
.gov-link:hover { text-decoration: underline; }
.gov-link.is-empty { color: #d1d5db; font-weight: 400; }
.gov-link.is-empty:hover { color: #075bd8; }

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
.gov-link-sub:hover { color: #075bd8; }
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
  background: #075bd8;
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
  color: #075bd8;
  font-weight: 500;
  margin-left: 8px;
}
.gov-page-select-all {
  display: inline-block;
  padding: 2px 10px;
  border: 1px solid #075bd8;
  background: #fff;
  font: inherit;
  font-size: 12px;
  color: #075bd8;
  cursor: pointer;
  border-radius: 4px;
  line-height: 20px;
}
.gov-page-select-all:hover {
  background: #075bd8;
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
  accent-color: #075bd8;
}
.gov-select-all-count {
  font-size: 12px;
  color: #075bd8;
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
  border-color: #075bd8;
  color: #075bd8;
}
.gov-page-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.gov-page-btn.is-active {
  background: #075bd8;
  color: #fff;
  border-color: #075bd8;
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
.gov-drawer-back:hover { border-color: #075bd8; color: #075bd8; }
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
.gd-back:hover { border-color: #075bd8; color: #075bd8; }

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
.gd-tab.is-active { color: #075bd8; font-weight: 600; }
.gd-tab.is-active::after {
  content: ''; position: absolute; left: 12px; right: 12px; bottom: 0;
  height: 3px; background: #075bd8; border-radius: 2px 2px 0 0;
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
.gd-badge-sm--accent { background: rgba(7, 91, 216,0.08); border-color: rgba(7, 91, 216,0.25); color: #075bd8; font-weight: 600; }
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
.gd-link-row:hover .gd-link-url { text-decoration: underline; color: #075bd8; }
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
.gd-assess-card:hover { border-color: #075bd8; }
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
.gov-drawer-back:hover { border-color: #075bd8; color: #075bd8; }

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
  border-left: 3px solid #075bd8;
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
.review-textarea:focus { border-color: #075bd8; }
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
.gov-native-select:focus { border-color: #075bd8; }

/* 扫描配置：12 个节点单列逐项列出，名称与说明完整展示不截断 */
.scan-cfg-intro {
  margin: 0 0 14px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f3f7fd;
  color: #52657f;
  font-size: 12px;
  line-height: 1.6;
}
.review-modal-body:has(.scan-cfg-sections) { max-height: 68vh; overflow-y: auto; }
.scan-cfg-run-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  color: #374151;
  font-size: 13px;
}
.scan-cfg-selection-count { margin: -3px 0 10px; color: #8792a2; font-size: 11px; }
.scan-cfg-text-btn {
  padding: 3px 6px;
  border: 0;
  color: #075bd8;
  background: transparent;
  font: inherit;
  cursor: pointer;
}
.scan-cfg-sections { display: flex; flex-direction: column; gap: 8px; }
.scan-cfg-section { overflow: hidden; border: 1px solid #e6eaf0; border-radius: 8px; background: #fff; }
.scan-cfg-section-hd {
  width: 100%;
  min-height: 38px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 11px;
  border: 0;
  background: #f7f9fc;
  color: inherit;
  text-align: left;
  font: inherit;
  cursor: pointer;
}
.scan-cfg-section-hd.is-selected { background: #f1f6fd; }
.scan-cfg-selection-mark {
  position: relative;
  flex: 0 0 15px;
  width: 15px;
  height: 15px;
  border: 1px solid #c7ced8;
  border-radius: 4px;
  background: #fff;
  box-sizing: border-box;
}
.scan-cfg-section-hd.is-selected .scan-cfg-selection-mark,
.scan-cfg-node-main[aria-pressed="true"] .scan-cfg-selection-mark { border-color: #075bd8; background: #075bd8; }
.scan-cfg-section-hd.is-partial .scan-cfg-selection-mark { border-color: #075bd8; background: #e5efff; }
.scan-cfg-section-hd.is-selected .scan-cfg-selection-mark::after,
.scan-cfg-node-main[aria-pressed="true"] .scan-cfg-selection-mark::after {
  content: '';
  position: absolute;
  left: 4px;
  top: 2px;
  width: 4px;
  height: 7px;
  border-right: 1.5px solid #fff;
  border-bottom: 1.5px solid #fff;
  transform: rotate(45deg);
}
.scan-cfg-section-hd.is-partial .scan-cfg-selection-mark::after { content: ''; position: absolute; left: 3px; right: 3px; top: 6px; height: 1.5px; background: #075bd8; }
.scan-cfg-section-title { flex: 0 0 auto; color: #344054; font-size: 12px; font-weight: 600; }
.scan-cfg-section-data { min-width: 0; overflow: hidden; color: #8792a2; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
.scan-cfg-section-count { margin-left: auto; color: #8792a2; font-size: 11px; white-space: nowrap; }
.scan-cfg-section-nodes { padding: 0 10px; }
.scan-cfg-node {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 2px;
  border-top: 1px solid #f0f2f5;
}
.scan-cfg-node.is-selected { background: #fbfdff; }
.scan-cfg-node-main {
  flex: 1;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  font: inherit;
  cursor: pointer;
}
.scan-cfg-node-main .scan-cfg-selection-mark { margin-top: 2px; }
.scan-cfg-node-main span { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.scan-cfg-node-main strong { color: #374151; font-size: 12px; font-weight: 500; }
.scan-cfg-node-main small { color: #9ca3af; font-size: 10.5px; line-height: 1.35; }
.scan-cfg-cell-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.scan-cfg-select {
  flex: 0 0 200px;
  width: 200px;
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 12px;
}
@media (max-width: 680px) {
  .scan-cfg-node { align-items: flex-start; flex-direction: column; }
  .scan-cfg-node .scan-cfg-select { width: 100%; flex-basis: auto; }
  .scan-cfg-section-data { display: none; }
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
.gov-inbound-tab.is-active { color: #075bd8; border-bottom-color: #075bd8; font-weight: 600; }
.gov-inbound-badge {
  padding: 0 6px;
  border-radius: 8px;
  background: #075bd8;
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
