import { ref } from 'vue'

/**
 * 组件治理任务数据层
 *
 * 组件入库不是"点一下就入库"，而是和软件一样要走治理流程：
 *   待备份拉包 → 备份拉包中 → 待扫描 → 扫描中 → 待审核 → 已入库 / 治理失败
 *
 * 任务按组件（PURL + 版本）唯一，已在队列中的不重复创建。
 */

export const TASK_STATUS = {
  BACKUP: 'backup', // 待备份拉包
  BACKING: 'backing', // 备份拉包中
  BACKED: 'backed', // 备份完成，待进入扫描
  SCAN: 'scan', // 待扫描
  SCANNING: 'scanning', // 扫描中
  SCANNED: 'scanned', // 扫描成功，待进入审核
  SCAN_FAILED: 'scanFailed', // 扫描失败（可重新扫描）
  REVIEW: 'review', // 待审核
  APPROVED: 'approved', // 审核通过，待入库审批
  STORED: 'stored', // 已入库
  REJECTED: 'rejected', // 审核不通过 / 入库审批拒绝
  FAILED: 'failed', // 治理失败
  VOIDED: 'voided', // 已作废（人工终止治理）
}

export const TASK_STATUS_LABEL = {
  backup: '待备份',
  backing: '备份中',
  backed: '已备份',
  scan: '待扫描',
  scanning: '扫描中',
  scanned: '扫描成功',
  scanFailed: '扫描失败',
  review: '待审核',
  approved: '待入库审批',
  stored: '已入库',
  rejected: '审核不通过',
  failed: '治理失败',
  voided: '已作废',
}

export const TASK_STATUS_TONE = {
  backup: 'wait',
  backing: 'run',
  backed: 'ok',
  scan: 'wait',
  scanning: 'run',
  scanned: 'ok',
  scanFailed: 'bad',
  review: 'warn',
  approved: 'warn',
  stored: 'ok',
  rejected: 'bad',
  failed: 'bad',
  voided: 'bad',
}

/** 主语言：按生态推断（演示用；真实场景取扫描结果） */
export function langOfEco(eco) {
  if (eco === 'maven') return 'Java'
  if (eco === 'npm') return 'TypeScript'
  if (eco === 'pypi') return 'Python'
  if (eco === 'github') return 'C/C++'
  return '—'
}

function nowStr() {
  return new Date().toISOString().slice(0, 16).replace('T', ' ')
}

/** 治理负责人：组件不单独指派，直接继承来源软件的治理负责人 */
export function govOwnerOf(softwareName) {
  const map = { OpenSSL: '张伟', quickwit: '李娜', 'curl-tool': '王强' }
  return map[softwareName] || '—'
}

/** 演示用：在给定时间上加小时，返回同格式字符串 */
function plusHours(str, h) {
  const d = new Date(`${String(str).replace(' ', 'T')}:00`)
  if (Number.isNaN(d.getTime())) return str
  d.setHours(d.getHours() + h)
  return d.toISOString().slice(0, 16).replace('T', ' ')
}

/** 全量组件治理任务（新任务在前；含演示种子数据） */
export const componentTasks = ref(createSeedTasks())

let seq = 0

/**
 * 为选中的组件创建治理任务，返回实际创建与被跳过的数量。
 * 已在队列中（同 PURL + 版本，且未失败）的组件不会重复创建。
 */
