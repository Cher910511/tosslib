import { createRouter, createWebHistory } from 'vue-router'
import AppShell from '../layouts/AppShell.vue'
import AdminShell from '../layouts/AdminShell.vue'
import HomeView from '../views/HomeView.vue'
import WorkbenchView from '../views/WorkbenchView.vue'
import DataScreenView from '../views/analytics/DataScreenView.vue'
import RegulatorScreenView from '../views/analytics/RegulatorScreenView.vue'
import RegulatorScreenViewV2 from '../views/analytics/RegulatorScreenViewV2.vue'
import MaintenanceView from '../views/MaintenanceView.vue'
import ReportTablesView from '../views/analytics/report/ReportTablesView.vue'
import SoftwareHomeView from '../views/software/SoftwareHomeView.vue'
import SoftwareLibraryView from '../views/software/SoftwareLibraryView.vue'
import SoftwareDetailView from '../views/software/SoftwareDetailView.vue'
import SoftwareManageView from '../views/software/SoftwareManageView.vue'
import SoftwareVersionView from '../views/software/SoftwareVersionView.vue'
import SoftwareScanView from '../views/software/SoftwareScanView.vue'
import ScanResultView from '../views/software/ScanResultView.vue'
import SignatureVerifyView from '../views/software/SignatureVerifyView.vue'
import DetectionReportView from '../views/software/DetectionReportView.vue'
import ScanDetailsView from '../views/software/ScanDetailsView.vue'
import SoftwareApprovalView from '../views/software/SoftwareApprovalView.vue'
import VersionTrainTreeView from '../views/version-train/VersionTrainTreeView.vue'
import VersionTrainReleaseView from '../views/version-train/VersionTrainReleaseView.vue'
import PatchPlanView from '../views/version-train/PatchPlanView.vue'
import ComponentLibraryView from '../views/component-lib/ComponentLibraryView.vue'
import ComponentDetailView from '../views/component-lib/ComponentDetailView.vue'
import CodeAssistantView from '../views/assistant/CodeAssistantView.vue'
import AdminGovernanceView from '../views/admin/AdminGovernanceView.vue'
import AdminGovernanceStepsView from '../views/admin/AdminGovernanceStepsView.vue'
import AdminGovernanceLegacyView from '../views/admin/governance-legacy/AdminGovernanceLegacyView.vue'
import AdminGovernanceNewView from '../views/admin/governance-new/AdminGovernanceNewView.vue'
import AdminGovernanceLatestView from '../views/admin/governance-latest/AdminGovernanceLatestView.vue'
import BaselineReviewView from '../views/admin/governance-latest/BaselineReviewView.vue'
import GovScanDetailView from '../views/software/GovScanDetailView.vue'
import ComponentGovernanceView from '../views/admin/governance-components/ComponentGovernanceView.vue'
import AdminGovernanceComponentsView from '../views/admin/governance-components/AdminGovernanceComponentsView.vue'
import ComponentTaskView from '../views/admin/governance-components/ComponentTaskView.vue'
import AdminGovernanceDetail from '../views/admin/AdminGovernanceDetail.vue'
import MyGovernanceTasksView from '../views/admin/MyGovernanceTasksView.vue'
import WarehouseApprovalView from '../views/admin/WarehouseApprovalView.vue'
import PermissionSettingsView from '../views/admin/PermissionSettingsView.vue'
import VulnerabilityAlertView from '../views/admin/VulnerabilityAlertView.vue'
import SendAlertHistoryView from '../views/admin/SendAlertHistoryView.vue'
import OpenApiToolsView from '../views/admin/OpenApiToolsView.vue'
import BoardsPage from '../views/admin/report/BoardsPage.vue'
import OpenApiDocView from '../views/admin/OpenApiDocView.vue'
import ApiKeyManageView from '../views/admin/ApiKeyManageView.vue'
import ToolsetView from '../views/admin/ToolsetView.vue'
import SbomToolLayout from '../views/admin/sbom/SbomToolLayout.vue'
import SbomGenerateView from '../views/admin/sbom/SbomGenerateView.vue'
import SbomAnalysisView from '../views/admin/sbom/SbomAnalysisView.vue'
import MalwareToolLayout from '../views/admin/sbom/MalwareToolLayout.vue'
import MalwareAnalysisView from '../views/admin/sbom/MalwareAnalysisView.vue'
import PersonalSettingsView from '../views/admin/PersonalSettingsView.vue'
import StandardBuildView from '../views/standard/StandardBuildView.vue'
import IntelVulnView from '../views/intel/IntelVulnView.vue'
import IntelOpiView from '../views/intel/IntelOpiView.vue'
import UserManualView from '../views/manual/UserManualView.vue'
import AuthView from '../views/auth/AuthView.vue'
import InviteRegisterView from '../views/auth/InviteRegisterView.vue'
import OrgListView from '../views/org/OrgListView.vue'
import OrgDetailView from '../views/org/OrgDetailView.vue'
import InboundRequestView from '../views/software/InboundRequestView.vue'
import FeedbackAuditView from '../views/admin/FeedbackAuditView.vue'
import InspectionSoftwareDetailView from '../views/admin/InspectionSoftwareDetailView.vue'
import GovernanceInspectionView from '../views/admin/GovernanceInspectionView.vue'
import InspectionRequestView from '../views/admin/InspectionRequestView.vue'
import ExternalScanImportView from '../views/admin/ExternalScanImportView.vue'
import { DETAIL_LANG_KEYS } from '../data/componentDetailLang.js'

