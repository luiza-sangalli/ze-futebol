export default () => ({
  // App
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),

  // Database
  database: {
    url: process.env.DATABASE_URL,
  },

  // Redis
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },

  // Azure OpenAI
  azure: {
    apiKey: process.env.AZURE_API_KEY,
    apiBase: process.env.AZURE_API_BASE,
    apiVersion: process.env.AZURE_API_VERSION || '2025-01-01-preview',
    deploymentName: process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'gpt-5-chat',
    endpoint: process.env.AZURE_ENDPOINT,
  },

  // OpenAI (fallback)
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
  },

  // WhatsApp
  whatsapp: {
    apiUrl: process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v18.0',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID,
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN,
    menuImageUrl: process.env.MENU_IMAGE_URL, // Imagem para header dos botões interativos
  },

  // API Futebol
  apiFutebol: {
    token: process.env.API_FUTEBOL_TOKEN,
    baseUrl: process.env.API_FUTEBOL_BASE_URL || 'https://api.api-futebol.com.br/v1',
  },

  // Zé API
  zeApi: {
    baseUrl: process.env.ZE_API_BASE_URL,
    apiKey: process.env.ZE_API_KEY,
  },

  // FinOps
  finops: {
    enabled: process.env.FINOPS_ENABLED === 'true',
    alertThresholdUsd: parseFloat(process.env.FINOPS_ALERT_THRESHOLD_USD || '50'),
    dailyBudgetUsd: parseFloat(process.env.FINOPS_DAILY_BUDGET_USD || '100'),
  },

  // Feature Flags
  features: {
    useMockApis: process.env.USE_MOCK_APIS === 'true',
  },

  // Logging
  logLevel: process.env.LOG_LEVEL || 'debug',
})