export function createTasks(components, software) {
  let created = 0
  let skipped = 0
  components.forEach((c) => {
    const exists = componentTasks.value.some(
      (t) => t.purl && c.purl && t.purl === c.purl && t.version === c.version && t.status !== TASK_STATUS.FAILED,
    )
    if (exists) {
      skipped += 1
      return
    }
    seq += 1
    componentTasks.value.unshift({
      id: `ct-${Date.now()}-${seq}`,
      componentId: c.id,
      name: c.name,
      version: c.version || '—',
      purl: c.purl || '',
      eco: c.eco || '',
      license: c.license || '—',
      lang: c.lang || langOfEco(c.eco),
      depType: c.depType,
      level: c.level,
      softwareId: software?.id || '',
      softwareName: software?.name || '',
      softwareVersion: software?.version || '',
      submitter: software?.submitter || '治理负责人',
      govOwner: software?.govOwner || software?.submitter || govOwnerOf(software?.name),
      warehouseCause: '',
      rejectCause: '',
      submittedAt: nowStr(),
      scannedAt: '',
      reviewedAt: '',
      approveAt: '',
      warehousedAt: '',
      reviewResult: '',
      approveResult: '',
      status: TASK_STATUS.BACKUP,
      progress: 0,
      createdAt: nowStr(),
      logs: [{ at: '', text: '提交至组件治理列表' }],
    })
    created += 1
  })
  return { created, skipped }
}

function pushLog(task, text) {
  task.logs = [...task.logs, { at: '', text }].slice(-6)
}

/** 作废任务：人工终止本次组件治理，状态置为已作废并留日志 */
export function voidTask(id, reason = '人工作废，终止本次组件治理') {
  const task = componentTasks.value.find((t) => t.id === id)
  if (!task) return
  if (task.status === TASK_STATUS.STORED || task.status === TASK_STATUS.VOIDED) return
  task.status = TASK_STATUS.VOIDED
  task.progress = 0
  pushLog(task, reason)
}

/** 按 PURL 查全局任务（同一组件跨软件共享一条任务） */
export function taskOf(purl) {
  return componentTasks.value.find((t) => t.purl === purl) || null
}

/** 流转单个任务：备份拉包 → 扫描 → 审核 → 入库（审核需人工确认） */
export function advanceTask(id, forceReview = false) {
  const task = componentTasks.value.find((t) => t.id === id)
  if (!task) return
  if (task.status === TASK_STATUS.BACKUP) {
    task.status = TASK_STATUS.BACKING
    pushLog(task, '开始源码备份...')
    return
  }
  if (task.status === TASK_STATUS.BACKING) {
    task.progress = Math.min(100, task.progress + 40)
    if (task.progress >= 100) {
      task.status = TASK_STATUS.BACKED
      task.progress = 0
      pushLog(task, '组件已备份完成')
    }
    return
  }
  if (task.status === TASK_STATUS.SCAN) {
    task.status = TASK_STATUS.SCANNING
    pushLog(task, '启动组件基础信息、SCA 扫描')
    return
  }
  if (task.status === TASK_STATUS.SCANNING) {
    task.progress = Math.min(100, task.progress + 35)
    if (task.progress >= 100) {
      task.status = TASK_STATUS.SCANNED
      task.scannedAt = nowStr()
      task.progress = 0
      pushLog(task, '扫描完成，已获取组件信息')
    }
    return
  }
  if (task.status === TASK_STATUS.REVIEW && forceReview) {
    task.status = TASK_STATUS.APPROVED
    task.reviewResult = 'passed'
    task.reviewedAt = nowStr()
    pushLog(task, '审核结果：评审通过，意见：无')
    pushLog(task, '审核通过，进入待入库')
  }
}

/** 进入组件扫描：已备份 → 待扫描（只能处理备份成功的任务） */
export function enterScan(ids) {
  const set = new Set(ids)
  let n = 0
  componentTasks.value.forEach((t) => {
    if (!set.has(t.id) || t.status !== TASK_STATUS.BACKED) return
    t.status = TASK_STATUS.SCAN
    t.progress = 0
    pushLog(t, '推进至「组件扫描」')
    n += 1
  })
  return n
}

/** 进入组件审核：扫描成功 → 待审核（只能处理扫描成功的任务） */
export function enterReview(ids) {
  const set = new Set(ids)
  let n = 0
  componentTasks.value.forEach((t) => {
    if (!set.has(t.id) || t.status !== TASK_STATUS.SCANNED) return
    t.status = TASK_STATUS.REVIEW
    t.progress = 0
    pushLog(t, '推进至「组件审核」')
    n += 1
  })
  return n
}

