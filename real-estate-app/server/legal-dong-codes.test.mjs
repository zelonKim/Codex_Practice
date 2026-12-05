import test from 'node:test'
import assert from 'node:assert/strict'
import { findLegalDongCode } from './legal-dong-codes.mjs'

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
