export interface WhatsAppConfig {
  enabled: boolean
  claude_model: string
  owner_wa_number: string
  has_api_key: boolean
}

export interface WhatsAppConfigInput {
  enabled?: boolean
  claude_model?: string
  owner_wa_number?: string
}

export interface ClaudeModelOption {
  id: string
  display_name: string
}

export interface WhatsAppStatus {
  state: 'disconnected' | 'qr_ready' | 'connected'
  qr_code?: string
  bot_phone?: string
  bridge_ready: boolean
  last_error?: string
}
