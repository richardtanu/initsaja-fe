import type { Api, Department, Upload } from '../api'

/** Which files each department accepts. GUESS based on the design doc's sources. */
export const ACCEPTED_TYPES: Record<Department, string[]> = {
  pos: ['.csv', '.xlsx'], // main path is the Mille API; files are a manual fallback
  operations: ['.csv', '.xlsx'], // main path is a DB sync; files are a manual fallback
  hr: ['.csv', '.xlsx', '.xls'],
  finance: ['.csv', '.xlsx', '.xls'],
  marketing: ['.png', '.jpg', '.jpeg', '.webp'],
}

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024 // matches the backend default (MAX_UPLOAD_BYTES)

export function validateFile(dept: Department, file: File): string | null {
  const ext = '.' + (file.name.split('.').pop() ?? '').toLowerCase()
  if (!ACCEPTED_TYPES[dept].includes(ext)) return `${file.name}: ${dept} accepts ${ACCEPTED_TYPES[dept].join(', ')}`
  if (file.size > MAX_UPLOAD_BYTES) return `${file.name}: larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB`
  return null
}

/**
 * Signed-URL upload flow:
 * 1. ask the API for a signed URL (it records a pending upload),
 * 2. send the bytes straight to object storage,
 * 3. tell the API the upload is complete so the worker queues parsing.
 */
export async function uploadFile(api: Api, dept: Department, file: File, onProgress?: (pct: number) => void): Promise<Upload> {
  const contentType = file.type || 'application/octet-stream'
  const signed = await api.signUpload({ department: dept, filename: file.name, contentType, size: file.size })
  await api.putToSignedUrl(signed, file, onProgress)
  return api.completeUpload(signed.upload.id)
}
