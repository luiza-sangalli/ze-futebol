import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import { ApiFutebolService } from '../api-futebol/api-futebol.service'
import { FinopsService } from '../finops/finops.service'
import { SessionService } from '../session/session.service'
import { QuizService } from '../quiz/quiz.service'
import { AlertsService } from '../alerts/alerts.service'

/**
 * ToolsService - 16 Tools otimizadas para o Zé Resenha
 * 
 * TIER 1 - Core (Alta frequência):
 *   - get_partidas_ao_vivo
 *   - get_tabela_campeonato
 *   - get_proximos_jogos_time
 *   - get_ultimos_resultados_time
 *   - get_jogos_por_data
 * 
 * TIER 2 - Complementares:
 *   - get_detalhes_partida
 *   - get_artilheiros
 *   - list_campeonatos
 *   - get_jogos_rodada
 * 
 * TIER 3 - Especializado:
 *   - get_info_time
 *   - check_time_jogando_agora
 * 
 * TIER 4 - Personalização:
 *   - salvar_time_favorito
 * 
 * TIER 5 - Engajamento:
 *   - iniciar_quiz
 *   - responder_quiz
 *   - mostrar_menu
 * 
 * TIER 6 - Alertas:
 *   - gerenciar_alertas
 */
@Injectable()
export class ToolsService {
  private readonly logger = new Logger(ToolsService.name)
  
  // Contexto atual (setado pelo agent antes de processar)
  private currentPhoneNumber: string | null = null

  constructor(
    private readonly apiFutebol: ApiFutebolService,
    private readonly finops: FinopsService,
    private readonly sessionService: SessionService,
    private readonly quizService: QuizService,
    private readonly alertsService: AlertsService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Retorna a URL da imagem do menu (configurada via env)
   */
  private getMenuImageUrl(): string | undefined {
    return this.configService.get<string>('whatsapp.menuImageUrl')
  }
  
  /**
   * Define o contexto do usuário atual (chamado pelo AgentService)
   */
  setCurrentUser(phoneNumber: string) {
    this.currentPhoneNumber = phoneNumber
  }

  /**
   * Retorna todas as tools disponíveis para o Agent
   */
  getAllTools() {
    return [
      // TIER 1 - Core
      this.getPartidasAoVivoTool(),
      this.getTabelaCampeonatoTool(),
      this.getProximosJogosTimeTool(),
      this.getUltimosResultadosTimeTool(),
      this.getJogosOntemTool(),
      
      // TIER 2 - Complementares
      this.getDetalhesPartidaTool(),
      this.getArtilheirosTool(),
      this.listCampeonatosTool(),
      this.getJogosRodadaTool(),
      
      // TIER 3 - Especializado
      this.getInfoTimeTool(),
      this.checkTimeJogandoAgoraTool(),
      
      // TIER 4 - Personalização
      this.salvarTimeFavoritoTool(),
      
      // TIER 5 - Engajamento
      this.iniciarQuizTool(),
      this.responderQuizTool(),
      this.mostrarMenuTool(),
      
      // TIER 6 - Alertas
      this.gerenciarAlertasTool(),
      
      // TIER 7 - Zé Delivery Cross-sell
      this.mostrarPromoZeTool(),
    ]
  }

  // =============================================
  // TIER 1 - CORE TOOLS
  // =============================================

  /**
   * TOOL: get_partidas_ao_vivo
   * Retorna partidas em andamento agora
   */
  private getPartidasAoVivoTool() {
    return tool(
      async () => {
        this.logger.debug('🔧 Tool: get_partidas_ao_vivo')
        await this.finops.trackApiCall('get_partidas_ao_vivo')

        try {
          const partidas = await this.apiFutebol.getPartidasAoVivo()
          
          if (!partidas || partidas.length === 0) {
            return JSON.stringify({
              success: true,
              message: 'Não tem nenhum jogo rolando agora',
              partidas: [],
            })
          }

          const formatted = partidas.map(p => ({
            id: p.partida_id,
            campeonato: p.campeonato.nome,
            mandante: p.time_mandante.nome_popular,
            visitante: p.time_visitante.nome_popular,
            placar: p.placar || `${p.placar_mandante ?? 0} x ${p.placar_visitante ?? 0}`,
            estadio: p.estadio?.nome_popular,
          }))

          return JSON.stringify({
            success: true,
            total: partidas.length,
            partidas: formatted,
          })
        } catch (error: any) {
          this.logger.error('Erro get_partidas_ao_vivo:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui buscar os jogos ao vivo' })
        }
      },
      {
        name: 'get_partidas_ao_vivo',
        description: `Retorna as partidas de futebol que estão acontecendo AGORA (ao vivo).
USE QUANDO: usuário perguntar sobre jogos ao vivo, placar atual, tem jogo agora, o que está rolando.
EXEMPLOS: "Tem jogo agora?", "Qual o placar?", "Jogos ao vivo", "O que tá rolando?"`,
        schema: z.object({}),
      },
    )
  }

