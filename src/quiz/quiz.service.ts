import { Injectable, Logger } from '@nestjs/common'
import { RedisService } from '../redis/redis.service'
import { 
  QuizQuestion, 
  getRandomQuestion, 
  getQuestionById,
  formatQuestionForWhatsApp,
} from './quiz.data'

interface QuizState {
  currentQuestionId: number
  score: number
  questionsAnswered: number
}

@Injectable()
export class QuizService {
  private readonly logger = new Logger(QuizService.name)
  private readonly QUIZ_TTL = 3600 // 1 hora

  constructor(private readonly redis: RedisService) {}

  /**
   * Inicia um novo quiz para o usuário
   */
  async startQuiz(phoneNumber: string, dificuldade?: 'facil' | 'medio' | 'dificil'): Promise<{
    question: QuizQuestion
    formatted: string
  }> {
    const question = getRandomQuestion(dificuldade)
    
    const state: QuizState = {
      currentQuestionId: question.id,
      score: 0,
      questionsAnswered: 0,
    }
    
    await this.redis.set(`quiz:${phoneNumber}`, JSON.stringify(state), this.QUIZ_TTL)
    
    this.logger.log(`🎯 Quiz started for ${phoneNumber}, question ${question.id}`)
    
    return {
      question,
      formatted: formatQuestionForWhatsApp(question),
    }
  }

  /**
   * Verifica se o usuário tem um quiz ativo
   */
  async hasActiveQuiz(phoneNumber: string): Promise<boolean> {
    const state = await this.redis.get(`quiz:${phoneNumber}`)
    return !!state
  }

  /**
   * Obtém o estado atual do quiz
   */
  async getQuizState(phoneNumber: string): Promise<QuizState | null> {
    const state = await this.redis.get(`quiz:${phoneNumber}`)
    return state ? JSON.parse(state) : null
  }

  /**
   * Responde a pergunta atual
   */
  async answerQuestion(phoneNumber: string, answer: number): Promise<{
    correct: boolean
    correctAnswer: string
    curiosidade: string
    score: number
    nextQuestion?: { question: QuizQuestion; formatted: string }
  } | null> {
    const stateStr = await this.redis.get(`quiz:${phoneNumber}`)
    if (!stateStr) return null

    const state: QuizState = JSON.parse(stateStr)
    const question = getQuestionById(state.currentQuestionId)
    
    if (!question) return null

    const correct = answer === question.resposta_correta
    
    if (correct) {
      state.score += 1
    }
    state.questionsAnswered += 1

    // Continua o quiz se não chegou a 5 perguntas
    if (state.questionsAnswered < 5) {
      const nextQ = getRandomQuestion()
      state.currentQuestionId = nextQ.id
      
      await this.redis.set(`quiz:${phoneNumber}`, JSON.stringify(state), this.QUIZ_TTL)
      
      return {
        correct,
        correctAnswer: question.opcoes[question.resposta_correta],
        curiosidade: question.curiosidade,
        score: state.score,
        nextQuestion: {
          question: nextQ,
          formatted: formatQuestionForWhatsApp(nextQ),
        },
      }
    }

    // Quiz finalizado
    await this.redis.del(`quiz:${phoneNumber}`)
    
    return {
      correct,
      correctAnswer: question.opcoes[question.resposta_correta],
      curiosidade: question.curiosidade,
      score: state.score,
    }
  }

  /**
   * Cancela o quiz atual
   */
  async cancelQuiz(phoneNumber: string): Promise<void> {
    await this.redis.del(`quiz:${phoneNumber}`)
    this.logger.log(`❌ Quiz cancelled for ${phoneNumber}`)
  }

  /**
   * Gera mensagem de resultado final
   */
  getResultMessage(score: number, total: number = 5): string {
    const percentage = (score / total) * 100
    
    if (percentage === 100) {
      return `🏆 PERFEITO! ${score}/${total} acertos!\nVocê é um CRAQUE do futebol brasileiro! Parabéns! ⚽`
    } else if (percentage >= 80) {
      return `🥇 Excelente! ${score}/${total} acertos!\nVocê manja MUITO de futebol! 👏`
    } else if (percentage >= 60) {
      return `🥈 Muito bom! ${score}/${total} acertos!\nVocê conhece bem o futebol brasileiro!`
    } else if (percentage >= 40) {
      return `🥉 Não foi mal! ${score}/${total} acertos!\nDá pra melhorar, hein? Bora treinar!`
    } else {
      return `😅 ${score}/${total} acertos...\nEita, precisa assistir mais futebol! Bora de novo?`
    }
  }
}

