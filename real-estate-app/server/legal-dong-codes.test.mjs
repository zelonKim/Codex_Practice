import test from 'node:test'
import assert from 'node:assert/strict'
import { findLegalDongCode, searchLegalDongRegions } from './legal-dong-codes.mjs'

test('서울특별시 강남구 maps to LAWD_CD 11680', async () => {
  assert.deepEqual(await findLegalDongCode('서울특별시 강남구'), {
    name: '서울특별시 강남구',
    code: '11680',
  })
})

test('강남 resolves to the unique existing legal dong name', async () => {
  assert.deepEqual(await findLegalDongCode('강남'), {
    name: '서울특별시 강남구',
    code: '11680',
  })
})

test('지역 자동 완성은 동 이름 대신 시군구 후보를 반환한다', async () => {
  const candidates = await searchLegalDongRegions('강남')
  assert.ok(candidates.some((candidate) => candidate.name === '서울특별시 강남구' && candidate.code === '11680'))
  assert.ok(candidates.every(({ name, code }) => name.split(' ').length <= 3 && /^\d{5}$/.test(code)))
})

test('짧고 모호한 검색어는 여러 시군구 후보를 돌려준다', async () => {
  const candidates = await searchLegalDongRegions('중앙')
  assert.ok(candidates.length > 1)
  assert.ok(candidates.every(({ name, code }) => name.split(' ').length <= 3 && /^\d{5}$/.test(code)))
})
