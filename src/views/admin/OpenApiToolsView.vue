<template>
  <div class="governance-tools">
    <svg class="api-icon-defs" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <symbol id="api-sca" viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8m0-12.8-2.8 2.8m-7.2 7.2-2.8 2.8"/><circle cx="12" cy="12" r="4"/></symbol>
      <symbol id="api-vuln" viewBox="0 0 24 24"><path d="M12 3 21 20H3L12 3Z"/><path d="M12 9v5m0 3h.01"/></symbol>
      <symbol id="api-sbom" viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7zM14 3v5h5M4 7v14h11M10 12h6m-6 4h6"/></symbol>
      <symbol id="api-ai" viewBox="0 0 24 24"><path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1"/><circle cx="12" cy="12" r="4"/></symbol>
      <symbol id="api-license" viewBox="0 0 24 24"><path d="M12 3 20 6v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></symbol>
      <symbol id="api-malware" viewBox="0 0 24 24"><path d="M8 8V5m8 3V5M5 12H2m20 0h-3M6 17H3m18 0h-3M9 21v-4m6 4v-4"/><rect x="6" y="8" width="12" height="10" rx="4"/><path d="M9 12h.01m6 0h.01"/></symbol>
      <symbol id="api-search" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></symbol>
      <symbol id="api-report" viewBox="0 0 24 24"><path d="M5 3h9l5 5v13H5zM14 3v5h5M8 13h8m-8 4h8"/></symbol>
    </svg>

    <header class="hero">
      <div>
        <h1>治理工具</h1>
        <p>汇聚在线治理工具与开放接口，覆盖开源软件选型、检测、分析及安全合规场景，赋能研发与治理体系建设。</p>
      </div>
      <div class="hero-stats">
        <div><strong>1</strong><span>在线工具</span></div>
        <div><strong>{{ tools.length }}</strong><span>治理接口</span></div>
      </div>
    </header>

    <div class="tool-view-tabs" role="tablist" aria-label="治理工具类型" @keydown="onTabKeydown">
      <button id="online-tools-tab" type="button" role="tab" :aria-selected="activeTab==='online'" aria-controls="online-tools-panel" :tabindex="activeTab==='online'?0:-1" :class="{active:activeTab==='online'}" @click="activeTab='online'">在线工具</button>
      <button id="api-tools-tab" type="button" role="tab" :aria-selected="activeTab==='api'" aria-controls="api-tools-panel" :tabindex="activeTab==='api'?0:-1" :class="{active:activeTab==='api'}" @click="activeTab='api'">API 接口</button>
    </div>

    <section v-show="activeTab==='online'" id="online-tools-panel" class="section online-section" role="tabpanel" aria-labelledby="online-tools-tab">
      <div class="section-heading">
        <h2 id="online-heading">在线工具</h2>
        <p>平台集成实用工具，满足不同场景下的使用需求，无需安装，点击即可直接使用。</p>
      </div>
      <div class="online-grid">
        <a class="online-card" href="https://cntoss.cn/sbom/analysis" target="_blank" rel="noopener noreferrer">
          <div class="card-heading">
            <span class="tool-icon"><svg aria-hidden="true"><use href="#api-sbom"/></svg></span>
            <span class="badge available">在线</span>
          </div>
          <h3>软件物料清单分析</h3>
          <p>查看历史清单与组件依赖关系，定位许可证风险与漏洞影响范围，支持按组件、许可证与风险等级快速筛选。</p>
          <div class="card-footer">
            <div class="tags"><span>依赖分析</span><span>许可证风险</span><span>漏洞定位</span></div>
            <span class="action">立即使用 ↗</span>
          </div>
        </a>
        <article class="online-card soon-card">
          <div class="card-heading"><span class="tool-icon soon-icon">+</span><span class="badge">敬请期待</span></div>
          <h3>更多在线工具</h3>
          <p>在线能力持续接入中，后续将持续上线更多无需安装的在线工具。</p>
        </article>
      </div>
    </section>

    <section v-show="activeTab==='api'" id="api-tools-panel" class="section api-section" role="tabpanel" aria-labelledby="api-tools-tab">
      <div class="section-heading">
        <h2 id="api-heading">治理能力开放平台 <span class="heading-label">OpenAPI</span></h2>
        <p>提供标准 RESTful API 接口，开放平台数据服务与独立治理检测能力，支持按需集成至研发流水线及企业治理系统。</p>
      </div>
      <div class="catalog">
        <div class="catalog-top">
          <div class="type-tabs" aria-label="接口类型">
            <button v-for="type in types" :key="type" type="button" :class="{active: selectedType === type}" :aria-pressed="selectedType === type" @click="selectedType = type">
              {{ type }} <span>{{ countType(type) }}</span>
            </button>
          </div>
          <div class="search">
            <svg aria-hidden="true"><use href="#api-search"/></svg>
            <input v-model="keyword" aria-label="搜索治理接口" placeholder="搜索接口名称、标签或描述" />
            <button v-if="keyword" type="button" class="clear" aria-label="清空搜索" @click="keyword = ''">×</button>
          </div>
        </div>
        <div class="filter-row">
          <span class="filter-label">能力分类</span>
          <div class="category-options">
            <button v-for="category in categories" :key="category" type="button" :class="{active: selectedCategory === category}" :aria-pressed="selectedCategory === category" @click="selectedCategory = category">{{ category }}</button>
          </div>
        </div>
        <div class="filter-row status-row">
          <span class="filter-label">接入状态</span>
          <div class="category-options">
            <button v-for="status in statuses" :key="status" type="button" :class="{active: selectedStatus === status}" :aria-pressed="selectedStatus === status" @click="selectedStatus = status">{{ status }}</button>
          </div>
          <button v-if="hasFilters" type="button" class="reset" @click="resetFilters">重置筛选</button>
        </div>
      </div>
      <div class="result-line" aria-live="polite">共 <strong>{{ filteredTools.length }}</strong> 项治理接口 <span v-if="hasFilters">（已筛选）</span></div>
      <div v-if="filteredTools.length" class="api-grid">
        <article v-for="tool in filteredTools" :key="tool.id" class="api-card" :class="{'pending-card': tool.pending}">
          <div class="card-heading">
            <span class="tool-icon"><svg aria-hidden="true"><use :href="'#api-' + tool.icon"/></svg></span>
            <span class="card-heading-right"><span v-if="tool.vendor" class="vendor-tag">{{ tool.vendor }}</span><span class="badge" :class="{available: !tool.pending}">{{ tool.pending ? '暂未接入' : '已接入' }}</span></span>
          </div>
          <h3>{{ tool.name }}</h3>
          <div class="metadata">{{ tool.type }} <span>·</span> {{ toolCategories(tool).join(' / ') }}</div>
          <p>{{ tool.desc }}</p>
          <div class="tags"><span v-for="tag in tool.tags" :key="tag">{{ tag }}</span></div>
          <div class="api-footer">
            <button v-if="!tool.pending" class="action" type="button" @click="openDetail(tool)">查看接口详情 <span aria-hidden="true">›</span></button>
            <span v-else class="unavailable">敬请期待</span>
          </div>
        </article>
      </div>
      <div v-else class="empty">
        <span class="tool-icon"><svg aria-hidden="true"><use href="#api-search"/></svg></span>
        <h3>未找到符合条件的接口</h3>
        <p>试试其他关键词，或调整筛选条件。</p>
        <button class="action" type="button" @click="resetFilters">重置筛选</button>
      </div>
    </section>

    <dialog ref="detailDialog" class="detail-dialog" @close="activeTool = null" @click.self="closeDetail">
      <template v-if="activeTool">
        <div class="detail-head">
          <span class="tool-icon"><svg aria-hidden="true"><use :href="'#api-' + activeTool.icon"/></svg></span>
          <button type="button" class="close" aria-label="关闭接口详情" @click="closeDetail">×</button>
        </div>
        <h2>{{ activeTool.name }}</h2>
        <div class="metadata">{{ activeTool.type }} · {{ toolCategories(activeTool).join(' / ') }}</div>
        <div class="detail-body">
          <h3>能力说明</h3><p>{{ activeTool.desc }}</p>
          <h3>能力标签</h3><div class="tags"><span v-if="activeTool.vendor" class="vendor-tag">{{ activeTool.vendor }}</span><span v-for="tag in activeTool.tags" :key="tag">{{ tag }}</span></div>
          <h3>接口文档</h3>
          <p v-if="!hasDoc(activeTool)" class="doc-note">接口文档待补充，请以正式开放接口文档为准。</p>
          <RouterLink v-else class="action" :to="{name:'openapi-doc',params:{docId:activeTool.doc}}" @click="closeDetail">查看接口文档</RouterLink>
        </div>
        <div class="detail-bottom"><button type="button" class="primary" @click="closeDetail">关闭</button></div>
      </template>
    </dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, ref } from 'vue'

