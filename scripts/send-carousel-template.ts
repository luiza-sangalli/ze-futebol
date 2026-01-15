/**
 * Script para enviar o Template de Carrossel aprovado
 * 
 * Uso: npx ts-node scripts/send-carousel-template.ts 5511999999999
 */

import axios from 'axios'
import * as dotenv from 'dotenv'

dotenv.config()

// Configurações
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN
const API_VERSION = 'v21.0'
const BASE_URL = `https://graph.facebook.com/${API_VERSION}`

// Nome do template (deve estar APROVADO)
const TEMPLATE_NAME = 'ze_resenha_onboarding_v1'

/**
 * Upload image and get media ID for sending
 */
async function uploadMediaForSending(imagePath: string): Promise<string> {
  const fs = require('fs')
  const path = require('path')
  const FormData = require('form-data')

  const fullPath = path.join(process.cwd(), imagePath)
  const formData = new FormData()
  formData.append('file', fs.createReadStream(fullPath))
  formData.append('messaging_product', 'whatsapp')

  const response = await axios.post(
    `${BASE_URL}/${PHONE_NUMBER_ID}/media`,
    formData,
    {
      headers: {
        'Authorization': `Bearer ${ACCESS_TOKEN}`,
        ...formData.getHeaders(),
      },
    }
  )

  return response.data.id
}

/**
 * Send carousel template to user
 */
async function sendCarouselTemplate(
  toPhoneNumber: string,
  userName: string = 'Amigo'
): Promise<void> {
  console.log(`\n📤 Enviando carrossel para ${toPhoneNumber}...`)

  // Upload images to get media IDs
  console.log('   Uploading images...')
  const mediaIds = await Promise.all([
    uploadMediaForSending('public/images/carousel/ze-delivery-group-1-square.png'),
    uploadMediaForSending('public/images/carousel/ze-delivery-group-9-square.png'),
    uploadMediaForSending('public/images/carousel/ze-delivery-group-square.png'),
  ])
  console.log('   ✅ Images uploaded')

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: toPhoneNumber,
    type: 'template',
    template: {
      name: TEMPLATE_NAME,
      language: {
        code: 'pt_BR'
      },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: userName }
          ]
        },
        {
          type: 'carousel',
          cards: [
            {
              card_index: 0,
              components: [
                {
                  type: 'header',
                  parameters: [
                    {
                      type: 'image',
                      image: { id: mediaIds[0] }
                    }
                  ]
                },
                {
                  type: 'button',
                  sub_type: 'quick_reply',
                  index: 0,
                  parameters: [
                    { type: 'payload', payload: 'escolher_time' }
                  ]
                }
              ]
            },
            {
              card_index: 1,
              components: [
                {
                  type: 'header',
                  parameters: [
                    {
                      type: 'image',
                      image: { id: mediaIds[1] }
                    }
                  ]
                },
                {
                  type: 'button',
                  sub_type: 'quick_reply',
                  index: 0,
                  parameters: [
                    { type: 'payload', payload: 'ativar_alertas' }
                  ]
                }
              ]
            },
            {
              card_index: 2,
              components: [
                {
                  type: 'header',
                  parameters: [
                    {
                      type: 'image',
                      image: { id: mediaIds[2] }
                    }
                  ]
                },
                {
                  type: 'button',
                  sub_type: 'quick_reply',
                  index: 0,
                  parameters: [
                    { type: 'payload', payload: 'jogar_quiz' }
                  ]
                }
              ]
            }
          ]
        }
      ]
    }
  }

  try {
    const response = await axios.post(
      `${BASE_URL}/${PHONE_NUMBER_ID}/messages`,
      payload,
      {
        headers: {
          'Authorization': `Bearer ${ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    )

    console.log('\n✅ Carrossel enviado com sucesso!')
    console.log('   Message ID:', response.data.messages[0].id)

  } catch (error: any) {
    console.error('\n❌ Erro ao enviar:')
    if (error.response?.data) {
      console.error(JSON.stringify(error.response.data, null, 2))
    } else {
      console.error(error.message)
    }
  }
}

// Main
async function main() {
  const phoneNumber = process.argv[2]
  const userName = process.argv[3] || 'Amigo'

  if (!phoneNumber) {
    console.log('Uso: npx ts-node scripts/send-carousel-template.ts <PHONE_NUMBER> [USER_NAME]')
    console.log('Exemplo: npx ts-node scripts/send-carousel-template.ts 5511999999999 Luiza')
    process.exit(1)
  }

  if (!ACCESS_TOKEN || !PHONE_NUMBER_ID) {
    console.error('❌ Variáveis de ambiente não configuradas')
    process.exit(1)
  }

  await sendCarouselTemplate(phoneNumber, userName)
}

main()

