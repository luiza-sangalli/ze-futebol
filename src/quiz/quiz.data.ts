/**
 * Quiz de Futebol Brasileiro - Zé Resenha
 * Created: 2025-12-02
 * 
 * Banco de perguntas para engajamento
 */

export interface QuizQuestion {
  id: number
  pergunta: string
  opcoes: string[]
  resposta_correta: number // índice da opção correta (0-based)
  curiosidade: string // fun fact após responder
  dificuldade: 'facil' | 'medio' | 'dificil'
  categoria: 'historia' | 'titulos' | 'jogadores' | 'estadios' | 'curiosidades'
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  // FÁCIL - História
  {
    id: 1,
    pergunta: 'Qual time brasileiro tem mais títulos de Libertadores?',
    opcoes: ['Flamengo', 'São Paulo', 'Palmeiras', 'Santos'],
    resposta_correta: 2,
    curiosidade: 'O Palmeiras tem 3 títulos (1999, 2020, 2021), empatado com Santos, São Paulo, Grêmio e Flamengo!',
    dificuldade: 'facil',
    categoria: 'titulos',
  },
  {
    id: 2,
    pergunta: 'Qual é o maior estádio do Brasil?',
    opcoes: ['Morumbi', 'Maracanã', 'Mineirão', 'Castelão'],
    resposta_correta: 1,
    curiosidade: 'O Maracanã tem capacidade para cerca de 78 mil torcedores e já recebeu 2 finais de Copa do Mundo!',
    dificuldade: 'facil',
    categoria: 'estadios',
  },
  {
    id: 3,
    pergunta: 'Quantas Copas do Mundo o Brasil já ganhou?',
    opcoes: ['3', '4', '5', '6'],
    resposta_correta: 2,
    curiosidade: 'Brasil é o maior campeão mundial: 1958, 1962, 1970, 1994 e 2002! 🏆🏆🏆🏆🏆',
    dificuldade: 'facil',
    categoria: 'titulos',
  },
  {
    id: 4,
    pergunta: 'Qual time é conhecido como "Mengão"?',
    opcoes: ['Fluminense', 'Vasco', 'Flamengo', 'Botafogo'],
    resposta_correta: 2,
    curiosidade: 'O Flamengo é o time com maior torcida do Brasil, com mais de 40 milhões de torcedores!',
    dificuldade: 'facil',
    categoria: 'curiosidades',
  },
  {
    id: 5,
    pergunta: 'Qual é o apelido do Palmeiras?',
    opcoes: ['Timão', 'Verdão', 'Tricolor', 'Rubro-Negro'],
    resposta_correta: 1,
    curiosidade: 'O Palmeiras foi fundado em 1914 por imigrantes italianos com o nome "Palestra Itália"!',
    dificuldade: 'facil',
    categoria: 'curiosidades',
  },

  // MÉDIO - Jogadores e História
  {
    id: 6,
    pergunta: 'Quem é o maior artilheiro da história do Brasileirão?',
    opcoes: ['Romário', 'Roberto Dinamite', 'Zico', 'Edmundo'],
    resposta_correta: 1,
    curiosidade: 'Roberto Dinamite marcou 190 gols no Brasileirão jogando pelo Vasco entre 1971 e 1992!',
    dificuldade: 'medio',
    categoria: 'jogadores',
  },
  {
    id: 7,
    pergunta: 'Qual time ganhou o primeiro Campeonato Brasileiro (1971)?',
    opcoes: ['Santos', 'Palmeiras', 'Atlético-MG', 'Flamengo'],
    resposta_correta: 2,
    curiosidade: 'O Atlético-MG foi campeão invicto em 1971, com Telê Santana como técnico!',
    dificuldade: 'medio',
    categoria: 'historia',
  },
  {
    id: 8,
    pergunta: 'Quantos gols Pelé marcou na carreira?',
    opcoes: ['Mais de 500', 'Mais de 800', 'Mais de 1000', 'Mais de 1200'],
    resposta_correta: 2,
    curiosidade: 'Pelé marcou 1.281 gols em 1.363 jogos, um recorde que pode nunca ser batido!',
    dificuldade: 'medio',
    categoria: 'jogadores',
  },
  {
    id: 9,
    pergunta: 'Qual time brasileiro foi o primeiro campeão mundial de clubes (1962)?',
    opcoes: ['Palmeiras', 'Flamengo', 'Santos', 'São Paulo'],
    resposta_correta: 2,
    curiosidade: 'O Santos de Pelé venceu o Benfica de Eusébio por 5x2 na final do Mundial de 1962!',
    dificuldade: 'medio',
    categoria: 'titulos',
  },
  {
    id: 10,
    pergunta: 'Em que ano o Corinthians quebrou o jejum de 23 anos sem títulos?',
    opcoes: ['1988', '1990', '1995', '1998'],
    resposta_correta: 1,
    curiosidade: 'O Corinthians foi campeão paulista de 1990 após 23 anos, iniciando a era "Democracia Corinthiana"!',
    dificuldade: 'medio',
    categoria: 'historia',
  },