const activeTab = ref('online')
function onTabKeydown(event) {
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
  event.preventDefault()
  activeTab.value=event.key==='Home'?'online':event.key==='End'?'api':activeTab.value==='online'?'api':'online'
  event.currentTarget.querySelector('#'+(activeTab.value==='online'?'online-tools-tab':'api-tools-tab'))?.focus()
}

const tools = [
  {
    "id": 1,
    "name": "软件依赖关系查询 API",
    "category": "依赖与物料清单",
    "icon": "sca",
    "tags": [
      "组件识别",
      "许可证合规",
      "依赖树分析"
    ],
    "desc": "提供软件依赖关系查询能力，支持查看软件包的组件依赖树及依赖关系信息。",
    "type": "平台接口",
    "pending": false
  },
  {
    "id": 2,
    "name": "漏洞预警 API",
    "category": "漏洞检测与处置",
    "icon": "vuln",
    "tags": [
      "实时漏洞匹配",
      "风险评分",
      "修复建议"
    ],
    "desc": "基于漏洞数据库实时匹配软件漏洞，支持风险评分、影响范围分析及修复建议。",
    "type": "平台接口",
    "pending": false,
    "doc": "openapi-vuln"
  },
  {
    "id": 3,
    "name": "软件物料清单生成 API",
    "category": "依赖与物料清单",
    "icon": "sbom",
    "tags": [
      "物料清单",
      "多格式导出"
    ],
    "desc": "提供软件物料清单生成能力，支持查看软件物料清单信息并导出文件。",
    "type": "平台接口",
    "pending": false,
    "doc": "openapi-sbom"
  },
  {
    "id": 4,
    "name": "AI 智能选型助手 API",
    "category": "软件信息与选型",
    "icon": "ai",
    "tags": [
      "代码审查",
      "缺陷修复",
      "注释生成"
    ],
    "desc": "集成大语言模型能力，提供代码审查、安全缺陷修复建议及自动化注释生成。",
    "type": "平台接口",
    "pending": false,
    "doc": "openapi-ai"
  },
  {
    "id": 5,
    "name": "开源合规 API",
    "category": "许可证与版权合规",
    "icon": "license",
    "tags": [
      "条款解析",
      "风险评级",
      "合规报告"
    ],
    "desc": "提供开源许可证法律文本解析、合规条款匹配及风险等级评估服务。",
    "type": "平台接口",
    "pending": false,
    "doc": "openapi-license"
  },
  {
    "id": 6,
    "name": "漏洞信息查询 API",
    "category": "漏洞检测与处置",
    "icon": "vuln",
    "tags": [
      "漏洞匹配",
      "风险标记",
      "依赖关联"
    ],
    "desc": "提供软件漏洞信息查询能力，支持查看软件包的已知漏洞、风险等级及相关信息。",
    "type": "平台接口",
    "pending": false
  },
  {
    "id": 7,
    "name": "组件搜索 API",
    "category": "软件信息与选型",
    "icon": "search",
    "tags": [
      "多维检索",
      "版本追踪",
      "依赖查询"
    ],
    "desc": "提供开源组件索引服务，支持按名称、版本、语言等多维度检索。",
    "type": "平台接口",
    "pending": false,
    "doc": "openapi-search"
  },
  {
    "id": 8,
    "name": "软件多版本查询 API",
    "category": "软件信息与选型",
    "icon": "report",
    "tags": [
      "版本管理",
      "多版本支持",
      "版本对比"
    ],
    "desc": "提供软件多版本列表查询能力，支持查看同一软件的多个版本信息及版本差异。",
    "type": "平台接口",
    "pending": false
  },
  {
    "id": 9,
    "name": "开源代码漏洞检测",
    "category": "漏洞检测与处置",
    "icon": "vuln",
    "tags": [
      "安全大模型",
      "源码分析",
      "风险定位"
    ],
    "desc": "由安全大模型驱动，分析开源代码中的潜在漏洞，定位风险代码并提供相关证据。",
    "type": "平台接口",
    "pending": false
  },
  {
    "id": 10,
    "name": "开源代码漏洞验证",
    "category": "漏洞检测与处置",
    "icon": "license",
    "tags": [
      "仓库验证",
      "漏洞确认",
      "证据记录"
    ],
    "desc": "提交源码仓库和待验证问题，查看验证结论及相关证据，帮助判断问题是否成立并确定处置优先级。",
    "type": "平台接口",
    "pending": false
  },
  {
    "id": 11,
    "name": "开源代码漏洞修复",
    "category": "漏洞检测与处置",
    "icon": "ai",
    "tags": [
      "修复建议",
      "补丁生成",
      "代码差异"
    ],
    "desc": "结合漏洞报告和源码给出修复建议，生成补丁后可查看代码差异。",
    "type": "平台接口",
    "pending": false
  },
  {
    "id": 12,
    "name": "签名验证 API",
    "category": "来源与签名验证",
    "icon": "license",
    "tags": [
      "签名验证",
      "SM2/SM3",
      "历史记录"
    ],
    "desc": "支持上传签名压缩包创建校验任务，执行 SM2/SM3 签名验证，并支持查询校验结果与历史记录。",
    "type": "平台接口",
    "pending": false
  },
  {
    "id": 13,
    "name": "基础画像识别工具",
    "category": "软件信息与选型",
    "icon": "report",
    "tags": [
      "版本信息",
      "主语言",
      "开发商"
    ],
    "desc": "上传源码包，自动识别 README、主语言、开发商、发布日期、官网地址与版本描述。帮助团队快速建立候选软件的基础画像。",
    "type": "独立工具接口",
    "pending": false
  },
  {
    "id": 14,
    "name": "版权合规报告工具",
    "category": "许可证与版权合规",
    "icon": "license",
    "tags": [
      "版权声明",
      "归属核查"
    ],
    "desc": "扫描源码中的版权声明，聚合版权持有人并生成版权报告，为开源合规审查提供原文依据。",
    "type": "独立工具接口",
    "pending": false
  },
  {
    "id": 15,
    "name": "千行代码统计工具",
    "category": "软件信息与选型",
    "icon": "report",
    "tags": [
      "代码量统计",
      "千行代码量"
    ],
    "desc": "统计源码包的有效代码总行数（千行），帮助团队评估软件规模及维护成本。",
    "type": "独立工具接口",
    "pending": false
  },
  {
    "id": 16,
    "name": "华为云恶意代码检测工具",
    "category": "安全与内容检测",
    "icon": "malware",
    "tags": [
      "恶意代码检测",
      "后门筛查",
      "多引擎扫描"
    ],
    "desc": "调用华为云引擎扫描源码中的可疑行为，返回恶意类型、文件位置与严重等级。帮助安全人员快速定位并复核问题。",
    "vendor": "华为",
    "type": "独立工具接口",
    "pending": false
  },
  {
    "id": 17,
    "name": "奇安信恶意代码检测工具",
    "category": "安全与内容检测",
    "icon": "malware",
    "tags": [
      "恶意代码检测",
      "后门筛查",
      "投毒风险"
    ],
    "desc": "借助奇安信代码卫士识别源码中的恶意与后门特征，输出风险类型、文件位置及严重程度。为安全复核提供依据。",
    "vendor": "奇安信",
    "type": "独立工具接口",
    "pending": false
  },
  {
    "id": 18,
    "name": "奇安信敏感信息检测工具",
    "category": "安全与内容检测",
    "icon": "license",
    "tags": [
      "敏感信息",
      "硬编码凭证",
      "密钥泄露"
    ],
    "desc": "通过奇安信代码卫士检测引擎，识别源代码中硬编码的账号密码、访问令牌及密钥等敏感信息，排查潜在的信息泄露风险。",
    "vendor": "奇安信",
    "type": "独立工具接口",
    "pending": true
  },
  {
    "id": 19,
    "name": "数美内容安全检查工具",
    "category": "安全与内容检测",
    "icon": "license",
    "tags": [
      "内容安全",
      "违规内容",
      "敏感词检测"
    ],
    "desc": "识别软件中的敏感词及违法违规内容，排查潜在的内容安全风险，保障开源软件内容安全合规。",
    "vendor": "数美",
    "type": "独立工具接口",
    "pending": true
  },
  {
    "id": 20,
    "name": "华科软件成分分析工具",
    "category": "依赖与物料清单",
    "categories": [
      "依赖与物料清单",
      "漏洞检测与处置",
      "许可证与版权合规"
    ],
    "icon": "sca",
    "tags": [
      "组件依赖",
      "漏洞信息",
      "SBOM",
      "许可证"
    ],
    "desc": "调用华科 SCA 引擎，梳理组件依赖关系，识别关联漏洞与许可证信息，生成软件物料清单，帮助掌握软件引入风险。",
    "vendor": "华科 SCA",
    "type": "独立工具接口",
    "pending": false
  },
  {
    "id": 21,
    "name": "链图软件成分分析工具",
    "category": "依赖与物料清单",
    "categories": [
      "依赖与物料清单",
      "漏洞检测与处置",
      "许可证与版权合规"
    ],
    "icon": "sca",
    "tags": [
      "组件依赖",
      "漏洞信息",
      "SBOM",
      "许可证"
    ],
    "desc": "基于链图 SCA 引擎解析组件依赖，提取漏洞与许可证信息并生成 SBOM。辅助团队评估软件引入的合规与安全风险。",
    "vendor": "链图",
    "type": "独立工具接口",
    "pending": false
  },
  {
    "id": 22,
    "name": "贡献者分析工具",
    "category": "软件信息与选型",
    "icon": "search",
    "tags": [
      "贡献者统计",
      "贡献者分布"
    ],
    "desc": "获取贡献者列表与提交统计，返回贡献者国家地区及组织分布，帮助评估社区活跃度与持续维护能力。",
    "type": "独立工具接口",
    "pending": false
  },
  {
    "id": 23,
    "name": "主许可证获取工具",
    "category": "许可证与版权合规",
    "icon": "license",
    "tags": [
      "许可证识别",
      "主许可证"
    ],
    "desc": "识别源码包的主许可证类型，返回许可证名称、类型及详细信息，帮助团队快速确认软件的许可约束。",
    "type": "独立工具接口",
    "pending": false
  }
]
const types = ['全部接口', '平台接口', '独立工具接口']
const categories = ['全部', '软件信息与选型', '依赖与物料清单', '漏洞检测与处置', '安全与内容检测', '许可证与版权合规', '来源与签名验证']
const statuses = ['全部', '已接入', '暂未接入']
const selectedType = ref(types[0])
const selectedCategory = ref(categories[0])
const selectedStatus = ref(statuses[0])
const keyword = ref('')
const activeTool = ref(null)
const detailDialog = ref(null)
const docs = import.meta.glob('../../docs/manual/openapi-*.md')

