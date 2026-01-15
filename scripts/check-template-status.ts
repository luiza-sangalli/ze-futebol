import axios from 'axios'
import * as dotenv from 'dotenv'

dotenv.config()

const WABA_ID = '1099740492030291'
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN
const BASE_URL = 'https://graph.facebook.com/v21.0'

async function checkTemplateStatus() {
  console.log('📋 Verificando status do template...\n')

  try {
    const response = await axios.get(
      `${BASE_URL}/${WABA_ID}/message_templates`,
      {
        params: { name: 'ze_resenha_onboarding_v1' },
        headers: { 'Authorization': `Bearer ${ACCESS_TOKEN}` }
      }
    )

    if (response.data.data && response.data.data.length > 0) {
      const template = response.data.data[0]
      console.log('Nome:', template.name)
      console.log('Status:', template.status)
      console.log('ID:', template.id)
      console.log('Categoria:', template.category)
      
      if (template.status === 'APPROVED') {
        console.log('\n✅ Template APROVADO! Pronto pra usar!')
      } else if (template.status === 'PENDING') {
        console.log('\n⏳ Template ainda PENDENTE de aprovação')
      } else if (template.status === 'REJECTED') {
        console.log('\n❌ Template REJEITADO')
        console.log('Motivo:', template.quality_score?.reasons || 'Não informado')
      }
    } else {
      console.log('❌ Template não encontrado')
    }
  } catch (error: any) {
    console.error('Erro:', error.response?.data || error.message)
  }
}

checkTemplateStatus()
