<template>
  <div class="admin-shell" :class="{ 'is-embed': isEmbed, 'is-nav-collapsed': navCollapsed }">
    <svg class="icon-defs" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <symbol id="nav-home" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></symbol>
      <symbol id="nav-code" viewBox="0 0 24 24"><path d="m8 5-7 7 7 7M16 5l7 7-7 7M14 3l-4 18"/></symbol>
      <symbol id="nav-box" viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/></symbol>
      <symbol id="nav-spark" viewBox="0 0 24 24"><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z"/></symbol>
      <symbol id="nav-shield" viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></symbol>
      <symbol id="nav-tool" viewBox="0 0 24 24"><path d="M14 6a5 5 0 0 0-6.4 6.4L3 17l4 4 4.6-4.6A5 5 0 0 0 18 10l-3 3-4-4 3-3Z"/></symbol>
      <symbol id="nav-file" viewBox="0 0 24 24"><path d="M5 3h9l5 5v13H5zM14 3v5h5M8 13h8M8 17h8"/></symbol>
      <symbol id="nav-org" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/></symbol>
      <symbol id="nav-network" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="m10 10-4-4m8 4 4-4m-8 8-4 4m8-4 4 4"/></symbol>
      <symbol id="nav-settings" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="m19 13.5 2 1.5-2 3-2.4-1a8 8 0 0 1-2 1.2L14 21h-4l-.6-2.8a8 8 0 0 1-2-1.2L5 18l-2-3 2-1.5a8 8 0 0 1 0-2L3 10l2-3 2.4 1a8 8 0 0 1 2-1.2L10 4h4l.6 2.8a8 8 0 0 1 2 1.2L19 7l2 3-2 1.5a8 8 0 0 1 0 2Z"/></symbol>
      <symbol id="nav-book" viewBox="0 0 24 24"><path d="m3 4 9 2 9-2v16l-9 2-9-2V4ZM12 6v16"/></symbol>
      <symbol id="nav-compass" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m12 6 2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z"/></symbol>
      <symbol id="nav-toolbox" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="14" rx="1"/><path d="M8 7V3h8v4M8 11v6m8-6v6"/></symbol>
    </svg>
    <aside class="admin-aside">
      <div class="admin-brand">
        <img class="admin-brand-mark" src="/images/brand/logo.svg" alt="" />
        <span class="admin-brand-text">可信开源代码库</span>
      </div>
      <nav class="admin-nav" aria-label="主导航">
        <RouterLink class="admin-nav-item" to="/software/home" active-class="is-active">
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-home" /></svg>
          <span class="nav-label">首页</span>
        </RouterLink>
        <RouterLink class="admin-nav-item" to="/software/library" active-class="is-active">
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-code" /></svg>
          <span class="nav-label">软件库</span>
        </RouterLink>
        <RouterLink
          class="admin-nav-item"
          to="/software/components"
          :class="{ 'is-active': route.name === 'component-library' || route.name === 'component-detail' }"
        >
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-box" /></svg>
          <span class="nav-label">组件库</span>
        </RouterLink>
        <RouterLink class="admin-nav-item" to="/software/assistant" active-class="is-active">
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-spark" /></svg>
          <span class="nav-label">AI 助手</span>
        </RouterLink>
        <RouterLink class="admin-nav-item" to="/software/signature-verify" active-class="is-active">
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-shield" /></svg>
          <span class="nav-label">签名验证</span>
        </RouterLink>
        <RouterLink
          class="admin-nav-item"
          to="/software/toolset"
          active-class="is-active"
        >
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-file" /></svg>
          <span class="nav-label">研发工具</span>
        </RouterLink>
        <RouterLink class="admin-nav-item" to="/software/detection-report" active-class="is-active">
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-file" /></svg>
          <span class="nav-label">检测报告</span>
        </RouterLink>
        <!-- 软件管理（带二级菜单） -->
        <div class="admin-nav-group">
          <div
            class="admin-nav-item admin-nav-item--group"
            :class="{ 'is-open': softwareManageOpen }"
            @click="softwareManageOpen = !softwareManageOpen"
          >
            <svg class="nav-ico" aria-hidden="true"><use href="#nav-tool" /></svg>
            <span class="nav-label">软件管理</span>
            <span class="nav-caret" :class="{ 'is-open': softwareManageOpen }" aria-hidden="true"></span>
          </div>
          <div v-show="softwareManageOpen" class="admin-nav-submenu">
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/manage"
              active-class="is-active"
            >
              <span class="nav-label">软件列表</span>
            </RouterLink>
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/scan"
              active-class="is-active"
            >
              <span class="nav-label">软件扫描</span>
            </RouterLink>
          </div>
        </div>
        <RouterLink class="admin-nav-item" to="/software/org" active-class="is-active">
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-org" /></svg>
          <span class="nav-label">组织管理</span>
        </RouterLink>
        <RouterLink class="admin-nav-item" to="/software/openapi-tools" active-class="is-active" :class="{ 'is-active': /^(sbom|malware)-/.test(String(route.name || '')) }">
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-shield" /></svg>
          <span class="nav-label">治理工具</span>
        </RouterLink>
        <!-- 安全情报中心（带二级菜单） -->
        <div class="admin-nav-group">
          <div
            class="admin-nav-item admin-nav-item--group"
            :class="{ 'is-open': intelOpen }"
            @click="intelOpen = !intelOpen"
          >
            <svg class="nav-ico" aria-hidden="true"><use href="#nav-network" /></svg>
            <span class="nav-label">安全情报中心</span>
            <span class="nav-caret" :class="{ 'is-open': intelOpen }" aria-hidden="true"></span>
          </div>
          <div v-show="intelOpen" class="admin-nav-submenu">
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/intel-vuln"
              active-class="is-active"
            >
              <span class="nav-label">漏洞库</span>
            </RouterLink>
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/intel-opi"
              active-class="is-active"
            >
              <span class="nav-label">舆情库</span>
            </RouterLink>
          </div>
        </div>
        <!-- 软件入库需求反馈（一级菜单） -->
        <RouterLink class="admin-nav-item" to="/software/feedback/inbound-request" active-class="is-active">
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-file" /></svg>
          <span class="nav-label">软件入库需求反馈</span>
        </RouterLink>
        <RouterLink class="admin-nav-item" to="/software/standard-build" active-class="is-active">
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-tool" /></svg>
          <span class="nav-label">指标配置</span>
        </RouterLink>
        <!-- 软件治理（一级菜单，库主可用） -->
        <RouterLink
          v-if="isOwner || isSuperAdmin"
          class="admin-nav-item"
          to="/software/admin-flow"
          active-class="is-active"
        >
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-shield" /></svg>
          <span class="nav-label">软件治理</span>
        </RouterLink>
        <!-- 软件治理（五步版，历史版本页面） -->
        <RouterLink
          v-if="isOwner || isSuperAdmin"
          class="admin-nav-item"
          to="/software/admin-flow-steps"
          active-class="is-active"
        >
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-tool" /></svg>
          <span class="nav-label">软件治理（五步版）</span>
        </RouterLink>
        <!-- 软件治理旧版留档：扫描配置只有三类下拉 -->
        <RouterLink
          v-if="isOwner || isSuperAdmin"
          class="admin-nav-item"
          to="/software/admin-flow-steps-legacy"
          active-class="is-active"
        >
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-tool" /></svg>
          <span class="nav-label">软件治理（三类扫描）</span>
        </RouterLink>
        <!-- 软件治理新需求版：基于三类扫描另开一版，供新需求迭代 -->
        <RouterLink
          v-if="isOwner || isSuperAdmin"
          class="admin-nav-item"
          to="/software/admin-flow-steps-new"
          active-class="is-active"
        >
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-tool" /></svg>
          <span class="nav-label">软件治理（回退）</span>
        </RouterLink>
        <!-- 软件治理（组件入库）：复制最新版流程，在流程内选择组件入库 -->
        <RouterLink
          v-if="isOwner || isSuperAdmin"
          class="admin-nav-item"
          to="/software/admin-components-flow"
          active-class="is-active"
        >
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-box" /></svg>
          <span class="nav-label">软件治理（组件入库）</span>
        </RouterLink>
        <!-- 我的待治理清单（一级菜单，库主可用） -->
        <RouterLink
          v-if="isOwner || isSuperAdmin"
          class="admin-nav-item"
          to="/software/my-governance-tasks"
          active-class="is-active"
        >
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-file" /></svg>
          <span class="nav-label">我的待治理清单</span>
        </RouterLink>
        <div v-if="isOwner || isSuperAdmin || canGovern(currentUser) || canApprove(currentUser)" class="admin-nav-group">
          <div class="admin-nav-item admin-nav-item--group" :class="{'is-open':careOpen}" @click="careOpen=!careOpen">
            <svg class="nav-ico" aria-hidden="true"><use href="#nav-tool" /></svg>
            <span class="nav-label">看护与治理</span><span class="nav-caret" :class="{ 'is-open': careOpen }" aria-hidden="true"></span>
          </div>
          <div v-show="careOpen" class="admin-nav-submenu">
            <RouterLink v-if="isOwner || isSuperAdmin || canGovern(currentUser)" class="admin-nav-item admin-nav-item--sub" :to="{name:'admin-gov-steps-latest',query:{user:currentUser.id}}" active-class="is-active"><span class="nav-label">软件治理（最新版）</span></RouterLink>
            <RouterLink v-if="isOwner || isSuperAdmin || canGovern(currentUser)" class="admin-nav-item admin-nav-item--sub" :to="{name:'admin-component-tasks',query:{user:currentUser.id}}" active-class="is-active"><span class="nav-label">组件治理（最新版）</span></RouterLink>
            <RouterLink v-if="canGovern(currentUser) || canApprove(currentUser)" class="admin-nav-item admin-nav-item--sub" :to="{name:'governance-inspection',query:{user:currentUser.id}}" active-class="is-active"><span class="nav-label">治理巡检</span></RouterLink>
          </div>
        </div>
        <!-- 后台管理（仅平台管理员可见） -->
        <div v-if="isSuperAdmin || isInspectionAdmin(currentUser) || canApprove(currentUser)" class="admin-nav-group">
          <div
            class="admin-nav-item admin-nav-item--group"
            :class="{ 'is-open': versionTrainOpen }"
            @click="versionTrainOpen = !versionTrainOpen"
          >
            <svg class="nav-ico" aria-hidden="true"><use href="#nav-settings" /></svg>
            <span class="nav-label">后台管理</span>
            <span class="nav-caret" :class="{ 'is-open': versionTrainOpen }" aria-hidden="true"></span>
          </div>
          <div v-show="versionTrainOpen" class="admin-nav-submenu">
            <RouterLink v-if="canApprove(currentUser)" class="admin-nav-item admin-nav-item--sub" :to="{name:'inspection-approval',query:{user:currentUser.id}}" active-class="is-active"><span class="nav-label">更新审批</span></RouterLink>
            <template v-if="isSuperAdmin || isInspectionAdmin(currentUser)">
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/board"
              active-class="is-active"
            >
              <span class="nav-label">数据看板</span>
            </RouterLink>
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/patch-plan"
              active-class="is-active"
            >
              <span class="nav-label">软件出入库</span>
            </RouterLink>
            <RouterLink class="admin-nav-item admin-nav-item--sub" :to="{name:'inspection-request',query:{user:currentUser.id}}" active-class="is-active"><span class="nav-label">巡检需求</span></RouterLink>
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/scan-details"
              active-class="is-active"
            >
              <span class="nav-label">扫描明细</span>
            </RouterLink>
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/external-scan-import"
              active-class="is-active"
            >
              <span class="nav-label">外部扫描结果上传</span>
            </RouterLink>
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/vulnerability-alert"
              active-class="is-active"
            >
              <span class="nav-label">漏洞预警</span>
            </RouterLink>
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/feedback-audit"
              active-class="is-active"
            >
              <span class="nav-label">反馈与审核</span>
            </RouterLink>
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/warehouse-approval"
              active-class="is-active"
            >
              <span class="nav-label">审批入库</span>
            </RouterLink>
            <RouterLink
              class="admin-nav-item admin-nav-item--sub"
              to="/software/permission-settings"
              active-class="is-active"
            >
              <span class="nav-label">权限设置</span>
            </RouterLink>
            </template>
          </div>
        </div>
      </nav>
      <div class="admin-aside-footer">
        <RouterLink class="admin-footer-manual" to="/software/openapi-doc" title="治理工具文档">
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-file" /></svg><span>治理工具文档</span>
        </RouterLink>
        <a
          class="admin-footer-manual"
          :href="manualPageUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span class="admin-footer-manual-ico" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
          </span>
          <span>使用手册</span>
        </a>
        <button type="button" class="admin-footer-manual" @click="noticeDialog.showModal()" title="用户须知">
          <svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v1"/></svg><span>用户须知</span>
        </button>
        <button type="button" class="admin-footer-manual" @click="navCollapsed = !navCollapsed" :title="navCollapsed ? '展开菜单' : '收起菜单'" :aria-expanded="!navCollapsed">
          <svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path :d="navCollapsed ? 'm9 6 6 6-6 6' : 'm15 6-6 6 6 6M20 6l-6 6 6 6'" /></svg>
          <span>{{ navCollapsed ? '展开菜单' : '收起菜单' }}</span>
        </button>
        <p class="admin-footer-icp">
          <a
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noopener noreferrer"
          >渝ICP备2023009037号-13</a>
        </p>
      </div>
    </aside>
    <dialog ref="noticeDialog" class="admin-notice-dialog" @click.self="noticeDialog.close()">
      <h2>用户须知</h2>
      <p>请参阅使用手册，了解软件检索、治理流程和检测工具的使用方式。</p>
      <a :href="manualPageUrl" target="_blank" rel="noopener noreferrer">查看使用手册</a>
      <button type="button" @click="noticeDialog.close()">关闭</button>
    </dialog>

    <div class="admin-main">
      <header class="admin-header">
        <nav class="admin-breadcrumb" aria-label="面包屑">
          <template v-for="(c, i) in breadcrumbSegments" :key="i">
            <RouterLink v-if="c.to" :to="c.to">{{ c.label }}</RouterLink>
            <span v-else class="current">{{ c.label }}</span>
            <span v-if="i < breadcrumbSegments.length - 1" class="sep">›</span>
          </template>
        </nav>
        <div v-if="route.name === 'software-home'" class="admin-header-spacer" aria-hidden="true" />
        <div v-else class="admin-header-center">
          <div ref="searchWrapRef" class="admin-search-wrap">
            <div class="admin-search">
              <SearchSelect
                v-model="searchKind"
                class="admin-search-type"
                aria-label="搜索类型"
                :options="SEARCH_KIND_OPTIONS"
                @mousedown.stop
                @change="onSearchKindChange"
              />
              <input
                v-model="searchQuery"
                type="search"
                class="admin-search-input"
                :placeholder="searchPlaceholder"
                autocomplete="off"
                aria-autocomplete="list"
                :aria-expanded="searchPanelOpen"
                @focus="openSearchPanel"
                @input="openSearchPanel"
                @keydown.escape.prevent="closeSearchPanel"
                @keydown.enter.prevent="submitSearch"
              />
              <button
                type="button"
                class="admin-search-btn"
                aria-label="搜索"
                @mousedown.prevent
                @click="submitSearch"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </button>
            </div>
            <div
              v-show="searchPanelOpen"
              class="admin-search-panel"
              role="listbox"
              aria-label="搜索建议与历史"
              @mousedown.prevent
            >
              <template v-if="!searchQueryTrimmed">
                <div v-if="historySoftware.length" class="search-section">
                  <div class="search-section-title">软件 · 搜索历史</div>
                  <button
                    v-for="(h, i) in historySoftware"
                    :key="'hs-' + i + h.text"
                    type="button"
                    class="search-row"
                    @click="goSoftware(h.text)"
                  >
                    <span class="search-row-badge search-row-badge--soft">软件</span>
                    <span class="search-row-text">{{ h.text }}</span>
                  </button>
                </div>
                <div v-if="historyComponent.length" class="search-section">
                  <div class="search-section-title">组件 · 搜索历史</div>
                  <button
                    v-for="(h, i) in historyComponent"
                    :key="'hc-' + i + h.text"
                    type="button"
                    class="search-row"
                    @click="goComponent(h.text)"
                  >
                    <span class="search-row-badge search-row-badge--comp">组件</span>
                    <span class="search-row-text">{{ h.text }}</span>
                  </button>
                </div>
                <p v-if="!historySoftware.length && !historyComponent.length" class="search-empty">
                  暂无搜索历史，输入关键词可匹配软件或组件。
                </p>
              </template>
              <template v-else>
                <div v-if="softMatches.length" class="search-section">
                  <div class="search-section-title">软件 · 匹配</div>
                  <button
                    v-for="name in softMatches"
                    :key="'ms-' + name"
                    type="button"
                    class="search-row"
                    @click="goSoftware(name)"
                  >
                    <span class="search-row-badge search-row-badge--soft">软件</span>
                    <span class="search-row-text">{{ name }}</span>
                  </button>
                </div>
                <div v-if="compMatches.length" class="search-section">
                  <div class="search-section-title">组件 · 匹配</div>
                  <button
                    v-for="name in compMatches"
                    :key="'mc-' + name"
                    type="button"
                    class="search-row"
                    @click="goComponent(name)"
                  >
                    <span class="search-row-badge search-row-badge--comp">组件</span>
                    <span class="search-row-text">{{ name }}</span>
                  </button>
                </div>
                <p v-if="!softMatches.length && !compMatches.length" class="search-empty">
                  无匹配项，按回车将用当前关键词搜索「{{ searchKind === 'software' ? '软件' : '组件' }}」库。
                </p>
              </template>
              <p class="search-hint">
                未选下列表时按搜索或回车：进入左侧所选类型（{{ searchKind === 'software' ? '软件' : '组件' }}）库
                <template v-if="searchQueryTrimmed">，并带上关键词</template>
                <template v-else> 的全部列表</template>。
              </p>
            </div>
          </div>
        </div>
        <a
          class="admin-dash-pill"
          :href="dataScreenHomeUrl"
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="3" width="18" height="14" rx="2"/><path d="m7 12 3-3 3 2 4-5M9 21l3-4 3 4"/></svg>
          数据大屏
        </a>
        <a
          class="admin-help-btn"
          :href="manualPageUrl"
          target="_blank"
          rel="noopener noreferrer"
          title="使用手册（新标签页打开）"
          aria-label="在新标签页打开使用手册"
        >
          <svg class="nav-ico" aria-hidden="true"><use href="#nav-book" /></svg>
        </a>
        <div class="admin-user" ref="userMenuRef">
          <div class="admin-user-trigger" @click="toggleUserMenu">
            <img class="admin-avatar" src="/images/brand/avatar.jpeg" alt="用户头像" />
            <div class="admin-user-meta">
              <span class="admin-user-name">{{ profileDisplayName }}</span>
              <span class="admin-user-mail">{{ profileDisplayEmail }}</span>
            </div>
            <span class="admin-user-caret" aria-hidden="true">{{ userMenuOpen ? '▴' : '▾' }}</span>
          </div>
          <Transition name="dropdown">
            <div v-if="userMenuOpen" class="admin-user-dropdown">
              <div class="dropdown-header">
                <img class="dropdown-avatar" src="/images/brand/avatar.jpeg" alt="用户头像" />
                <div class="dropdown-meta">
                  <span class="dropdown-name">{{ profileDisplayName }}</span>
                  <span class="dropdown-mail">{{ profileDisplayEmail }}</span>
                </div>
              </div>
              <div class="dropdown-divider" />
              <RouterLink class="dropdown-item" to="/software/api-keys" @click="userMenuOpen = false">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>
                密钥管理
              </RouterLink>
              <RouterLink class="dropdown-item" :to="{name:'personal-settings',query:{user:currentUser.id}}" @click="userMenuOpen = false">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                个人设置
              </RouterLink>
              <div class="dropdown-divider" />
              <button class="dropdown-item dropdown-item--danger" @click="handleLogout">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                退出登录
              </button>
            </div>
          </Transition>
        </div>
      </header>

      <main class="admin-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup>
