import { videoApi } from './video'

// Uploads a file to a presigned URL with real byte-level progress, via
// XMLHttpRequest (fetch() has no upload progress event). Rejects on any
// non-2xx status or network error instead of swallowing it. Shared by the
// VOD upload flow (upload-view.tsx) and the Reels upload modal.
export function uploadFileWithProgress(
  url: string,
  file: File,
  onProgress: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve()
      else reject(new Error(`Upload failed with status ${xhr.status}`))
    }
    xhr.onerror = () => reject(new Error('Network error while uploading file'))
    xhr.send(file)
  })
}

/**
 * Uploads an image file (avatar, stream cover, video thumbnail, post image) to
 * the public MinIO bucket and returns the permanent public URL.
 * Throws on failure: callers must never store a temporary blob: URL, because
 * it only resolves inside the tab that created it.
 */
export async function uploadImageToMinIO(file: File): Promise<string> {
  const { upload_url, public_url } = await videoApi.createImageUploadUrl(file.name)
  await uploadFileWithProgress(upload_url, file, () => {})
  return public_url
}
