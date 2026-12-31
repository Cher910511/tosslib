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
      <symbol id="api-connect" viewBox="0 0 24 24"><path d="m8 3 3 3-5 5-3-3m10 13-3-3 5-5 3 3M2 12l3-3m7-7-3 3m3 17 3-3m7-7-3 3M8 8l8 8M6 14l4 4M14 6l4 4"/></symbol>
      <symbol id="api-wrench" viewBox="0 0 24 24"><path d="M20.8 3.2a6 6 0 0 1-7.3 8.4l-8.1 8.1a2.1 2.1 0 0 1-3-3l8.1-8.1A6 6 0 0 1 19 1.3l-4 4 3 3 4-4"/></symbol>
      <symbol id="api-puzzle" viewBox="0 0 24 24"><path d="M4 5h5V3a3 3 0 0 1 6 0v2h5v6h2a3 3 0 0 1 0 6h-2v5H4v-6h3a3 3 0 0 0 0-6H4V5Z"/></symbol>
    </svg>

    <header class="hero">
      <img class="hero-element" src="/images/governance-tools/element.png" alt="" aria-hidden="true">
      <div class="hero-content">
        <h1>治理工具</h1>
        <p>汇聚在线治理工具与开放接口，覆盖开源软件选型、检测、分析及安全合规场景，赋能研发与治理体系建设。</p>
        <div class="hero-stats">
          <span>在线工具<span class="stat-number">{{ onlineTools.length }}</span></span>
          <span>治理接口<span class="stat-number">{{ tools.length }}</span></span>
        </div>
      </div>
    </header>

    <div class="tool-view-tabs" role="tablist" aria-label="治理工具类型" @keydown="onTabKeydown">
      <button id="api-tools-tab" type="button" role="tab" :aria-selected="activeTab==='api'" aria-controls="api-tools-panel" :tabindex="activeTab==='api'?0:-1" :class="{active:activeTab==='api'}" @click="activeTab='api'">
        <span class="view-icon api-view-icon"><svg aria-hidden="true"><use href="#api-wrench"/></svg></span>
        <span class="view-copy"><strong>API接口丨治理能力开放平台</strong><small>开放平台数据服务与独立治理检测，支持按需集成至研发流水线及企业治理系统。</small></span>
      </button>
      <button id="online-tools-tab" type="button" role="tab" :aria-selected="activeTab==='online'" aria-controls="online-tools-panel" :tabindex="activeTab==='online'?0:-1" :class="{active:activeTab==='online'}" @click="activeTab='online'">
        <span class="view-icon online-view-icon"><svg aria-hidden="true"><use href="#api-puzzle"/></svg></span>
        <span class="view-copy"><strong>在线工具</strong><small>平台集成实用工具，满足不同场景下的使用需求，无需安装，点击即可直接使用。</small></span>
      </button>
    </div>

    <section v-show="activeTab==='api'" id="api-tools-panel" class="api-section" role="tabpanel" aria-labelledby="api-tools-tab">
      <div class="catalog">
        <div class="category-tabs" aria-label="能力分类">
          <button v-for="category in categories" :key="category" type="button" :class="{active: selectedCategory === category}" :aria-pressed="selectedCategory === category" @click="selectedCategory = category">{{ category }}</button>
        </div>
        <div class="filter-row">
          <select v-model="selectedType" aria-label="接口类型">
            <option v-for="type in types" :key="type">{{ type }}</option>
          </select>
          <button type="button" class="reset" @click="resetFilters">重置</button>
          <label class="search">
            <svg aria-hidden="true"><use href="#api-search"/></svg>
            <input v-model="keyword" aria-label="搜索治理接口" placeholder="请输入接口名称进行搜索">
            <button v-if="keyword" type="button" class="clear" aria-label="清空搜索" @click="keyword = ''">×</button>
          </label>
        </div>
      </div>
      <p class="sr-only" aria-live="polite">共 {{ filteredTools.length }} 项治理接口</p>
      <div v-if="filteredTools.length" class="api-grid">
        <article v-for="tool in filteredTools" :key="tool.id" class="api-card" :class="{ 'is-pending': tool.pending }">
          <span class="tool-icon"><svg aria-hidden="true"><use href="#api-connect"/></svg></span>
          <div class="card-title"><h3>{{ tool.name }}</h3><span v-if="tool.vendor" class="vendor-tag">{{ tool.vendor }}</span></div>
          <div class="tags"><span v-for="tag in tool.tags" :key="tag">{{ tag }}</span></div>
          <p>{{ tool.desc }}</p>
          <button v-if="!tool.pending" class="card-entry" type="button" :aria-label="'查看' + tool.name" @click="openDetail(tool)"><span>查看详情</span></button>
          <span v-else class="pending-label">即将上线</span>
        </article>
      </div>
      <div v-else class="empty">
        <svg aria-hidden="true"><use href="#api-search"/></svg>
        <h3>未找到符合条件的接口</h3>
        <p>试试其他关键词，或调整筛选条件。</p>
        <button class="primary" type="button" @click="resetFilters">重置筛选</button>
      </div>
    </section>

    <section v-show="activeTab==='online'" id="online-tools-panel" class="online-section" role="tabpanel" aria-labelledby="online-tools-tab">
      <div class="online-grid">
        <RouterLink v-for="tool in onlineTools" :key="tool.route" class="online-card" :to="{name:tool.route}">
          <div class="online-card-heading">
            <span class="tool-icon"><svg aria-hidden="true"><use :href="tool.icon"/></svg></span>
            <h3>{{ tool.name }}</h3>
          </div>
          <p>{{ tool.desc }}</p>
          <div class="card-footer">
            <div class="tags"><span v-for="tag in tool.tags" :key="tag">{{ tag }}</span></div>
            <span class="online-entry">进入</span>
          </div>
        </RouterLink>
        <article class="online-card soon-card">
          <div class="online-card-heading"><span class="tool-icon soon-icon">＋</span><h3>更多在线工具</h3></div>
          <p>在线能力持续接入中，后续将陆续上线更多无需安装的在线工具。</p>
          <div class="card-footer"><div class="tags"><span>敬请期待</span></div></div>
        </article>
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

