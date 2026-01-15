# API Futebol - Documentação Completa

**Criado em:** 2025-12-01 10:00:00
**Atualizado em:** 2025-12-01 11:30:00

## 📚 Visão Geral

API REST para dados de futebol brasileiro em tempo real.

- **Base URL:** `https://api.api-futebol.com.br/v1`
- **Documentação oficial:** https://api-futebol.com.br

---

## 🔐 Autenticação

Todas as requisições devem incluir o header de autorização:

```
Authorization: Bearer {SUA_API_KEY}
```

**Exemplo:**
```bash
curl -X GET https://api.api-futebol.com.br/v1/campeonatos \
   -H "Authorization: Bearer live_17cd4aec58517cbad0e21623c5214a"
```

---

## 🏆 CAMPEONATOS

### Listar Campeonatos

Retorna a lista de campeonatos disponíveis.

```
GET /campeonatos
```

**Resposta:**
```json
[
  {
    "campeonato_id": 2,
    "nome": "Copa do Brasil",
    "slug": "copa-do-brasil",
    "nome_popular": "Copa do Brasil",
    "edicao_atual": {
      "edicao_id": 173,
      "temporada": "2025",
      "nome": "Copa do Brasil 2025",
      "nome_popular": "Copa do Brasil 2025",
      "slug": "copa-do-brasil-2025"
    },
    "fase_atual": {
      "fase_id": 763,
      "nome": "Semi Final",
      "slug": "semi-final",
      "tipo": "mata-mata",
      "_link": "/v1/campeonatos/2/fases/763"
    },
    "rodada_atual": null,
    "status": "andamento",
    "tipo": "Mata-Mata",
    "logo": "https://cdn.api-futebol.com.br/campeonatos/escudos/copa-do-brasil.png",
    "regiao": "nacional",
    "_link": "/v1/campeonatos/2"
  }
]
```

---

### Obter Campeonato

Retorna detalhes de um campeonato específico.

```
GET /campeonatos/{campeonato_id}
```

**Parâmetros:**
- `campeonato_id` (path) - ID do campeonato

**Resposta:**
```json
{
  "campeonato_id": 10,
  "nome": "Campeonato Brasileiro",
  "slug": "campeonato-brasileiro",
  "nome_popular": "Brasileirão",
  "edicao_atual": {
    "edicao_id": 179,
    "temporada": "2025",
    "nome": "Campeonato Brasileiro 2025",
    "nome_popular": "Brasileirão 2025",
    "slug": "campeonato-brasileiro-2025"
  },
  "fase_atual": {
    "fase_id": 768,
    "nome": "Fase única",
    "slug": "fase-unica-campeonato-brasileiro-2025",
    "tipo": "pontos-corridos",
    "_link": "/v1/campeonatos/10/fases/768"
  },
  "rodada_atual": {
    "nome": "1ª Rodada",
    "slug": "1a-rodada",
    "rodada": 1,
    "status": "agendada"
  },
  "status": "andamento",
  "tipo": "Pontos Corridos",
  "logo": "https://cdn.api-futebol.com.br/campeonatos/escudos/brasileiro-seriea.png",
  "regiao": "nacional",
  "fases": [
    {
      "fase_id": 768,
      "edicao": {...},
      "nome": "Fase única",
      "slug": "fase-unica-campeonato-brasileiro-2025",
      "status": "andamento",
      "decisivo": false,
      "eliminatorio": false,
      "ida_e_volta": true,
      "tipo": "pontos-corridos",
      "grupos": [],
      "chaves": [],
      "rodadas": [],
      "proxima_fase": null,
      "fase_anterior": null,
      "_link": "/v1/campeonatos/10/fases/768"
    }
  ]
}
```

---

### Tabela de Classificação

Retorna a tabela de classificação. **Apenas para campeonatos pontos-corridos ou grupos.**

```
GET /campeonatos/{campeonato_id}/tabela
```

**⚠️ IMPORTANTE:** A resposta é um objeto dinâmico onde as chaves são slugs das fases/grupos.

**Resposta:**
```json
{
  "fase-slug": {
    "grupo-slug": [
      {
        "posicao": 1,
        "pontos": 23,
        "time": {
          "time_id": 18,
          "nome_popular": "Flamengo",
          "sigla": "FLA",
          "escudo": "https://cdn.api-futebol.com.br/times/escudos/677fc73fcec1e.svg"
        },
        "jogos": 11,
        "vitorias": 7,
        "empates": 2,
        "derrotas": 2,
        "gols_pro": 23,
        "gols_contra": 10,
        "saldo_gols": 13,
        "aproveitamento": 69.7,
        "variacao_posicao": 1,
        "ultimos_jogos": ["v", "v", "d", "e", "v"]
      }
    ]
  }
}
```

