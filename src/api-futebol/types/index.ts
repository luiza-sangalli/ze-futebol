// =============================================
// API FUTEBOL - TIPOS BASEADOS NA DOCUMENTAÇÃO OFICIAL
// Atualizado: 2025-12-01
// =============================================

// =============================================
// CAMPEONATO
// =============================================

export interface Edicao {
  edicao_id: number
  temporada: string
  nome: string
  nome_popular: string
  slug: string
}

export interface FaseResumo {
  fase_id: number
  nome: string
  slug: string
  tipo: 'mata-mata' | 'pontos-corridos' | 'grupos'
  _link: string
}

export interface RodadaResumo {
  nome: string
  slug: string
  rodada: number
  status: 'encerrada' | 'andamento' | 'agendada'
}

export interface Campeonato {
  campeonato_id: number
  nome: string
  slug: string
  nome_popular: string
  edicao_atual?: Edicao
  fase_atual?: FaseResumo
  rodada_atual?: RodadaResumo | null
  status: 'andamento' | 'finalizado' | 'aguardando'
  tipo: string
  logo: string
  regiao: 'nacional' | 'regional' | 'internacional'
  _link: string
}

export interface CampeonatoDetalhado extends Campeonato {
  fases: Fase[]
}

// =============================================
// FASE
// =============================================

export interface Fase {
  fase_id: number
  edicao: Edicao
  nome: string
  slug: string
  status: 'finalizado' | 'andamento' | 'aguardando-resultados'
  decisivo: boolean
  eliminatorio: boolean
  ida_e_volta: boolean
  tipo: 'mata-mata' | 'pontos-corridos' | 'grupos'
  grupos: any[]
  chaves: Chave[]
  rodadas: any[]
  proxima_fase: FaseResumo | null
  fase_anterior: FaseResumo | null
  _link: string
}

export interface Chave {
  nome: string
  slug: string
  partida_ida?: PartidaResumo
  partida_volta?: PartidaResumo | []
}

// =============================================
// RODADA
// =============================================

export interface Rodada {
  nome: string
  slug: string
  rodada: number
  status: 'encerrada' | 'andamento' | 'agendada'
  proxima_rodada: RodadaResumo | null
  rodada_anterior: RodadaResumo | null
  _link: string
  partidas?: PartidaResumo[]
}

// =============================================
// TIME
// =============================================

export interface TimeResumo {
  time_id: number
  nome_popular: string
  sigla: string
  escudo: string
}

export interface Time extends TimeResumo {
  nome: string
  apelido: string
}

// =============================================
// ATLETA
// =============================================

export interface Posicao {
  nome: string
  sigla: string
}

export interface AtletaResumo {
  atleta_id: number
  nome_popular: string
}

export interface Atleta extends AtletaResumo {
  nome: string
  posicao: Posicao | []
}

export interface AtletaEscalacao {
  atleta: AtletaResumo
  camisa: string
  ordem: number
  posicao: Posicao | []
}

// =============================================
// TÉCNICO
// =============================================

export interface Tecnico {
  tecnico_id: number
  nome_popular: string
}

// =============================================
// ESTÁDIO
// =============================================

export interface Estadio {
  estadio_id: number
  nome_popular: string
}

// =============================================
// PARTIDA
// =============================================

export interface PartidaResumo {
  partida_id: number
  campeonato: {
    campeonato_id: number
    nome: string
    slug: string
  }
  placar?: string
  time_mandante: TimeResumo
  time_visitante: TimeResumo
  placar_mandante?: number
  placar_visitante?: number
  disputa_penalti: boolean | DisputaPenalti
  status: 'finalizado' | 'andamento' | 'agendado' | 'adiado' | 'cancelado'
  slug: string
  data_realizacao: string  // DD/MM/YYYY
  hora_realizacao: string  // HH:mm
  data_realizacao_iso: string
  estadio?: Estadio
  _link?: string
}

export interface DisputaPenalti {
  placar_penalti_mandante: number
  placar_penalti_visitante: number
  cobrancas: CobrancaPenalti[]
}

