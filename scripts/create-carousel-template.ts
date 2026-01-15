/**
 * Script para criar um Template de Carrossel no WhatsApp
 * 
 * Passos:
 * 1. Upload das imagens (Resumable Upload API)
 * 2. Criar o template de carrossel
 * 
 * Uso: npx ts-node scripts/create-carousel-template.ts
 */

import axios from 'axios'
import * as fs from 'fs'
import * as path from 'path'
import * as dotenv from 'dotenv'

dotenv.config()

// Configurações
const WABA_ID = '1099740492030291' // WhatsApp Business Account ID
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN
const API_VERSION = 'v21.0'
const BASE_URL = `https://graph.facebook.com/${API_VERSION}`

// Imagens para o carrossel (500x500 quadradas)
const CAROUSEL_IMAGES = [
  {
    path: 'public/images/carousel/ze-delivery-group-1-square.png',
    name: 'Torcedora',
  },
  {
    path: 'public/images/carousel/ze-delivery-group-9-square.png', 
    name: 'Estádio',
  },
  {
    path: 'public/images/carousel/ze-delivery-group-square.png',
    name: 'Dupla comemorando',
  },
]

/**
 * Step 1: Upload image using Resumable Upload API
 */
async function uploadImage(imagePath: string): Promise<string> {
  const fullPath = path.join(process.cwd(), imagePath)
  
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Imagem não encontrada: ${fullPath}`)
  }

  const fileBuffer = fs.readFileSync(fullPath)
  const fileSize = fileBuffer.length
  const fileName = path.basename(imagePath)

  console.log(`📤 Uploading ${fileName} (${fileSize} bytes)...`)

  // Step 1a: Create upload session
  const sessionResponse = await axios.post(
    `${BASE_URL}/app/uploads`,
    null,
    {
      params: {
        file_name: fileName,
        file_length: fileSize,
        file_type: 'image/png',
        access_token: ACCESS_TOKEN,
      },
    }
  )

  const uploadSessionId = sessionResponse.data.id
  console.log(`   Session ID: ${uploadSessionId}`)

  // Step 1b: Upload file data
  const uploadResponse = await axios.post(
    `${BASE_URL}/${uploadSessionId}`,
    fileBuffer,
    {
      headers: {
        'Authorization': `OAuth ${ACCESS_TOKEN}`,
        'file_offset': '0',
        'Content-Type': 'application/octet-stream',
      },
    }
  )

  const handle = uploadResponse.data.h
  console.log(`   ✅ Handle: ${handle.substring(0, 50)}...`)
  
  return handle
}

/**
 * Step 2: Create carousel template
 */
async function createCarouselTemplate(imageHandles: string[]): Promise<void> {
  console.log('\n📝 Creating carousel template...')

  const templatePayload = {
    name: 'ze_resenha_onboarding_v1',
    language: 'pt_BR',
    category: 'MARKETING',
    components: [
      {
        type: 'BODY',
        text: 'E aí, {{1}}! 👋 Sou o Zé Resenha, seu parceiro de futebol no WhatsApp! ⚽\n\nPosso te ajudar com:\n• Placar ao vivo\n• Tabelas e resultados\n• Alertas do seu time\n• Quiz pra testar conhecimento\n\nEscolhe aí o que te interessa! 🔥',
        example: {
          body_text: [['Luiza']]
        }
      },
      {
        type: 'CAROUSEL',
        cards: [
          {
            components: [
              {
                type: 'HEADER',
                format: 'IMAGE',
                example: {
                  header_handle: [imageHandles[0]]
                }
              },
              {
                type: 'BODY',
                text: 'Seu time, sua paixão! Me conta qual é pra eu personalizar tudo pra você.'
              },
              {
                type: 'BUTTONS',
                buttons: [
                  {
                    type: 'QUICK_REPLY',
                    text: '❤️ Escolher time'
                  }
                ]
              }
            ]
          },
          {
            components: [
              {
                type: 'HEADER',
                format: 'IMAGE',
                example: {
                  header_handle: [imageHandles[1]]
                }
              },
              {
                type: 'BODY',
                text: 'Nunca mais perca um jogo! Te aviso 1h antes das partidas do seu time.'
              },
              {
                type: 'BUTTONS',
                buttons: [
                  {
                    type: 'QUICK_REPLY',
                    text: '🔔 Ativar alertas'
                  }
                ]
              }
            ]
          },
          {
            components: [
              {
                type: 'HEADER',
                format: 'IMAGE',
                example: {
                  header_handle: [imageHandles[2]]
                }
              },
              {
                type: 'BODY',
                text: 'Teste seu conhecimento sobre futebol brasileiro! Perguntas de todos os níveis.'
              },
              {
                type: 'BUTTONS',
                buttons: [
                  {
                    type: 'QUICK_REPLY',
                    text: '🎯 Jogar quiz'
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  }

  try {
    const response = await axios.post(
      `${BASE_URL}/${WABA_ID}/message_templates`,
      templatePayload,
      {
        headers: {
          'Authorization': `Bearer ${ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    )

    console.log('\n✅ Template criado com sucesso!')
    console.log('   ID:', response.data.id)
    console.log('   Status:', response.data.status)
    console.log('\n⏳ Aguarde aprovação da Meta (pode levar algumas horas)')
    console.log('   Acompanhe em: https://business.facebook.com/wa/manage/message-templates/')
    
  } catch (error: any) {
    console.error('\n❌ Erro ao criar template:')
    if (error.response?.data) {
      console.error(JSON.stringify(error.response.data, null, 2))
    } else {
      console.error(error.message)
    }
  }
}

/**
 * Main function
 */
async function main() {
  console.log('🎠 Criando Template de Carrossel do Zé Resenha\n')
  console.log('=' .repeat(50))

  if (!ACCESS_TOKEN) {
    console.error('❌ WHATSAPP_ACCESS_TOKEN não encontrado no .env')
    process.exit(1)
  }

  try {
    // Upload all images
    console.log('\n📸 Fazendo upload das imagens...\n')
    const imageHandles: string[] = []
    
    for (const img of CAROUSEL_IMAGES) {
      const handle = await uploadImage(img.path)
      imageHandles.push(handle)
    }

    console.log(`\n✅ ${imageHandles.length} imagens enviadas!`)

    // Create template
    await createCarouselTemplate(imageHandles)

  } catch (error: any) {
    console.error('\n❌ Erro:', error.message)
    if (error.response?.data) {
      console.error(JSON.stringify(error.response.data, null, 2))
    }
  }
}

main()

