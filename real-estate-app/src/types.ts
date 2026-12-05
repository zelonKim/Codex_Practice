export type AptTransaction = {
  id: string
  complexName: string
  legalDong: string
  dealAmountEok: number
  exclusiveAreaSqm: number
  floor: number
  contractDate: string
  buildYear: number
  rawFields?: Record<string, string>
}

export type TransactionQuery = {
  regionCode: string
  contractMonth: string
  page: number
  rows: number
}

export type TransactionResponse = {
  status: 'success' | 'empty' | 'api_key_missing' | 'api_auth_error' | 'api_error'
  source: 'molit'
  regionCode: string
  regionName?: string
  contractMonth: string
  totalCount: number
  page: number
  rows: number
  items: AptTransaction[]
  message?: string
}