const legacyLangDetailRedirects = DETAIL_LANG_KEYS.map((key) => ({
  path: `components/detail/${key}`,
  redirect: { name: 'component-detail', params: { id: 'vertx-web-sstore-cookie' } },
}))

const routes = [
  {path:'/login',name:'auth-login',component:AuthView,meta:{title:'登录'}},
  {path:'/register',name:'auth-register',component:AuthView,meta:{title:'注册账号'}},
  {path:'/forgot-password',name:'auth-reset',component:AuthView,meta:{title:'找回密码'}},
  /* 登录后默认进入「工作台」（按当前用户角色渲染普通成员/库主视图） */
  { path: '/', redirect: '/software/workbench' },
  {
    path: '/dash',
    component: AppShell,
    children: [
      { path: '', name: 'home', component: HomeView },
      { path: 'analytics/screen', name: 'analytics-screen', component: DataScreenView },
      { path: 'analytics/report', name: 'report-tables', component: ReportTablesView },
      { path: 'analytics/report/visual', redirect: { name: 'analytics-screen' } },
    ],
  },
  /* 兼容旧书签：根路径下曾使用的 analytics 地址 */
  { path: '/analytics/screen', redirect: { name: 'analytics-screen' } },
  { path: '/analytics/report', redirect: { name: 'report-tables' } },
  { path: '/analytics/report/visual', redirect: { name: 'analytics-screen' } },
  {
    path: '/software',
    component: AdminShell,
    children: [
      {
        path: 'workbench',
        name: 'workbench',
        component: WorkbenchView,
        meta: { adminTitle: '工作台' },
      },
      {
        path: 'home',
        name: 'software-home',
        component: SoftwareHomeView,
        meta: { adminTitle: '首页' },
      },
      {
        path: 'library',
        name: 'software-library',
        component: SoftwareLibraryView,
        meta: { adminTitle: '软件库' },
      },
      {
        path: 'components',
        name: 'component-library',
        component: ComponentLibraryView,
        meta: { adminTitle: '组件库' },
      },
      {
        path: 'assistant',
        name: 'code-assistant',
        component: CodeAssistantView,
        meta: { adminTitle: 'AI 助手' },
      },
      {
        path: 'components/detail',
        redirect: { name: 'component-detail', params: { id: 'vertx-web-sstore-cookie' } },
      },
      ...legacyLangDetailRedirects,
      {
        path: 'components/detail/:id',
        name: 'component-detail',
        component: ComponentDetailView,
        meta: {
          adminTitle: '组件详情',
          isComponentDetail: true,
        },
      },
      {
        path: 'detail',
        name: 'software-detail',
        component: SoftwareDetailView,
        meta: { adminTitle: '软件详情' },
      },
      {
        path: 'manage',
        name: 'software-manage',
        component: SoftwareManageView,
        meta: { adminTitle: '软件管理' },
      },
      {
        path: 'manage/version/:softwareId',
        name: 'software-version',
        component: SoftwareVersionView,
        meta: { adminTitle: '版本详情' },
      },
      {
        path: 'scan',
        name: 'software-scan',
        component: SoftwareScanView,
        meta: { adminTitle: '软件扫描' },
      },
      {
        path: 'scan/result',
        name: 'scan-result',
        component: ScanResultView,
        meta: { adminTitle: '扫描结果' },
      },
      {
        path: 'signature-verify',
        name: 'signature-verify',
        component: SignatureVerifyView,
        meta: { adminTitle: '签名验证' },
      },
      {
        path: 'detection-report',
        name: 'detection-report',
        component: DetectionReportView,
        meta: { adminTitle: '检测报告' },
      },
      {
        path: 'manage/approval',
        name: 'software-approval',
        component: SoftwareApprovalView,
        meta: { adminTitle: '软件出入库' },
      },
      // ==================== 组织管理 ====================
      {
        path: 'org',
        name: 'org-list',
        component: OrgListView,
        meta: { adminTitle: '组织管理' },
      },
      {
        path: 'org/:orgId',
        name: 'org-detail',
        component: OrgDetailView,
        meta: { adminTitle: '组织详情' },
      },
      // ==================== 软件入库需求反馈 ====================
      {
        path: 'feedback/inbound-request',
        name: 'inbound-request',
        component: InboundRequestView,
        meta: { adminTitle: '软件入库需求反馈' },
      },
      // ==================== 反馈与审核（后台管理） ====================
      {
        path: 'feedback-audit',
        name: 'feedback-audit',
        component: FeedbackAuditView,
        meta: { adminTitle: '反馈与审核' },
      },
      // ==================== OpenAPI ====================
      {
        path: 'openapi-tools',
        name: 'openapi-tools',
        component: OpenApiToolsView,
        meta: { adminTitle: '治理工具' },
      },
      {
        path: 'openapi-doc/:docId?',
        name: 'openapi-doc',
        component: OpenApiDocView,
        meta: { adminTitle: 'OpenAPI 文档' },
      },
      {
        path: 'api-keys',
        name: 'api-keys',
        component: ApiKeyManageView,
        meta: { adminTitle: '密钥管理' },
      },
      // ==================== 研发工具 ====================
      {
        path: 'toolset',
        name: 'toolset',
        component: ToolsetView,
        meta: { adminTitle: '研发工具' },
      },
      // 研发工具 · 软件物料清单扫描（SBOM）
      {
        path: 'toolset/sbom',
        component: SbomToolLayout,
        meta: { adminTitle: '软件物料清单扫描' },
        children: [
          {
            path: '',
            redirect: { name: 'sbom-generate' },
          },
          {
            path: 'generate',
            name: 'sbom-generate',
            component: SbomGenerateView,
            meta: { adminTitle: '软件物料清单扫描' },
          },
          {
            path: 'analysis',
            name: 'sbom-analysis',
            component: SbomAnalysisView,
            meta: { adminTitle: '扫描结果' },
          },
        ],
      },
      // 工具集 · 在线工具：奇安信恶意代码检测
      {
        path: 'toolset/malware',
        component: MalwareToolLayout,
        meta: { adminTitle: '奇安信恶意代码检测' },
        children: [
          {
            path: '',
            redirect: { name: 'malware-upload' },
          },
          {
            path: 'upload',
            name: 'malware-upload',
            component: MalwareAnalysisView,
            meta: { adminTitle: '上传检测' },
          },
          {
            path: 'history',
            name: 'malware-history',
            component: MalwareAnalysisView,
            meta: { adminTitle: '历史记录' },
          },
        ],
      },
      // ==================== 数据看板 ====================
      {
        path: 'board',
        name: 'board',
        component: BoardsPage,
        meta: { adminTitle: '数据看板' },
      },
      // ==================== 个人设置 ====================
      {
        path: 'personal-settings',
        name: 'personal-settings',
        component: PersonalSettingsView,
        meta: { adminTitle: '个人设置' },
      },
      // ==================== 指标配置 ====================
      {
        path: 'standard-build',
        name: 'standard-build',
        component: StandardBuildView,
        meta: { adminTitle: '指标配置' },
      },
      // ==================== 版本火车 ====================
      {
        path: 'version-train-tree',
        name: 'version-train-tree',
        component: VersionTrainTreeView,
        meta: { adminTitle: '版本火车信息树' },
      },
      {
        path: 'version-train-release',
        name: 'version-train-release',
        component: VersionTrainReleaseView,
        meta: { adminTitle: '版本火车发车' },
      },
      {
        path: 'inspection-detail',
        name: 'inspection-software-detail',
        component: InspectionSoftwareDetailView,
        meta: { adminTitle: '软件详情' },
      },
      {
        path: 'governance-inspection',
        name: 'governance-inspection',
        component: GovernanceInspectionView,
        meta: { adminTitle: '治理巡检' },
      },
      {
        path: 'inspection-approval',
        name: 'inspection-approval',
        component: WarehouseApprovalView,
        props: { inspectionMode: true },
        meta: { adminTitle: '更新审批' },
      },
      {path:'inspection-request',name:'inspection-request',component:InspectionRequestView,meta:{adminTitle:'巡检需求'}},
      {
        path: 'patch-plan',
        name: 'patch-plan',
        component: PatchPlanView,
        meta: { adminTitle: '软件出入库' },
      },
      {
        path: 'scan-details',
        name: 'scan-details',
        component: ScanDetailsView,
        meta: { adminTitle: '扫描明细' },
      },
      {
        path: 'external-scan-import',
        name: 'external-scan-import',
        component: ExternalScanImportView,
        meta: { adminTitle: '外部扫描结果上传' },
      },
      {
        path: 'vulnerability-alert',
        name: 'vulnerability-alert',
        component: VulnerabilityAlertView,
        meta: { adminTitle: '漏洞预警' },
      },
      {
        path: 'send-alert-history',
        name: 'send-alert-history',
        component: SendAlertHistoryView,
        meta: { adminTitle: '预警发送历史' },
      },
      // ==================== 软件治理 ====================
      {
        path: 'admin-flow',
        name: 'admin-gov',
        component: AdminGovernanceView,
        meta: { adminTitle: '软件治理' },
      },
      {
        path: 'admin-flow/:id',
        name: 'admin-gov-detail',
        component: AdminGovernanceDetail,
        meta: { adminTitle: '软件详情' },
      },
      // 软件治理（历史五步版：软件获取 / 引入选型 / 软件技术评估 / 治理成果验收 / 软件入库）
      {
        path: 'admin-flow-steps',
        name: 'admin-gov-steps',
        component: AdminGovernanceStepsView,
        meta: { adminTitle: '软件治理（五步版）' },
      },
      // 软件治理（旧版留档：扫描配置仅三类下拉 —— SCA / 版权 / 恶意代码）
      {
        path: 'admin-flow-steps-legacy',
        name: 'admin-gov-steps-legacy',
        component: AdminGovernanceLegacyView,
        meta: { adminTitle: '软件治理（三类扫描）' },
      },
      // 软件治理（新需求版：基于三类扫描另开一版，供新需求迭代）
      {
        path: 'admin-flow-steps-new',
        name: 'admin-gov-steps-new',
        component: AdminGovernanceNewView,
        meta: { adminTitle: '软件治理（回退）' },
      },
      // 软件治理（最新版：五步版 12 节点扫描的新副本，独立迭代）
      {
        path: 'admin-flow-steps-latest',
        name: 'admin-gov-steps-latest',
        component: AdminGovernanceLatestView,
        meta: { adminTitle: '软件治理（最新版）' },
      },
      // 软件扫描详情（治理软件视角，可展开基线核查侧栏）
      {
        path: 'gov-scan-detail',
        name: 'gov-scan-detail',
        component: GovScanDetailView,
        meta: { adminTitle: '软件扫描详情' },
      },
      // 软件治理（组件入库）：复制最新版治理流程，在流程内选择组件入库
      {
        path: 'admin-components-flow',
        name: 'admin-gov-components-flow',
        component: AdminGovernanceComponentsView,
        meta: { adminTitle: '软件治理（组件入库）' },
      },
      // 组件治理任务（全局共享，跨软件查看组件治理进度）
      {
        path: 'admin-component-tasks',
        name: 'admin-component-tasks',
        component: ComponentTaskView,
        meta: { adminTitle: '组件治理' },
      },
      // 组件选择与治理任务（从扫描详情页进入）
      {
        path: 'admin-components',
        name: 'admin-gov-components',
        component: ComponentGovernanceView,
        meta: { adminTitle: '组件选择（组件入库）' },
      },
      // 基线核查：左侧判定、右侧查看扫描详情
      {
        path: 'gov-baseline',
        name: 'gov-baseline-review',
        component: BaselineReviewView,
        meta: { adminTitle: '基线核查' },
      },
      // 审批入库（平台管理员审核库主提交的软件）
      {
        path: 'warehouse-approval',
        name: 'warehouse-approval',
        component: WarehouseApprovalView,
        meta: { adminTitle: '审批入库' },
      },
      // 权限设置（平台管理员维护成员角色与功能权限矩阵）
      {
        path: 'permission-settings',
        name: 'permission-settings',
        component: PermissionSettingsView,
        meta: { adminTitle: '权限设置' },
      },
      // 我的待治理清单（库主在软件治理下查看分配清单）
      {
        path: 'my-governance-tasks',
        name: 'my-governance-tasks',
        component: MyGovernanceTasksView,
        meta: { adminTitle: '我的待治理清单' },
      },
      // ==================== 安全情报中心 ====================
      {
        path: 'intel-vuln',
        name: 'intel-vuln',
        component: IntelVulnView,
        meta: { adminTitle: '漏洞库' },
      },
      {
        path: 'intel-opi',
        name: 'intel-opi',
        component: IntelOpiView,
        meta: { adminTitle: '舆情库' },
      },
      { path: '', redirect: { name: 'software-home' } },
    ],
  },
  {
    path: '/software/manual/:docId?',
    name: 'user-manual',
    component: UserManualView,
    meta: { title: '使用手册' },
  },
  /* 邀请注册：被邀请人通过邀请链接自助注册（独立于后台布局，无需登录） */
  {
    path: '/invite/:token',
    name: 'invite-register',
    component: InviteRegisterView,
    meta: { title: '组织邀请注册' },
  },
  /* 态势综合分析大屏：独立于后台布局（全屏 1920×1080 等比缩放），
     与旧大屏 /dash（HomeView）并存，互不影响 */
  {
    path: '/screen/regulator',
    name: 'regulator-screen',
    component: RegulatorScreenView,
    meta: { title: '态势综合分析' },
  },
  /* 态势综合分析 V2：在 V1 基础上调整模块结构——
     去掉「最新数据动态」，把「漏洞风险等级分布」改为堆叠图并移到资产总览下方。
     V1 保留不动，两者并存互不影响。 */
  {
    path: '/screen/regulator-v2',
    name: 'regulator-screen-v2',
    component: RegulatorScreenViewV2,
    meta: { title: '态势综合分析 V2' },
  },
  /* 系统维护升级页：流水线发版期间对外展示，独立于后台布局（无侧边栏/顶栏），
     不依赖登录态与任何接口，静态页面 */
  {
    path: '/maintenance',
    name: 'maintenance',
    component: MaintenanceView,
    meta: { title: '系统维护升级中' },
  },
]

export const router = createRouter({
  // 与 vite.config base 一致（GitHub Pages 子路径部署必需）
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})