import { accounts } from '../data/emailAuth.js'
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import {
  addSearchHistory,
  historyByType,
  matchCatalog,
  SOFTWARE_CATALOG,
  COMPONENT_CATALOG,
} from '../composables/useAdminSearch'
import { canGovern, canApprove, isInspectionAdmin } from '../data/inspectionStore.js'
import { USERS } from '../data/orgData.js'
import { getMessages, getUnreadCount, markMessageRead, markAllRead } from '../data/messagesStore.js'
import SearchSelect from '../components/common/SearchSelect.vue'
const route = useRoute()
/** 嵌入模式：被其他页面以 iframe 引用时（?embed=1）隐藏侧边栏与顶栏，只渲染内容区 */
const isEmbed = computed(() => String(route.query.embed || '') === '1')
const router = useRouter()

/* —— 演示角色：与工作台共用 route.query.user，默认平台管理员 —— */
const navCollapsed = ref(false)
const noticeDialog = ref(null)
const profileDisplayName = '会饮篇'
const profileDisplayEmail = 'xluo6019@gmail.com'
const currentUser = computed(() => accounts().find((u) => u.id === route.query.user) || USERS[0])
const isSuperAdmin = computed(() => currentUser.value?.role === 'superadmin')
const isOwner = computed(() => currentUser.value?.role === 'owner')

