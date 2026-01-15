import axios from 'axios'
import * as dotenv from 'dotenv'

dotenv.config()

const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN
const BASE_URL = `https://graph.facebook.com/v21.0`
const NGROK_URL = 'https://dc4ef85e96f3.ngrok-free.app'

async function sendCarousel(to: string) {
  console.log('📤 Sending carousel with 50x50 images...')

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'carousel',
      body: { text: 'E aí! Sou o Zé Resenha ⚽' },
      action: {
        cards: [
          {
            card_index: 0,
            type: 'cta_url',
            header: { type: 'image', image: { link: `${NGROK_URL}/static/images/carousel/ze-delivery-group-1-50.png` } },
            body: { text: '❤️ Seu time!' },
            action: { name: 'cta_url', parameters: { display_text: 'Escolher', url: 'https://wa.me/5511991022409?text=Time' } }
          },
          {
            card_index: 1,
            type: 'cta_url',
            header: { type: 'image', image: { link: `${NGROK_URL}/static/images/carousel/ze-delivery-group-9-50.png` } },
            body: { text: '🔔 Alertas!' },
            action: { name: 'cta_url', parameters: { display_text: 'Ativar', url: 'https://wa.me/5511991022409?text=Alertas' } }
          },
          {
            card_index: 2,
            type: 'cta_url',
            header: { type: 'image', image: { link: `${NGROK_URL}/static/images/carousel/ze-delivery-group-50.png` } },
            body: { text: '🎯 Quiz!' },
            action: { name: 'cta_url', parameters: { display_text: 'Jogar', url: 'https://wa.me/5511991022409?text=Quiz' } }
          }
        ]
      }
    }
  }

  try {
    const response = await axios.post(
      `${BASE_URL}/${PHONE_NUMBER_ID}/messages`,
      payload,
      { headers: { 'Authorization': `Bearer ${ACCESS_TOKEN}`, 'Content-Type': 'application/json' } }
    )
    console.log('\n✅ Enviado!')
  } catch (error: any) {
    console.error('\n❌ Erro:', error.response?.data?.error?.message || error.message)
  }
}

sendCarousel('5511959915559')