**Notas:**
- `ultimos_jogos`: array de strings minúsculas - `"v"` (vitória), `"e"` (empate), `"d"` (derrota)
- `aproveitamento`: porcentagem (ex: 69.7)
- `variacao_posicao`: positivo subiu, negativo desceu, 0 manteve

---

### Artilharia

Retorna os artilheiros do campeonato.

```
GET /campeonatos/{campeonato_id}/artilharia
```

**Resposta:** Array de artilheiros (pode retornar nulls se não houver dados)

---

### Fases do Campeonato

Lista todas as fases de um campeonato.

```
GET /campeonatos/{campeonato_id}/fases
```

**Resposta:**
```json
[
  {
    "fase_id": 758,
    "edicao": {
      "edicao_id": 173,
      "temporada": "2025",
      "nome": "Copa do Brasil 2025",
      "nome_popular": "Copa do Brasil 2025",
      "slug": "copa-do-brasil-2025"
    },
    "nome": "Primeira Fase",
    "slug": "primeira-fase",
    "status": "finalizado",
    "decisivo": false,
    "eliminatorio": true,
    "ida_e_volta": false,
    "tipo": "mata-mata",
    "grupos": [],
    "chaves": [],
    "rodadas": [],
    "proxima_fase": {
      "fase_id": 759,
      "nome": "Segunda Fase",
      "slug": "segunda-fase",
      "tipo": "mata-mata",
      "_link": "/v1/campeonatos/2/fases/759"
    },
    "fase_anterior": null,
    "_link": "/v1/campeonatos/2/fases/758"
  }
]
```

**Status possíveis:** `"finalizado"`, `"andamento"`, `"aguardando-resultados"`

---

### Fase Específica

Retorna detalhes de uma fase com suas chaves e partidas.

```
GET /campeonatos/{campeonato_id}/fases/{fase_id}
```

**Resposta:** Inclui `chaves[]` com `partida_ida` e `partida_volta`

---

### Rodadas

Lista todas as rodadas. **Apenas para campeonatos pontos corridos.**

```
GET /campeonatos/{campeonato_id}/rodadas
```

**Resposta:**
```json
[
  {
    "nome": "1ª Rodada",
    "slug": "1a-rodada",
    "rodada": 1,
    "status": "encerrada",
    "proxima_rodada": {
      "nome": "2ª Rodada",
      "slug": "2a-rodada",
      "rodada": 2,
      "status": "encerrada"
    },
    "rodada_anterior": null,
    "_link": "/v1/campeonatos/10/rodadas/1"
  }
]
```

---

### Rodada Específica

Retorna uma rodada com suas partidas.

```
GET /campeonatos/{campeonato_id}/rodadas/{rodada}
```

**Resposta:** Inclui `partidas[]` com todas as partidas da rodada.

---

### Partidas do Campeonato

Retorna todas as partidas de um campeonato.

```
GET /campeonatos/{campeonato_id}/partidas
```

**⚠️ IMPORTANTE:** A resposta é um objeto aninhado por fases e chaves.

**Resposta:**
```json
{
  "campeonato": {
    "campeonato_id": 2,
    "nome": "Copa do Brasil",
    "slug": "copa-do-brasil"
  },
  "partidas": {
    "primeira-fase": {
      "chave-1": {
        "ida": {
          "partida_id": 389,
          "time_mandante": {...},
          "time_visitante": {...},
          "status": "finalizado",
          "data_realizacao": "05/02/2020",
          "hora_realizacao": "21:30",
          "_link": "/v1/partidas/389"
        },
        "volta": {...}
      }
    }
  }
}
```

---

## ⚽ PARTIDAS

### Partidas Ao Vivo

Retorna todas as partidas em andamento.

```
GET /ao-vivo
```

**Resposta:** Array de partidas com status `"andamento"`

---

### Detalhes da Partida

Retorna informações completas de uma partida.

```
GET /partidas/{partida_id}
```

