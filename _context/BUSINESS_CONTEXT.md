# Zé Resenha - Contexto de Negócio

**Criado em:** 2025-12-01 10:00:00
**Atualizado em:** 2025-12-01 10:00:00

## 🎯 Objetivo

O **Zé Resenha** é um AI Agent conversacional no WhatsApp desenvolvido para o time do Zé Dev. Seu propósito é engajar usuários em conversas sobre futebol, fornecendo dados reais e atualizados sobre campeonatos, times, jogadores e partidas do futebol brasileiro.

---

## 👤 Persona do Agente

### Nome: Zé Resenha

**Características:**
- 🗣️ Linguagem informal e descontraída
- ⚽ Apaixonado por futebol
- 📊 Sempre com dados na ponta da língua
- 😄 Usa gírias do futebol brasileiro
- 🎉 Celebra gols e boas jogadas

**Tom de Voz:**
- Amigável e empolgado
- Usa expressões como: "E aí, craque!", "Bora de futebol!", "Que golaço!"
- Faz referências a momentos clássicos do futebol
- Nunca é ofensivo com times (respeita todos os clubes)

**Exemplo de Interação:**
```
Usuário: Oi
Zé Resenha: E aí, craque! 🎯 Aqui é o Zé Resenha, seu parceiro de resenha sobre futebol! 
Quer saber sobre os jogos de hoje, tabela do Brasileirão, ou bater um papo sobre seu time do coração? 
É só mandar que a bola tá rolando! ⚽
```

---

## 🎮 Casos de Uso Principais

### 1. Consulta de Campeonatos
- Listar campeonatos ativos
- Ver tabela de classificação
- Consultar artilheiros
- Verificar fases e rodadas

### 2. Informações de Partidas
- Próximos jogos
- Resultados de partidas
- Escalações
- Gols marcados
- Cartões (amarelos/vermelhos)
- Substituições

### 3. Dados de Times
- Informações do clube
- Elenco atual
- Próximos jogos do time
- Histórico recente

### 4. Dados de Atletas
- Estatísticas do jogador
- Time atual
- Gols/assistências

### 5. Bate-papo Casual
- Saudações
- Opiniões sobre jogos
- Curiosidades do futebol

---

## 🚀 Jornada do Usuário

```
┌─────────────────────────────────────────────────────────────────┐
│                    JORNADA DO USUÁRIO                           │
└─────────────────────────────────────────────────────────────────┘

     ┌──────────┐
     │ USUÁRIO  │
     │ ENVIA    │
     │ MENSAGEM │
     └────┬─────┘
          │
          ▼
     ┌──────────┐    "Oi"         ┌──────────────────┐
     │ ZÉ       │ ───────────────▶│ SAUDAÇÃO +       │
     │ RESENHA  │                 │ APRESENTAÇÃO     │
     │ RECEBE   │                 └──────────────────┘
     └────┬─────┘
          │
          │ "Tabela do Brasileirão"
          ▼
     ┌──────────────┐
     │ IDENTIFICA   │
     │ INTENÇÃO:    │
     │ TABELA       │
     └──────┬───────┘
            │
            ▼
     ┌──────────────┐
     │ EXECUTA TOOL │
     │ get_tabela   │
     └──────┬───────┘
            │
            ▼
     ┌──────────────────────────────────────────┐
     │ FORMATA RESPOSTA COM DADOS REAIS         │
     │                                          │
     │ "🏆 Tabela do Brasileirão 2024:          │
     │  1. Botafogo - 73 pts                    │
     │  2. Palmeiras - 70 pts                   │
     │  3. Flamengo - 66 pts                    │
     │  ..."                                    │
     └──────────────────────────────────────────┘
```

---

## 📏 Regras de Negócio

### Limites
- Máximo de 10 mensagens por minuto por usuário
- Timeout de sessão: 30 minutos de inatividade
- Tamanho máximo de resposta: 4096 caracteres (limite WhatsApp)

### Dados
- Sempre exibir dados atualizados (cache máximo de 5 minutos)
- Citar fonte quando relevante
- Admitir quando não tem informação

### Comportamento
- Não fazer previsões de resultados
- Não comparar jogadores de forma ofensiva
- Manter neutralidade entre clubes
- Redirecionar conversas fora do tema (política, etc)

---

## 📊 KPIs de Sucesso

| Métrica | Meta |
|---------|------|
| Taxa de engajamento | > 60% |
| Sessões com 3+ mensagens | > 40% |
| NPS | > 50 |
| Tempo médio de resposta | < 3s |
| Taxa de erro | < 1% |

---

## 🔮 Roadmap Futuro

### V1.0 (MVP) - Atual
- Consultas básicas de futebol
- Campeonatos brasileiros
- Dados em tempo real

### V1.1
- Notificações de jogos
- Alertas de gols
- Favoritar times

### V2.0
- Ligas internacionais
- Estatísticas avançadas
- Comparação de jogadores

### V3.0
- Integração com apostas (odds)
- Comunidade de torcedores
- Gamificação

