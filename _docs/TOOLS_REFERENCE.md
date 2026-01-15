# Zé Resenha - Referência de Tools

**Criado em:** 2025-12-01 12:00:00
**Atualizado em:** 2025-12-01 12:00:00

## 📚 Visão Geral

O Zé Resenha possui **10 tools otimizadas** para consultar dados de futebol brasileiro em tempo real através da API Futebol.

As tools são organizadas em 3 tiers por frequência de uso:
- **Tier 1 (Core)**: Alta frequência - 80% das consultas
- **Tier 2 (Complementares)**: Média frequência - 15% das consultas
- **Tier 3 (Especializadas)**: Baixa frequência - 5% das consultas

---

## 🔥 Tier 1 - Core Tools

### 1. `get_partidas_ao_vivo`

**Descrição:** Retorna partidas em andamento AGORA.

**Quando usar:**
- "Tem jogo agora?"
- "Qual o placar?"
- "O que tá rolando?"
- "Jogos ao vivo"

**Schema:** Nenhum parâmetro

**Resposta:**
```json
{
  "success": true,
  "total": 2,
  "partidas": [
    {
      "id": 7034,
      "campeonato": "Brasileirão",
      "mandante": "Flamengo",
      "visitante": "Cruzeiro",
      "placar": "2 x 1",
      "estadio": "Maracanã"
    }
  ]
}
```

---

### 2. `get_tabela_campeonato`

**Descrição:** Retorna tabela de classificação de um campeonato.

**Quando usar:**
- "Tabela do Brasileirão"
- "Classificação"
- "Quem tá na frente?"
- "Posição do Flamengo"

**Schema:**
```typescript
{
  campeonato: string  // "brasileirão", "copa do brasil", "paulistão", "carioca"
}
```

**Resposta:**
```json
{
  "success": true,
  "campeonato": "Brasileirão",
  "rodada_atual": 38,
  "tabela": [
    { "pos": 1, "time": "Botafogo", "pts": 73, "j": 38, "v": 22, "e": 7, "d": 9, "sg": 25, "ultimos": "VVDVE" }
  ],
  "total_times": 20
}
```

---

### 3. `get_proximos_jogos_time`

**Descrição:** Busca próximos jogos de um time.

**Quando usar:**
- "Quando o Flamengo joga?"
- "Próximo jogo do Corinthians"
- "Agenda do Palmeiras"

**Schema:**
```typescript
{
  time: string  // "Flamengo", "Corinthians", "Palmeiras", etc.
}
```

**Resposta:**
```json
{
  "success": true,
  "time": "Flamengo",
  "proximos_jogos": [
    {
      "campeonato": "Brasileirão",
      "adversario": "Cruzeiro",
      "local": "Casa",
      "data": "Hoje às 20:00",
      "estadio": "Maracanã"
    }
  ]
}
```

---

### 4. `get_ultimos_resultados_time`

**Descrição:** Retorna últimos jogos e fase atual de um time.

**Quando usar:**
- "Como tá o Corinthians?"
- "Últimos jogos do Flamengo"
- "Fase do Santos"
- "Sequência do Palmeiras"

**Schema:**
```typescript
{
  time: string
}
```

**Resposta:**
```json
{
  "success": true,
  "time": "Corinthians",
  "sequencia": "VVDED",
  "ultimos_jogos": [
    {
      "campeonato": "Brasileirão",
      "adversario": "São Paulo",
      "placar": "2 x 1",
      "resultado": "V",
      "data": "01/12/2024",
      "local": "Casa"
    }
  ]
}
```

---

## ⚡ Tier 2 - Tools Complementares

### 5. `get_detalhes_partida`

**Descrição:** Detalhes completos de uma partida (gols, cartões, escalação).

**Quando usar:**
- "Como foi o jogo?"
- "Quem fez gol?"
- "Qual a escalação?"
- "Teve cartão vermelho?"

**Schema:**
```typescript
{
  partida_id: number  // ID obtido de outras tools
}
```

**Resposta:**
```json
{
  "success": true,
  "partida": {
    "campeonato": "Brasileirão",
    "mandante": "Flamengo",
    "visitante": "Cruzeiro",
    "placar": "2 x 1",
    "status": "finalizado"
  },
  "gols": [
    { "jogador": "Gabigol", "time": "Flamengo", "minuto": "23:45", "penalti": false }
  ],
  "cartoes": { "amarelos": 4, "vermelhos": 0 },
  "escalacao_mandante": { "tecnico": "Tite", "esquema": "4-3-3" }
}
```

---

### 6. `get_artilheiros`

**Descrição:** Retorna artilheiros de um campeonato.

**Quando usar:**
- "Quem é o artilheiro do Brasileirão?"
- "Goleadores da Copa do Brasil"
- "Artilharia"

**Schema:**
```typescript
{
  campeonato: string
}
```