/** 审核通过：待审核 / 已审核均可再次审核，记录审核意见与历史 */
export function approveTasks(ids, opinion = '', batch = false) {
  const set = new Set(ids)
  let n = 0
  componentTasks.value.forEach((t) => {
    if (!set.has(t.id)) return
    if (![TASK_STATUS.REVIEW, TASK_STATUS.APPROVED, TASK_STATUS.REJECTED].includes(t.status)) return
    t.status = TASK_STATUS.APPROVED
    t.reviewResult = 'passed'
    t.reviewComment = opinion
    t.reviewedAt = nowStr()
    t.reviewHistory = [
      ...(t.reviewHistory || []),
      { result: '通过', opinion: opinion || '无', operator: '当前用户', timestamp: nowStr() },
    ]
    pushLog(t, `${batch ? '批量审核：' : '审核结果：'}评审通过，意见：${opinion || '无'}`)
    pushLog(t, '审核通过，进入待入库')
    n += 1
  })
  return n
}

/** 提交入库：只处理已审核通过的任务，仅记录进入入库环节，不改审核结论 */
export function submitToWarehouse(ids) {
  const set = new Set(ids)
  let n = 0
  componentTasks.value.forEach((t) => {
    if (!set.has(t.id) || t.status !== TASK_STATUS.APPROVED) return
    pushLog(t, '提交入库，进入待入库环节')
    n += 1
  })
  return n
}

/** 审核不通过：待审核 / 已审核均可再次审核，记录审核意见与历史 */
export function rejectTasks(ids, opinion = '', batch = false) {
  const set = new Set(ids)
  let n = 0
  componentTasks.value.forEach((t) => {
    if (!set.has(t.id)) return
    if (![TASK_STATUS.REVIEW, TASK_STATUS.APPROVED, TASK_STATUS.REJECTED].includes(t.status)) return
    t.status = TASK_STATUS.REJECTED
    t.reviewResult = 'rejected'
    t.reviewComment = opinion
    t.reviewedAt = nowStr()
    // 未通过的数据在入库步骤也要能看到审批时间
    t.approveAt = nowStr()
    t.reviewHistory = [
      ...(t.reviewHistory || []),
      { result: '不通过', opinion: opinion || '无', operator: '当前用户', timestamp: nowStr() },
    ]
    pushLog(t, `${batch ? '批量审核：' : '审核结果：'}评审不通过，意见：${opinion || '无'}`)
    pushLog(t, '审核未通过，已拒绝入库')
    pushLog(t, `审核未通过，拒绝原因：${opinion || '未填写原因'}`)
    n += 1
  })
  return n
}

/** 入库审批通过：待入库审批 / 已拒绝 → 已入库，记录入库原因 */
export function storeTask(id, cause = '') {
  const t = componentTasks.value.find((x) => x.id === id)
  if (!t) return false
  if (t.status !== TASK_STATUS.APPROVED && t.status !== TASK_STATUS.REJECTED) return false
  t.status = TASK_STATUS.STORED
  t.approveResult = 'passed'
  t.approveAt = nowStr()
  t.warehousedAt = nowStr()
  t.warehouseCause = cause
  t.rejectCause = ''
  t.progress = 100
  pushLog(t, '审核通过，入库成功')
  pushLog(t, cause ? `审核通过，已入库（原因：${cause}）` : '审核通过，已入库')
  return true
}

/** 入库审批拒绝：待入库审批 / 已拒绝 → 已拒绝，记录拒绝原因 */
export function rejectWarehouse(id, cause = '') {
  const t = componentTasks.value.find((x) => x.id === id)
  if (!t) return false
  if (t.status !== TASK_STATUS.APPROVED && t.status !== TASK_STATUS.REJECTED) return false
  t.status = TASK_STATUS.REJECTED
  t.approveResult = 'rejected'
  t.approveAt = nowStr()
  t.rejectCause = cause
  t.warehouseCause = ''
  pushLog(t, '审核未通过，已拒绝入库')
  pushLog(t, `审核未通过，拒绝原因：${cause || '未填写原因'}`)
  return true
}

