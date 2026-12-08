import { ref } from 'vue'
import { createTasks, componentTasks } from './componentTasks.js'

/**
 * 组件入库需求数据层（方案二入口一）
 *
 * 流程：组织管理员提交 Excel 需求 → 需求清单待核对 → 审核人员核对组件是否存在于来源软件 SBOM
 *      → 通过：批量创建组件入库任务（备份并生成下载地址）→ 进入组件治理任务
 *      → 不通过：退回并说明原因（PURL 有误 / SBOM 中不存在）
 */

export const DEMAND_STATUS = { PENDING: 'pending', APPROVED: 'approved', REJECTED: 'rejected' }

export const DEMAND_STATUS_LABEL = { pending: '待核对', approved: '已通过', rejected: '已退回' }

/** 组件入库需求清单（新需求在前） */
export const componentDemands = ref(createSeedDemands())

function createSeedDemands() {
  return [
    {
      id: 'cd-1',
      name: 'log4j-core',
      version: '2.20.0',
      purl: 'pkg:maven/org.apache.logging.log4j/log4j-core@2.20.0',
      eco: 'maven',
      softwareName: 'OpenSSL',
      softwareVersion: '3.10.2',
      purpose: '日志组件，需纳入可信库持续跟踪版本',
      submitter: '张伟',
      submittedAt: '2026-12-05 10:20',
      status: DEMAND_STATUS.PENDING,
      rejectReason: '',
    },
    {
      id: 'cd-2',
      name: 'netty-all',
      version: '4.1.100',
      purl: 'pkg:maven/io.netty/netty-all@4.1.100',
      eco: 'maven',
      softwareName: 'OpenSSL',
      softwareVersion: '3.10.2',
      purpose: '网络通信基础库',
      submitter: '李娜',
      submittedAt: '2026-12-05 14:05',
      status: DEMAND_STATUS.PENDING,
      rejectReason: '',
    },
    {
      id: 'cd-3',
      name: 'numpy',
      version: '1.26.2',
      purl: 'pkg:pypi/numpy/numpy@1.26.2',
      eco: 'pypi',
      softwareName: 'quickwit',
      softwareVersion: '0.9.0',
      purpose: '数据处理依赖，存在漏洞需跟踪',
      submitter: '王强',
      submittedAt: '2026-12-06 09:41',
      status: DEMAND_STATUS.PENDING,
      rejectReason: '',
    },
    {
      id: 'cd-4',
      name: 'guava',
      version: '32.1.3',
      purl: 'pkg:maven/com.google.guava/guava@32.1.3',
      eco: 'maven',
      softwareName: 'OpenSSL',
      softwareVersion: '3.10.2',
      purpose: '基础工具库',
      submitter: '张伟',
      submittedAt: '2026-12-04 16:12',
      status: DEMAND_STATUS.APPROVED,
      rejectReason: '',
    },
    {
      id: 'cd-5',
      name: 'does-not-exist',
      version: '0.0.1',
      purl: 'pkg:maven/com.example/does-not-exist@0.0.1',
      eco: 'maven',
      softwareName: 'quickwit',
      softwareVersion: '0.9.0',
      purpose: '疑似外部组件',
      submitter: '李娜',
      submittedAt: '2026-12-03 11:30',
      status: DEMAND_STATUS.REJECTED,
      rejectReason: '来源软件 SBOM 中不存在该组件，请核对 PURL',
    },
  ]
}

let seq = 100

/** 批量导入需求（Excel 解析后的行），返回导入条数 */
export function addDemands(rows, submitter = '组织管理员') {
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ')
  let added = 0
  rows.forEach((r) => {
    const name = String(r.name || r['组件名称'] || '').trim()
    if (!name) return
    seq += 1
    componentDemands.value.unshift({
      id: `cd-${seq}`,
      name,
      version: String(r.version || r['组件版本'] || '').trim() || '—',
      purl: String(r.purl || r['PURL'] || '').trim(),
      eco: String(r.eco || r['生态'] || '').trim(),
      softwareName: String(r.softwareName || r['来源软件'] || '').trim() || '—',
      softwareVersion: String(r.softwareVersion || r['软件版本'] || '').trim() || '',
      purpose: String(r.purpose || r['用途说明'] || '').trim(),
      submitter,
      submittedAt: now,
      status: DEMAND_STATUS.PENDING,
      rejectReason: '',
    })
    added += 1
  })
  return added
}

/**
 * 核对通过：批量创建组件入库任务（备份并生成下载地址）。
 * 已存在任务的组件由 createTasks 自动去重跳过。
 */
export function approveDemand(id) {
  const demand = componentDemands.value.find((d) => d.id === id)
  if (!demand || demand.status !== DEMAND_STATUS.PENDING) return { created: 0, skipped: 0 }
  const component = {
    id: `demand-${demand.id}`,
    name: demand.name,
    version: demand.version,
    purl: demand.purl,
    eco: demand.eco,
    license: '—',
    depType: 'transitive',
    level: 3,
  }
  const { created, skipped } = createTasks([component], {
    id: `demand-sw-${demand.softwareName}`,
    name: demand.softwareName,
    version: demand.softwareVersion,
  })
  demand.status = DEMAND_STATUS.APPROVED
  demand.rejectReason = ''
  return { created, skipped }
}

/** 核对退回：记录退回原因 */
export function rejectDemand(id, reason) {
  const demand = componentDemands.value.find((d) => d.id === id)
  if (!demand || demand.status !== DEMAND_STATUS.PENDING) return false
  demand.status = DEMAND_STATUS.REJECTED
  demand.rejectReason = reason || '来源软件 SBOM 中不存在该组件'
  return true
}

/** 需求统计 */
export function demandStats() {
  const all = componentDemands.value
  return {
    total: all.length,
    pending: all.filter((d) => d.status === DEMAND_STATUS.PENDING).length,
    approved: all.filter((d) => d.status === DEMAND_STATUS.APPROVED).length,
    rejected: all.filter((d) => d.status === DEMAND_STATUS.REJECTED).length,
    tasks: componentTasks.value.length,
  }
}