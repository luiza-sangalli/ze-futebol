import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import axios, { AxiosInstance } from 'axios'
import { RedisService } from '../redis/redis.service'
import {
  Campeonato,
  CampeonatoDetalhado,
  Partida,
  PartidaResumo,
  Time,
  Atleta,
  TabelaResponse,
  Artilheiro,
  Rodada,
  Fase,
  PartidasTimeResponse,
  PartidasCampeonatoResponse,
  ContaInfo,
  ClassificacaoItem,
  TIMES_CONHECIDOS,
  CAMPEONATOS_CONHECIDOS,
} from './types'

@Injectable()
export class ApiFutebolService {
  private readonly logger = new Logger(ApiFutebolService.name)
  private readonly httpClient: AxiosInstance

  // Cache TTLs in seconds
  private readonly CACHE_TTL = {
    CAMPEONATOS: 3600,      // 1 hora
    TABELA: 300,            // 5 minutos
    ARTILHARIA: 300,        // 5 minutos
    PARTIDAS_AO_VIVO: 30,   // 30 segundos
    PARTIDA: 60,            // 1 minuto
    PARTIDA_FINALIZADA: 3600, // 1 hora
    TIMES: 3600,            // 1 hora
    ATLETAS: 3600,          // 1 hora
    RODADA: 300,            // 5 minutos
  }

  constructor(
    private readonly configService: ConfigService,
    private readonly redis: RedisService,
  ) {
    const baseUrl = this.configService.get<string>('apiFutebol.baseUrl') || 'https://api.api-futebol.com.br/v1'
    const token = this.configService.get<string>('apiFutebol.token')

    this.httpClient = axios.create({
      baseURL: baseUrl,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    })

    this.logger.log('✅ API Futebol client initialized')
  }

  // =============================================
  // CAMPEONATOS
  // =============================================