/** 供演示的调度：流转所有进行中的任务（备份中 / 扫描中） */
export function tickTasks() {
  componentTasks.value.forEach((t) => {
    if (t.status === TASK_STATUS.BACKING || t.status === TASK_STATUS.SCANNING) {
      advanceTask(t.id)
    }
  })
}

/** 任务统计：按状态汇总 */
export function taskStats() {
  const all = componentTasks.value
  return {
    total: all.length,
    running: all.filter((t) => ['backup', 'backing', 'scan', 'scanning'].includes(t.status)).length,
    review: all.filter((t) => t.status === TASK_STATUS.REVIEW).length,
    stored: all.filter((t) => t.status === TASK_STATUS.STORED).length,
    failed: all.filter((t) => t.status === TASK_STATUS.FAILED).length,
  }
}

/* ============================================================
   演示种子数据：覆盖 备份 → 扫描 → 审核 → 入库 各阶段
   ============================================================ */

function logsFor(status, submittedAt = '', cause = '') {
  const logs = []
  const push = (text) => {
    const at = submittedAt ? plusHours(submittedAt, Math.floor(logs.length / 4)) : ''
    logs.push({ at, text })
  }
  const after = (arr) => arr.includes(status)
  push('提交至组件治理列表')
  if (after(['backing', 'backed', 'scan', 'scanning', 'scanned', 'scanFailed', 'review', 'approved', 'stored', 'rejected'])) {
    push('开始源码备份...')
  }
  if (after(['backed', 'scan', 'scanning', 'scanned', 'scanFailed', 'review', 'approved', 'stored', 'rejected'])) {
    push('组件已备份完成')
  }
  if (after(['scan', 'scanning', 'scanned', 'scanFailed', 'review', 'approved', 'stored', 'rejected'])) {
    push('推进至「组件扫描」')
  }
  if (after(['scanning', 'scanned', 'scanFailed', 'review', 'approved', 'stored', 'rejected'])) {
    push('启动组件基础信息、SCA 扫描')
  }
  if (after(['scanned', 'review', 'approved', 'stored', 'rejected'])) {
    push('扫描完成，已获取组件信息')
  }
  if (status === TASK_STATUS.SCAN_FAILED) {
    push('扫描失败：SCA 引擎执行异常，可重新扫描')
  }
  if (after(['review', 'approved', 'stored', 'rejected'])) {
    push('推进至「组件审核」')
  }
  if (after(['approved', 'stored'])) {
    push('审核结果：评审通过，意见：扫描结果无高危漏洞，许可证合规，同意入库')
    push('审核通过，进入待入库')
  }
  if (status === TASK_STATUS.REJECTED) {
    push('审核未通过，已拒绝入库')
    push(`审核未通过，拒绝原因：${cause || '关键指标不达标，退回整改'}`)
  }
  if (status === TASK_STATUS.STORED) {
    push('审核通过，入库成功')
    push('审核通过，已入库')
  }
  if (status === TASK_STATUS.VOIDED) push('人工作废，终止本次组件治理')
  if (status === TASK_STATUS.FAILED) push('备份拉包失败：仓库地址不可达')
  return logs
}

