import { NextRequest, NextResponse } from 'next/server'
import { parseMolitResponse } from '../../../server/molit-response'
import { findLegalDongCode } from '../../../server/legal-dong-codes.mjs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function json(payload: unknown, status = 200) {
  return NextResponse.json(payload, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })
}

function normalizeServiceKey(value: string) {
  // URLSearchParams encodes values itself. Decode portal keys copied in their
  // URL-encoded form first so they are not sent with percent signs encoded twice.
  if (!/%[\da-f]{2}/i.test(value)) return value
  try {
    return decodeURIComponent(value)
  } catch {
    throw new Error('Malformed URL-encoded service key')
  }
}

function authorizationMessage(resultCode: string | undefined) {
  if (resultCode === '20') {
    return '이 API를 사용할 권한이 없습니다. 공공데이터포털에서 활용 신청과 승인 상태를 확인해 주세요.'
  }
  if (resultCode === '30') {
    return 'API 인증키가 등록되지 않았습니다. 키가 해당 API에서 발급된 것인지와 키 형식, 활용 신청 상태를 확인해 주세요.'
  }
  if (resultCode === '31') {
    return 'API 인증키의 사용 기한이 만료되었습니다. 공공데이터포털에서 키 사용 기간을 확인해 주세요.'
  }
  return '공공 데이터 API 인증에 실패했습니다. 서버 키와 서비스 활용 승인을 확인해 주세요.'
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const regionName = params.get('regionName')?.trim() ?? ''
  let regionCode = params.get('regionCode') ?? ''
  let resolvedRegionName = ''
  const contractMonth = params.get('contractMonth') ?? ''
  const page = Number(params.get('page') ?? 1)
  const rows = Number(params.get('rows') ?? 10)
  const year = Number(contractMonth.slice(0, 4))
  const month = Number(contractMonth.slice(4, 6))

  let message = ''
  if (regionName) {
    const resolvedRegion = await findLegalDongCode(regionName)
    regionCode = resolvedRegion?.code ?? ''
    resolvedRegionName = resolvedRegion?.name ?? ''
    if (!regionCode) message = '존재하는 법정동 이름을 입력해 주세요. 예: 서울특별시 강남구'
  } else if (!/^\d{5}$/.test(regionCode)) message = '지역명 또는 지역 코드 5자리를 입력해 주세요.'
  else if (!/^\d{6}$/.test(contractMonth) || year < 2000 || month < 1 || month > 12) message = '유효한 계약년월을 입력해 주세요.'
  else if (!Number.isInteger(page) || page < 1) message = '페이지 번호는 1 이상이어야 합니다.'
  else if (!Number.isInteger(rows) || rows < 1 || rows > 100) message = '페이지당 행 수는 1~100 사이여야 합니다.'
  if (message) return json({ message }, 400)

  const query = { regionCode, regionName: resolvedRegionName || regionName, contractMonth, page, rows }
  const configuredKey = process.env.PUBLIC_DATA_SERVICE_KEY?.trim() || process.env.MOLIT_SERVICE_KEY?.trim()
  if (!configuredKey) return json({ status: 'api_key_missing', source: 'molit', ...query, totalCount: 0, items: [], message: '서버에 공공 데이터 API 키가 설정되지 않았습니다.' }, 503)

  const upstream = new URL('https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade')
  try {
    upstream.searchParams.set('serviceKey', normalizeServiceKey(configuredKey))
  } catch {
    return json({ status: 'api_error', source: 'molit', ...query, totalCount: 0, items: [], message: '서버 API 키의 URL 인코딩 형식이 올바르지 않습니다. 일반 인증키(디코딩) 또는 정상적인 URL 인코딩 키를 설정해 주세요.' }, 500)
  }
  upstream.searchParams.set('LAWD_CD', regionCode)
  upstream.searchParams.set('DEAL_YMD', contractMonth)
  upstream.searchParams.set('pageNo', String(page))
  upstream.searchParams.set('numOfRows', String(rows))

  let upstreamStatus: number | undefined
  try {
    const upstreamResponse = await fetch(upstream, { signal: AbortSignal.timeout(12000), headers: { accept: 'application/xml' } })
    upstreamStatus = upstreamResponse.status
    const body = await upstreamResponse.text()
    const resultCode = body.match(/<resultCode>\s*([^<]+)\s*<\/resultCode>/i)?.[1]?.trim()
    if ([401, 403].includes(upstreamResponse.status) || ['20', '30', '31'].includes(resultCode ?? '')) {
      console.warn('[transactions] MOLIT authorization rejected', { httpStatus: upstreamResponse.status, resultCode: resultCode ?? 'HTTP_AUTH' })
      return json({ status: 'api_auth_error', source: 'molit', ...query, totalCount: 0, items: [], message: authorizationMessage(resultCode) }, 502)
    }
    if (!upstreamResponse.ok) throw new Error(`MOLIT HTTP ${upstreamResponse.status}`)
    const parsed = parseMolitResponse(body, upstreamResponse.headers.get('content-type') ?? 'application/xml', { regionCode, contractMonth, page })
    return json({ status: parsed.totalCount > 0 ? 'success' : 'empty', source: 'molit', ...query, ...parsed })
  } catch (error) {
    console.error('[transactions] MOLIT request failed', {
      upstreamStatus,
      errorType: error instanceof Error ? error.name : 'UnknownError',
    })
    return json({ status: 'api_error', source: 'molit', ...query, totalCount: 0, items: [], message: '공공 데이터 API에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.' }, 502)
  }
}
