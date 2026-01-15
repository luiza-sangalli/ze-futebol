import axios from 'axios'
import * as dotenv from 'dotenv'

dotenv.config()

const WABA_ID = '1099740492030291'
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN

async function checkStatus() {
  try {
    const response = await axios.get(
      `https://graph.facebook.com/v21.0/${WABA_ID}/message_templates`,
      {
        params: { name: 'ze_resenha_v2' },
        headers: { 'Authorization': `Bearer ${ACCESS_TOKEN}` }
      }
    )
    console.log(JSON.stringify(response.data, null, 2))
  } catch (error: any) {
    console.error(error.response?.data || error.message)
  }
}

checkStatus()
