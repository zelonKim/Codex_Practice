import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

// Resolve from the Next.js project root. `import.meta.url` can be rewritten
// by the App Router server bundler, making fileURLToPath reject its URL object.
const codeFile = resolve(process.cwd(), 'legalDongCode.txt')

export function parseLegalDongCodes(contents) {
  const lines = contents.replace(/^\uFEFF/, '').split(/\r?\n/)
  const headers = lines.shift()?.split('\t') ?? []
  const codeIndex = headers.indexOf('법정동코드')
  const nameIndex = headers.indexOf('법정동명')
  const statusIndex = headers.indexOf('폐지여부')
  if ([codeIndex, nameIndex, statusIndex].some((index) => index < 0)) {
    throw new Error('법정동 코드 파일의 열을 확인할 수 없습니다.')
  }

  const codes = new Map()
  for (const line of lines) {
    const columns = line.split('\t')
    const fullCode = columns[codeIndex]?.trim()
    const name = columns[nameIndex]?.trim()
    const status = columns[statusIndex]?.trim()
    if (status === '존재' && /^\d{10}$/.test(fullCode ?? '') && name) {
      codes.set(name, fullCode.slice(0, 5))
    }
  }
  return codes
}

let codeMapPromise
async function getCodeMap() {
  codeMapPromise ??= readFile(codeFile).then((buffer) =>
    parseLegalDongCodes(new TextDecoder('euc-kr').decode(buffer)),
  )
  return codeMapPromise
}

export async function findLegalDongCode(name) {
  const normalizedName = name.trim()
  const codes = await getCodeMap()
  const exactCode = codes.get(normalizedName)
  if (exactCode) return { name: normalizedName, code: exactCode }

  const candidates = [...codes.entries()].filter(([legalName]) => legalName.includes(normalizedName))
  const shortestNameLength = Math.min(...candidates.map(([legalName]) => legalName.length))
  const matches = candidates.filter(([legalName]) => legalName.length === shortestNameLength)
  return matches.length === 1 ? { name: matches[0][0], code: matches[0][1] } : undefined
}

// Return distinct 시군구 choices for interactive region-name completion. The
// source contains 읍·면·동 rows, so suggestions are grouped by the first
// 시도/시군구 pair and its five-digit LAWD_CD.
export async function searchLegalDongRegions(query, limit = 10) {
  const normalizedQuery = query.trim()
  if (normalizedQuery.length < 1) return []
  const codes = await getCodeMap()
  const prefixCodes = new Map()
  const namesByCode = new Map()
  for (const [legalName, code] of codes) {
    const parts = legalName.split(/\s+/)
    if (!namesByCode.has(code)) namesByCode.set(code, [])
    namesByCode.get(code).push(parts)
    for (let length = 2; length <= parts.length; length += 1) {
      const prefix = parts.slice(0, length).join(' ')
      if (!prefixCodes.has(prefix)) prefixCodes.set(prefix, new Set())
      prefixCodes.get(prefix).add(code)
    }
  }
  const regions = []
  for (const [code, names] of namesByCode) {
    const label = names
      .map((parts) => {
        for (let length = 2; length <= parts.length; length += 1) {
          const prefix = parts.slice(0, length).join(' ')
          if (prefixCodes.get(prefix)?.size === 1) return prefix
        }
        return parts.slice(0, Math.min(2, parts.length)).join(' ')
      })
      .sort((left, right) => left.length - right.length)[0]
    if (label.includes(normalizedQuery) || names.some((parts) => parts.join(' ').includes(normalizedQuery))) {
      regions.push({ name: label, code })
    }
  }
  return regions
    .sort((left, right) => left.name.localeCompare(right.name, 'ko'))
    .slice(0, limit)
}
