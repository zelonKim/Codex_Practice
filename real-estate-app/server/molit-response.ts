import type { AptTransaction } from '../src/types'

type Query = { regionCode: string; contractMonth: string; page: number }
type ParsedTransactions = { totalCount: number; items: AptTransaction[] }

function decodeXml(value: string) {
  return value
    .replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .trim()
}

function xmlValue(xml: string, tag: string) {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`))
  return match ? decodeXml(match[1]) : ''
}

function requiredNumber(value: unknown, field: string) {
  const parsed = Number(String(value ?? '').replaceAll(',', '').trim())
  if (String(value ?? '').trim() === '' || !Number.isFinite(parsed)) throw new Error(`Invalid ${field} in MOLIT response`)
  return parsed
}

function toTransaction(item: Record<string, unknown>, query: Query, index: number, rawFields: Record<string, string>): AptTransaction {
  const complexName = String(item.aptNm ?? '').trim()
  if (!complexName) throw new Error('Missing apartment name in MOLIT response')

  const year = String(item.dealYear ?? query.contractMonth.slice(0, 4)).trim()
  const month = String(item.dealMonth ?? query.contractMonth.slice(4, 6)).trim().padStart(2, '0')
  const day = String(item.dealDay ?? '').trim().padStart(2, '0')
  const contractDate = `${year}-${month}-${day}`
  if (!/^\d{4}-\d{2}-\d{2}$/.test(contractDate) || Number(month) < 1 || Number(month) > 12 || Number(day) < 1 || Number(day) > 31) {
    throw new Error('Invalid contract date in MOLIT response')
  }

  const dealAmountWon = requiredNumber(item.dealAmount, 'dealAmount') * 10_000
  return {
    id: `${query.regionCode}-${query.contractMonth}-${query.page}-${index}`,
    complexName,
    legalDong: String(item.umdNm ?? '').trim(),
    dealAmountEok: dealAmountWon / 100_000_000,
    exclusiveAreaSqm: requiredNumber(item.excluUseAr, 'excluUseAr'),
    floor: requiredNumber(item.floor, 'floor'),
    contractDate,
    buildYear: requiredNumber(item.buildYear, 'buildYear'),
    rawFields,
  }
}

function parseXml(xml: string, query: Query): ParsedTransactions {
  const code = xmlValue(xml, 'resultCode')
  if (!code || !xml.includes('<body')) throw new Error('Invalid XML response from MOLIT')
  if (code !== '000') throw new Error(xmlValue(xml, 'resultMsg') || `MOLIT API error: ${code}`)

  const body = xml.match(/<body(?:\s[^>]*)?>([\s\S]*?)<\/body>/)?.[1] ?? ''
  const totalCount = requiredNumber(xmlValue(body, 'totalCount') || '0', 'totalCount')
  const records = [...body.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/g)]
  const items = records.map(([, xmlItem], index) => {
    const rawFields: Record<string, string> = {}
    for (const [, field, value] of xmlItem.matchAll(/<([\w:.-]+)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)) {
      rawFields[field] = decodeXml(value)
    }
    return toTransaction(rawFields, query, index, rawFields)
  })
  return { totalCount, items }
}

function parseJson(payload: unknown, query: Query): ParsedTransactions {
  if (!payload || typeof payload !== 'object') throw new Error('Invalid JSON response from MOLIT')
  const root = payload as { response?: { header?: { resultCode?: unknown; resultMsg?: unknown }; body?: { totalCount?: unknown; items?: { item?: unknown } } } }
  const header = root.response?.header
  const code = String(header?.resultCode ?? '')
  if (code !== '000') throw new Error(String(header?.resultMsg ?? `MOLIT API error: ${code}`))
  const body = root.response?.body
  if (!body) throw new Error('Missing body in MOLIT response')
  const totalCount = requiredNumber(body.totalCount ?? 0, 'totalCount')
  const rawItems = body.items?.item
  const records = rawItems == null ? [] : Array.isArray(rawItems) ? rawItems : [rawItems]
  const items = records.map((record, index) => {
    if (!record || typeof record !== 'object') throw new Error('Invalid item in MOLIT response')
    const fields = record as Record<string, unknown>
    const rawFields = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value == null ? '' : String(value)]))
    return toTransaction(fields, query, index, rawFields)
  })
  return { totalCount, items }
}

/** Converts the MOLIT OpenAPI XML or JSON response into the app's transaction model. */
export function parseMolitResponse(body: string, contentType: string, query: Query): ParsedTransactions {
  if (contentType.toLowerCase().includes('json')) {
    return parseJson(JSON.parse(body) as unknown, query)
  }
  return parseXml(body, query)
}