// —— 站内信 ——
const messagePanelOpen = ref(false)
/**
 * 消息数据的响应式版本号。
 * 为什么需要：getMessages() 直接读 localStorage，属**非响应式**数据源；
 * 若 computed 只依赖 currentUser，点了「已读」后存储虽已写入，computed 也不会失效，
 * 导致列表与角标不刷新（实测：存储 storedUnread=0，DOM 仍显示未读、角标仍为 1）。
 * 故所有写操作后递增本计数器，让下面两个 computed 重新求值。
 */
const messageVersion = ref(0)
const messages = computed(() => {
  void messageVersion.value // 显式依赖：写操作后触发重算
  return getMessages(currentUser.value.id)
})
const unreadCount = computed(() => {
  void messageVersion.value
  return getUnreadCount(currentUser.value.id)
})

function toggleMessagePanel() {
  messagePanelOpen.value = !messagePanelOpen.value
  // 打开面板时也刷新一次（期间可能有新推送写入）
  messageVersion.value += 1
}
function markReadNow(m) {
  if (m.read) return
  markMessageRead(m.id)
  messageVersion.value += 1
}
function markAllReadNow() {
  markAllRead(currentUser.value.id)
  messageVersion.value += 1
}

// 用户菜单下拉
const userMenuRef = ref(null)
const userMenuOpen = ref(false)