function createSeedTasks() {
  const S = TASK_STATUS
  const rows = [
    // 名称, 版本, PURL, 生态, 许可证, 依赖类型, 层级, 来源软件, 软件版本, 状态, 进度, 提交时间
    ['spring-core', '5.3.20', 'pkg:maven/org.springframework/spring-core@5.3.20', 'maven', 'Apache-2.0', 'direct', 1, 'OpenSSL', '3.10.2', S.STORED, 100, '2026-11-20 10:12'],
    ['guava', '32.1.3', 'pkg:maven/com.google.guava/guava@32.1.3', 'maven', 'Apache-2.0', 'direct', 1, 'OpenSSL', '3.10.2', S.STORED, 100, '2026-11-21 14:05'],
    ['lodash', '4.17.21', 'pkg:npm/lodash/lodash@4.17.21', 'npm', 'MIT', 'transitive', 2, 'quickwit', '0.9.0', S.STORED, 100, '2026-11-22 09:40'],
    ['jackson-databind', '2.15.3', 'pkg:maven/com.fasterxml.jackson.core/jackson-databind@2.15.3', 'maven', 'Apache-2.0', 'direct', 1, 'OpenSSL', '3.10.2', S.REVIEW, 100, '2026-11-26 16:20'],
    ['axios', '1.6.2', 'pkg:npm/axios/axios@1.6.2', 'npm', 'MIT', 'direct', 1, 'quickwit', '0.9.0', S.REVIEW, 100, '2026-11-27 11:03'],
    ['requests', '2.31.0', 'pkg:pypi/psf/requests@2.31.0', 'pypi', 'Apache-2.0', 'direct', 1, 'quickwit', '0.9.0', S.REVIEW, 100, '2026-11-27 15:48'],
    ['netty-all', '4.1.100', 'pkg:maven/io.netty/netty-all@4.1.100', 'maven', 'Apache-2.0', 'transitive', 2, 'OpenSSL', '3.10.2', S.SCANNING, 65, '2026-12-01 09:30'],
    ['numpy', '1.26.2', 'pkg:pypi/numpy/numpy@1.26.2', 'pypi', 'BSD-3-Clause', 'transitive', 3, 'quickwit', '0.9.0', S.SCANNING, 40, '2026-12-01 10:18'],
    ['log4j-core', '2.20.0', 'pkg:maven/org.apache.logging.log4j/log4j-core@2.20.0', 'maven', 'Apache-2.0', 'transitive', 2, 'OpenSSL', '3.10.2', S.BACKUP, 0, '2026-12-02 14:22'],
    ['openssl', '3.0.12', 'pkg:github/openssl/openssl@3.0.12', 'github', 'Apache-2.0', 'direct', 1, 'curl-tool', '8.4.0', S.BACKUP, 0, '2026-12-02 16:41'],
    ['curl', '8.4.0', 'pkg:github/curl/curl@8.4.0', 'github', 'MIT', 'direct', 1, 'curl-tool', '8.4.0', S.FAILED, 0, '2026-11-28 10:05'],
    ['react', '18.2.0', 'pkg:npm/facebook/react@18.2.0', 'npm', 'MIT', 'transitive', 3, 'quickwit', '0.9.0', S.FAILED, 0, '2026-11-29 13:37'],
    ['grpc', '1.59.0', 'pkg:github/grpc/grpc@1.59.0', 'github', 'Apache-2.0', 'transitive', 2, 'OpenSSL', '3.10.2', S.BACKING, 80, '2026-12-03 09:15'],
    ['protobuf', '3.25.0', 'pkg:github/protocolbuffers/protobuf@3.25.0', 'github', 'BSD-3-Clause', 'transitive', 3, 'OpenSSL', '3.10.2', S.BACKING, 40, '2026-12-03 10:02'],
    ['pandas', '2.1.3', 'pkg:pypi/pandas-dev/pandas@2.1.3', 'pypi', 'BSD-3-Clause', 'direct', 1, 'quickwit', '0.9.0', S.SCANNING, 85, '2026-12-03 11:20'],
    ['django', '5.0.1', 'pkg:pypi/django/django@5.0.1', 'pypi', 'BSD-3-Clause', 'transitive', 2, 'quickwit', '0.9.0', S.SCANNING, 30, '2026-12-03 14:08'],
    ['okhttp', '4.12.0', 'pkg:maven/com.squareup.okhttp3/okhttp@4.12.0', 'maven', 'Apache-2.0', 'transitive', 2, 'OpenSSL', '3.10.2', S.REVIEW, 100, '2026-12-04 09:45'],
    ['vue', '3.4.0', 'pkg:npm/vuejs/vue@3.4.0', 'npm', 'MIT', 'direct', 1, 'quickwit', '0.9.0', S.STORED, 100, '2026-12-04 16:30'],
    // 审核通过、待入库审批
    ['junit-jupiter', '5.10.1', 'pkg:maven/org.junit.jupiter/junit-jupiter@5.10.1', 'maven', 'EPL-2.0', 'direct', 1, 'OpenSSL', '3.10.2', S.APPROVED, 100, '2026-12-05 09:20'],
    ['mockito-core', '5.8.0', 'pkg:maven/org.mockito/mockito-core@5.8.0', 'maven', 'MIT', 'transitive', 2, 'quickwit', '0.9.0', S.APPROVED, 100, '2026-12-05 11:35'],
    ['flask', '3.0.0', 'pkg:pypi/pallets/flask@3.0.0', 'pypi', 'BSD-3-Clause', 'direct', 1, 'quickwit', '0.9.0', S.APPROVED, 100, '2026-12-06 10:12'],
    ['grpc-web', '1.5.0', 'pkg:maven/io.grpc/grpc-web@1.5.0', 'maven', 'Apache-2.0', 'transitive', 3, 'OpenSSL', '3.10.2', S.APPROVED, 100, '2026-12-07 15:26'],
    // 入库审批被拒绝
    ['libpng', '1.6.40', 'pkg:github/pnggroup/libpng@1.6.40', 'github', 'libpng-2.0', 'transitive', 2, 'curl-tool', '8.4.0', S.REJECTED, 0, '2026-12-05 16:05', 'approve'],
    ['zlib', '1.3', 'pkg:github/madler/zlib@1.3', 'github', 'Zlib', 'transitive', 3, 'curl-tool', '8.4.0', S.REJECTED, 0, '2026-12-04 15:40', 'approve'],
    // 审核不通过（未进入入库审批）
    ['commons-io', '2.15.1', 'pkg:maven/org.apache.commons/commons-io@2.15.1', 'maven', 'Apache-2.0', 'transitive', 2, 'OpenSSL', '3.10.2', S.REJECTED, 0, '2026-12-03 17:12'],
    // 备份完成、待进入组件扫描
    ['spring-web', '6.1.2', 'pkg:maven/org.springframework/spring-web@6.1.2', 'maven', 'Apache-2.0', 'direct', 1, 'OpenSSL', '3.10.2', S.BACKED, 100, '2026-12-07 09:35'],
    ['tomcat-embed-core', '10.1.18', 'pkg:maven/org.apache.tomcat/tomcat-embed-core@10.1.18', 'maven', 'Apache-2.0', 'direct', 1, 'OpenSSL', '3.10.2', S.BACKED, 100, '2026-12-07 10:48'],
    ['mysql-connector-j', '8.3.0', 'pkg:maven/com.mysql/mysql-connector-j@8.3.0', 'maven', 'GPL-2.0', 'transitive', 2, 'curl-tool', '8.4.0', S.BACKED, 100, '2026-12-08 14:20'],
    ['pyyaml', '6.0.1', 'pkg:pypi/pyyaml/pyyaml@6.0.1', 'pypi', 'MIT', 'transitive', 2, 'quickwit', '0.9.0', S.BACKED, 100, '2026-12-08 16:05'],
    // 扫描成功、待进入组件审核
    ['jackson-core', '2.15.3', 'pkg:maven/com.fasterxml.jackson.core/jackson-core@2.15.3', 'maven', 'Apache-2.0', 'transitive', 2, 'OpenSSL', '3.10.2', S.SCANNED, 100, '2026-12-09 09:15'],
    ['fastjson2', '2.0.43', 'pkg:maven/com.alibaba/fastjson2@2.0.43', 'maven', 'Apache-2.0', 'direct', 1, 'curl-tool', '8.4.0', S.SCANNED, 100, '2026-12-09 10:40'],
    ['redis-py', '5.0.1', 'pkg:pypi/redis/redis-py@5.0.1', 'pypi', 'MIT', 'transitive', 2, 'quickwit', '0.9.0', S.SCANNED, 100, '2026-12-09 14:22'],
    // 扫描失败（可重新扫描）
    ['logback-classic', '1.4.14', 'pkg:maven/ch.qos.logback/logback-classic@1.4.14', 'maven', 'EPL-1.0', 'transitive', 2, 'OpenSSL', '3.10.2', S.SCAN_FAILED, 0, '2026-12-09 16:30'],
    ['requests', '2.31.0', 'pkg:pypi/requests/requests@2.31.0', 'pypi', 'Apache-2.0', 'direct', 1, 'quickwit', '0.9.0', S.SCAN_FAILED, 0, '2026-12-10 09:05'],
  ]
  return rows.map((r, i) => ({
    id: `ct-seed-${i + 1}`,
    componentId: `seed-${i + 1}`,
    name: r[0],
    version: r[1],
    purl: r[2],
    eco: r[3],
    license: r[4],
    depType: r[5],
    level: r[6],
    lang: langOfEco(r[3]),
    softwareId: `seed-sw-${r[7]}`,
    softwareName: r[7],
    softwareVersion: r[8],
    submitter: ['张伟', '李娜', '王强'][i % 3],
    submittedAt: r[11],
    createdAt: r[11],
    // 扫描失败同样发生在扫描环节，保留扫描时间
    scannedAt: ['scanned', 'scanFailed', 'review', 'approved', 'stored', 'rejected'].includes(r[9]) ? plusHours(r[11], 4) : '',
    reviewedAt: ['approved', 'stored', 'rejected'].includes(r[9]) ? plusHours(r[11], 8) : '',
    // 审批时间：已入库、未通过（含审核不通过与审批拒绝）都有，待入库为空
    approveAt:
      r[9] === 'stored' || r[9] === 'rejected'
        ? plusHours(r[11], 12)
        : '',
    warehousedAt: r[9] === 'stored' ? plusHours(r[11], 12) : '',
    reviewResult: r[9] === 'rejected'
      ? (r[12] === 'approve' ? 'passed' : 'rejected')
      : (['approved', 'stored'].includes(r[9]) ? 'passed' : ''),
    approveResult: r[9] === 'stored' ? 'passed' : (r[9] === 'rejected' && r[12] === 'approve' ? 'rejected' : ''),
    reviewComment: ['approved', 'stored'].includes(r[9])
      ? '扫描结果无高危漏洞，许可证合规，同意入库'
      : r[9] === 'rejected'
        ? '关键指标不达标，退回整改后重新提交'
        : '',
    reviewHistory: ['approved', 'stored', 'rejected'].includes(r[9])
      ? [
          {
            result: r[9] === 'rejected' ? '不通过' : '通过',
            opinion: r[9] === 'rejected' ? '关键指标不达标，退回整改后重新提交' : '扫描结果无高危漏洞，许可证合规，同意入库',
            operator: ['张伟', '李娜', '王强'][i % 3],
            timestamp: plusHours(r[11], 8),
          },
        ]
      : [],
    govOwner: govOwnerOf(r[7]),
    warehouseCause: r[9] === 'stored' ? '基线指标全部合格，同意入库' : '',
    rejectCause:
      r[9] === 'rejected'
        ? (r[12] === 'approve' ? '许可证条款需法务确认，暂不予入库' : '扫描发现高危漏洞未修复，审核不通过')
        : '',
    status: r[9],
    progress: r[10],
    logs: logsFor(
      r[9],
      r[11],
      r[9] === 'rejected'
        ? (r[12] === 'approve' ? '许可证条款需法务确认，暂不予入库' : '扫描发现高危漏洞未修复，审核不通过')
        : '',
    ),
  }))
}