export interface CobrancaPenalti {
  atleta: AtletaResumo
  time: TimeResumo
  status: 'converteu' | 'perdeu'
}

export interface Partida extends PartidaResumo {
  fase?: FaseResumo
  estatisticas: {
    mandante: any[]
    visitante: any[]
  }
  escalacoes: {
    mandante: Escalacao
    visitante: Escalacao
  }
  gols: {
    mandante: Gol[]
    visitante: Gol[]
  }
  substituicoes: {
    mandante: Substituicao[]
    visitante: Substituicao[]
  }
  cartoes: {
    amarelo: {
      mandante: Cartao[]
      visitante: Cartao[]
    }
    vermelho: {
      mandante: Cartao[]
      visitante: Cartao[]
    }
  }
}

// =============================================
// ESCALAÇÃO
// =============================================

export interface Escalacao {
  esquema_tatico: string
  tecnico: Tecnico
  titulares: AtletaEscalacao[]
  reservas: AtletaEscalacao[]
}

// =============================================
// GOL
// =============================================

export interface Gol {
  atleta: AtletaResumo
  minuto: string
  periodo: string  // "1º tempo", "2º tempo", "PRIMEIRO_TEMPO_PRORROGACAO", etc
  penalti: boolean
  gol_contra: boolean
}

// =============================================
// SUBSTITUIÇÃO
// =============================================

export interface Substituicao {
  saiu: AtletaResumo
  entrou: AtletaResumo
  periodo: string
  minuto: string
}

// =============================================
// CARTÃO
// =============================================

export interface Cartao {
  cartao_id: number
  atleta: AtletaResumo
  minuto: string
  periodo: string
}

// =============================================
// TABELA (CLASSIFICAÇÃO)
// =============================================

export interface ClassificacaoItem {
  posicao: number
  pontos: number
  time: TimeResumo
  jogos: number
  vitorias: number
  empates: number
  derrotas: number
  gols_pro: number
  gols_contra: number
  saldo_gols: number
  aproveitamento: number
  variacao_posicao: number
  ultimos_jogos: string[]  // ["v", "e", "d"]
}

// Tabela é um objeto dinâmico com chaves por fase/grupo
export type TabelaResponse = {
  [faseSlug: string]: {
    [grupoSlug: string]: ClassificacaoItem[]
  }
}

// =============================================
// ARTILHARIA
// =============================================

export interface Artilheiro {
  posicao: number
  atleta: AtletaResumo
  time: TimeResumo
  gols: number
}

// =============================================
// PARTIDAS DO TIME (RESPONSE DINÂMICO)
// =============================================

export type PartidasTimeResponse = {
  [campeonatoSlug: string]: PartidaResumo[]
}

// =============================================
// PARTIDAS DO CAMPEONATO (RESPONSE DINÂMICO)
// =============================================

export interface PartidasCampeonatoResponse {
  campeonato: {
    campeonato_id: number
    nome: string
    slug: string
  }
  partidas: {
    [faseSlug: string]: {
      [chaveSlug: string]: {
        ida?: PartidaResumo
        volta?: PartidaResumo
      }
    }
  }
}

// =============================================
// CONTA (/me)
// =============================================

export interface ContaInfo {
  nome: string
  sobrenome: string
  email: string
  organizacao: string
  plano: {
    tipo: string
    requisicoes: number
    data_vencimento: string
  }
  api_keys: {
    live: string
    test: string
  }
  campeonatos: Array<{
    campeonato_id: number
    nome: string
    slug: string
  }>
}

// =============================================
// MAPEAMENTO DE TIMES CONHECIDOS
// =============================================

