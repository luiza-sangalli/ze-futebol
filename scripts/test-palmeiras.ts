import * as dotenv from 'dotenv'
import axios from 'axios'

dotenv.config()

const API_TOKEN = process.env.API_FUTEBOL_TOKEN
const BASE_URL = 'https://api.api-futebol.com.br/v1'

async function testPalmeiras() {
  console.log('🔍 Testando API do Palmeiras...\n')
  
  const client = axios.create({
    baseURL: BASE_URL,
    headers: { 'Authorization': `Bearer ${API_TOKEN}` }
  })

  // ID do Palmeiras na API
  const palmeirasId = 17 // Palmeiras

  try {
    // 1. Buscar info do time
    console.log('1. Info do Palmeiras:')
    const info = await client.get(`/times/${palmeirasId}`)
    console.log(`   ✅ ${info.data.nome_popular} - ID: ${info.data.time_id}`)

    // 2. Buscar próximos jogos
    console.log('\n2. Próximos jogos:')
    const proximos = await client.get(`/times/${palmeirasId}/partidas/proximas`)
    if (proximos.data && proximos.data.length > 0) {
      proximos.data.slice(0, 3).forEach((p: any) => {
        console.log(`   ⚽ ${p.time_mandante?.nome_popular || 'TBD'} x ${p.time_visitante?.nome_popular || 'TBD'} - ${p.data_realizacao || 'Data TBD'}`)
      })
    } else {
      console.log('   ⚠️ Nenhum jogo encontrado')
    }

    // 3. Buscar partidas anteriores
    console.log('\n3. Últimos jogos:')
    const anteriores = await client.get(`/times/${palmeirasId}/partidas/anteriores`)
    if (anteriores.data && anteriores.data.length > 0) {
      anteriores.data.slice(0, 3).forEach((p: any) => {
        console.log(`   ⚽ ${p.time_mandante?.nome_popular} ${p.placar_mandante} x ${p.placar_visitante} ${p.time_visitante?.nome_popular}`)
      })
    } else {
      console.log('   ⚠️ Nenhum jogo encontrado')
    }

  } catch (error: any) {
    console.error('❌ ERRO:', error.response?.status, error.response?.data || error.message)
  }
}

testPalmeiras()
