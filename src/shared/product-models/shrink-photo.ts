export type SmallerPhotos = { large: Blob; small: Blob }

class UnreadablePhoto extends Error {
  code = 'unreadable_photo'
}

async function draw(image: ImageBitmap, shortestSide: number) {
  const scale = Math.min(1, shortestSide / Math.min(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const pen = canvas.getContext('2d')
  if (!pen) throw new UnreadablePhoto()
  pen.fillStyle = 'white'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.drawImage(image, 0, 0, canvas.width, canvas.height)
  const photo = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.82),
  )
  if (!photo) throw new UnreadablePhoto()
  return photo
}

export async function shrinkPhoto(file: Blob): Promise<SmallerPhotos> {
  const image = await createImageBitmap(file).catch(() => {
    throw new UnreadablePhoto()
  })
  try {
    return { large: await draw(image, 960), small: await draw(image, 400) }
  } finally {
    image.close()
  }
}
