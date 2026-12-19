import { createHttpApi, type Api } from './client'
import { createMockApi } from './mock'

export * from './types'
export { ApiError, tokenStore } from './client'
export type { Api } from './client'

const mode = import.meta.env.VITE_API_MODE ?? 'mock'

/** The API the app uses. Mock by default until the Go backend is ready. */
export const api: Api = mode === 'http' ? createHttpApi(import.meta.env.VITE_API_BASE_URL ?? '/api/v1') : createMockApi()
export const isMockApi = mode !== 'http'