export const TIMES_CONHECIDOS: Record<string, { id: number; nome: string; apelidos: string[] }> = {
  // ========== SÉRIE A 2025 (IDs VALIDADOS NA API) ==========
  flamengo: { id: 18, nome: 'Flamengo', apelidos: ['mengão', 'fla', 'mengao', 'rubro-negro', 'mengo'] },
  palmeiras: { id: 56, nome: 'Palmeiras', apelidos: ['verdão', 'verdao', 'porco', 'palestra', 'sep'] },
  cruzeiro: { id: 37, nome: 'Cruzeiro', apelidos: ['raposa', 'cabuloso', 'celeste', 'zeiro'] },
  mirassol: { id: 60, nome: 'Mirassol', apelidos: ['leão de mirassol', 'mira'] },
  botafogo: { id: 22, nome: 'Botafogo', apelidos: ['bota', 'fogão', 'fogao', 'glorioso', 'alvinegro'] },
  fluminense: { id: 26, nome: 'Fluminense', apelidos: ['flu', 'tricolor', 'nense', 'fluzão'] },
  bahia: { id: 68, nome: 'Bahia', apelidos: ['tricolor baiano', 'esquadrão', 'esquadrao', 'bea'] },
  'sao paulo': { id: 57, nome: 'São Paulo', apelidos: ['spfc', 'tricolor paulista', 'soberano', 'são paulo', 'sampa'] },
  corinthians: { id: 65, nome: 'Corinthians', apelidos: ['timão', 'timao', 'coringão', 'coringao', 'sccp'] },
  gremio: { id: 45, nome: 'Grêmio', apelidos: ['tricolor gaúcho', 'imortal', 'grêmio'] },
  vasco: { id: 23, nome: 'Vasco', apelidos: ['vascão', 'vascao', 'gigante da colina', 'cruzmaltino'] },
  bragantino: { id: 64, nome: 'Bragantino', apelidos: ['braga', 'massa bruta', 'red bull bragantino'] },
  'atletico-mg': { id: 30, nome: 'Atlético-MG', apelidos: ['galo', 'atlético mineiro', 'atletico mineiro', 'cam', 'galão'] },
  ceara: { id: 105, nome: 'Ceará', apelidos: ['vozão', 'vozao', 'ceará'] },
  vitoria: { id: 102, nome: 'Vitória', apelidos: ['vitória', 'rubro-negro baiano', 'leão da barra'] },
  santos: { id: 63, nome: 'Santos', apelidos: ['peixe', 'alvinegro praiano', 'sfc'] },
  internacional: { id: 44, nome: 'Internacional', apelidos: ['inter', 'colorado', 'colorado gaúcho', 'sci'] },
  fortaleza: { id: 131, nome: 'Fortaleza', apelidos: ['leão do pici', 'tricolor de aço', 'laion', 'fec'] },
  juventude: { id: 43, nome: 'Juventude', apelidos: ['ju', 'papo', 'alviverde gaúcho', 'juve'] },
  sport: { id: 79, nome: 'Sport', apelidos: ['leão da ilha', 'rubro-negro pernambucano', 'sport recife'] },
  // OBS: Times não mapeados serão buscados automaticamente nas partidas ao vivo/recentes
}

// =============================================
// MAPEAMENTO DE CAMPEONATOS CONHECIDOS
// =============================================

export const CAMPEONATOS_CONHECIDOS: Record<string, { id: number; nome: string; apelidos: string[] }> = {
  brasileirao: { 
    id: 10, 
    nome: 'Campeonato Brasileiro', 
    apelidos: ['brasileirão', 'brasileirao', 'brasileiro', 'serie a', 'série a', 'brasileirao serie a', 'campeonato brasileiro', 'br'] 
  },
  'copa-do-brasil': { 
    id: 2, 
    nome: 'Copa do Brasil', 
    apelidos: ['copa brasil', 'cdb', 'copa do brasil', 'copadobrasil'] 
  },
  libertadores: { 
    id: 7, 
    nome: 'Copa Libertadores', 
    apelidos: ['liberta', 'libertadores', 'copa libertadores', 'conmebol libertadores'] 
  },
  paulistao: { 
    id: 9, 
    nome: 'Campeonato Paulista', 
    apelidos: ['paulista', 'paulistão', 'paulistao', 'campeonato paulista'] 
  },
  carioca: { 
    id: 6, 
    nome: 'Campeonato Carioca', 
    apelidos: ['cariocão', 'cariocao', 'campeonato carioca', 'carioquinha'] 
  },
}