/** 在线工具：点击进入对应工具页（左侧保留工具侧边栏） */
const onlineTools = [
  {
    route: 'sbom-generate',
    icon: '#api-sbom',
    name: 'DeepSBOM 软件物料清单扫描',
    desc: '上传源码包，自动解析依赖关系并生成符合 SPDX / CycloneDX 标准的软件物料清单，支持多格式导出、许可证分析与漏洞查看。',
    tags: ['SPDX', 'CycloneDX', '多格式导出'],
  },
  {
    route: 'malware-upload',
    icon: '#api-malware',
    name: '奇安信恶意代码检测',
    desc: '借助奇安信代码卫士扫描源码中的恶意与后门特征，输出风险类型、文件位置及严重程度，支持按风险等级与命中规则复核。',
    tags: ['恶意代码检测', '后门筛查', '投毒风险'],
  },
]

const activeTab = ref('api')
function onTabKeydown(event) {
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
  event.preventDefault()
  activeTab.value=event.key==='Home'?'api':event.key==='End'?'online':activeTab.value==='api'?'online':'api'
  event.currentTarget.querySelector('#'+(activeTab.value==='api'?'api-tools-tab':'online-tools-tab'))?.focus()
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
const selectedType = ref(types[0])
const selectedCategory = ref(categories[0])
const keyword = ref('')
const activeTool = ref(null)
const detailDialog = ref(null)
const docs = import.meta.glob('../../docs/manual/openapi-*.md')

const hasDoc = tool => !!tool.doc && !!docs['../../docs/manual/' + tool.doc + '.md']
const toolCategories = tool => tool.categories || [tool.category]
const countType = type => type === types[0] ? tools.length : tools.filter(tool => tool.type === type).length
const hasFilters = computed(() => selectedType.value !== types[0] || selectedCategory.value !== categories[0] || !!keyword.value.trim())
const filteredTools = computed(() => {
  const query = keyword.value.trim().toLowerCase()
  return tools.filter(tool =>
    (selectedType.value === types[0] || tool.type === selectedType.value) &&
    (selectedCategory.value === categories[0] || toolCategories(tool).includes(selectedCategory.value)) &&
    (!query || [tool.name, tool.desc, tool.type, toolCategories(tool).join(' '), ...tool.tags].join(' ').toLowerCase().includes(query))
  )
})
function resetFilters() {
  selectedType.value = types[0]
  selectedCategory.value = categories[0]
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
.governance-tools { overflow-x: clip; --brand: #005bcb; color: #17191c; padding: 0 28px 48px; min-height: calc(100vh - 120px); }
.api-icon-defs, .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
.hero { position: relative; min-height: 290px; display: flex; align-items: flex-start; padding-top: 30px; isolation: isolate; }
.hero-element { position: absolute; right: -52px; top: -32px; width: 59%; max-width: 642px; height: auto; pointer-events: none; z-index: -1; }
.hero-content { width: 58%; position: relative; }
.hero h1 { display: inline-block; margin: 0 0 22px; font-size: 32px; font-weight: 700; letter-spacing: 1px; background: linear-gradient(105deg, #354bff 10%, #7146d2 55%, #ec2c6a 100%); background-clip: text; -webkit-text-fill-color: transparent; }
.hero p { max-width: 640px; margin: 0; font-size: 15px; line-height: 1.7; }
.hero-stats { display: flex; flex-wrap: wrap; gap: 24px; margin-top: 34px; }
.hero-stats > span { padding: 7px 16px; border-radius: 8px; color: #5035f4; background: linear-gradient(110deg, #dfe4fb, #f5dfe6); font-size: 14px; }
.stat-number { margin-left: 12px; color: #f22f64; }
.tool-view-tabs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); margin: 0 0 22px; border-radius: 12px; overflow: hidden; background: #fff; }
.tool-view-tabs button { position: relative; display: flex; align-items: center; gap: 10px; padding: 20px 24px; border: 0; background: #fff; text-align: left; font: inherit; cursor: pointer; color: inherit; }
.tool-view-tabs button + button { border-left: 1px solid #e0e7f2; }
.tool-view-tabs button:first-child.active { background: linear-gradient(170deg, #e2e7ff, #f8e8f3 24%, #fff 70%); }
.tool-view-tabs button:last-child.active { background: linear-gradient(170deg, #dce2fa, #dcf2ff 24%, #fff 70%); }
.view-icon { width: 48px; height: 48px; flex: 0 0 48px; display: grid; place-items: center; border-radius: 9px; }
.view-icon svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.api-view-icon { background: linear-gradient(#dfd3fa, #f5f1ff); color: #7750ff; }
.online-view-icon { background: linear-gradient(#d4e5fa, #eff5fc); color: #005bcb; }
.online-view-icon svg { fill: currentColor; stroke: none; }
.view-copy { min-width: 0; display: grid; gap: 4px; }
.view-copy strong { font-weight: 500; font-size: 16px; }
.view-copy small { font-size: 12px; line-height: 1.6; color: #8d929b; }
.catalog { padding: 0 24px 20px; border: 1px solid #dfe6f0; border-radius: 12px; background: #fff; margin-bottom: 24px; }
.category-tabs { display: flex; gap: 26px; overflow-x: auto; border-bottom: 1px solid #e7ecf4; }
.category-tabs button { position: relative; flex: none; border: 0; padding: 21px 0 16px; background: none; color: #282b30; font: inherit; font-size: 15px; cursor: pointer; }
.category-tabs button.active { color: var(--brand); font-weight: 600; }
.category-tabs button.active::after { content: ''; height: 4px; border-radius: 3px; background: var(--brand); position: absolute; bottom: 0; left: 0; right: 0; }
.filter-row { display: flex; align-items: center; gap: 12px; margin-top: 18px; }
.filter-row select, .reset { height: 34px; padding: 0 16px; border: 1px solid #d8dfeb; border-radius: 5px; background: #fff; color: #34373e; font: inherit; font-size: 14px; cursor: pointer; }
.filter-row select { min-width: 160px; }
.search { display: flex; align-items: center; gap: 10px; margin-left: auto; width: 39%; height: 38px; padding: 0 14px; border-radius: 8px; background: #f5f5f7; }
.search svg { width: 18px; height: 18px; fill: none; stroke: #667286; stroke-width: 1.5; }
.search input { width: 100%; min-width: 0; border: 0; background: transparent; font: inherit; font-size: 14px; outline: none; color: #34373e; }
.search input::placeholder { color: #a7afbd; }
.search:focus-within { outline: 1px solid #8cb7f4; }
.clear, .close { padding: 0; border: 0; background: transparent; color: #858d99; font-size: 22px; cursor: pointer; }
.api-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; }
.api-card { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 16px; padding: 18px 20px; min-width: 0; min-height: 246px; border: 1px solid #fff; border-radius: 12px; background: linear-gradient(155deg, #eeeefe 0, #fff 90px); transition: box-shadow .18s, border-color .18s, transform .18s; }
.tool-icon { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; flex: 0 0 40px; border-radius: 8px; background: linear-gradient(135deg, #cf70ff, #647aff); color: #fff; }
.tool-icon svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.card-title { display: flex; align-items: center; gap: 6px; width: 100%; }
.api-card h3, .online-card h3 { margin: 0; font-size: 16px; line-height: 1.5; font-weight: 500; overflow-wrap: anywhere; }
.vendor-tag { margin-left: auto; padding: 3px 9px; border-radius: 14px; font-size: 12px; background: #dce2ff; color: #364dff; white-space: nowrap; }
.tags { display: flex; flex-wrap: wrap; gap: 6px; }
.tags span { padding: 3px 7px; border-radius: 4px; color: #3b3b40; background: #f0f0f1; font-size: 12px; line-height: 1.4; }
.api-card p, .online-card p { color: #8b919b; font-size: 14px; line-height: 1.8; margin: 0; overflow-wrap: anywhere; }
.api-card p { flex: 1; }
.api-card:hover, .api-card:focus-within { border-color: #c4c8fc; box-shadow: 0 8px 24px #5363af12; transform: translateY(-2px); }
.card-entry { position: absolute; inset: 0; border: 0; border-radius: inherit; padding: 0; background: transparent; cursor: pointer; }
.card-entry span { position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%); padding: 8px 22px; border-radius: 20px; color: #fff; background: linear-gradient(100deg, #527cff, #bd69ee); opacity: 0; transition: opacity .15s; white-space: nowrap; font-size: 14px; }
.card-entry:hover, .card-entry:focus-visible { background: linear-gradient(transparent 50%, #ffffffed); }
.card-entry:hover span, .card-entry:focus-visible span { opacity: 1; }
.pending-label { color: #7a5dfb; font-size: 13px; }
.online-grid { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 22px; }
.online-card { display: flex; flex-direction: column; gap: 14px; padding: 24px 20px 16px; min-width: 0; min-height: 220px; border: 1px solid transparent; border-radius: 14px; background: #fff; color: #16181d; text-decoration: none; box-shadow: 0 5px 20px #6a7c9b04; }
.online-card-heading { display: flex; align-items: center; gap: 12px; }
.online-card .tool-icon { background: linear-gradient(#005bcb, #348bff); }
.online-card p { flex: 1; line-height: 1.5; }
.card-footer { position: relative; display: flex; align-items: center; min-height: 44px; border-top: 1px solid #edf0f6; padding-top: 12px; }
.online-entry { display: none; margin: 0 auto; background: var(--brand); color: #fff; border-radius: 8px; min-width: 92px; padding: 9px 20px; text-align: center; font-size: 14px; }
.online-card:hover, .online-card:focus-visible { border-color: #d1e0f7; box-shadow: 0 8px 24px #47699b0b; }
.online-card:hover .card-footer .tags, .online-card:focus-visible .card-footer .tags { display: none; }
.online-card:hover .online-entry, .online-card:focus-visible .online-entry { display: inline-block; }
.soon-card { color: #737d8c; }
.soon-card .soon-icon { color: #687486; background: #f5f5f6; font-size: 26px; font-weight: 300; }
.empty { padding: 48px; text-align: center; background: white; border-radius: 12px; color: #7b8595; }
.empty > svg { width: 32px; height: 32px; fill: none; stroke: currentColor; stroke-width: 1.5; }
.empty h3 { color: #424d5f; font-size: 16px; }
.primary { background: var(--brand); color: #fff; border: 0; border-radius: 5px; padding: 8px 20px; cursor: pointer; }
.detail-dialog { margin: auto; width: min(500px, calc(100vw - 32px)); max-height: calc(100vh - 40px); padding: 24px; border: 1px solid #e1e7ef; border-radius: 12px; background: #fff; color: #252c36; }
.detail-dialog::backdrop { background: #17263b66; }
.detail-head { display: flex; justify-content: space-between; align-items: center; }
.detail-dialog h2 { font-size: 22px; margin: 16px 0 8px; }
.metadata { font-size: 12px; color: #8590a1; }
.detail-body { border-top: 1px solid #e6ebf3; margin-top: 20px; }
.detail-body h3 { font-size: 14px; margin: 18px 0 8px; }
.detail-body p { color: #6e7b8e; font-size: 14px; line-height: 1.8; }
.action { color: var(--brand); font-size: 14px; text-decoration: none; }
.detail-bottom { display: flex; justify-content: flex-end; margin-top: 24px; }
button:focus-visible, a:focus-visible { outline: 2px solid #5486ee; outline-offset: 3px; }
@media (min-width: 1650px) { .hero { min-height: 310px; } }
@media (max-width: 1250px) { .governance-tools { padding-inline: 4px; } .api-grid { grid-template-columns: repeat(3,minmax(0,1fr)); gap: 18px; } .category-tabs { gap: 20px; } .hero-content { width: 62%; } .tool-view-tabs button { padding: 18px; } }
@media (max-width: 1050px) { .api-grid { grid-template-columns: repeat(2,minmax(0,1fr)); } .online-grid { grid-template-columns: repeat(2,minmax(0,1fr)); } .hero-content { width: 72%; } .hero-element { opacity: .6; } }
@media (max-width: 700px) { .governance-tools { padding: 0 0 24px; } .hero { min-height: 310px; padding-top: 16px; } .hero h1 { font-size: 28px; margin-bottom: 16px; } .hero p { font-size: 14px; } .hero-content { width: 100%; } .hero-element { top: 40px; right: -20px; width: 100%; opacity: .2; } .hero-stats { gap: 12px; margin-top: 24px; } .tool-view-tabs { grid-template-columns: 1fr; } .tool-view-tabs button + button { border-left: 0; border-top: 1px solid #e0e7f2; } .view-copy small { font-size: 11px; } .catalog { padding-inline: 16px; } .filter-row { flex-wrap: wrap; } .filter-row .search { width: 100%; } .api-grid, .online-grid { grid-template-columns: minmax(0, 1fr); } }
@media (hover: none) { .card-entry span { opacity: 1; bottom: 10px; font-size: 12px; padding: 5px 14px; } .api-card { padding-bottom: 50px; } .online-entry { display: inline-block; margin-left: auto; min-width: auto; padding: 6px 12px; } }
</style>

<style>
.admin-main:has(.governance-tools) { background: #f4f6f8; background-image: linear-gradient(#f4f6f8b8, #f4f6f8b8), url('/images/governance-tools/background.png'); background-size: 100% 400px; background-repeat: no-repeat; }
.admin-main:has(.governance-tools) .admin-header { background: transparent; }
.admin-content:has(> .governance-tools) { overflow-x: clip; }
@media (max-width: 700px) {
  .admin-shell:has(.governance-tools) { flex-direction: column; }
  .admin-shell:has(.governance-tools) .admin-aside { width: 100%; }
  .admin-shell:has(.governance-tools) .admin-brand { min-height: 52px; margin: 0; }
  .admin-shell:has(.governance-tools) .admin-nav { flex: none; flex-direction: row; padding: 6px 8px; max-height: 150px; overflow-x: auto; }
  .admin-shell:has(.governance-tools) .admin-nav > .admin-nav-item { flex: none; white-space: nowrap; }
  .admin-shell:has(.governance-tools) .admin-nav-group { flex: none; min-width: 150px; }
  .admin-shell:has(.governance-tools) .admin-aside-footer { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 12px 18px; padding: 10px 16px; }
  .admin-shell:has(.governance-tools) .admin-footer-icp { display: none; }
  .admin-shell:has(.governance-tools) .admin-header { height: auto; min-height: 72px; padding: 12px; gap: 12px; flex-wrap: wrap; }
  .admin-shell:has(.governance-tools) .admin-header-center { min-width: 180px; }
  .admin-content:has(> .governance-tools) { padding: 16px; }
}
</style>