function toggleUserMenu() {
  userMenuOpen.value = !userMenuOpen.value
}

function handleLogout() {
  userMenuOpen.value = false
  sessionStorage.removeItem('tosslib-auth-user')
  router.push({name:'auth-login'})
}

// 软件管理二级菜单展开状态
const softwareManageOpen = ref(false)

// 版本火车二级菜单展开状态
const versionTrainOpen = ref(['external-scan-import','patch-plan','inspection-approval','inspection-request'].includes(route.name))
const careOpen = ref(['admin-gov-steps-latest','admin-component-tasks','governance-inspection','inspection-software-detail'].includes(route.name))
watch(()=>route.name,name=>{
  if(['admin-gov-steps-latest','admin-component-tasks','governance-inspection','inspection-software-detail'].includes(name))careOpen.value=true
  if(['inspection-approval','inspection-request'].includes(name))versionTrainOpen.value=true
})

// 安全情报中心二级菜单展开状态
const intelOpen = ref(false)

const componentDetailBreadcrumb = computed(() => {
  const id = route.params.id
  if (id != null && String(id).trim() !== '') return `组件详情 · ${String(id).trim()}`
  return '组件详情'
})

const manageListCrumb = computed(() => {
  const t = route.query.tab
  const tab = Array.isArray(t) ? t[0] : t
  return tab === 'component' ? '组件列表' : '软件列表'
})

