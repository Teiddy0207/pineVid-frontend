export interface Area {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Creates an HTMLImageElement from a image URL string
 */
const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (error) => reject(error))
    image.setAttribute('crossOrigin', 'anonymous')
    image.src = url
  })

/**
 * Crops an image using HTML5 Canvas based on pixel crop coordinates.
 * Returns a Promise that resolves to a File object ready for upload to MinIO S3.
 */
export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
  fileName = 'cropped-avatar.jpg'
): Promise<File> {
  const image = await createImage(imageSrc)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    throw new Error('Failed to get 2D canvas context')
  }

  // Set canvas dimension to exact crop size
  canvas.width = pixelCrop.width
  canvas.height = pixelCrop.height

  // Draw cropped image onto canvas
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  )

  // Convert canvas to Blob -> File
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Canvas is empty'))
        return
      }
      const croppedFile = new File([blob], fileName, { type: 'image/jpeg' })
      resolve(croppedFile)
    }, 'image/jpeg', 0.95)
  })
}