const hasDoc = tool => !!tool.doc && !!docs['../../docs/manual/' + tool.doc + '.md']
const toolCategories = tool => tool.categories || [tool.category]
const countType = type => type === types[0] ? tools.length : tools.filter(tool => tool.type === type).length
const hasFilters = computed(() => selectedType.value !== types[0] || selectedCategory.value !== categories[0] || selectedStatus.value !== statuses[0] || !!keyword.value.trim())
const filteredTools = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  return tools.filter(tool =>
    (selectedType.value === types[0] || tool.type === selectedType.value) &&
    (selectedCategory.value === categories[0] || toolCategories(tool).includes(selectedCategory.value)) &&
    (selectedStatus.value === statuses[0] || (tool.pending ? '暂未接入' : '已接入') === selectedStatus.value) &&
    (!query || [tool.name, tool.desc, tool.type, toolCategories(tool).join(' '), ...tool.tags].join(' ').toLowerCase().includes(query))
  )
})
function resetFilters() {
  selectedType.value = types[0]
  selectedCategory.value = categories[0]
  selectedStatus.value = statuses[0]
  keyword.value = ''
}
async function openDetail(tool) {
  activeTool.value = tool
  await nextTick()
  detailDialog.value?.showModal()
}
function closeDetail() {
  detailDialog.value?.close()
}
</script>