/**
 * 面包屑配置：每个条目定义 { currentLabel, parentLabel?, parentTo? }
 * parentLabel / parentTo 可选，不传则只有"首页 > currentLabel"
 */
const breadcrumbConfig = {
  'workbench':        { currentLabel: '工作台' },
  'board':            { currentLabel: '数据看板' },
  'software-home':    { homeOnly: true },
  'software-library': { currentLabel: '软件库' },
  'component-library': { currentLabel: '组件库' },
  'code-assistant':   { currentLabel: 'AI 助手' },
  'signature-verify': { currentLabel: '签名验证' },
  'detection-report': { currentLabel: '检测报告' },
  'version-train-tree': { currentLabel: '版本火车信息树' },
  'version-train-release': { currentLabel: '版本火车发车' },
  'governance-inspection': { currentLabel: '治理巡检' },
  'inspection-approval': { currentLabel: '更新审批' },
  'inspection-request': { currentLabel: '巡检需求' },
  'inspection-software-detail': { currentLabel: '软件详情' },
  'patch-plan':       { currentLabel: '软件出入库' },
  'openapi-tools':    { currentLabel: '治理工具' },
  'sbom-generate':    { parentLabel: '治理工具', parentTo: { name: 'openapi-tools' }, currentLabel: '软件物料清单扫描' },
  'sbom-analysis':    { parentLabel: '治理工具', parentTo: { name: 'openapi-tools' }, currentLabel: '扫描结果' },
  'malware-upload':   { parentLabel: '治理工具', parentTo: { name: 'openapi-tools' }, currentLabel: '上传检测' },
  'malware-history':  { parentLabel: '治理工具', parentTo: { name: 'openapi-tools' }, currentLabel: '检测记录' },
  'inbound-request': { currentLabel: '软件入库需求反馈' },
  'feedback-audit': { currentLabel: '反馈与审核' },
  'warehouse-approval': { currentLabel: '审批入库' },
  'api-keys':         { currentLabel: '密钥管理' },
  'personal-settings': { currentLabel: '个人设置' },
  'standard-build':   { currentLabel: '指标配置' },
  'admin-gov':        { currentLabel: '软件治理' },
  'admin-gov-steps':  { currentLabel: '软件治理（五步版）' },
  'admin-gov-steps-legacy': { currentLabel: '软件治理（三类扫描）' },
  'admin-gov-steps-new': { currentLabel: '软件治理（回退）' },
  'admin-gov-steps-latest': { currentLabel: '软件治理（最新版）' },
  'my-governance-tasks': { currentLabel: '我的待治理清单' },
  'software-detail':  { parentLabel: '软件库', parentTo: { name: 'software-library' }, currentLabel: '软件详情' },
  'admin-gov-detail': { parentLabel: '软件治理', parentTo: { name: 'admin-gov' }, currentLabel: '软件详情' },
}

const breadcrumbSegments = computed(() => {
  const name = route.name
  const cfg = breadcrumbConfig[name]

  /* 特殊路由：动态或组合条件 */
  if (route.meta.isComponentDetail) {
    return [
      { label: '首页', to: { name: 'software-home' } },
      { label: '组件库', to: { name: 'component-library' } },
      { label: componentDetailBreadcrumb.value },
    ]
  }
  if (name === 'software-manage' || name === 'software-scan') {
    return [
      { label: '首页', to: { name: 'software-home' } },
      { label: '软件管理', to: { name: 'software-manage' } },
      { label: name === 'software-scan' ? '软件扫描' : manageListCrumb.value },
    ]
  }
  if (name === 'intel-vuln' || name === 'intel-opi') {
    return [
      { label: '首页', to: { name: 'software-home' } },
      { label: route.meta.adminTitle || '' },
    ]
  }

  /* 已配置的路由 */
  if (cfg) {
    if (cfg.homeOnly) return [{ label: '首页' }]
    const segs = [{ label: '首页', to: { name: 'software-home' } }]
    if (cfg.parentLabel) {
      segs.push({ label: cfg.parentLabel, to: cfg.parentTo })
    }
    segs.push({ label: cfg.currentLabel })
    return segs
  }

  /* 兜底：只显示首页链接 */
  return [{ label: '首页', to: { name: 'software-home' } }]
})

const searchPlaceholder = computed(() =>
  route.name === 'software-manage' ? '搜索…' : '搜索软件或组件…',
)

const searchWrapRef = ref(null)
const SEARCH_KIND_OPTIONS = [
  { value: 'software', label: '软件' },
  { value: 'component', label: '组件' },
]
const searchKind = ref('software')
const searchQuery = ref('')
const searchPanelOpen = ref(false)

const searchQueryTrimmed = computed(() => searchQuery.value.trim())

const historySoftware = ref([])
const historyComponent = ref([])

function refreshHistory() {
  historySoftware.value = historyByType('software')
  historyComponent.value = historyByType('component')
}

const softMatches = computed(() => matchCatalog(searchQuery.value, SOFTWARE_CATALOG))
const compMatches = computed(() => matchCatalog(searchQuery.value, COMPONENT_CATALOG))

