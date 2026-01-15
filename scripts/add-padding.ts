import * as sharp from 'sharp'
import { join } from 'path'

const inputPath = join(__dirname, '..', 'public', 'images', 'ze-delivery-futebol-5.png')
const outputPath = join(__dirname, '..', 'public', 'images', 'ze-delivery-futebol-5-padded.png')

async function addPadding() {
  const metadata = await sharp(inputPath).metadata()
  console.log(`Original: ${metadata.width}x${metadata.height}`)
  
  // Adiciona padding branco (50% de cada lado)
  const padding = 150
  const newWidth = (metadata.width || 500) + padding * 2
  const newHeight = (metadata.height || 300) + padding * 2
  
  await sharp({
    create: {
      width: newWidth,
      height: newHeight,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 1 }
    }
  })
  .composite([{
    input: inputPath,
    left: padding,
    top: padding
  }])
  .png()
  .toFile(outputPath)
  
  console.log(`✅ Criado: ${newWidth}x${newHeight} com padding de ${padding}px`)
  console.log(`   ${outputPath}`)
}

addPadding()