**Resposta COMPLETA:**
```json
{
  "partida_id": 7034,
  "campeonato": {
    "campeonato_id": 24,
    "nome": "Copa do Mundo 2022",
    "slug": "copa-do-mundo",
    "nome_popular": "Copa do Mundo 2022",
    "fase_atual": {...},
    "rodada_atual": null,
    "edicao": {...}
  },
  "placar": "Japão (1)1x1(3) Croácia",
  "time_mandante": {
    "time_id": 459,
    "nome_popular": "Japão",
    "sigla": "JAP",
    "escudo": "https://cdn.api-futebol.com.br/times/escudos/..."
  },
  "time_visitante": {
    "time_id": 345,
    "nome_popular": "Croácia",
    "sigla": "CRO",
    "escudo": "https://cdn.api-futebol.com.br/times/escudos/..."
  },
  "placar_mandante": 1,
  "placar_visitante": 1,
  "disputa_penalti": {
    "placar_penalti_mandante": 1,
    "placar_penalti_visitante": 3,
    "cobrancas": [
      {
        "atleta": {
          "atleta_id": 9785,
          "nome_popular": "Minamino"
        },
        "time": {...},
        "status": "perdeu"
      }
    ]
  },
  "status": "finalizado",
  "slug": "japao-croacia-05-12-2022",
  "data_realizacao": "05/12/2022",
  "hora_realizacao": "12:00",
  "data_realizacao_iso": "2022-12-05T12:00:00-0300",
  "estadio": {
    "estadio_id": 581,
    "nome_popular": "Al Janoub"
  },
  "fase": {
    "fase_id": 201,
    "nome": "Oitavas de Final",
    "slug": "oitavas-de-final",
    "tipo": "mata-mata",
    "_link": "/v1/campeonatos/24/fases/201"
  },
  "estatisticas": {
    "mandante": [],
    "visitante": []
  },
  "escalacoes": {
    "mandante": {
      "esquema_tatico": "3-4-3",
      "tecnico": {
        "tecnico_id": 2558,
        "nome_popular": "Hajime Moriyasu"
      },
      "titulares": [
        {
          "atleta": {
            "atleta_id": 13794,
            "nome_popular": "Gonda"
          },
          "camisa": "12",
          "ordem": 0,
          "posicao": {
            "nome": "Goleiro",
            "sigla": "GOL"
          }
        }
      ],
      "reservas": [...]
    },
    "visitante": {...}
  },
  "gols": {
    "mandante": [
      {
        "atleta": {
          "atleta_id": 13184,
          "nome_popular": "Maeda"
        },
        "minuto": "42:54",
        "periodo": "1º tempo",
        "penalti": false,
        "gol_contra": false
      }
    ],
    "visitante": [...]
  },
  "substituicoes": {
    "mandante": [
      {
        "saiu": {
          "atleta_id": 13184,
          "nome_popular": "Maeda"
        },
        "entrou": {
          "atleta_id": 13797,
          "nome_popular": "Asano"
        },
        "periodo": "2º tempo",
        "minuto": "18:53"
      }
    ],
    "visitante": [...]
  },
  "cartoes": {
    "amarelo": {
      "mandante": [],
      "visitante": [
        {
          "cartao_id": 25359,
          "atleta": {
            "atleta_id": 8759,
            "nome_popular": "Kovacic"
          },
          "minuto": "44:40",
          "periodo": "2º tempo"
        }
      ]
    },
    "vermelho": {
      "mandante": [],
      "visitante": []
    }
  }
}
```

**Períodos possíveis:**
- `"1º tempo"`
- `"2º tempo"`
- `"PRIMEIRO_TEMPO_PRORROGACAO"`
- `"SEGUNDO_TEMPO_PRORROGACAO"`
- `"INTERVALO_PRORROGACAO"`

**Status da cobrança de pênalti:** `"converteu"` ou `"perdeu"`

**Formato do placar com pênaltis:** `"Japão (1)1x1(3) Croácia"`

---

## 🛡️ TIMES

### Obter Time

Retorna informações de um time.

```
GET /times/{time_id}
```

**Resposta:**
```json
{
  "time_id": 6,
  "nome_popular": "Avaí",
  "sigla": "AVA",
  "escudo": "https://cdn.api-futebol.com.br/times/escudos/677fc826666e9.svg",
  "nome": "Avaí",
  "apelido": ""
}
```

**⚠️ Nota:** Não existe endpoint `/times` para listar todos. Obtenha IDs das partidas.

---

### Próximas Partidas do Time

```
GET /times/{time_id}/partidas/proximas
```

**⚠️ IMPORTANTE:** Resposta é objeto com chaves por campeonato (slug).