function openSearchPanel() {
  refreshHistory()
  searchPanelOpen.value = true
}

function closeSearchPanel() {
  searchPanelOpen.value = false
}

function onSearchKindChange() {
  refreshHistory()
  if (searchQueryTrimmed.value) searchPanelOpen.value = true
}

function onDocClick(e) {
  const el = searchWrapRef.value
  if (el && !el.contains(e.target)) closeSearchPanel()
  // 用户菜单/站内信面板点击外部关闭
  const menuEl = userMenuRef.value
  if (menuEl && !menuEl.contains(e.target)) {
    userMenuOpen.value = false
    messagePanelOpen.value = false
  }
}

onMounted(() => {
  refreshHistory()
  document.addEventListener('click', onDocClick)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocClick)
})

function goSoftware(text) {
  const q =
    text !== undefined && text !== null ? String(text).trim() : searchQuery.value.trim()
  if (q) addSearchHistory('software', q)
  router.push({ name: 'software-library', query: q ? { q } : {} })
  searchPanelOpen.value = false
}

function goComponent(text) {
  const q =
    text !== undefined && text !== null ? String(text).trim() : searchQuery.value.trim()
  if (q) addSearchHistory('component', q)
  router.push({ name: 'component-library', query: q ? { q } : {} })
  searchPanelOpen.value = false
}

/** 未选下拉项时：由左侧类型决定进软件库或组件库；有关键词则写入 ?q= */
function submitSearch() {
  if (searchKind.value === 'software') goSoftware()
  else goComponent()
}

watch(
  () => [route.name, route.query.q],
  () => {
    if (route.name !== 'software-library' && route.name !== 'component-library') return
    const q = route.query.q
    const s = Array.isArray(q) ? q[0] : q
    searchQuery.value = typeof s === 'string' ? s : ''
    if (route.name === 'software-library') searchKind.value = 'software'
    if (route.name === 'component-library') searchKind.value = 'component'
  },
  { immediate: true },
)

/** 深色态势总览（/dash），新标签打开；含 GitHub Pages base */
const dataScreenHomeUrl = computed(() => {
  const href = router.resolve({ name: 'home' }).href
  return new URL(href, window.location.origin).href
})

/** 态势综合分析大屏（/screen/regulator），新标签打开；含 GitHub Pages base */
const regulatorScreenUrl = computed(() => {
  const href = router.resolve({ name: 'regulator-screen' }).href
  return new URL(href, window.location.origin).href
})

/** 使用手册，新标签打开 */
const manualPageUrl = computed(() => {
  const href = router.resolve({ name: 'user-manual' }).href
  return new URL(href, window.location.origin).href
})
</script>

<style scoped>
.admin-shell {
  --admin-primary: #075bd8;
  --admin-primary-soft: rgba(255, 255, 255, 0.16);
  --admin-bg: #f4f6f9;
  --admin-card: #ffffff;
  --admin-text: #252a31;
  --admin-muted: #6b7280;
  --admin-border: #e5e7eb;

  display: flex;
  width: 100%;
  flex: 1 1 auto;
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--admin-bg);
  color: var(--admin-text);
  font-family:
    system-ui,
    -apple-system,
    'Segoe UI',
    Roboto,
    'PingFang SC',
    'Microsoft YaHei',
    sans-serif;
}

.admin-aside {
  width: 240px;
  flex-shrink: 0;
  background: linear-gradient(180deg, #2b62d6 0%, #2054c3 100%);
  border-right: 1px solid rgba(255,255,255,.1);
  display: flex;
  flex-direction: column;
  padding: 0;
}

.admin-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 60px;
  padding: 0 16px;
  border-bottom: 1px solid rgba(255,255,255,.18);
  margin-bottom: 24px;
}

.admin-logo {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #075bd8, #064fba);
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(7, 91, 216, 0.35);
}

.admin-brand-text {
  font-size: 16px;
  font-weight: 600;
  color: #fff;
  line-height: 1.3;
}
.admin-brand-mark { width: 24px; height: 24px; flex: 0 0 24px; object-fit: contain; }

.admin-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 8px 16px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(255,255,255,.38) rgba(255,255,255,.08);
}
.admin-nav::-webkit-scrollbar { width: 6px; }
.admin-nav::-webkit-scrollbar-track { background: rgba(255,255,255,.08); border-radius: 999px; }
.admin-nav::-webkit-scrollbar-thumb { background: rgba(255,255,255,.38); border-radius: 999px; border: 1px solid rgba(30,78,170,.35); }
.admin-nav::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,.58); }

.admin-aside-footer {
  flex-shrink: 0;
  margin-top: auto;
  padding: 18px 20px;
  border-top: 1px solid rgba(255,255,255,.18);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 14px;
}

.admin-footer-manual {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: rgba(255,255,255,.78);
  text-decoration: none;
  transition: color 0.15s ease;
}

.admin-footer-manual:hover {
  color: #fff;
}

.admin-footer-manual-ico {
  display: flex;
  opacity: 0.85;
}

.admin-footer-icp {
  margin: 0;
  font-size: 11px;
  line-height: 1.4;
  text-align: center;
}

.admin-footer-icp a {
  color: rgba(255,255,255,.62);
  text-decoration: none;
}

.admin-footer-icp a:hover {
  color: #6b7280;
  text-decoration: underline;
}

.admin-nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding: 9px 12px;
  border-radius: 10px;
  font-size: 14px;
  color: rgba(255,255,255,.82);
  text-decoration: none;
  transition:
    background 0.15s,
    color 0.15s;
}
.admin-nav-item:hover:not(.is-disabled) {
  background: rgba(255,255,255,.1);
  color: #fff;
}
.admin-nav-item.is-active {
  background: rgba(255,255,255,.18);
  color: #fff;
  font-weight: 600;
}
.admin-nav-item.is-disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.admin-nav-external {
  color: #374151;
}
.admin-nav-external:hover {
  background: #fef2f2;
  color: var(--admin-primary);
}

