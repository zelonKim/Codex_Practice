export const marketDashboard = {
  indices: [
    { code: 'KOSPI', name: '코스피', value: 2768.14, changePoints: 18.22, changeRate: 0.66 },
    { code: 'KOSDAQ', name: '코스닥', value: 842.76, changePoints: -4.12, changeRate: -0.49 },
  ],
  marketHeat: {
    advanceCount: 1124,
    declineCount: 632,
    unchangedCount: 156,
    totalTradingValueTrillion: 11.8,
    tradingValueChangeRate: 8.4,
  },
  sectors: [
    { name: '반도체', changeRate: 2.84 },
    { name: '자동차', changeRate: 1.42 },
    { name: '은행', changeRate: 0.76 },
    { name: '증권', changeRate: 1.18 },
    { name: '건설', changeRate: -0.63 },
    { name: '철강', changeRate: -1.24 },
    { name: '운송', changeRate: 0.31 },
    { name: '방송통신', changeRate: -0.18 },
    { name: '조선', changeRate: 2.12 },
    { name: '게임', changeRate: -2.46 },
    { name: '2차 전지', changeRate: -1.78 },
    { name: '화장품', changeRate: 1.63 },
  ],
  rankings: {
    byChangeRate: [
      { code: '000990', name: 'DB하이텍', price: 51600, changeRate: 12.08, tradingValueEok: 684 },
      { code: '009540', name: 'HD한국조선해양', price: 157800, changeRate: 9.42, tradingValueEok: 1321 },
      { code: '042700', name: '한미반도체', price: 128400, changeRate: 8.76, tradingValueEok: 2107 },
      { code: '005850', name: '에스엘', price: 38200, changeRate: 7.51, tradingValueEok: 243 },
      { code: '003230', name: '삼양식품', price: 286000, changeRate: 6.94, tradingValueEok: 1198 },
    ],
    byTradingValue: [
      { code: '005930', name: '삼성전자', price: 78100, changeRate: 1.83, tradingValueEok: 9284 },
      { code: '000660', name: 'SK하이닉스', price: 188500, changeRate: 3.12, tradingValueEok: 7410 },
      { code: '373220', name: 'LG에너지솔루션', price: 382000, changeRate: -1.29, tradingValueEok: 3186 },
      { code: '042700', name: '한미반도체', price: 128400, changeRate: 8.76, tradingValueEok: 2107 },
      { code: '005380', name: '현대차', price: 246500, changeRate: 0.82, tradingValueEok: 1873 },
    ],
  },
};
