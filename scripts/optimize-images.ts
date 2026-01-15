import * as sharp from 'sharp'
import * as fs from 'fs'
import * as path from 'path'

const CAROUSEL_DIR = path.join(__dirname, '..', 'public', 'images', 'carousel')

async function optimizeImages() {
  const files = fs.readdirSync(CAROUSEL_DIR).filter(f => f.endsWith('.png'))

  console.log('🗜️ Otimizando imagens do carrossel...\n')

  for (const file of files) {
    const inputPath = path.join(CAROUSEL_DIR, file)
    const outputName = file.replace('.png', '-optimized.jpg')
    const outputPath = path.join(CAROUSEL_DIR, outputName)

    const originalSize = fs.statSync(inputPath).size

    await sharp(inputPath)
      .resize(500, 500, { fit: 'cover', position: 'top' })
      .jpeg({ quality: 75 }) // JPEG com qualidade 75%
      .toFile(outputPath)

    const newSize = fs.statSync(outputPath).size
    const reduction = ((1 - newSize / originalSize) * 100).toFixed(1)

    console.log(`✅ ${file}`)
    console.log(`   ${(originalSize / 1024).toFixed(1)}KB → ${(newSize / 1024).toFixed(1)}KB (-${reduction}%)`)
    console.log('')
  }

  console.log('🎉 Imagens otimizadas salvas com sufixo -optimized.jpg')
}

optimizeImages()

