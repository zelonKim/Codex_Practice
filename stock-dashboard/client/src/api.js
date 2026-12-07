import { marketDashboard } from '../../server/src/market-data.js';

const PAGE_SIZE = 1000;

export async function getMarketDashboard() {
  const response = await fetch('/api/market/dashboard');

  if (!response.ok) {
    throw new Error(`시장 데이터를 불러오지 못했습니다. (${response.status})`);
  }

  return response.json();
}

async function getSupabaseJson(url, headers) {
  let response;
  try {
    response = await fetch(url, { headers });
  } catch {
    throw new Error('Supabase 시세 조회에 실패했습니다.');
  }
  if (!response.ok) throw new Error('Supabase 시세 조회에 실패했습니다.');
  return response.json();
}

async function getLatestSupabasePrices() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !publishableKey) throw new Error('Supabase 공개 설정이 없습니다.');

  const headers = {
    apikey: publishableKey,
    Authorization: `Bearer ${publishableKey}`,
    Accept: 'application/json',
  };
  const latestDateUrl = new URL('/rest/v1/daily_prices', supabaseUrl);
  latestDateUrl.searchParams.set('select', 'price_date');
  latestDateUrl.searchParams.set('order', 'price_date.desc');
  latestDateUrl.searchParams.set('limit', '1');

  const latestRows = await getSupabaseJson(latestDateUrl, headers);
  const priceDate = latestRows?.[0]?.price_date;
  if (!priceDate) return null;

  const allRows = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const pageUrl = new URL('/rest/v1/daily_prices', supabaseUrl);
    pageUrl.searchParams.set('select', 'stock_code,stock_name,price_date,close_price,change_rate,trading_value');
    pageUrl.searchParams.set('price_date', `eq.${priceDate}`);
    pageUrl.searchParams.set('order', 'stock_code.asc');
    const pageHeaders = {
      ...headers,
      Range: `${offset}-${offset + PAGE_SIZE - 1}`,
      'Range-Unit': 'items',
    };
    const page = await getSupabaseJson(pageUrl, pageHeaders);
    allRows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  if (!allRows.length) return null;

  const stocks = allRows.map((row) => {
    const price = Number(row.close_price);
    const changeRate = Number(row.change_rate);
    const tradingValue = Number(row.trading_value);
    if (!row.stock_code || !row.stock_name || row.price_date !== priceDate
      || !Number.isFinite(price) || !Number.isFinite(changeRate) || !Number.isFinite(tradingValue)) {
      throw new Error('Supabase 시세 데이터 형식이 올바르지 않습니다.');
    }
    return {
      code: row.stock_code,
      name: row.stock_name,
      price,
      changeRate,
      tradingValue,
      tradingValueEok: tradingValue / 100_000_000,
    };
  });

  return { priceDate, stocks };
}

function makeRankings(stocks) {
  const ranked = (metric) => [...stocks]
    .sort((left, right) => right[metric] - left[metric] || left.code.localeCompare(right.code))
    .slice(0, 5)
    .map(({ code, name, price, changeRate, tradingValueEok }) => ({
      code, name, price, changeRate, tradingValueEok,
    }));

  return {
    byChangeRate: ranked('changeRate'),
    byTradingValue: ranked('tradingValue'),
  };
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

function makeSampleDashboard() {
  return {
    ...marketDashboard,
    stocks: makeSampleStocks(),
    isSampleData: true,
    dataDate: null,
  };
}

export async function loadDashboardData() {
  const [marketResult, pricesResult] = await Promise.allSettled([
    getMarketDashboard(),
    getLatestSupabasePrices(),
  ]);
  const marketData = marketResult.status === 'fulfilled'
    ? marketResult.value
    : makeSampleDashboard();
  const supabasePrices = pricesResult.status === 'fulfilled' ? pricesResult.value : null;

  if (supabasePrices?.stocks.length) {
    return {
      ...marketData,
      stocks: supabasePrices.stocks,
      rankings: makeRankings(supabasePrices.stocks),
      priceDate: supabasePrices.priceDate,
      stockSource: 'supabase',
      marketIsSampleData: marketData.isSampleData === true,
      isSampleData: marketData.isSampleData === true,
    };
  }

  const stockSource = marketData.isSampleData ? 'sample' : 'api';
  return {
    ...marketData,
    priceDate: marketData.dataDate ?? null,
    stockSource,
    marketIsSampleData: marketData.isSampleData === true,
    isSampleData: marketData.isSampleData === true,
  };
}

export function formatPriceDate(value) {
  if (!value) return '기준일 정보 없음';
  const date = value.replaceAll('-', '');
  if (!/^\d{8}$/.test(date)) return '기준일 정보 없음';
  return `${date.slice(0, 4)}.${date.slice(4, 6)}.${date.slice(6, 8)}`;
}
