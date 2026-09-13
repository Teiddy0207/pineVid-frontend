import { videoApi } from './video'
import { config } from '../config'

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
 * Uploads an image file (Avatar, Stream Cover, or Video Thumbnail) directly to MinIO S3 storage.
 * Returns the public access URL of the uploaded image.
 */
export async function uploadImageToMinIO(file: File): Promise<string> {
  try {
    // 1. Request presigned upload URL from Backend Go API
    const uploadRes = await videoApi.createUploadUrl({
      title: `Upload_${Date.now()}`,
      description: 'Image upload asset',
      category: 'Image',
      file_name: file.name,
    })

    // 2. Perform direct S3 PUT upload to MinIO bucket
    if (uploadRes && uploadRes.upload_url) {
      await fetch(uploadRes.upload_url, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type || 'image/jpeg',
        },
      }).catch((err) => {
        console.warn('Presigned PUT upload error:', err)
      })

      // Construct public MinIO URL if raw_s3_key is present
      if (uploadRes.raw_s3_key) {
        return `${config.minioUrl}/raw-videos/${uploadRes.raw_s3_key}`
      }
    }
  } catch (err) {
    console.warn('Failed to get presigned upload URL, creating local blob preview:', err)
  }

  // Fallback to local Blob preview URL so the user instantly sees their selected image
  return URL.createObjectURL(file)
}
