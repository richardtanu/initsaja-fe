import { beforeEach, describe, expect, it } from 'vitest'
import { tokenStore } from './client'
import { createMockApi } from './mock'
import { MOCK_PASSWORD } from './mockData'
import { uploadFile, validateFile } from '../lib/upload'

describe('mock API', () => {
  beforeEach(() => localStorage.clear())

  it('rejects a wrong password and accepts the demo one', async () => {
    const api = createMockApi({ latencyMs: 0 })
    await expect(api.login({ email: 'a@b.co', password: 'nope' })).rejects.toThrow('Wrong email or password')
    const res = await api.login({ email: 'a@b.co', password: MOCK_PASSWORD })
    expect(res.user.email).toBe('a@b.co')
  })

  it('requires a token for data calls', async () => {
    const api = createMockApi({ latencyMs: 0 })
    await expect(api.dashboard()).rejects.toThrow('Not signed in')
  })

  it('runs the signed-URL upload flow end to end', async () => {
    const api = createMockApi({ latencyMs: 0 })
    tokenStore.set((await api.login({ email: 'a@b.co', password: MOCK_PASSWORD })).token)
    const file = new File(['a,b\n1,2'], 'sales.csv', { type: 'text/csv' })
    const seen: number[] = []
    const upload = await uploadFile(api, 'finance', file, (p) => seen.push(p))
    expect(upload.status).toBe('uploaded')
    expect(seen.at(-1)).toBe(100)
    const list = await api.listUploads('finance')
    expect(list.map((u) => u.filename)).toContain('sales.csv')
  })

  it('filters findings and updates their status', async () => {
    const api = createMockApi({ latencyMs: 0 })
    tokenStore.set((await api.login({ email: 'a@b.co', password: MOCK_PASSWORD })).token)
    const critical = await api.listFindings({ severity: 'critical' })
    expect(critical.every((f) => f.severity === 'critical')).toBe(true)
    const updated = await api.updateFinding(critical[0].id, 'resolved')
    expect(updated.status).toBe('resolved')
    expect((await api.listFindings({ status: 'open' })).find((f) => f.id === updated.id)).toBeUndefined()
  })
})

describe('validateFile', () => {
  it('rejects images for finance and sheets for marketing', () => {
    expect(validateFile('finance', new File([''], 'x.png'))).toMatch(/accepts/)
    expect(validateFile('marketing', new File([''], 'x.xlsx'))).toMatch(/accepts/)
    expect(validateFile('marketing', new File([''], 'x.PNG'))).toBeNull()
  })
})
