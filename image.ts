/** Reduz e recorta a imagem em quadrado e devolve um JPEG (leve para enviar). */
export function squarePhoto(file: File, size = 600): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Falha ao ler a imagem'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Imagem inválida'))
      img.onload = () => {
        const scale = Math.max(size / img.width, size / img.height)
        const canvas = document.createElement('canvas')
        canvas.width = size; canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) { reject(new Error('Canvas indisponível')); return }
        const w = img.width * scale, h = img.height * scale
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h)
        canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Falha ao converter'))), 'image/jpeg', 0.86)
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}