  async getCampeonatos(): Promise<Campeonato[]> {
    const cacheKey = 'campeonatos'
    const cached = await this.redis.getCached<Campeonato[]>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<Campeonato[]>('/campeonatos')
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.CAMPEONATOS)
    return response.data
  }

  async getCampeonato(campeonatoId: number): Promise<CampeonatoDetalhado> {
    const cacheKey = `campeonato:${campeonatoId}`
    const cached = await this.redis.getCached<CampeonatoDetalhado>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<CampeonatoDetalhado>(`/campeonatos/${campeonatoId}`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.CAMPEONATOS)
    return response.data
  }

  async getTabela(campeonatoId: number): Promise<TabelaResponse> {
    const cacheKey = `tabela:${campeonatoId}`
    const cached = await this.redis.getCached<TabelaResponse>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<TabelaResponse>(`/campeonatos/${campeonatoId}/tabela`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.TABELA)
    return response.data
  }

  async getArtilharia(campeonatoId: number): Promise<Artilheiro[]> {
    const cacheKey = `artilharia:${campeonatoId}`
    const cached = await this.redis.getCached<Artilheiro[]>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<Artilheiro[]>(`/campeonatos/${campeonatoId}/artilharia`)
    // Filtrar nulls que a API pode retornar
    const data = (response.data || []).filter(a => a !== null)
    await this.redis.setCached(cacheKey, data, this.CACHE_TTL.ARTILHARIA)
    return data
  }

  async getRodadas(campeonatoId: number): Promise<Rodada[]> {
    const cacheKey = `rodadas:${campeonatoId}`
    const cached = await this.redis.getCached<Rodada[]>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<Rodada[]>(`/campeonatos/${campeonatoId}/rodadas`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.RODADA)
    return response.data
  }

  async getRodada(campeonatoId: number, rodada: number): Promise<Rodada> {
    const cacheKey = `rodada:${campeonatoId}:${rodada}`
    const cached = await this.redis.getCached<Rodada>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<Rodada>(`/campeonatos/${campeonatoId}/rodadas/${rodada}`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.RODADA)
    return response.data
  }

  async getFases(campeonatoId: number): Promise<Fase[]> {
    const cacheKey = `fases:${campeonatoId}`
    const cached = await this.redis.getCached<Fase[]>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<Fase[]>(`/campeonatos/${campeonatoId}/fases`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.CAMPEONATOS)
    return response.data
  }

  async getPartidasCampeonato(campeonatoId: number): Promise<PartidasCampeonatoResponse> {
    const cacheKey = `partidas-campeonato:${campeonatoId}`
    const cached = await this.redis.getCached<PartidasCampeonatoResponse>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<PartidasCampeonatoResponse>(`/campeonatos/${campeonatoId}/partidas`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.PARTIDA)
    return response.data
  }

  // =============================================
  // PARTIDAS
  // =============================================

  async getPartidasAoVivo(): Promise<PartidaResumo[]> {
    const cacheKey = 'partidas-ao-vivo'
    const cached = await this.redis.getCached<PartidaResumo[]>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<PartidaResumo[]>('/ao-vivo')
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.PARTIDAS_AO_VIVO)
    return response.data
  }

  async getPartida(partidaId: number): Promise<Partida> {
    const cacheKey = `partida:${partidaId}`
    const cached = await this.redis.getCached<Partida>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<Partida>(`/partidas/${partidaId}`)
    
    // Cache mais longo para partidas finalizadas
    const ttl = response.data.status === 'finalizado' 
      ? this.CACHE_TTL.PARTIDA_FINALIZADA 
      : this.CACHE_TTL.PARTIDA
    
    await this.redis.setCached(cacheKey, response.data, ttl)
    return response.data
  }

  // =============================================
  // TIMES
  // =============================================

  async getTime(timeId: number): Promise<Time> {
    const cacheKey = `time:${timeId}`
    const cached = await this.redis.getCached<Time>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<Time>(`/times/${timeId}`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.TIMES)
    return response.data
  }

  async getProximasPartidasTime(timeId: number): Promise<PartidasTimeResponse> {
    const cacheKey = `proximas-partidas:${timeId}`
    const cached = await this.redis.getCached<PartidasTimeResponse>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<PartidasTimeResponse>(`/times/${timeId}/partidas/proximas`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.PARTIDA)
    return response.data
  }

  async getPartidasAnterioresTime(timeId: number): Promise<PartidasTimeResponse> {
    const cacheKey = `partidas-anteriores:${timeId}`
    const cached = await this.redis.getCached<PartidasTimeResponse>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<PartidasTimeResponse>(`/times/${timeId}/partidas/anteriores`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.PARTIDA)
    return response.data
  }

  async getPartidaAoVivoTime(timeId: number): Promise<PartidasTimeResponse> {
    const cacheKey = `ao-vivo-time:${timeId}`
    const cached = await this.redis.getCached<PartidasTimeResponse>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<PartidasTimeResponse>(`/times/${timeId}/partidas/ao-vivo`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.PARTIDAS_AO_VIVO)
    return response.data
  }

  // =============================================
  // ATLETAS
  // =============================================

  async getAtleta(atletaId: number): Promise<Atleta> {
    const cacheKey = `atleta:${atletaId}`
    const cached = await this.redis.getCached<Atleta>(cacheKey)
    if (cached) return cached

    const response = await this.httpClient.get<Atleta>(`/atletas/${atletaId}`)
    await this.redis.setCached(cacheKey, response.data, this.CACHE_TTL.ATLETAS)
    return response.data
  }

  // =============================================
  // CONTA
  // =============================================

  async getContaInfo(): Promise<ContaInfo> {
    const response = await this.httpClient.get<ContaInfo>('/me')
    return response.data
  }

  // =============================================
  // HELPERS - RESOLUÇÃO DE NOMES
  // =============================================

  /**
   * Resolve nome de time para time_id
   * Suporta apelidos como "Mengão" → Flamengo
   */
  resolveTimeId(nomeTime: string): number | null {
    const normalized = this.normalizeString(nomeTime)
    
    // Buscar direto pelo nome
    for (const [key, data] of Object.entries(TIMES_CONHECIDOS)) {
      if (key === normalized || this.normalizeString(data.nome) === normalized) {
        return data.id
      }
      // Buscar por apelidos
      if (data.apelidos.some(apelido => this.normalizeString(apelido) === normalized)) {
        return data.id
      }
    }
    
    return null
  }

  /**
   * Resolve nome de campeonato para campeonato_id
   */
  resolveCampeonatoId(nomeCampeonato: string): number | null {
    // Normaliza removendo acentos e convertendo para lowercase
    const normalized = this.normalizeString(nomeCampeonato)
    
    for (const [key, data] of Object.entries(CAMPEONATOS_CONHECIDOS)) {
      if (key === normalized || this.normalizeString(data.nome) === normalized) {
        return data.id
      }
      if (data.apelidos.some(apelido => this.normalizeString(apelido) === normalized)) {
        return data.id
      }
    }
    
    return null
  }

  /**
   * Normaliza string removendo acentos e convertendo para lowercase
   */
  private normalizeString(str: string): string {
    return str
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Remove acentos
  }

  /**
   * Busca time por nome na API (fallback se não estiver no mapeamento)
   */
  async findTimeByName(nome: string): Promise<{ time_id: number; nome_popular: string } | null> {
    // Primeiro tenta resolver localmente
    const localId = this.resolveTimeId(nome)
    if (localId) {
      const timeData = Object.values(TIMES_CONHECIDOS).find(t => t.id === localId)
      return { time_id: localId, nome_popular: timeData?.nome || nome }
    }
    
    // Se não encontrar, busca nas partidas ao vivo ou recentes
    // (workaround pois não há endpoint /times)
    try {
      const partidas = await this.getPartidasAoVivo()
      const normalized = nome.toLowerCase()
      
      for (const partida of partidas) {
        if (partida.time_mandante.nome_popular.toLowerCase().includes(normalized)) {
          return { 
            time_id: partida.time_mandante.time_id, 
            nome_popular: partida.time_mandante.nome_popular 
          }
        }
        if (partida.time_visitante.nome_popular.toLowerCase().includes(normalized)) {
          return { 
            time_id: partida.time_visitante.time_id, 
            nome_popular: partida.time_visitante.nome_popular 
          }
        }
      }
    } catch (error) {
      this.logger.warn(`Erro ao buscar time por nome: ${error}`)
    }
    
    return null
  }

  /**
   * Busca campeonato por nome na API
   */
  async findCampeonatoByName(nome: string): Promise<Campeonato | null> {
    // Primeiro tenta resolver localmente
    const localId = this.resolveCampeonatoId(nome)
    if (localId) {
      try {
        return await this.getCampeonato(localId)
      } catch {
        // Continua para busca na API
      }
    }
    
    // Busca na lista de campeonatos
    const campeonatos = await this.getCampeonatos()
    const normalized = nome.toLowerCase()
    
    return campeonatos.find(c =>
      c.nome.toLowerCase().includes(normalized) ||
      c.nome_popular.toLowerCase().includes(normalized) ||
      c.slug.includes(normalized)
    ) || null
  }

  // =============================================
  // HELPERS - EXTRAÇÃO DE DADOS
  // =============================================

  /**
   * Extrai classificação "flat" da resposta dinâmica da tabela
   * Lida com dois formatos:
   * 1. Array direto (Brasileirão pontos corridos)
   * 2. Objeto com fases/grupos (campeonatos mistos)
   */
  extractClassificacao(tabela: TabelaResponse | ClassificacaoItem[]): ClassificacaoItem[] {
    // Se for array direto (Brasileirão), retorna ordenado
    if (Array.isArray(tabela)) {
      return tabela.sort((a, b) => a.posicao - b.posicao)
    }
    
    const items: ClassificacaoItem[] = []
    
    if (!tabela || typeof tabela !== 'object') {
      return items
    }
    
    for (const faseKey of Object.keys(tabela)) {
      const fase = tabela[faseKey]
      if (!fase || typeof fase !== 'object') continue
      
      for (const grupoKey of Object.keys(fase)) {
        const grupo = fase[grupoKey]
        // Garante que é um array antes do spread
        if (Array.isArray(grupo)) {
          items.push(...grupo)
        }
      }
    }
    
    // Ordena por posição
    return items.sort((a, b) => a.posicao - b.posicao)
  }

  /**
   * Extrai lista flat de partidas da resposta do time
   */
  extractPartidasTime(response: PartidasTimeResponse): PartidaResumo[] {
    const partidas: PartidaResumo[] = []
    
    for (const campeonatoKey of Object.keys(response)) {
      partidas.push(...response[campeonatoKey])
    }
    
    // Ordena por data
    return partidas.sort((a, b) => {
      const dateA = this.parseDataBR(a.data_realizacao)
      const dateB = this.parseDataBR(b.data_realizacao)
      return dateA.getTime() - dateB.getTime()
    })
  }

  /**
   * Converte data BR (DD/MM/YYYY) para Date
   */
  parseDataBR(dataBR: string): Date {
    const [dia, mes, ano] = dataBR.split('/')
    return new Date(parseInt(ano), parseInt(mes) - 1, parseInt(dia))
  }

  /**
   * Formata data para exibição amigável
   */
  formatDataAmigavel(dataBR: string, hora?: string): string {
    const date = this.parseDataBR(dataBR)
    const hoje = new Date()
    const amanha = new Date(hoje)
    amanha.setDate(amanha.getDate() + 1)
    
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'short', 
      day: '2-digit', 
      month: '2-digit' 
    }
    
    let dataStr: string
    if (date.toDateString() === hoje.toDateString()) {
      dataStr = 'Hoje'
    } else if (date.toDateString() === amanha.toDateString()) {
      dataStr = 'Amanhã'
    } else {
      dataStr = date.toLocaleDateString('pt-BR', options)
    }
    
    return hora ? `${dataStr} às ${hora}` : dataStr
  }

  /**
   * Retorna uma data relativa no formato DD/MM/YYYY
   * @param diasAtras - número de dias para voltar (0 = hoje, 1 = ontem, etc.)
   */
  getDataRelativaBR(diasAtras: number = 1): string {
    const data = new Date()
    data.setDate(data.getDate() - diasAtras)
    const dia = String(data.getDate()).padStart(2, '0')
    const mes = String(data.getMonth() + 1).padStart(2, '0')
    const ano = data.getFullYear()
    return `${dia}/${mes}/${ano}`
  }

  /**
   * Alias para compatibilidade
   */
  getOntemBR(): string {
    return this.getDataRelativaBR(1)
  }

  /**
   * Interpreta uma string de data e retorna no formato DD/MM/YYYY
   * Suporta: "ontem", "anteontem", "hoje", DD/MM, DD/MM/YYYY
   */
  interpretarData(dataInput: string): string {
    const input = dataInput.toLowerCase().trim()
    const hoje = new Date()
    
    // Palavras-chave
    if (input === 'hoje') {
      return this.getDataRelativaBR(0)
    }
    if (input === 'ontem') {
      return this.getDataRelativaBR(1)
    }
    if (input === 'anteontem') {
      return this.getDataRelativaBR(2)
    }
    
    // Dias da semana (ex: "segunda", "terça")
    const diasSemana: Record<string, number> = {
      'domingo': 0, 'dom': 0,
      'segunda': 1, 'seg': 1,
      'terca': 2, 'ter': 2,
      'quarta': 3, 'qua': 3,
      'quinta': 4, 'qui': 4,
      'sexta': 5, 'sex': 5,
      'sabado': 6, 'sab': 6,
    }
    
    const diaSemanaInput = this.normalizeString(input)
    if (diasSemana[diaSemanaInput] !== undefined) {
      const diaSemanaAlvo = diasSemana[diaSemanaInput]
      const diaSemanaHoje = hoje.getDay()
      let diasAtras = diaSemanaHoje - diaSemanaAlvo
      if (diasAtras <= 0) diasAtras += 7 // Se for no futuro, assume semana passada
      return this.getDataRelativaBR(diasAtras)
    }
    
    // Formato DD/MM ou DD/MM/YYYY
    const matchData = input.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/)
    if (matchData) {
      const dia = matchData[1].padStart(2, '0')
      const mes = matchData[2].padStart(2, '0')
      let ano = matchData[3] ? matchData[3] : String(hoje.getFullYear())
      if (ano.length === 2) ano = '20' + ano
      return `${dia}/${mes}/${ano}`
    }
    
    // Se não entender, assume ontem
    return this.getDataRelativaBR(1)
  }

  /**
   * Busca jogos que aconteceram em uma data específica
   * @param dataInput - "ontem", "anteontem", "hoje", DD/MM, DD/MM/YYYY, ou dia da semana
   */
  async getJogosPorData(dataInput: string = 'ontem'): Promise<{ data: string; partidas: PartidaResumo[] }> {
    const dataBR = this.interpretarData(dataInput)
    const cacheKey = `jogos-data:${dataBR}`
    
    const cached = await this.redis.getCached<PartidaResumo[]>(cacheKey)
    if (cached) {
      return { data: dataBR, partidas: cached }
    }

    const partidasMap = new Map<number, PartidaResumo>()

    // Times populares para buscar (cobertura ampla)
    const timesIds = [
      18,  // Flamengo
      56,  // Palmeiras
      65,  // Corinthians
      57,  // São Paulo
      23,  // Vasco
      22,  // Botafogo
      26,  // Fluminense
      44,  // Internacional
      45,  // Grêmio
      37,  // Cruzeiro
      51,  // Atlético-MG
      55,  // Santos
      338, // Mirassol
    ]

    // Busca partidas anteriores de cada time e filtra pela data
    const promises = timesIds.map(async (timeId) => {
      try {
        const response = await this.getPartidasAnterioresTime(timeId)
        const partidas = this.extractPartidasTime(response)
        
        for (const partida of partidas) {
          if (partida.data_realizacao === dataBR && !partidasMap.has(partida.partida_id)) {
            partidasMap.set(partida.partida_id, partida)
          }
        }
      } catch (error) {
        this.logger.warn(`Erro ao buscar partidas do time ${timeId}: ${error}`)
      }
    })

    await Promise.all(promises)

    const jogosDaData = Array.from(partidasMap.values()).sort((a, b) => {
      const horaA = a.hora_realizacao || '00:00'
      const horaB = b.hora_realizacao || '00:00'
      return horaA.localeCompare(horaB)
    })

    // Cache por 5 minutos
    await this.redis.setCached(cacheKey, jogosDaData, 300)
    return { data: dataBR, partidas: jogosDaData }
  }
}
