import axios from 'axios'
import * as fs from 'fs'
import * as path from 'path'
import * as dotenv from 'dotenv'

dotenv.config()

const WABA_ID = '1099740492030291'
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN
const API_VERSION = 'v21.0'
const BASE_URL = `https://graph.facebook.com/${API_VERSION}`

const CAROUSEL_IMAGES = [
  'public/images/carousel/card-1-white.png',
  'public/images/carousel/card-2-white.png',
  'public/images/carousel/card-3-white.png',
]

async function uploadImage(imagePath: string): Promise<string> {
  const fullPath = path.join(process.cwd(), imagePath)
  const fileBuffer = fs.readFileSync(fullPath)
  const fileSize = fileBuffer.length
  const fileName = path.basename(imagePath)

  console.log(`📤 Uploading ${fileName}...`)

  // Create upload session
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

  // Upload file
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

  console.log(`   ✅ Done`)
  return uploadResponse.data.h
}

async function createTemplate(imageHandles: string[]) {
  console.log('\n📝 Criando template com REPLY BUTTONS...\n')

  const templatePayload = {
    name: 'ze_resenha_v2',
    language: 'pt_BR',
    category: 'MARKETING',
    components: [
      {
        type: 'BODY',
        text: 'E aí, {{1}}! 👋 Sou o Zé Resenha, seu parceiro de futebol no WhatsApp! ⚽\n\nO que você quer fazer?',
        example: {
          body_text: [['Amigo']]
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
                example: { header_handle: [imageHandles[0]] }
              },
              {
                type: 'BODY',
                text: 'Me conta qual é seu time do coração pra eu personalizar tudo!'
              },
              {
                type: 'BUTTONS',
                buttons: [
                  { type: 'QUICK_REPLY', text: 'Escolher meu time' }
                ]
              }
            ]
          },
          {
            components: [
              {
                type: 'HEADER',
                format: 'IMAGE',
                example: { header_handle: [imageHandles[1]] }
              },
              {
                type: 'BODY',
                text: 'Te aviso 1h antes dos jogos do seu time. Nunca mais perca!'
              },
              {
                type: 'BUTTONS',
                buttons: [
                  { type: 'QUICK_REPLY', text: 'Ativar alertas' }
                ]
              }
            ]
          },
          {
            components: [
              {
                type: 'HEADER',
                format: 'IMAGE',
                example: { header_handle: [imageHandles[2]] }
              },
              {
                type: 'BODY',
                text: 'Teste seu conhecimento sobre futebol brasileiro!'
              },
              {
                type: 'BUTTONS',
                buttons: [
                  { type: 'QUICK_REPLY', text: 'Jogar quiz' }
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

    console.log('✅ Template criado!')
    console.log('   ID:', response.data.id)
    console.log('   Status:', response.data.status)
    console.log('\n⏳ Aguarde aprovação da Meta')
    console.log('   https://business.facebook.com/wa/manage/message-templates/')
    
  } catch (error: any) {
    console.error('\n❌ Erro:')
    console.error(JSON.stringify(error.response?.data || error.message, null, 2))
  }
}

async function main() {
  console.log('🎠 Criando Template de Carrossel com Reply Buttons\n')
  console.log('='.repeat(50) + '\n')

  // Upload images
  const handles: string[] = []
  for (const img of CAROUSEL_IMAGES) {
    const handle = await uploadImage(img)
    handles.push(handle)
  }

  // Create template
  await createTemplate(handles)
}

main()