  /**
   * TOOL: get_tabela_campeonato
   * Retorna tabela de classificação de um campeonato
   */
  private getTabelaCampeonatoTool() {
    return tool(
      async ({ campeonato }) => {
        this.logger.debug(`🔧 Tool: get_tabela_campeonato - ${campeonato}`)
        await this.finops.trackApiCall('get_tabela_campeonato')

        try {
          const camp = await this.apiFutebol.findCampeonatoByName(campeonato)
          if (!camp) {
            return JSON.stringify({ 
              success: false, 
              error: `Campeonato "${campeonato}" não encontrado. Tente: Brasileirão, Copa do Brasil, Paulistão, Carioca.` 
            })
          }

          const tabela = await this.apiFutebol.getTabela(camp.campeonato_id)
          const classificacao = this.apiFutebol.extractClassificacao(tabela)
          
          if (classificacao.length === 0) {
            return JSON.stringify({
              success: true,
              campeonato: camp.nome_popular,
              message: 'Tabela ainda não disponível para este campeonato',
            })
          }

          // Retorna tabela COMPLETA (todos os times)
          const tabelaFormatada = classificacao.map(t => ({
            pos: t.posicao,
            time: t.time.nome_popular,
            pts: t.pontos,
            j: t.jogos,
            v: t.vitorias,
            e: t.empates,
            d: t.derrotas,
            sg: t.saldo_gols,
            ultimos: t.ultimos_jogos?.join('').toUpperCase() || '',
          }))

          // Marca zona de rebaixamento (últimos 4 para Brasileirão)
          const zonaRebaixamento = tabelaFormatada.slice(-4)

          return JSON.stringify({
            success: true,
            campeonato: camp.nome_popular,
            rodada_atual: camp.rodada_atual?.rodada,
            tabela: tabelaFormatada,
            zona_rebaixamento: zonaRebaixamento,
            total_times: classificacao.length,
          })
        } catch (error: any) {
          this.logger.error('Erro get_tabela_campeonato:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui buscar a tabela' })
        }
      },
      {
        name: 'get_tabela_campeonato',
        description: `Retorna a tabela de classificação de um campeonato brasileiro.
USE QUANDO: usuário perguntar sobre tabela, classificação, quem está na frente, posição do time, liderança.
EXEMPLOS: "Tabela do Brasileirão", "Classificação do Paulistão", "Quem tá liderando?", "Posição do Flamengo"`,
        schema: z.object({
          campeonato: z.string().describe('Nome do campeonato: brasileirão, copa do brasil, paulistão, carioca, libertadores'),
        }),
      },
    )
  }

  /**
   * TOOL: get_proximos_jogos_time
   * Retorna próximas partidas de um time específico
   */
  private getProximosJogosTimeTool() {
    return tool(
      async ({ time }) => {
        this.logger.debug(`🔧 Tool: get_proximos_jogos_time - ${time}`)
        await this.finops.trackApiCall('get_proximos_jogos_time')

        try {
          const timeData = await this.apiFutebol.findTimeByName(time)
          if (!timeData) {
            return JSON.stringify({ 
              success: false, 
              error: `Time "${time}" não encontrado. Tente o nome oficial: Flamengo, Corinthians, Palmeiras, etc.` 
            })
          }

          const response = await this.apiFutebol.getProximasPartidasTime(timeData.time_id)
          const partidas = this.apiFutebol.extractPartidasTime(response)
          
          if (partidas.length === 0) {
            return JSON.stringify({
              success: true,
              time: timeData.nome_popular,
              message: 'Não encontrei próximos jogos agendados',
              partidas: [],
            })
          }

          const proximos = partidas.slice(0, 5).map(p => {
            const adversario = p.time_mandante.time_id === timeData.time_id
              ? p.time_visitante.nome_popular
              : p.time_mandante.nome_popular
            const local = p.time_mandante.time_id === timeData.time_id ? 'Casa' : 'Fora'
            
            return {
              campeonato: p.campeonato.nome,
              adversario,
              local,
              data: this.apiFutebol.formatDataAmigavel(p.data_realizacao, p.hora_realizacao),
              estadio: p.estadio?.nome_popular,
            }
          })

          return JSON.stringify({
            success: true,
            time: timeData.nome_popular,
            proximos_jogos: proximos,
          })
        } catch (error: any) {
          this.logger.error('Erro get_proximos_jogos_time:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui buscar os próximos jogos' })
        }
      },
      {
        name: 'get_proximos_jogos_time',
        description: `Busca os próximos jogos agendados de um time específico.
USE QUANDO: usuário perguntar quando um time joga, próximo jogo, calendário, agenda de partidas.
EXEMPLOS: "Quando o Flamengo joga?", "Próximo jogo do Corinthians", "Agenda do Palmeiras", "Quando é o clássico?"`,
        schema: z.object({
          time: z.string().describe('Nome do time: Flamengo, Corinthians, Palmeiras, São Paulo, Vasco, Botafogo, Fluminense, etc.'),
        }),
      },
    )
  }

  /**
   * TOOL: get_ultimos_resultados_time
   * Retorna últimos jogos e resultados de um time
   */
  private getUltimosResultadosTimeTool() {
    return tool(
      async ({ time }) => {
        this.logger.debug(`🔧 Tool: get_ultimos_resultados_time - ${time}`)
        await this.finops.trackApiCall('get_ultimos_resultados_time')

        try {
          const timeData = await this.apiFutebol.findTimeByName(time)
          if (!timeData) {
            return JSON.stringify({ 
              success: false, 
              error: `Time "${time}" não encontrado` 
            })
          }

          const response = await this.apiFutebol.getPartidasAnterioresTime(timeData.time_id)
          const partidas = this.apiFutebol.extractPartidasTime(response)
          
          if (partidas.length === 0) {
            return JSON.stringify({
              success: true,
              time: timeData.nome_popular,
              message: 'Não encontrei jogos anteriores',
              partidas: [],
            })
          }

          // Últimos 5 jogos (mais recentes primeiro)
          const ultimos = partidas.slice(-5).reverse().map(p => {
            const foiMandante = p.time_mandante.time_id === timeData.time_id
            const adversario = foiMandante 
              ? p.time_visitante.nome_popular 
              : p.time_mandante.nome_popular
            const golsTime = foiMandante ? p.placar_mandante : p.placar_visitante
            const golsAdv = foiMandante ? p.placar_visitante : p.placar_mandante
            
            let resultado = 'E'
            if (golsTime !== undefined && golsAdv !== undefined) {
              if (golsTime > golsAdv) resultado = 'V'
              else if (golsTime < golsAdv) resultado = 'D'
            }
            
            return {
              partida_id: p.partida_id,
              campeonato: p.campeonato.nome,
              adversario,
              placar: p.placar || `${p.placar_mandante} x ${p.placar_visitante}`,
              resultado,
              data: p.data_realizacao,
              estadio: p.estadio?.nome_popular || null,
            }
          })

          // Calcular sequência
          const sequencia = ultimos.map(u => u.resultado).join('')

          return JSON.stringify({
            success: true,
            time: timeData.nome_popular,
            sequencia,
            ultimos_jogos: ultimos,
          })
        } catch (error: any) {
          this.logger.error('Erro get_ultimos_resultados_time:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui buscar os últimos jogos' })
        }
      },
      {
        name: 'get_ultimos_resultados_time',
        description: `Busca os últimos jogos e resultados de um time (como está a fase do time).
USE QUANDO: usuário perguntar como está o time, últimos jogos, resultados recentes, fase do time, sequência.
EXEMPLOS: "Como tá o Corinthians?", "Últimos jogos do Flamengo", "Sequência do Palmeiras", "Fase do Santos"`,
        schema: z.object({
          time: z.string().describe('Nome do time'),
        }),
      },
    )
  }

  /**
   * TOOL: get_jogos_por_data
   * Retorna jogos que aconteceram em uma data específica
   */
  private getJogosOntemTool() {
    return tool(
      async ({ data }) => {
        this.logger.debug(`🔧 Tool: get_jogos_por_data - ${data || 'ontem'}`)
        await this.finops.trackApiCall('get_jogos_por_data')

        try {
          const resultado = await this.apiFutebol.getJogosPorData(data || 'ontem')
          
          if (!resultado.partidas || resultado.partidas.length === 0) {
            return JSON.stringify({
              success: true,
              data: resultado.data,
              message: `Não encontrei jogos em ${resultado.data} nos campeonatos que acompanho`,
              partidas: [],
            })
          }

          const formatted = resultado.partidas.map(p => ({
            id: p.partida_id,
            campeonato: p.campeonato.nome,
            mandante: p.time_mandante.nome_popular,
            visitante: p.time_visitante.nome_popular,
            placar: p.status === 'finalizado'
              ? `${p.placar_mandante} x ${p.placar_visitante}`
              : p.placar || 'N/D',
            hora: p.hora_realizacao,
            estadio: p.estadio?.nome_popular,
          }))

          return JSON.stringify({
            success: true,
            data: resultado.data,
            total: resultado.partidas.length,
            partidas: formatted,
          })
        } catch (error: any) {
          this.logger.error('Erro get_jogos_por_data:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui buscar os jogos dessa data' })
        }
      },
      {
        name: 'get_jogos_por_data',
        description: `Retorna os jogos de futebol que aconteceram em uma data específica.
USE QUANDO: usuário perguntar sobre jogos de um dia específico, ontem, anteontem, ou um dia da semana.
FORMATOS ACEITOS para o parâmetro 'data':
- "ontem", "anteontem", "hoje"
- Dia da semana: "segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"
- Data: "01/12" ou "01/12/2025"
EXEMPLOS: "Qual jogo teve ontem?", "Jogos de sábado", "Resultados do dia 25/11", "O que rolou na sexta?"`,
        schema: z.object({
          data: z.string().optional().describe('Data dos jogos: "ontem", "anteontem", dia da semana (ex: "sabado"), ou DD/MM ou DD/MM/YYYY. Se não informado, assume ontem.'),
        }),
      },
    )
  }

  // =============================================
  // TIER 2 - COMPLEMENTARY TOOLS
  // =============================================

  /**
   * TOOL: get_detalhes_partida
   * Retorna detalhes completos de uma partida (gols, cartões, escalação)
   */
  private getDetalhesPartidaTool() {
    return tool(
      async ({ partida_id }) => {
        this.logger.debug(`🔧 Tool: get_detalhes_partida - ${partida_id}`)
        await this.finops.trackApiCall('get_detalhes_partida')

        try {
          const partida = await this.apiFutebol.getPartida(partida_id)
          
          // Gols formatados
          const gols = [
            ...partida.gols.mandante.map(g => ({
              jogador: g.atleta.nome_popular,
              time: partida.time_mandante.nome_popular,
              minuto: g.minuto,
              penalti: g.penalti,
            })),
            ...partida.gols.visitante.map(g => ({
              jogador: g.atleta.nome_popular,
              time: partida.time_visitante.nome_popular,
              minuto: g.minuto,
              penalti: g.penalti,
            })),
          ].sort((a, b) => parseInt(a.minuto) - parseInt(b.minuto))

          // Cartões
          const cartoes = {
            amarelos: [
              ...partida.cartoes.amarelo.mandante,
              ...partida.cartoes.amarelo.visitante,
            ].length,
            vermelhos: [
              ...partida.cartoes.vermelho.mandante,
              ...partida.cartoes.vermelho.visitante,
            ].length,
          }

          return JSON.stringify({
            success: true,
            partida: {
              campeonato: partida.campeonato.nome,
              mandante: partida.time_mandante.nome_popular,
              visitante: partida.time_visitante.nome_popular,
              placar: partida.placar,
              status: partida.status,
              data: partida.data_realizacao,
              estadio: partida.estadio?.nome_popular,
              fase: partida.fase?.nome,
            },
            gols,
            cartoes,
            escalacao_mandante: {
              tecnico: partida.escalacoes.mandante?.tecnico?.nome_popular,
              esquema: partida.escalacoes.mandante?.esquema_tatico,
            },
            escalacao_visitante: {
              tecnico: partida.escalacoes.visitante?.tecnico?.nome_popular,
              esquema: partida.escalacoes.visitante?.esquema_tatico,
            },
          })
        } catch (error: any) {
          this.logger.error('Erro get_detalhes_partida:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui buscar os detalhes da partida' })
        }
      },
      {
        name: 'get_detalhes_partida',
        description: `Busca detalhes completos de uma partida específica (gols, cartões, escalação).
USE QUANDO: usuário já souber de uma partida e quiser detalhes, quem fez gol, escalação, cartões.
EXEMPLOS: "Como foi o jogo?", "Quem fez gol?", "Qual foi a escalação?", "Teve cartão vermelho?"
NOTA: Precisa do ID da partida. Se não tiver, use primeiro get_ultimos_resultados_time ou get_partidas_ao_vivo.`,
        schema: z.object({
          partida_id: z.number().describe('ID da partida (obtido de outras ferramentas)'),
        }),
      },
    )
  }

  /**
   * TOOL: get_artilheiros
   * Retorna artilheiros de um campeonato
   */
  private getArtilheirosTool() {
    return tool(
      async ({ campeonato }) => {
        this.logger.debug(`🔧 Tool: get_artilheiros - ${campeonato}`)
        await this.finops.trackApiCall('get_artilheiros')

        try {
          const camp = await this.apiFutebol.findCampeonatoByName(campeonato)
          if (!camp) {
            return JSON.stringify({ 
              success: false, 
              error: `Campeonato "${campeonato}" não encontrado` 
            })
          }

          const artilharia = await this.apiFutebol.getArtilharia(camp.campeonato_id)
          
          if (artilharia.length === 0) {
            return JSON.stringify({
              success: true,
              campeonato: camp.nome_popular,
              message: 'Artilharia ainda não disponível',
              artilheiros: [],
            })
          }

          const top10 = artilharia.slice(0, 10).map(a => ({
            pos: a.posicao,
            jogador: a.atleta.nome_popular,
            time: a.time.nome_popular,
            gols: a.gols,
          }))

          return JSON.stringify({
            success: true,
            campeonato: camp.nome_popular,
            artilheiros: top10,
          })
        } catch (error: any) {
          this.logger.error('Erro get_artilheiros:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui buscar os artilheiros' })
        }
      },
      {
        name: 'get_artilheiros',
        description: `Retorna os artilheiros (maiores goleadores) de um campeonato.
USE QUANDO: usuário perguntar sobre artilheiro, goleador, quem mais fez gol no campeonato.
EXEMPLOS: "Quem é o artilheiro do Brasileirão?", "Artilharia da Copa do Brasil", "Goleadores"`,
        schema: z.object({
          campeonato: z.string().describe('Nome do campeonato'),
        }),
      },
    )
  }

  /**
   * TOOL: list_campeonatos
   * Lista campeonatos disponíveis
   */
  private listCampeonatosTool() {
    return tool(
      async () => {
        this.logger.debug('🔧 Tool: list_campeonatos')
        await this.finops.trackApiCall('list_campeonatos')

        try {
          const campeonatos = await this.apiFutebol.getCampeonatos()
          
          const formatted = campeonatos.map(c => ({
            id: c.campeonato_id,
            nome: c.nome_popular || c.nome,
            status: c.status,
            tipo: c.tipo,
            regiao: c.regiao,
          }))

          return JSON.stringify({
            success: true,
            total: campeonatos.length,
            campeonatos: formatted,
          })
        } catch (error: any) {
          this.logger.error('Erro list_campeonatos:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui listar os campeonatos' })
        }
      },
      {
        name: 'list_campeonatos',
        description: `Lista todos os campeonatos brasileiros disponíveis para consulta.
USE QUANDO: usuário perguntar quais campeonatos tem, listar competições, o que tem para acompanhar.
EXEMPLOS: "Quais campeonatos vocês tem?", "Lista os campeonatos", "Que competições posso ver?"`,
        schema: z.object({}),
      },
    )
  }

  /**
   * TOOL: get_jogos_rodada
   * Retorna jogos de uma rodada específica
   */
  private getJogosRodadaTool() {
    return tool(
      async ({ campeonato, rodada }) => {
        this.logger.debug(`🔧 Tool: get_jogos_rodada - ${campeonato} rodada ${rodada}`)
        await this.finops.trackApiCall('get_jogos_rodada')

        try {
          const camp = await this.apiFutebol.findCampeonatoByName(campeonato)
          if (!camp) {
            return JSON.stringify({ 
              success: false, 
              error: `Campeonato "${campeonato}" não encontrado` 
            })
          }

          // Se não passou rodada, usa a atual
          const numeroRodada = rodada || camp.rodada_atual?.rodada
          if (!numeroRodada) {
            return JSON.stringify({
              success: false,
              error: 'Este campeonato não tem rodadas (pode ser mata-mata)',
            })
          }

          const rodadaData = await this.apiFutebol.getRodada(camp.campeonato_id, numeroRodada)
          
          const partidas = (rodadaData.partidas || []).map(p => ({
            id: p.partida_id,
            mandante: p.time_mandante.nome_popular,
            visitante: p.time_visitante.nome_popular,
            placar: p.status === 'finalizado' || p.status === 'andamento'
              ? `${p.placar_mandante} x ${p.placar_visitante}`
              : 'A definir',
            data: this.apiFutebol.formatDataAmigavel(p.data_realizacao, p.hora_realizacao),
            status: p.status,
            estadio: p.estadio?.nome_popular,
          }))

          return JSON.stringify({
            success: true,
            campeonato: camp.nome_popular,
            rodada: {
              numero: numeroRodada,
              nome: rodadaData.nome,
              status: rodadaData.status,
            },
            partidas,
          })
        } catch (error: any) {
          this.logger.error('Erro get_jogos_rodada:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui buscar os jogos da rodada' })
        }
      },
      {
        name: 'get_jogos_rodada',
        description: `Retorna os jogos de uma rodada específica de um campeonato pontos corridos.
USE QUANDO: usuário perguntar sobre jogos de uma rodada, partidas da rodada X.
EXEMPLOS: "Jogos da rodada 10 do Brasileirão", "Partidas da próxima rodada", "Rodada do Brasileirão"`,
        schema: z.object({
          campeonato: z.string().describe('Nome do campeonato'),
          rodada: z.number().optional().describe('Número da rodada (se não informado, usa a rodada atual)'),
        }),
      },
    )
  }

  // =============================================
  // TIER 3 - SPECIALIZED TOOLS
  // =============================================

  /**
   * TOOL: get_info_time
   * Retorna informações básicas de um time
   */
  private getInfoTimeTool() {
    return tool(
      async ({ time }) => {
        this.logger.debug(`🔧 Tool: get_info_time - ${time}`)
        await this.finops.trackApiCall('get_info_time')

        try {
          const timeData = await this.apiFutebol.findTimeByName(time)
          if (!timeData) {
            return JSON.stringify({ 
              success: false, 
              error: `Time "${time}" não encontrado` 
            })
          }

          const info = await this.apiFutebol.getTime(timeData.time_id)
          
          return JSON.stringify({
            success: true,
            time: {
              nome: info.nome_popular || info.nome,
              nome_completo: info.nome,
              sigla: info.sigla,
              apelido: info.apelido || null,
              escudo: info.escudo, // URL do escudo (será enviada como imagem automaticamente)
            },
          })
        } catch (error: any) {
          this.logger.error('Erro get_info_time:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui buscar informações do time' })
        }
      },
      {
        name: 'get_info_time',
        description: `Retorna informações básicas de um time (nome, sigla, apelido, escudo).
USE QUANDO: usuário quiser saber sobre o time em si, ver o escudo/brasão, não sobre jogos.
EXEMPLOS: "Fala sobre o Corinthians", "Escudo do Palmeiras", "Qual a sigla do Flamengo?", "Mostra o escudo do Flamengo"`,
        schema: z.object({
          time: z.string().describe('Nome do time'),
        }),
      },
    )
  }

  /**
   * TOOL: check_time_jogando_agora
   * Verifica se um time específico está jogando agora
   */
  private checkTimeJogandoAgoraTool() {
    return tool(
      async ({ time }) => {
        this.logger.debug(`🔧 Tool: check_time_jogando_agora - ${time}`)
        await this.finops.trackApiCall('check_time_jogando_agora')

        try {
          const timeData = await this.apiFutebol.findTimeByName(time)
          if (!timeData) {
            return JSON.stringify({ 
              success: false, 
              error: `Time "${time}" não encontrado` 
            })
          }

          const response = await this.apiFutebol.getPartidaAoVivoTime(timeData.time_id)
          const partidas = this.apiFutebol.extractPartidasTime(response)
          
          if (partidas.length === 0) {
            return JSON.stringify({
              success: true,
              time: timeData.nome_popular,
              jogando: false,
              message: `${timeData.nome_popular} não está jogando agora`,
            })
          }

          const partida = partidas[0]
          const adversario = partida.time_mandante.time_id === timeData.time_id
            ? partida.time_visitante.nome_popular
            : partida.time_mandante.nome_popular

          return JSON.stringify({
            success: true,
            time: timeData.nome_popular,
            jogando: true,
            partida: {
              adversario,
              placar: partida.placar,
              campeonato: partida.campeonato.nome,
              estadio: partida.estadio?.nome_popular,
            },
          })
        } catch (error: any) {
          this.logger.error('Erro check_time_jogando_agora:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui verificar' })
        }
      },
      {
        name: 'check_time_jogando_agora',
        description: `Verifica se um time específico está em campo neste momento.
USE QUANDO: usuário perguntar se um time específico está jogando agora.
EXEMPLOS: "O Flamengo tá jogando agora?", "Palmeiras em campo?", "Inter joga agora?"`,
        schema: z.object({
          time: z.string().describe('Nome do time'),
        }),
      },
    )
  }

  // =============================================
  // TIER 4 - PERSONALIZAÇÃO
  // =============================================

  /**
   * TOOL: salvar_time_favorito
   * Salva o time do coração do usuário
   */
  private salvarTimeFavoritoTool() {
    return tool(
      async ({ time }) => {
        this.logger.debug(`🔧 Tool: salvar_time_favorito - ${time}`)
        await this.finops.trackApiCall('salvar_time_favorito')

        try {
          if (!this.currentPhoneNumber) {
            return JSON.stringify({ 
              success: false, 
              error: 'Não foi possível identificar o usuário' 
            })
          }

          // Valida se o time existe na API
          const timeData = await this.apiFutebol.findTimeByName(time)
          if (!timeData) {
            return JSON.stringify({ 
              success: false, 
              error: `Time "${time}" não encontrado. Tente o nome oficial: Flamengo, Palmeiras, Corinthians...` 
            })
          }

          // Salva no banco
          await this.sessionService.setFavoriteTeam(this.currentPhoneNumber, timeData.nome_popular)

          return JSON.stringify({
            success: true,
            time: timeData.nome_popular,
            escudo: timeData.escudo,
            message: `Time favorito salvo: ${timeData.nome_popular}! Agora vou personalizar suas informações ❤️`,
          })
        } catch (error: any) {
          this.logger.error('Erro salvar_time_favorito:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui salvar o time favorito' })
        }
      },
      {
        name: 'salvar_time_favorito',
        description: `Salva o time do coração do usuário para personalizar as respostas futuras.
USE QUANDO: o usuário disser qual é seu time, time do coração, time favorito.
EXEMPLOS: "Sou Flamenguista", "Meu time é o Palmeiras", "Torço pro Corinthians", "Sou do Vasco"`,
        schema: z.object({
          time: z.string().describe('Nome do time favorito do usuário'),
        }),
      },
    )
  }

  // =============================================
  // TIER 5 - ENGAJAMENTO (QUIZ)
  // =============================================

  /**
   * TOOL: iniciar_quiz
   * Inicia um quiz de futebol brasileiro
   */
  private iniciarQuizTool() {
    return tool(
      async ({ dificuldade }) => {
        this.logger.debug(`🔧 Tool: iniciar_quiz - dificuldade: ${dificuldade || 'aleatória'}`)
        await this.finops.trackApiCall('iniciar_quiz')

        try {
          if (!this.currentPhoneNumber) {
            return JSON.stringify({ 
              success: false, 
              error: 'Não foi possível identificar o usuário' 
            })
          }

          const result = await this.quizService.startQuiz(
            this.currentPhoneNumber,
            dificuldade as 'facil' | 'medio' | 'dificil' | undefined
          )

          return JSON.stringify({
            success: true,
            pergunta_formatada: result.formatted,
            question_id: result.question.id,
            message: 'Quiz iniciado! Boa sorte! 🎯',
          })
        } catch (error: any) {
          this.logger.error('Erro iniciar_quiz:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui iniciar o quiz' })
        }
      },
      {
        name: 'iniciar_quiz',
        description: `Inicia um quiz de perguntas sobre futebol brasileiro.
USE QUANDO: o usuário quiser jogar quiz, testar conhecimento, brincar, ou quando você quiser engajar.
EXEMPLOS: "Quero jogar quiz", "Testa meu conhecimento", "Bora de pergunta", "Quiz de futebol"`,
        schema: z.object({
          dificuldade: z.string().optional().describe('Nível: facil, medio, ou dificil (opcional)'),
        }),
      },
    )
  }

  /**
   * TOOL: responder_quiz
   * Processa a resposta do usuário no quiz
   */
  private responderQuizTool() {
    return tool(
      async ({ resposta }) => {
        this.logger.debug(`🔧 Tool: responder_quiz - resposta: ${resposta}`)
        await this.finops.trackApiCall('responder_quiz')

        try {
          if (!this.currentPhoneNumber) {
            return JSON.stringify({ 
              success: false, 
              error: 'Não foi possível identificar o usuário' 
            })
          }

          // Converte resposta para índice (0-based)
          const answerIndex = parseInt(resposta) - 1
          
          if (isNaN(answerIndex) || answerIndex < 0 || answerIndex > 3) {
            return JSON.stringify({
              success: false,
              error: 'Resposta inválida. Responde com 1, 2, 3 ou 4!',
            })
          }

          const result = await this.quizService.answerQuestion(this.currentPhoneNumber, answerIndex)
          
          if (!result) {
            return JSON.stringify({
              success: false,
              error: 'Você não tem um quiz ativo. Quer começar um novo?',
            })
          }

          // Se tem próxima pergunta, continua o quiz
          if (result.nextQuestion) {
            return JSON.stringify({
              success: true,
              acertou: result.correct,
              resposta_certa: result.correctAnswer,
              curiosidade: result.curiosidade,
              placar: `${result.score} acerto(s)`,
              proxima_pergunta: result.nextQuestion.formatted,
            })
          }

          // Quiz finalizado
          const resultMessage = this.quizService.getResultMessage(result.score)
          
          return JSON.stringify({
            success: true,
            acertou: result.correct,
            resposta_certa: result.correctAnswer,
            curiosidade: result.curiosidade,
            quiz_finalizado: true,
            resultado_final: resultMessage,
            placar_final: `${result.score}/5`,
          })
        } catch (error: any) {
          this.logger.error('Erro responder_quiz:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui processar sua resposta' })
        }
      },
      {
        name: 'responder_quiz',
        description: `Processa a resposta do usuário em um quiz ativo.
USE QUANDO: o usuário responder com um número (1, 2, 3 ou 4) durante um quiz.
EXEMPLOS: "1", "2", "3", "4", "opção 1", "letra B"`,
        schema: z.object({
          resposta: z.string().describe('Número da resposta (1, 2, 3 ou 4)'),
        }),
      },
    )
  }

  /**
   * TOOL: mostrar_menu
   * Mostra menu interativo com botões
   */
  private mostrarMenuTool() {
    return tool(
      async ({ tipo }) => {
        this.logger.debug(`🔧 Tool: mostrar_menu - tipo: ${tipo}`)
        await this.finops.trackApiCall('mostrar_menu')

        const menuImageUrl = this.getMenuImageUrl()
        
        // Configuração base dos botões
        const buttons = [
          { id: 'menu_tabela', title: 'Ver Tabela' },
          { id: 'menu_jogos', title: 'Jogos Hoje' },
          { id: 'menu_quiz', title: 'Quiz' },
        ]

        return JSON.stringify({
          success: true,
          show_quick_menu: true,
          buttons,
          headerImageUrl: menuImageUrl, // Imagem do header (se configurada)
          message: 'Botões interativos configurados',
        })
      },
      {
        name: 'mostrar_menu',
        description: `Mostra um menu interativo com botões para o usuário.
USE QUANDO: quiser oferecer opções rápidas ao usuário, especialmente na saudação inicial ou após completar uma tarefa.
EXEMPLOS: "Me dá as opções", "Menu", "O que você faz?"`,
        schema: z.object({
          tipo: z.string().optional().describe('Tipo de menu: "rapido" (3 botões) ou "completo" (lista)'),
        }),
      },
    )
  }

  // =============================================
  // TIER 6 - ALERTAS DE JOGOS
  // =============================================

  /**
   * TOOL: gerenciar_alertas
   * Ativa ou desativa alertas de jogos do time favorito
   */
  private gerenciarAlertasTool() {
    return tool(
      async ({ acao }) => {
        this.logger.debug(`🔧 Tool: gerenciar_alertas - ação: ${acao}`)
        await this.finops.trackApiCall('gerenciar_alertas')

        try {
          if (!this.currentPhoneNumber) {
            return JSON.stringify({ 
              success: false, 
              error: 'Não foi possível identificar o usuário' 
            })
          }

          // Check if user has a favorite team
          const favoriteTeam = await this.sessionService.getFavoriteTeam(this.currentPhoneNumber)
          
          if (!favoriteTeam) {
            return JSON.stringify({
              success: false,
              error: 'Você precisa ter um time do coração salvo para receber alertas! Me conta qual é seu time?',
            })
          }

          if (acao === 'ativar') {
            const result = await this.alertsService.subscribeToAlerts(this.currentPhoneNumber)
            this.logger.debug(`🔔 Resultado subscribeToAlerts: ${JSON.stringify(result)}`)
            
            if (result.success) {
              // Get upcoming games to show
              let games = []
              try {
                games = await this.alertsService.getUpcomingGamesForUser(this.currentPhoneNumber)
              } catch (e) {
                this.logger.warn('Não conseguiu buscar próximos jogos para alertas')
              }
              
              return JSON.stringify({
                success: true,
                message: `Alertas ativados! Vou te avisar 1h antes dos jogos do ${result.team || favoriteTeam}! 🔔`,
                time: result.team || favoriteTeam,
                proximos_jogos: games.slice(0, 3).map(g => ({
                  partida: `${g.time_mandante} x ${g.time_visitante}`,
                  data: g.data,
                  hora: g.hora,
                  campeonato: g.campeonato,
                })),
              })
            }
            
            // Erro específico baseado no motivo
            if (result.error === 'sem_time_favorito') {
              return JSON.stringify({
                success: false,
                error: 'Você precisa ter um time do coração salvo primeiro! Me conta qual é seu time?',
                precisa_time: true,
              })
            }
            
            return JSON.stringify({
              success: false,
              error: `Não consegui ativar os alertas: ${result.error}. Tenta de novo!`,
            })
          } else if (acao === 'desativar') {
            await this.alertsService.unsubscribeFromAlerts(this.currentPhoneNumber)
            
            return JSON.stringify({
              success: true,
              message: `Alertas desativados. Não vou mais te avisar sobre os jogos do ${favoriteTeam}. 🔕`,
            })
          } else if (acao === 'status') {
            const isSubscribed = await this.alertsService.isSubscribed(this.currentPhoneNumber)
            
            return JSON.stringify({
              success: true,
              alertas_ativos: isSubscribed,
              time: favoriteTeam,
              message: isSubscribed 
                ? `Alertas ATIVOS para o ${favoriteTeam}! 🔔` 
                : `Alertas DESATIVADOS. Quer ativar?`,
            })
          }

          return JSON.stringify({
            success: false,
            error: 'Ação não reconhecida. Use: ativar, desativar ou status',
          })
        } catch (error: any) {
          this.logger.error('Erro gerenciar_alertas:', error.message)
          return JSON.stringify({ success: false, error: 'Não consegui gerenciar os alertas' })
        }
      },
      {
        name: 'gerenciar_alertas',
        description: `Ativa ou desativa alertas de jogos do time favorito do usuário.
USE QUANDO: usuário quiser receber notificações antes dos jogos ou desativar.
EXEMPLOS: "Quero receber alertas", "Me avisa quando o Flamengo jogar", "Ativa notificações", "Desativa alertas"`,
        schema: z.object({
          acao: z.string().describe('Ação: "ativar", "desativar" ou "status"'),
        }),
      },
    )
  }

  // =============================================
  // TIER 7 - ZÉ DELIVERY CROSS-SELL
  // =============================================

  /**
   * TOOL: mostrar_promo_ze
   * Envia carrossel promocional do Zé Delivery
   */
  private mostrarPromoZeTool() {
    return tool(
      async () => {
        this.logger.debug('🔧 Tool: mostrar_promo_ze')
        await this.finops.trackApiCall('mostrar_promo_ze')

        return JSON.stringify({
          success: true,
          show_ze_carousel: true,
          message: 'Carrossel do Zé Delivery será exibido! 🍻',
        })
      },
      {
        name: 'mostrar_promo_ze',
        description: `Envia um carrossel promocional do Zé Delivery com ofertas de bebidas.
USE QUANDO: 
- Após uma vitória do time do usuário (comemoração!)
- Fim de semana com jogos importantes
- Usuário mencionar cerveja, bebida, comemorar
- Após um quiz completado com sucesso
NUNCA USE: mais de 1x por conversa ou se o usuário recusar`,
        schema: z.object({}),
      },
    )
  }
}
