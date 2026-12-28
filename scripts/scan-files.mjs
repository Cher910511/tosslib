import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, writeFile, unlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

// Keep submitted files outside the public site and the Vite source tree.
const folder = join(homedir(), '.tosslib', 'scan-files')
const filePath = (id, extension) => join(folder, id + extension)
const metadata = async id => JSON.parse(await readFile(filePath(id, '.json'), 'utf8'))

function install(server) {
  const endpoint = server.config.base + 'api/scan-files'
  server.middlewares.use(async (req, res, next) => {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname !== endpoint) return next()
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    function fail(status, error) {
      res.statusCode = status
      res.end(JSON.stringify({ error }))
    }
    try {
      if (req.headers['x-scan-files'] !== '1' ||
          (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) ||
          (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) {
        return fail(403, '请从平台页面访问文件')
      }
      await mkdir(folder, { recursive: true, mode: 0o700 })
      if (req.method === 'GET') {
        const id = url.searchParams.get('id')
        if (!id) {
          const files = (await readdir(folder)).filter(name => name.endsWith('.json'))
          const list = await Promise.all(files.map(name => metadata(name.slice(0, -5))))
          return res.end(JSON.stringify(list.sort((a,b) => b.time - a.time)))
        }
        if (!/^[a-f0-9-]{36}$/.test(id)) return fail(400, '文件编号无效')
        const data = await readFile(filePath(id, '.bin'))
        res.setHeader('Content-Type', 'application/octet-stream')
        res.setHeader('Content-Disposition', 'attachment')
        return res.end(data)
      }
      if (req.method !== 'POST') return fail(405, '不支持该操作')
      const name = url.searchParams.get('name') || ''
      const type = url.searchParams.get('type')
      const rows = Number(url.searchParams.get('rows'))
      let remark
      try {
        remark = decodeURIComponent(req.headers['x-scan-remark'] || '').trim()
      } catch {
        return fail(400, '上传备注格式有误')
      }
      if (remark.length > 300) return fail(400, '上传备注不能超过 300 个字符')
      const author = url.searchParams.get('author')?.trim()
      if (!/\.xlsx?$/i.test(name) || name.length > 255 || !['软件','组件'].includes(type)
          || !Number.isSafeInteger(rows) || rows < 1 || !author || author.length > 64) {
        return fail(400, '请检查文件和上传信息')
      }
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > 100 * 1024 * 1024) return fail(413, '文件不能超过 100 MB')
        chunks.push(chunk)
      }
      const data = Buffer.concat(chunks)
      if (!['504b0304','d0cf11e0'].includes(data.subarray(0,4).toString('hex'))) {
        return fail(400, '请上传有效的 Excel 工作簿')
      }
      const id = randomUUID()
      const record = { id, type, name, size, time: Date.now(), rows, author, remark }
      await writeFile(filePath(id, '.bin'), data, { mode: 0o600 })
      try {
        await writeFile(filePath(id, '.tmp'), JSON.stringify(record), { mode: 0o600 })
        await rename(filePath(id, '.tmp'), filePath(id, '.json'))
      } catch (error) {
        await unlink(filePath(id, '.bin'))
        throw error
      }
      res.end(JSON.stringify(record))
    } catch (error) {
      if (error.code === 'ENOENT') return fail(404, '文件不存在，请刷新列表')
      fail(500, '文件读写失败，请重试')
    }
  })
}

export default { name: 'scan-files', configureServer: install, configurePreviewServer: install }
