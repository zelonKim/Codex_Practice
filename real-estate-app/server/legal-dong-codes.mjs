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
