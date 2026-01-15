import axios from 'axios'
import * as dotenv from 'dotenv'

dotenv.config()

const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN
const API_VERSION = 'v21.0'
const BASE_URL = `https://graph.facebook.com/${API_VERSION}`
const NGROK_URL = 'https://dc4ef85e96f3.ngrok-free.app'

async function sendCarousel(to: string) {
  console.log('📤 Sending carousel with 300x300 images...')

  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'interactive',
    interactive: {
      type: 'carousel',
      body: { text: 'E aí! Sou o Zé Resenha ⚽ Seu parceiro de futebol no WhatsApp! Confere o que eu posso fazer:' },
      action: {
        cards: [
          {
            card_index: 0,
            type: 'cta_url',
            header: { type: 'image', image: { link: `${NGROK_URL}/static/images/carousel/ze-delivery-group-1-square-300.jpg` } },
            body: { text: '❤️ Seu time, sua paixão!' },
            action: { name: 'cta_url', parameters: { display_text: 'Escolher time', url: 'https://wa.me/5511991022409?text=Meu%20time%20%C3%A9' } }
          },
          {
            card_index: 1,
            type: 'cta_url',
            header: { type: 'image', image: { link: `${NGROK_URL}/static/images/carousel/ze-delivery-group-9-square-300.jpg` } },
            body: { text: '🔔 Nunca perca um jogo!' },
            action: { name: 'cta_url', parameters: { display_text: 'Ativar alertas', url: 'https://wa.me/5511991022409?text=Ativar%20alertas' } }
          },
          {
            card_index: 2,
            type: 'cta_url',
            header: { type: 'image', image: { link: `${NGROK_URL}/static/images/carousel/ze-delivery-group-square-300.jpg` } },
            body: { text: '🎯 Quiz de futebol!' },
            action: { name: 'cta_url', parameters: { display_text: 'Jogar quiz', url: 'https://wa.me/5511991022409?text=Quero%20quiz' } }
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

    console.log('\n✅ Carrossel enviado!')
    console.log('   Message ID:', response.data.messages[0].id)
  } catch (error: any) {
    console.error('\n❌ Erro:', JSON.stringify(error.response?.data || error.message, null, 2))
  }
}

sendCarousel('5511959915559')