.admin-nav .nav-label { flex: 1; min-width: 0; }
.admin-nav-item--group { cursor: pointer; width: 100%; border: 0; background: transparent; text-align: left; font-family: inherit; }
.admin-nav .nav-caret { width: 7px; height: 7px; padding: 0; margin-right: 4px; border-right: 1px solid currentColor; border-bottom: 1px solid currentColor; transform: rotate(45deg); }
.admin-nav .nav-caret.is-open { transform: rotate(225deg); }
.admin-notice-dialog { width: min(440px, calc(100vw - 32px)); margin: auto; padding: 24px; border: 1px solid #dfe6ef; border-radius: 10px; color: #303946; }
.admin-notice-dialog::backdrop { background: #182c4a55; }
.admin-notice-dialog h2 { margin: 0 0 16px; font-size: 18px; }
.admin-notice-dialog p { line-height: 1.8; font-size: 14px; color: #6b7584; }
.admin-notice-dialog a { color: #075bd8; }
.admin-notice-dialog button { float: right; background: #075bd8; color: #fff; border: 0; border-radius: 4px; padding: 7px 16px; cursor: pointer; }
.admin-footer-manual { border: 0; padding: 0; background: none; font-family: inherit; cursor: pointer; }
.admin-footer-manual .nav-ico { width: 16px; height: 16px; flex-basis: 16px; }
.is-nav-collapsed .admin-aside { width: 64px; }
.is-nav-collapsed .admin-brand { justify-content: center; padding-inline: 8px; }
.is-nav-collapsed .admin-brand-text, .is-nav-collapsed .admin-nav .nav-label,
.is-nav-collapsed .admin-nav .nav-caret, .is-nav-collapsed .admin-nav-submenu,
.is-nav-collapsed .admin-footer-manual span, .is-nav-collapsed .admin-footer-icp { display: none; }
.is-nav-collapsed .admin-nav-item { justify-content: center; padding-inline: 10px; }
.is-nav-collapsed .admin-aside-footer { padding-inline: 22px; }
.admin-nav-submenu { padding: 4px 0 6px; }
.admin-nav-item.admin-nav-item--sub { min-height: 36px; padding: 8px 12px 8px 48px; font-size: 13px; border-radius: 8px; color: rgba(255,255,255,.75); }
.admin-nav-item.admin-nav-item--sub.is-active { color: #fff; background: rgba(255,255,255,.14); }
.admin-nav .nav-caret { margin-left: auto; }
.admin-nav-item:focus-visible, .admin-footer-manual:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
.icon-defs { position: absolute; width: 0; height: 0; overflow: hidden; }
.nav-ico { width: 20px; height: 20px; flex: 0 0 20px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; opacity: .9; }

/* 分组一级标题作为可点击链接（如「需求反馈」） */
.admin-nav-group-link {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  color: inherit;
  text-decoration: none;
}

.admin-nav-group-link:hover {
  color: inherit;
}

.admin-nav-group-link.is-active {
  color: #fff;
  font-weight: 600;
}

/* 分组展开箭头：独立可点击 */
.nav-caret {
  flex-shrink: 0;
  cursor: pointer;
  user-select: none;
  padding: 2px 4px;
  font-size: 12px;
  color: rgba(255,255,255,.7);
}

/* 嵌入模式：被 iframe 引用时隐藏侧边栏与顶栏，只显示内容区 */
.admin-shell.is-embed .admin-aside,
.admin-shell.is-embed .admin-header {
  display: none;
}

.admin-main {
  background: linear-gradient(180deg, #b5d6ff 0, #e6f1fc 220px, #f6f8fa 380px);
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.admin-header {
  height: 72px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 0 24px;
  background: transparent;
  border-bottom: 1px solid transparent;
}

.admin-breadcrumb {
  flex: 0 0 auto;
  font-size: 13px;
  color: var(--admin-muted);
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.admin-breadcrumb a {
  color: var(--admin-muted);
  text-decoration: none;
}
.admin-breadcrumb a:hover {
  color: var(--admin-primary);
}
.admin-breadcrumb .sep {
  color: #d1d5db;
  user-select: none;
}
.admin-breadcrumb .current {
  color: var(--admin-text);
  font-weight: 500;
}

.admin-header-spacer {
  flex: 1;
  min-width: 0;
}

.admin-header-center {
  flex: 1;
  display: flex;
  justify-content: center;
  min-width: 0;
}

.admin-dash-pill {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  padding: 10px 16px;
  gap: 8px;
  margin-right: 0;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: #374151;
  background: rgba(255,255,255,.5);
  border: 1px solid rgba(255,255,255,.85);
  text-decoration: none;
  transition:
    background 0.15s ease,
    color 0.15s ease;
}

/* 态势综合分析大屏：用平台主题蓝区分于「数据大屏」 */
.admin-dash-pill--regulator {
  color: #fff;
  background: #005bcb;
}
.admin-dash-pill--regulator:hover {
  background: #004aa6;
}
.admin-dash-pill:hover {
  background: rgba(255,255,255,.85);
  color: #075bd8;
}

.admin-help-btn {
  background: rgba(255,255,255,.45);
  border: 1px solid rgba(255,255,255,.85);
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-right: 4px;
  border-radius: 999px;
  color: #6b7280;
  text-decoration: none;
  transition:
    background 0.15s ease,
    color 0.15s ease;
}

.admin-help-btn:hover {
  background: rgba(7, 91, 216, 0.08);
  color: #075bd8;
}


.admin-search-wrap {
  position: relative;
  max-width: 440px;
  width: 100%;
}

.admin-search {
  display: flex;
  align-items: stretch;
  min-height: 36px;
  width: 100%;
  border: 1px solid rgba(255,255,255,.9);
  border-radius: 999px;
  overflow: hidden;
  background: #fff;
}

.admin-search-panel {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 8px);
  z-index: 200;
  padding: 8px 0 6px;
  background: #fff;
  border: 1px solid var(--admin-border);
  border-radius: 12px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.1);
  max-height: min(380px, 72vh);
  overflow-y: auto;
}

.search-section {
  padding: 0 8px 8px;
}

.search-section-title {
  padding: 6px 10px 4px;
  font-size: 11px;
  font-weight: 600;
  color: #9ca3af;
  letter-spacing: 0.02em;
}

.search-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  margin: 2px 0;
  padding: 8px 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  cursor: pointer;
  text-align: left;
  font: inherit;
  font-size: 14px;
  color: #374151;
}

.search-row:hover {
  background: #f3f4f6;
}

.search-row-badge {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
}

.search-row-badge--soft {
  background: var(--admin-primary-soft);
  color: var(--admin-primary);
}

.search-row-badge--comp {
  background: #eef2ff;
  color: #4338ca;
}

.search-row-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.search-empty {
  margin: 0;
  padding: 12px 14px;
  font-size: 13px;
  color: #9ca3af;
}

.search-hint {
  margin: 0;
  padding: 10px 14px 6px;
  font-size: 12px;
  color: #9ca3af;
  line-height: 1.45;
  border-top: 1px solid #f3f4f6;
}
.admin-search-type {
  border: none;
  background: #fff;
  padding: 0 12px;
  font-size: 13px;
  cursor: pointer;
}
.admin-search-input {
  flex: 1;
  border: none;
  padding: 0 14px;
  font-size: 14px;
  min-width: 0;
  background: transparent;
}
.admin-search-input:focus {
  outline: none;
}
.admin-search-btn {
  border: none;
  background: transparent;
  padding: 0 14px;
  cursor: pointer;
  color: var(--admin-muted);
  font-size: 16px;
}

.admin-user {
  flex: 0 0 auto;
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
}
.admin-user-trigger {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 4px;
  border-radius: 8px;
  transition: background 0.15s;
}
.admin-user-trigger:hover {
  background: #f3f4f6;
}
.admin-user-caret {
  font-size: 10px;
  color: #9ca3af;
  line-height: 1;
  margin-left: -4px;
}

/* —— 下拉菜单 —— */
.admin-user-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 300;
  min-width: 220px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.12);
  overflow: hidden;
}

/* —— 站内信入口 —— */
.admin-bell {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  margin-right: 2px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: #6b7280;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.admin-bell:hover {
  background: #f3f4f6;
  color: #075bd8;
}
.admin-bell-badge {
  position: absolute;
  top: 2px;
  right: 0;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 99px;
  background: #075bd8;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
}
/* —— 站内信面板 —— */
.admin-message-panel {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 300;
  width: 360px;
  max-width: 90vw;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.12);
  overflow: hidden;
}
.admin-message-hd {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid #f3f4f6;
}
.admin-message-title {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
}
.admin-message-readall {
  border: none;
  background: none;
  padding: 0;
  font-size: 12px;
  color: #075bd8;
  cursor: pointer;
}
.admin-message-readall:hover {
  text-decoration: underline;
}
.admin-message-list {
  max-height: 320px;
  overflow-y: auto;
}
.admin-message-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 16px;
  cursor: pointer;
  transition: background 0.12s;
}
.admin-message-item:hover {
  background: #fafafa;
}
.admin-message-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  margin-top: 5px;
  border-radius: 50%;
  background: #e5e7eb;
}
.admin-message-item.is-unread .admin-message-dot {
  background: #075bd8;
}
.admin-message-item.is-unread .admin-message-text {
  font-weight: 600;
  color: #111827;
}
.admin-message-body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.admin-message-text {
  font-size: 13px;
  line-height: 1.45;
  color: #374151;
  word-break: break-all;
}
.admin-message-time {
  font-size: 11px;
  color: #9ca3af;
}
.admin-message-empty {
  margin: 0;
  padding: 32px 16px;
  text-align: center;
  font-size: 13px;
  color: #9ca3af;
}
/* 空态补充说明：告知用户消息来源（订阅的软件/组件有新版本入库） */
.admin-message-empty-hint {
  display: inline-block;
  margin-top: 6px;
  font-size: 12px;
  color: #c0c6cf;
  line-height: 1.5;
}

.dropdown-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
}
.dropdown-avatar {
  object-fit: cover;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #e8b4bc, #075bd8);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  flex-shrink: 0;
}
.dropdown-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: 1.2;
  min-width: 0;
}
.dropdown-name {
  font-size: 14px;
  font-weight: 600;
  color: #111827;
}
.dropdown-mail {
  font-size: 12px;
  color: #9ca3af;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dropdown-divider {
  height: 1px;
  background: #f3f4f6;
  margin: 0;
}
.dropdown-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 16px;
  font-size: 14px;
  color: #374151;
  text-decoration: none;
  cursor: pointer;
  border: none;
  background: transparent;
  width: 100%;
  text-align: left;
  font-family: inherit;
  transition: background 0.12s;
}
.dropdown-item:hover {
  background: #f9fafb;
}
.dropdown-item svg {
  flex-shrink: 0;
  color: #9ca3af;
}
.dropdown-item--danger {
  color: #dc2626;
}
.dropdown-item--danger svg {
  color: #dc2626;
}
.dropdown-item--danger:hover {
  background: #fef2f2;
}

/* —— 下拉动画 —— */
.dropdown-enter-active {
  transition: all 0.15s ease-out;
}
.dropdown-leave-active {
  transition: all 0.1s ease-in;
}
.dropdown-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
.admin-avatar {
  object-fit: cover;
  border: 1px solid rgba(255,255,255,.9);
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #e8b4bc, #075bd8);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 600;
}
.admin-user-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: 1.2;
}
.admin-user-name {
  font-size: 14px;
  font-weight: 600;
}
.admin-user-mail {
  font-size: 12px;
  color: var(--admin-muted);
}

.admin-content {
  flex: 1;
  min-height: 0;
  padding: 20px 24px 28px;
  overflow: auto;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-y: contain;
}
</style>
