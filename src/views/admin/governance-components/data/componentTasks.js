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
  SCAN: 'scan', // 待扫描
  SCANNING: 'scanning', // 扫描中
  REVIEW: 'review', // 待审核
  STORED: 'stored', // 已入库
  FAILED: 'failed', // 治理失败
}

export const TASK_STATUS_LABEL = {
  backup: '待备份',
  backing: '备份中',
  scan: '待扫描',
  scanning: '扫描中',
  review: '待审核',
  stored: '已入库',
  failed: '治理失败',
}

export const TASK_STATUS_TONE = {
  backup: 'wait',
  backing: 'run',
  scan: 'wait',
  scanning: 'run',
  review: 'warn',
  stored: 'ok',
  failed: 'bad',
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
      depType: c.depType,
      level: c.level,
      softwareId: software?.id || '',
      softwareName: software?.name || '',
      softwareVersion: software?.version || '',
      submitter: software?.submitter || '治理负责人',
      submittedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: TASK_STATUS.BACKUP,
      progress: 0,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      logs: [{ at: '', text: '已提交组件入库，等待备份拉包' }],
    })
    created += 1
  })
  return { created, skipped }
}

function pushLog(task, text) {
  task.logs = [...task.logs, { at: '', text }].slice(-6)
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
    pushLog(task, '开始备份并拉取组件源码包')
    return
  }
  if (task.status === TASK_STATUS.BACKING) {
    task.progress = Math.min(100, task.progress + 40)
    if (task.progress >= 100) {
      task.status = TASK_STATUS.SCAN
      task.progress = 0
      pushLog(task, '备份完成，等待扫描')
    }
    return
  }
  if (task.status === TASK_STATUS.SCAN) {
    task.status = TASK_STATUS.SCANNING
    pushLog(task, '开始组件扫描（漏洞 / 许可证 / 恶意代码）')
    return
  }
  if (task.status === TASK_STATUS.SCANNING) {
    task.progress = Math.min(100, task.progress + 35)
    if (task.progress >= 100) {
      task.status = TASK_STATUS.REVIEW
      task.progress = 0
      pushLog(task, '扫描完成，等待审核')
    }
    return
  }
  if (task.status === TASK_STATUS.REVIEW && forceReview) {
    task.status = TASK_STATUS.STORED
    task.progress = 100
    pushLog(task, '审核通过，组件已入库')
  }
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

function logsFor(status) {
  const logs = [{ at: '', text: '已提交组件入库' }]
  const after = (arr) => arr.includes(status)
  if (after(['backing', 'scan', 'scanning', 'review', 'stored'])) logs.push({ at: '', text: '开始备份并拉取组件源码包' })
  if (after(['scan', 'scanning', 'review', 'stored'])) logs.push({ at: '', text: '备份完成，开始组件扫描' })
  if (after(['review', 'stored'])) logs.push({ at: '', text: '扫描完成，等待审核' })
  if (status === TASK_STATUS.STORED) logs.push({ at: '', text: '审核通过，组件已入库' })
  if (status === TASK_STATUS.FAILED) logs.push({ at: '', text: '备份拉包失败：仓库地址不可达' })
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
    softwareId: `seed-sw-${r[7]}`,
    softwareName: r[7],
    softwareVersion: r[8],
    submitter: ['张伟', '李娜', '王强'][i % 3],
    submittedAt: r[11],
    createdAt: r[11],
    status: r[9],
    progress: r[10],
    logs: logsFor(r[9]),
  }))
}
