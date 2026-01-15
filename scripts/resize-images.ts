import * as sharp from 'sharp'
import * as fs from 'fs'
import * as path from 'path'

const IMAGES_DIR = path.join(__dirname, '..', 'public', 'images')
const OUTPUT_DIR = path.join(__dirname, '..', 'public', 'images', 'carousel')

// Imagens pra redimensionar pro carrossel
const IMAGES_TO_RESIZE = [
  'ze-delivery-group.png',
  'ze-delivery-group-1.png',
  'ze-delivery-futebol-1.png',
  'ze-delivery-group-8.png',  // Campo
  'ze-delivery-group-9.png',  // Estádio
]

async function resizeImages() {
  // Criar pasta de saída se não existir
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true })
  }

  for (const imageName of IMAGES_TO_RESIZE) {
    const inputPath = path.join(IMAGES_DIR, imageName)
    const outputName = imageName.replace('.png', '-square.png')
    const outputPath = path.join(OUTPUT_DIR, outputName)

    if (!fs.existsSync(inputPath)) {
      console.log(`⚠️ Imagem não encontrada: ${imageName}`)
      continue
    }

    try {
      await sharp(inputPath)
        .resize(500, 500, {
          fit: 'cover',      // Corta pra caber no quadrado
          position: 'top',   // Prioriza a parte de cima (rostos)
        })
        .png()
        .toFile(outputPath)

      console.log(`✅ ${imageName} -> ${outputName}`)
    } catch (error) {
      console.error(`❌ Erro ao processar ${imageName}:`, error)
    }
  }

  console.log('\n🎉 Imagens redimensionadas em:', OUTPUT_DIR)
}

resizeImages()