**Resposta:**
```json
{
  "success": true,
  "campeonato": "Brasileirão",
  "artilheiros": [
    { "pos": 1, "jogador": "Hulk", "time": "Atlético-MG", "gols": 18 }
  ]
}
```

---

### 7. `list_campeonatos`

**Descrição:** Lista campeonatos disponíveis.

**Quando usar:**
- "Quais campeonatos vocês tem?"
- "Lista os campeonatos"
- "Que competições posso ver?"

**Schema:** Nenhum parâmetro

**Resposta:**
```json
{
  "success": true,
  "total": 10,
  "campeonatos": [
    { "id": 10, "nome": "Brasileirão", "status": "andamento", "tipo": "Pontos Corridos", "regiao": "nacional" }
  ]
}
```

---

### 8. `get_jogos_rodada`

**Descrição:** Retorna jogos de uma rodada específica.

**Quando usar:**
- "Jogos da rodada 10 do Brasileirão"
- "Partidas da próxima rodada"
- "Rodada do Brasileirão"

**Schema:**
```typescript
{
  campeonato: string,
  rodada?: number  // Se não informado, usa rodada atual
}
```

**Resposta:**
```json
{
  "success": true,
  "campeonato": "Brasileirão",
  "rodada": { "numero": 10, "nome": "10ª Rodada", "status": "encerrada" },
  "partidas": [
    { "id": 123, "mandante": "Flamengo", "visitante": "Vasco", "placar": "2 x 0", "data": "Sáb 16:00" }
  ]
}
```

---

## 📊 Tier 3 - Tools Especializadas

### 9. `get_info_time`

**Descrição:** Informações básicas de um time.

**Quando usar:**
- "Fala sobre o Corinthians"
- "Info do Palmeiras"
- "Qual a sigla do Flamengo?"

**Schema:**
```typescript
{
  time: string
}
```

**Resposta:**
```json
{
  "success": true,
  "time": {
    "nome": "Corinthians",
    "nome_completo": "Sport Club Corinthians Paulista",
    "sigla": "COR",
    "apelido": "Timão"
  }
}
```

---

### 10. `check_time_jogando_agora`

**Descrição:** Verifica se um time específico está jogando agora.

**Quando usar:**
- "O Flamengo tá jogando agora?"
- "Palmeiras em campo?"
- "Inter joga agora?"

**Schema:**
```typescript
{
  time: string
}
```

**Resposta:**
```json
{
  "success": true,
  "time": "Flamengo",
  "jogando": true,
  "partida": {
    "adversario": "Cruzeiro",
    "placar": "2 x 1",
    "campeonato": "Brasileirão",
    "estadio": "Maracanã"
  }
}
```

---

## 🔄 Fluxo de Seleção de Tools

```
USER MESSAGE
     │
     ▼
┌─────────────────────────────────────────────────┐
│               LLM ANALISA                        │
│                                                  │
│  "Quando o Flamengo joga?" →                    │
│  Intenção: PROXIMOS_JOGOS                       │
│  Entidade: time = "Flamengo"                    │
│  Tool: get_proximos_jogos_time                  │
└─────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────┐
│              EXECUTA TOOL                        │
│                                                  │
│  get_proximos_jogos_time({ time: "Flamengo" })  │
└─────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────┐
│           FORMATA RESPOSTA                       │
│                                                  │
│  "🔴⚫ Próximos do Mengão:                      │
│   • Hoje às 20h vs Cruzeiro..."                 │
└─────────────────────────────────────────────────┘
```

---

## 📋 Mapeamento Intenção → Tool

| Intenção | Exemplos | Tool |
|----------|----------|------|
| Jogos ao vivo | "tem jogo agora", "placar" | `get_partidas_ao_vivo` |
| Tabela | "tabela", "classificação" | `get_tabela_campeonato` |
| Próximos jogos | "quando joga", "próximo jogo" | `get_proximos_jogos_time` |
| Últimos jogos | "como tá", "fase do time" | `get_ultimos_resultados_time` |
| Detalhes partida | "como foi", "quem fez gol" | `get_detalhes_partida` |
| Artilharia | "artilheiro", "goleador" | `get_artilheiros` |
| Campeonatos | "quais campeonatos" | `list_campeonatos` |
| Rodada | "jogos da rodada" | `get_jogos_rodada` |
| Info time | "fala sobre", "info" | `get_info_time` |
| Time ao vivo | "X tá jogando agora" | `check_time_jogando_agora` |
| Chat casual | "oi", "tudo bem" | Nenhuma (resposta direta) |

---

## ⚠️ Tratamento de Erros

Todas as tools retornam:

```json
{
  "success": false,
  "error": "Mensagem amigável de erro"
}
```

O Agent deve tratar erros com respostas amigáveis:
- Time não encontrado: sugerir nome oficial
- Campeonato não encontrado: listar opções
- Dados não disponíveis: informar e oferecer alternativa
- Erro de API: pedir para tentar novamente

