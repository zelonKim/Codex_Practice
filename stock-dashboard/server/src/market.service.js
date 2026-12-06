import nestCommon from '@nestjs/common';
import { marketDashboard } from './market-data.js';

const { Injectable } = nestCommon;

const STOCK_PRICE_URL = 'https://apis.data.go.kr/1160100/GetStockSecuritiesInfoService_V2/getStockPriceInfo_V2';
const INDEX_PRICE_URL = 'https://apis.data.go.kr/1160100/GetMarketIndexInfoService_V2/getStockMarketIndex_V2';
const PAGE_SIZE = '10000';
const INDEX_PAGE_SIZE = '1000';

const sectorIndexNames = [
  ['반도체', 'KRX 반도체'],
  ['자동차', 'KRX 자동차'],
  ['은행', 'KRX 은행'],
  ['증권', 'KRX 증권'],
  ['건설', 'KRX 건설'],
  ['철강', 'KRX 철강'],
  ['운송', 'KRX 운송'],
  ['방송통신', 'KRX 방송통신'],
];

function toRows(value) {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

function numeric(value) {
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function requiredNumber(value, fieldName) {
  const result = numeric(value);
  if (result === null) throw new Error(`필수 시세 항목 누락: ${fieldName}`);
  return result;
}

function stockItem(row) {
  const price = numeric(row.clpr);
  const changeRate = numeric(row.fltRt);
  const tradingValue = numeric(row.trPrc);

  if (!row.srtnCd || !row.itmsNm || price === null || changeRate === null || tradingValue === null) {
    return null;
  }

  return {
    code: row.srtnCd,
    name: row.itmsNm,
    price,
    changeRate,
    tradingValueEok: tradingValue / 100_000_000,
    tradingValue,
  };
}

function rankedStocks(stocks, metric) {
  return [...stocks]
    .sort((left, right) => right[metric] - left[metric] || left.code.localeCompare(right.code))
    .slice(0, 5)
    .map(({ code, name, price, changeRate, tradingValueEok }) => ({
      code,
      name,
      price,
      changeRate,
      tradingValueEok,
    }));
}

async function fetchItems(url, serviceKey, params) {
  const requestUrl = new URL(url);
  requestUrl.searchParams.set('serviceKey', serviceKey);
  requestUrl.searchParams.set('resultType', 'json');
  for (const [key, value] of Object.entries(params)) requestUrl.searchParams.set(key, value);

  const response = await fetch(requestUrl, { signal: AbortSignal.timeout(20_000) });
  const body = await response.json();
  const header = body?.response?.header;

  if (!response.ok || header?.resultCode !== '00') {
    throw new Error(header?.resultMsg || `HTTP ${response.status}`);
  }

  return toRows(body?.response?.body?.items?.item);
}

function findMarketIndex(indexes, name, date) {
  return indexes.find((row) => row.basDt === date && row.idxNm === name);
}

function getMarketTurnover(indexes, date) {
  const kospi = findMarketIndex(indexes, '코스피', date);
  const kosdaq = findMarketIndex(indexes, '코스닥', date);
  if (!kospi || !kosdaq) throw new Error(`시장 지수 누락: ${date}`);

  return requiredNumber(kospi.trPrc, '코스피 거래대금') + requiredNumber(kosdaq.trPrc, '코스닥 거래대금');
}

function makeSectors(indexes, date) {
  return sectorIndexNames.flatMap(([name, indexName]) => {
    const index = indexes.find((row) => row.basDt === date && row.idxCsf === 'KRX시리즈' && row.idxNm === indexName);
    const changeRate = numeric(index?.fltRt);
    return changeRate === null ? [] : [{ name, changeRate }];
  });
}

function makeSampleStocks() {
  const rows = [
    ...marketDashboard.rankings.byChangeRate,
    ...marketDashboard.rankings.byTradingValue,
  ];
  return [...new Map(rows.map((stock) => [stock.code, {
    code: stock.code,
    name: stock.name,
    price: stock.price,
    changeRate: stock.changeRate,
  }])).values()];
}

class MarketService {
  getDataGoKrServiceKey() {
    return process.env.DATA_GO_KR_SERVICE_KEY ?? '';
  }

  async getDashboard() {
    const serviceKey = this.getDataGoKrServiceKey();
    if (!serviceKey) return { ...marketDashboard, stocks: makeSampleStocks(), isSampleData: true };

    try {
      const [stockRows, indexRows] = await Promise.all([
        fetchItems(STOCK_PRICE_URL, serviceKey, { pageNo: '1', numOfRows: PAGE_SIZE }),
        fetchItems(INDEX_PRICE_URL, serviceKey, { pageNo: '1', numOfRows: INDEX_PAGE_SIZE }),
      ]);

      const latestDate = stockRows[0]?.basDt;
      const indexDate = indexRows[0]?.basDt;
      if (!latestDate || latestDate !== indexDate) throw new Error('시세 기준일을 일치시키지 못했습니다.');

      const dates = [...new Set(indexRows.map((row) => row.basDt))].sort((left, right) => right.localeCompare(left));
      const previousDate = dates.find((date) => date < latestDate);
      if (!previousDate) throw new Error('전 거래일 지수 데이터를 찾지 못했습니다.');

      const currentIndexes = indexRows.filter((row) => row.basDt === latestDate);
      const currentStocks = stockRows
        .filter((row) => row.basDt === latestDate && ['KOSPI', 'KOSDAQ'].includes(row.mrktCtg))
        .map(stockItem)
        .filter(Boolean);
      if (!currentStocks.length) throw new Error('종목 시세 데이터가 없습니다.');

      const currentTradingValue = getMarketTurnover(currentIndexes, latestDate);
      const previousTradingValue = getMarketTurnover(indexRows, previousDate);
      if (previousTradingValue === 0) throw new Error('전 거래일 거래대금이 0입니다.');

      const kospi = findMarketIndex(currentIndexes, '코스피', latestDate);
      const kosdaq = findMarketIndex(currentIndexes, '코스닥', latestDate);
      const breadth = currentStocks.reduce((counts, stock) => {
        if (stock.changeRate > 0) counts.advanceCount += 1;
        else if (stock.changeRate < 0) counts.declineCount += 1;
        else counts.unchangedCount += 1;
        return counts;
      }, { advanceCount: 0, declineCount: 0, unchangedCount: 0 });

      return {
        indices: [
          { code: 'KOSPI', name: '코스피', value: requiredNumber(kospi.clpr, '코스피 종가'), changePoints: requiredNumber(kospi.vs, '코스피 대비'), changeRate: requiredNumber(kospi.fltRt, '코스피 등락률') },
          { code: 'KOSDAQ', name: '코스닥', value: requiredNumber(kosdaq.clpr, '코스닥 종가'), changePoints: requiredNumber(kosdaq.vs, '코스닥 대비'), changeRate: requiredNumber(kosdaq.fltRt, '코스닥 등락률') },
        ],
        marketHeat: {
          ...breadth,
          totalTradingValueTrillion: currentTradingValue / 1_000_000_000_000,
          tradingValueChangeRate: ((currentTradingValue - previousTradingValue) / previousTradingValue) * 100,
        },
        sectors: makeSectors(currentIndexes, latestDate),
        rankings: {
          byChangeRate: rankedStocks(currentStocks, 'changeRate'),
          byTradingValue: rankedStocks(currentStocks, 'tradingValue'),
        },
        stocks: currentStocks.map(({ code, name, price, changeRate }) => ({ code, name, price, changeRate })),
        isSampleData: false,
        dataDate: latestDate,
      };
    } catch (error) {
      console.warn(`공공데이터포털 시세 조회 실패: ${error.message}`);
      return { ...marketDashboard, stocks: makeSampleStocks(), isSampleData: true };
    }
  }
}

Injectable()(MarketService);

export { MarketService };
