import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import type { AxiosRequestConfig } from 'axios'
import { uploadFiles } from '../src/media/upload'

test('同批文件按内容去重，预检和直传使用同一个 sha256', async () => {
  const sha256 = createHash('sha256').update('hello').digest('hex')
  const files = ['a.txt', 'b.txt'].map((name) => new File(['hello'], name))
  const calls: string[] = []
  const request: Parameters<typeof uploadFiles>[0] = async <T>(
    url: string,
    config?: AxiosRequestConfig
  ) => {
    calls.push(url)
    if (url === '/attachments/preflight') {
      assert.deepEqual(config?.data.files, [
        { name: 'a.txt', size: 5, sha256, category_id: 3, scope: undefined }
      ])
      return { items: [null] } as T
    }
    assert.equal(config?.data.get('sha256'), sha256)
    assert.equal(config?.data.get('category_id'), '3')
    return { id: 10, sha256 } as T
  }
  assert.deepEqual(await uploadFiles(request, files, undefined, 3), [{ id: 10, sha256 }])
  assert.deepEqual(calls, ['/attachments/preflight', '/attachments'])
})

test('秒传命中已有记录后不再传输文件', async () => {
  const file = new File(['hello'], 'hello.txt')
  const result = await uploadFiles(
    async <T>(url: string) => {
      assert.equal(url, '/attachments/preflight')
      return { items: [{ id: 21, reused: true }] } as T
    },
    [file]
  )
  assert.deepEqual(result, [{ id: 21, reused: true }])
})
