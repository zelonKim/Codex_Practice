import { useEffect, useState } from 'react';
import { getMarketDashboard } from './api.js';

const numberFormat = new Intl.NumberFormat('ko-KR');
const signed = (value, digits = 2) => `${value > 0 ? '+' : ''}${value.toFixed(digits)}`;
const formatWon = (value) => `${numberFormat.format(value)}억`;

function IndexCard({ index }) {
  const direction = index.changeRate > 0 ? 'up' : index.changeRate < 0 ? 'down' : 'flat';

  return (
    <article className="index-card panel">
      <div className="index-card__top">
        <span className="eyebrow">{index.code}</span>
        <span className={`market-chip market-chip--${direction}`}>
          {direction === 'up' ? '▲' : direction === 'down' ? '▼' : '—'}
          <span>{signed(index.changeRate)}%</span>
        </span>
      </div>
      <h2>{index.name}</h2>
      <div className="index-card__value-row">
        <strong className="index-value">{index.value.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
        <span className={`index-change text-${direction}`}>
          {signed(index.changePoints)}p
        </span>
      </div>
    </article>
  );
}

function HeatCard({ heat }) {
  return (
    <article className="heat-card panel">
      <div className="panel-heading heat-card__heading">
        <div>
          <span className="eyebrow">MARKET BREADTH</span>
          <h2>오늘의 시장 열기</h2>
        </div>
        <span className="heat-status">시장 폭</span>
      </div>
      <div className="breadth-row" aria-label="시장 상승 하락 종목 수">
        <div className="breadth-stat">
          <span className="breadth-dot breadth-dot--up" />
          <span className="breadth-label">상승</span>
          <strong className="text-up">{numberFormat.format(heat.advanceCount)}</strong>
        </div>
        <div className="breadth-stat">
          <span className="breadth-dot breadth-dot--down" />
          <span className="breadth-label">하락</span>
          <strong className="text-down">{numberFormat.format(heat.declineCount)}</strong>
        </div>
        <div className="breadth-stat">
          <span className="breadth-dot breadth-dot--flat" />
          <span className="breadth-label">보합</span>
          <strong>{numberFormat.format(heat.unchangedCount)}</strong>
        </div>
      </div>
      <div className="heat-card__footer">
        <div>
          <span className="metric-caption">총 거래대금</span>
          <strong>{heat.totalTradingValueTrillion.toFixed(1)}조 <small>원</small></strong>
        </div>
        <div className="turnover-change">
          <span className="metric-caption">전일 대비</span>
          <strong className={heat.tradingValueChangeRate >= 0 ? 'text-up' : 'text-down'}>
            {signed(heat.tradingValueChangeRate)}%
          </strong>
        </div>
      </div>
    </article>
  );
}

function SectorHeatmap({ sectors }) {
  return (
    <section className="section-block" aria-labelledby="sector-title">
      <div className="section-heading">
        <div>
          <span className="eyebrow">SECTOR PERFORMANCE</span>
          <h2 id="sector-title">업종 히트맵</h2>
        </div>
        <div className="heatmap-legend" aria-label="등락 색상 범례">
          <span><i className="legend-dot legend-dot--up" /> 상승</span>
          <span><i className="legend-dot legend-dot--down" /> 하락</span>
        </div>
      </div>
      <div className="sector-grid">
        {sectors.map((sector) => {
          const direction = sector.changeRate > 0 ? 'up' : sector.changeRate < 0 ? 'down' : 'flat';
          const strength = Math.min(Math.abs(sector.changeRate) / 5, 1);
          return (
            <article
              className={`sector-tile sector-tile--${direction}`}
              key={sector.name}
              style={{ '--strength': strength }}
              aria-label={`${sector.name} ${signed(sector.changeRate)}%`}
            >
              <span className="sector-name">{sector.name}</span>
              <strong>{sector.changeRate > 0 ? '+' : ''}{sector.changeRate.toFixed(2)}%</strong>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function RankingTable({ title, subtitle, stocks, metric }) {
  return (
    <article className="ranking-card panel">
      <div className="ranking-heading">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <span className="ranking-count">TOP 5</span>
      </div>
      <div className="ranking-table" role="table" aria-label={title}>
        <div className="ranking-row ranking-row--header" role="row">
          <span role="columnheader">순위</span>
          <span role="columnheader">종목</span>
          <span role="columnheader" className="align-right">등락률</span>
          <span role="columnheader" className="align-right">{metric === 'changeRate' ? '현재가' : '거래대금'}</span>
        </div>
        {stocks.slice(0, 5).map((stock, index) => (
          <div className="ranking-row" role="row" key={`${stock.code}-${title}`}>
            <span className={`rank-number ${index === 0 ? 'rank-number--first' : ''}`} role="cell">{String(index + 1).padStart(2, '0')}</span>
            <span className="stock-name" role="cell">
              <strong>{stock.name}</strong>
              <small>{stock.code}</small>
            </span>
            <span className={`rank-change ${stock.changeRate >= 0 ? 'text-up' : 'text-down'}`} role="cell">
              {stock.changeRate > 0 ? '+' : ''}{stock.changeRate.toFixed(2)}%
            </span>
            <span className="rank-metric" role="cell">
              {metric === 'changeRate' ? `${numberFormat.format(stock.price)}원` : formatWon(stock.tradingValueEok)}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

function Dashboard({ data }) {
  return (
    <main className="dashboard-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="오늘의 시장 홈">
          <span className="brand-mark"><i /><i /><i /></span>
          <span>market<span className="brand-dot">.</span>pulse</span>
        </a>
        <div className="topbar-meta">
          <span className="sample-badge"><i /> 예시 데이터</span>
          <span className="market-day">KOREA EQUITIES</span>
        </div>
      </header>

      <div className="page-content" id="top">
        <section className="welcome-row">
          <div>
            <span className="eyebrow">KOREA MARKET OVERVIEW</span>
            <h1>오늘의 시장</h1>
            <p>국내 시장의 흐름을 한눈에 확인하세요.</p>
          </div>
          <div className="session-label"><span className="session-icon">◷</span><span>MARKET<br /><strong>OVERVIEW</strong></span></div>
        </section>

        <section className="overview-grid" aria-label="시장 지수와 열기">
          {data.indices.map((index) => <IndexCard index={index} key={index.code} />)}
          <HeatCard heat={data.marketHeat} />
        </section>

        <SectorHeatmap sectors={data.sectors} />

        <section className="section-block ranking-section" aria-labelledby="ranking-title">
          <div className="section-heading">
            <div>
              <span className="eyebrow">STOCK LEADERS</span>
              <h2 id="ranking-title">오늘의 종목 순위</h2>
            </div>
            <span className="ranking-note">국내 시장 기준</span>
          </div>
          <div className="rankings-grid">
            <RankingTable title="등락률 상위" subtitle="오늘 가장 크게 오른 종목" stocks={data.rankings.byChangeRate} metric="changeRate" />
            <RankingTable title="거래대금 상위" subtitle="오늘 가장 활발하게 거래된 종목" stocks={data.rankings.byTradingValue} metric="tradingValue" />
          </div>
        </section>

        <footer className="page-footer"><span>MARKET PULSE</span><span>표시된 수치는 화면 확인을 위한 예시입니다.</span></footer>
      </div>
    </main>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  async function loadDashboard() {
    setError('');
    try {
      setData(await getMarketDashboard());
    } catch (loadError) {
      setError(loadError.message || '시장 데이터를 불러오지 못했습니다.');
    }
  }

  useEffect(() => { loadDashboard(); }, []);

  if (error) {
    return (
      <main className="state-screen">
        <div className="state-card panel">
          <span className="state-symbol">!</span>
          <h1>데이터를 불러오지 못했어요</h1>
          <p>{error}</p>
          <button type="button" className="retry-button" onClick={loadDashboard}>다시 불러오기 <span>↻</span></button>
        </div>
      </main>
    );
  }

  if (!data) {
    return <main className="state-screen"><div className="loading-card panel"><span className="spinner" /><p>시장 데이터를 불러오는 중입니다</p></div></main>;
  }

  return <Dashboard data={data} />;
}