<style scoped>
.governance-tools { --brand: #005bcb; --muted: #64748b; margin: -24px; padding: 28px 28px 48px; background: #f5f7fa; min-height: calc(100vh - 72px); color: #1e293b; font-family: inherit; }
.api-icon-defs { position: absolute; width: 0; height: 0; overflow: hidden; }
.hero { display: flex; justify-content: space-between; align-items: center; gap: 24px; padding: 28px 32px; margin-bottom: 28px; background: linear-gradient(105deg,#e6f1ff,#f0f6ff 65%,#e8f1ff); border: 1px solid #dbe8fa; border-radius: 12px; }
.hero h1 { font-size: 30px; margin: 0 0 12px; color: #17355e; font-weight: 750; }
.hero p { margin: 0; line-height: 1.75; font-size: 14px; color: #526987; max-width: 720px; }
.hero-stats { display: flex; gap: 24px; flex: 0 0 auto; padding-left: 24px; border-left: 1px solid #c8d9ef; }
.hero-stats div { min-width: 72px; display: grid; gap: 5px; text-align: center; }
.hero-stats strong { color: var(--brand); font-size: 28px; line-height: 1.2; }
.hero-stats span { font-size: 13px; color: #526987; }
.tool-view-tabs{display:flex;gap:28px;border-bottom:1px solid #dce3ec;margin-bottom:24px}
.tool-view-tabs button{border:0;border-bottom:3px solid transparent;background:transparent;color:#64748b;padding:12px 2px;font:inherit;font-size:15px;cursor:pointer}
.tool-view-tabs button.active{border-bottom-color:var(--brand);color:var(--brand);font-weight:600}
.tool-view-tabs button:hover{color:var(--brand)}
.section { margin: 0 0 32px; }
.section-heading { margin-bottom: 17px; }
.section-heading h2 { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 21px; font-weight: 700; margin: 0 0 8px; }
.section-heading h2::before { content: ''; width: 4px; height: 20px; border-radius: 2px; background: var(--brand); }
.section-heading p { color: var(--muted); font-size: 14px; line-height: 1.65; margin: 0; }
.heading-label { color: var(--brand); font-size: 12px; font-weight: 600; background: #e7f0fc; padding: 4px 9px; border-radius: 4px; }
.online-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 16px; }
.online-card, .api-card { min-width: 0; padding: 20px; background: white; border: 1px solid #e1e7ef; border-radius: 10px; display: flex; flex-direction: column; gap: 12px; color: inherit; text-decoration: none; }
.online-card:hover, .api-card:not(.pending-card):hover { border-color: #a7c8f1; box-shadow: 0 4px 15px #005bcb0a; }
.soon-card { background: #f9fbfd; border: 1px dashed #cdd7e4; color: #66758a; }
.soon-card:hover { border-color: #cdd7e4; box-shadow: none; }
.card-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.card-heading-right { display: flex; align-items: center; gap: 8px; }
.tool-icon { width: 42px; height: 42px; flex: 0 0 42px; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; color: var(--brand); background: #eaf2ff; }
.tool-icon svg, .search svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
.soon-icon { background: #eef2f6; color: #94a3b8; font-size: 27px; }
.badge { font-size: 12px; color: #718096; background: #f1f4f7; border-radius: 4px; padding: 4px 8px; white-space: nowrap; }
.badge.available { color: #19824f; background: #eaf7ef; }
.online-card h3, .api-card h3 { font-size: 16px; line-height: 1.5; margin: 0; font-weight: 650; }
.online-card p, .api-card p { color: #536277; font-size: 14px; line-height: 1.7; margin: 0; flex: 1; }
.card-footer { margin-top: 4px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.tags { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.tags span { padding: 3px 7px; border-radius: 4px; background: #f0f4f9; color: #56677d; font-size: 12px; line-height: 1.5; }
.tags span.vendor-tag { color: var(--brand); background: #e7f0fc; font-weight: 600; }
.action, .reset { border: 0; padding: 0; background: transparent; text-decoration: none; color: var(--brand); font-size: 13px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.action:hover, .reset:hover { text-decoration: underline; }
.catalog { background: #fff; border: 1px solid #e1e7ef; border-radius: 10px; padding: 0 20px 14px; }
.catalog-top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; border-bottom: 1px solid #e7edf4; }
.type-tabs { display: flex; flex-wrap: wrap; gap: 22px; }
.type-tabs button { border: 0; border-bottom: 2px solid transparent; color: #526174; background: none; padding: 18px 2px 15px; font-size: 14px; cursor: pointer; font-weight: 500; }
.type-tabs button.active { color: var(--brand); font-weight: 650; border-bottom-color: var(--brand); }
.type-tabs button span { font-size: 12px; background: #eff3f8; border-radius: 4px; padding: 2px 5px; margin-left: 4px; }
.type-tabs button.active span { background: #e7f0fd; }
.search { display: flex; align-items: center; gap: 8px; border: 1px solid #dce3ec; border-radius: 6px; padding: 8px 10px; width: min(100%, 280px); }
.search:focus-within { border-color: var(--brand); }
.search svg { width: 17px; height: 17px; color: #8493a7; }
.search input { border: 0; outline: none; min-width: 0; flex: 1; font-size: 13px; color: #26354a; background: transparent; }
.search input::placeholder { color: #8794a6; }
.clear, .close { border: 0; background: transparent; color: #64748b; cursor: pointer; font-size: 22px; line-height: 1; padding: 0 4px; }
.filter-row { display: flex; align-items: flex-start; gap: 14px; padding-top: 14px; }
.filter-label { color: #66758a; font-size: 13px; line-height: 30px; white-space: nowrap; }
.category-options { display: flex; flex-wrap: wrap; gap: 6px 8px; }
.category-options button { border: 1px solid transparent; padding: 6px 10px; border-radius: 5px; color: #526174; background: transparent; font-size: 13px; cursor: pointer; }
.category-options button.active { color: var(--brand); border-color: #d5e5fc; background: #edf4ff; font-weight: 600; }
.category-options button:hover { color: var(--brand); }
.status-row { align-items: center; }
.reset { margin-left: auto; }
.result-line { margin: 17px 0 12px; font-size: 13px; color: #64748b; }
.result-line strong { color: var(--brand); }
.api-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 16px; }
.api-card { gap: 10px; }
.metadata { color: #75859a; font-size: 12px; line-height: 1.5; }
.metadata span { padding: 0 4px; }
.api-footer { border-top: 1px solid #edf0f4; padding-top: 12px; margin-top: 5px; display: flex; justify-content: flex-end; }
.unavailable { color: #8391a2; font-size: 13px; }
.pending-card .tool-icon { background: #f0f3f6; color: #8a98ab; }
.empty { text-align: center; border: 1px solid #e1e7ef; background: white; border-radius: 10px; padding: 48px 16px; }
.empty h3 { font-size: 17px; margin: 12px 0 8px; }.empty p { font-size: 14px; color: var(--muted); }
.detail-dialog { width: min(500px, calc(100vw - 32px)); max-height: calc(100vh - 40px); border: 1px solid #e1e7ef; border-radius: 12px; padding: 24px; color: #1e293b; background: #fff; }
.detail-dialog::backdrop { background: #17263b66; }
.detail-head { display: flex; align-items: center; justify-content: space-between; }
.detail-dialog h2 { font-size: 22px; margin: 14px 0 8px; }
.detail-body { border-top: 1px solid #e1e7ef; margin-top: 20px; }
.detail-body h3 { font-size: 14px; margin: 18px 0 8px; }.detail-body p { font-size: 14px; color: #536277; line-height: 1.7; margin: 0; }
.detail-bottom { display: flex; justify-content: flex-end; margin-top: 28px; }
.primary { background: var(--brand); border: 0; color: white; border-radius: 6px; padding: 9px 20px; cursor: pointer; }
button:focus-visible, a:focus-visible { outline: 2px solid var(--brand); outline-offset: 3px; }
@media (max-width: 1200px) { .online-grid,.api-grid { grid-template-columns: repeat(2,minmax(0,1fr)); } }
@media (max-width: 760px) { .governance-tools { padding: 18px; }.hero { padding: 20px; flex-direction: column; align-items: flex-start; }.hero-stats { padding-left: 0; border: 0; }.online-grid,.api-grid { grid-template-columns: minmax(0,1fr); }.catalog-top { padding-bottom: 12px; }.type-tabs { gap: 12px; }.filter-row { gap: 8px; }.reset { margin-left: 0; } }
</style>