**Resposta:**
```json
{
  "copa-do-brasil": [
    {
      "partida_id": 423,
      "campeonato": {...},
      "placar": "Santo André 4x1 Criciúma",
      "time_mandante": {...},
      "time_visitante": {...},
      "status": "finalizado",
      "data_realizacao": "05/02/2020",
      "hora_realizacao": "16:30",
      "data_realizacao_iso": "2020-02-05T16:30:00-0300",
      "estadio": {...}
    }
  ],
  "brasileirao": [...]
}
```

---

### Partidas Anteriores do Time

```
GET /times/{time_id}/partidas/anteriores
```

**Resposta:** Mesma estrutura de `/partidas/proximas`

---

### Partidas Ao Vivo do Time

```
GET /times/{time_id}/partidas/ao-vivo
```

**Resposta:** Mesma estrutura de `/partidas/proximas`

---

## 👤 ATLETAS

### Obter Atleta

Retorna informações de um atleta.

```
GET /atletas/{atleta_id}
```

**Resposta:**
```json
{
  "atleta_id": 564,
  "nome_popular": "Matheus Pimenta",
  "nome": "Matheus Freitas Toledo",
  "posicao": {
    "nome": "Atacante",
    "sigla": "ATA"
  }
}
```

**⚠️ Nota:** Não existe endpoint `/atletas` para listar todos. Obtenha IDs das escalações.

---

## 👤 CONTA

### Informações da Conta

Retorna informações da conta, limites e campeonatos do plano.

```
GET /me
```

**Resposta:**
```json
{
  "nome": "João",
  "sobrenome": "Doe",
  "email": "email@exemplo.com.br",
  "organizacao": "API Futebol",
  "plano": {
    "tipo": "Premium",
    "requisicoes": 15000,
    "data_vencimento": "2021-10-22"
  },
  "api_keys": {
    "live": "live_e364ff433a6abdc113108216caea",
    "test": "test_fbf23baeff64d3322ca67aeaec66"
  },
  "campeonatos": [
    {
      "campeonato_id": 10,
      "nome": "Campeonato Brasileiro",
      "slug": "campeonato-brasileiro"
    }
  ]
}
```

---

## 📋 RESUMO DE ENDPOINTS

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/campeonatos` | Lista campeonatos |
| GET | `/campeonatos/{id}` | Detalhes do campeonato |
| GET | `/campeonatos/{id}/tabela` | Tabela de classificação |
| GET | `/campeonatos/{id}/artilharia` | Artilheiros |
| GET | `/campeonatos/{id}/fases` | Lista fases |
| GET | `/campeonatos/{id}/fases/{fase_id}` | Detalhes da fase |
| GET | `/campeonatos/{id}/rodadas` | Lista rodadas |
| GET | `/campeonatos/{id}/rodadas/{rodada}` | Rodada com partidas |
| GET | `/campeonatos/{id}/partidas` | Partidas do campeonato |
| GET | `/ao-vivo` | Partidas ao vivo |
| GET | `/partidas/{id}` | Detalhes completos da partida |
| GET | `/times/{id}` | Info do time |
| GET | `/times/{id}/partidas/proximas` | Próximas partidas |
| GET | `/times/{id}/partidas/anteriores` | Partidas anteriores |
| GET | `/times/{id}/partidas/ao-vivo` | Partida ao vivo |
| GET | `/atletas/{id}` | Info do atleta |
| GET | `/me` | Info da conta |

---

## ⚠️ NOTAS IMPORTANTES

1. **Formato de data BR:** `"13/02/2020"` (DD/MM/YYYY), não ISO
2. **Data ISO disponível:** Campo `data_realizacao_iso`
3. **Estruturas dinâmicas:** Tabela e partidas usam slugs como chaves de objeto
4. **Sem listagem geral:** Não existe `/times` nem `/atletas` - obter IDs das partidas
5. **Últimos jogos:** Array de strings minúsculas `["v", "e", "d"]`
6. **disputa_penalti:** Pode ser `false` ou objeto com detalhes
7. **Posição do atleta:** Pode ser objeto `{nome, sigla}` ou array vazio `[]`

---

## 🔧 IDs DE CAMPEONATOS CONHECIDOS

| ID | Campeonato |
|----|------------|
| 2 | Copa do Brasil |
| 6 | Campeonato Carioca |
| 7 | Copa Libertadores |
| 9 | Campeonato Paulista |
| 10 | Campeonato Brasileiro (Série A) |
| 24 | Copa do Mundo |