  // DIFÍCIL - Para os craques
  {
    id: 11,
    pergunta: 'Qual jogador brasileiro tem mais títulos de Bola de Ouro da FIFA?',
    opcoes: ['Pelé', 'Ronaldo', 'Ronaldinho', 'Kaká'],
    resposta_correta: 1,
    curiosidade: 'Ronaldo Fenômeno ganhou 2 Bolas de Ouro (1997 e 2002), mas Pelé nunca ganhou pois o prêmio era só para europeus na época dele!',
    dificuldade: 'dificil',
    categoria: 'jogadores',
  },
  {
    id: 12,
    pergunta: 'Qual foi o placar da maior goleada da história do Brasileirão?',
    opcoes: ['8x0', '9x0', '10x1', '12x1'],
    resposta_correta: 2,
    curiosidade: 'Santos 10x1 União Barbarense em 1984, com Serginho Chulapa fazendo 5 gols!',
    dificuldade: 'dificil',
    categoria: 'historia',
  },
  {
    id: 13,
    pergunta: 'Quantos títulos brasileiros o Palmeiras tem?',
    opcoes: ['8', '10', '11', '12'],
    resposta_correta: 2,
    curiosidade: 'O Palmeiras tem 11 títulos brasileiros, sendo o maior campeão nacional!',
    dificuldade: 'dificil',
    categoria: 'titulos',
  },
  {
    id: 14,
    pergunta: 'Qual time nunca foi rebaixado no Brasileirão desde 1971?',
    opcoes: ['São Paulo', 'Flamengo', 'Santos', 'Cruzeiro'],
    resposta_correta: 1,
    curiosidade: 'O Flamengo é o único time que NUNCA caiu para a Série B desde o início do Brasileirão!',
    dificuldade: 'dificil',
    categoria: 'curiosidades',
  },
  {
    id: 15,
    pergunta: 'Quem fez o gol do título mundial do Corinthians em 2012?',
    opcoes: ['Guerrero', 'Paulinho', 'Emerson Sheik', 'Romarinho'],
    resposta_correta: 0,
    curiosidade: 'Paolo Guerrero marcou o único gol da final contra o Chelsea, dando o bi mundial ao Corinthians!',
    dificuldade: 'dificil',
    categoria: 'jogadores',
  },
]

/**
 * Retorna uma pergunta aleatória
 */
export function getRandomQuestion(dificuldade?: 'facil' | 'medio' | 'dificil'): QuizQuestion {
  let questions = QUIZ_QUESTIONS
  
  if (dificuldade) {
    questions = questions.filter(q => q.dificuldade === dificuldade)
  }
  
  const randomIndex = Math.floor(Math.random() * questions.length)
  return questions[randomIndex]
}

/**
 * Retorna uma pergunta por ID
 */
export function getQuestionById(id: number): QuizQuestion | undefined {
  return QUIZ_QUESTIONS.find(q => q.id === id)
}

/**
 * Formata a pergunta para exibição no WhatsApp
 */
export function formatQuestionForWhatsApp(question: QuizQuestion): string {
  const dificuldadeEmoji = {
    facil: '🟢',
    medio: '🟡',
    dificil: '🔴',
  }
  
  const lines = [
    `🎯 QUIZ DO ZÉ RESENHA ${dificuldadeEmoji[question.dificuldade]}`,
    '',
    question.pergunta,
    '',
  ]
  
  question.opcoes.forEach((opcao, index) => {
    lines.push(`${index + 1}. ${opcao}`)
  })
  
  lines.push('')
  lines.push('Responde aí! (número da opção)')
  
  return lines.join('\n')
}

