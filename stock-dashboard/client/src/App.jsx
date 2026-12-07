"use client";

import { useEffect, useState } from "react";
import { formatPriceDate, loadDashboardData } from "./api.js";
import StockComparison from "./StockComparison.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

const numberFormat = new Intl.NumberFormat("ko-KR");
const signed = (value, digits = 2) =>
  `${value > 0 ? "+" : ""}${value.toFixed(digits)}`;
const formatWon = (value) => `${numberFormat.format(value)}억`;

function IndexCard({ index }) {
  const direction =
    index.changeRate > 0 ? "up" : index.changeRate < 0 ? "down" : "flat";

  return (
    <article className="index-card panel">
      <div className="index-card__top">
        <span className="eyebrow">{index.code}</span>
        <span className={`market-chip market-chip--${direction}`}>
          {direction === "up" ? "▲" : direction === "down" ? "▼" : "—"}
          <span>{signed(index.changeRate)}%</span>
        </span>
      </div>
      <h2>{index.name}</h2>
      <div className="index-card__value-row">
        <strong className="index-value">
          {index.value.toLocaleString("ko-KR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </strong>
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
          <strong className="text-up">
            {numberFormat.format(heat.advanceCount)}
          </strong>
        </div>
        <div className="breadth-stat">
          <span className="breadth-dot breadth-dot--down" />
          <span className="breadth-label">하락</span>
          <strong className="text-down">
            {numberFormat.format(heat.declineCount)}
          </strong>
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
          <strong>
            {heat.totalTradingValueTrillion.toFixed(1)}조 <small>원</small>
          </strong>
        </div>
        <div className="turnover-change">
          <span className="metric-caption">전일 대비</span>
          <strong
            className={
              heat.tradingValueChangeRate >= 0 ? "text-up" : "text-down"
            }
          >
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
          <span>
            <i className="legend-dot legend-dot--up" /> 상승
          </span>
          <span>
            <i className="legend-dot legend-dot--down" /> 하락
          </span>
        </div>
      </div>
      <div className="sector-grid">
        {sectors.map((sector) => {
          const direction =
            sector.changeRate > 0
              ? "up"
              : sector.changeRate < 0
                ? "down"
                : "flat";
          const strength = Math.min(Math.abs(sector.changeRate) / 5, 1);
          return (
            <article
              className={`sector-tile sector-tile--${direction}`}
              key={sector.name}
              style={{ "--strength": strength }}
              aria-label={`${sector.name} ${signed(sector.changeRate)}%`}
            >
              <span className="sector-name">{sector.name}</span>
              <strong>
                {sector.changeRate > 0 ? "+" : ""}
                {sector.changeRate.toFixed(2)}%
              </strong>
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
          <span role="columnheader" className="align-right">
            등락률
          </span>
          <span role="columnheader" className="align-right">
            {metric === "changeRate" ? "현재가" : "거래대금"}
          </span>
        </div>
        {stocks.slice(0, 5).map((stock, index) => (
          <div
            className="ranking-row"
            role="row"
            key={`${stock.code}-${title}`}
          >
            <span
              className={`rank-number ${index === 0 ? "rank-number--first" : ""}`}
              role="cell"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="stock-name" role="cell">
              <strong>{stock.name}</strong>
              <small>{stock.code}</small>
            </span>
            <span
              className={`rank-change ${stock.changeRate >= 0 ? "text-up" : "text-down"}`}
              role="cell"
            >
              {stock.changeRate > 0 ? "+" : ""}
              {stock.changeRate.toFixed(2)}%
            </span>
            <span className="rank-metric" role="cell">
              {metric === "changeRate"
                ? `${numberFormat.format(stock.price)}원`
                : formatWon(stock.tradingValueEok)}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

const WATCHLIST_STORAGE_KEY = "market-pulse:watchlist";

function readWatchlist() {
  if (typeof window === "undefined") return [];
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(WATCHLIST_STORAGE_KEY) || "[]",
    );
    return Array.isArray(saved)
      ? [...new Set(saved.filter((code) => typeof code === "string"))]
      : [];
  } catch {
    return [];
  }
}

function Watchlist({ stocks, codes, onAdd, onRemove }) {
  const [query, setQuery] = useState("");
  const stockByCode = new Map(stocks.map((stock) => [stock.code, stock]));
  const selectedCodes = new Set(codes);
  const normalizedQuery = query.trim().toLocaleLowerCase("ko-KR");
  const results = normalizedQuery
    ? stocks
        .filter(
          (stock) =>
            stock.name.toLocaleLowerCase("ko-KR").includes(normalizedQuery) ||
            stock.code.toLocaleLowerCase("ko-KR").includes(normalizedQuery),
        )
        .slice(0, 8)
    : [];

  function addStock(code) {
    onAdd(code);
    setQuery("");
  }

  return (
    <section className="watchlist-section" aria-labelledby="watchlist-title">
      <div className="watchlist-heading">
        <div>
          <span className="eyebrow">YOUR WATCHLIST</span>
          <h2 id="watchlist-title">관심 종목</h2>
        </div>
        <div className="watchlist-search">
          <label className="sr-only" htmlFor="watchlist-search-input">
            종목명 또는 종목코드 검색
          </label>
          <input
            id="watchlist-search-input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="종목명 또는 코드 검색"
            autoComplete="off"
          />
          {normalizedQuery && (
            <div
              className="watchlist-search-results"
              role="list"
              aria-label="종목 검색 결과"
            >
              {results.length ? (
                results.map((stock) => {
                  const isSelected = selectedCodes.has(stock.code);
                  return (
                    <div
                      className="watchlist-search-result"
                      role="listitem"
                      key={stock.code}
                    >
                      <span>
                        <strong>{stock.name}</strong>
                        <small>{stock.code}</small>
                      </span>
                      <button
                        type="button"
                        disabled={isSelected}
                        onClick={() => addStock(stock.code)}
                      >
                        {isSelected ? "추가됨" : "추가"}
                      </button>
                    </div>
                  );
                })
              ) : (
                <p className="watchlist-no-results" role="status">
                  일치하는 종목이 없습니다.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {codes.length ? (
        <div className="watchlist-grid">
          {codes.map((code) => {
            const stock = stockByCode.get(code);
            const direction =
              !stock || stock.changeRate === 0
                ? "flat"
                : stock.changeRate > 0
                  ? "up"
                  : "down";
            return (
              <article className="watchlist-card panel" key={code}>
                <button
                  type="button"
                  className="watchlist-remove"
                  aria-label={`${stock?.name ?? code} 관심 종목 해제`}
                  onClick={() => onRemove(code)}
                >
                  ×
                </button>
                <span className="watchlist-stock-code">
                  {stock?.code ?? code}
                </span>
                <strong className="watchlist-stock-name">
                  {stock?.name ?? "종목 정보 없음"}
                </strong>
                {stock ? (
                  <div className="watchlist-stock-value">
                    <span>{numberFormat.format(stock.price)}원</span>
                    <strong className={`text-${direction}`}>
                      {signed(stock.changeRate)}%
                    </strong>
                  </div>
                ) : (
                  <div className="watchlist-stock-value watchlist-stock-value--missing">
                    <span>시세 정보 없음</span>
                    <strong className="text-flat">—</strong>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <p className="watchlist-empty">
          종목명이나 종목 코드를 검색해 관심 종목으로 추가해 보세요.
        </p>
      )}
    </section>
  );
}

function Dashboard({ data }) {
  const [activeView, setActiveView] = useState("home");
  const [watchlistCodes, setWatchlistCodes] = useState([]);
  const [watchlistLoaded, setWatchlistLoaded] = useState(false);

  useEffect(() => {
    setWatchlistCodes(readWatchlist());
    setWatchlistLoaded(true);
  }, []);

  useEffect(() => {
    if (!watchlistLoaded) return;
    try {
      window.localStorage.setItem(
        WATCHLIST_STORAGE_KEY,
        JSON.stringify(watchlistCodes),
      );
    } catch {
      // Keep the watchlist usable for the current session when storage is unavailable.
    }
  }, [watchlistCodes, watchlistLoaded]);

  function addToWatchlist(code) {
    setWatchlistCodes((current) =>
      current.includes(code) ? current : [...current, code],
    );
  }

  function removeFromWatchlist(code) {
    setWatchlistCodes((current) => current.filter((item) => item !== code));
  }

  const badgeLabel =
    data.stockSource === "supabase"
      ? data.marketIsSampleData
        ? "일부 예시 데이터"
        : "실제 데이터"
      : data.isSampleData
        ? "예시 데이터"
        : "실제 데이터";
  const sourceGuidance =
    data.stockSource === "supabase"
      ? data.marketIsSampleData
        ? "종목 시세는 Supabase에서, 지수·시장·업종은 예시 데이터입니다."
        : "종목 시세는 Supabase에서, 지수·시장·업종은 기존 API에서 가져옵니다."
      : data.stockSource === "api"
        ? data.isSampleData
          ? "Supabase 시세를 읽지 못해 기존 API의 예시 데이터를 표시합니다."
          : "Supabase 시세를 읽지 못해 기존 API의 종목 데이터를 표시합니다."
        : "Supabase와 기존 API에서 데이터를 읽지 못해 예시 데이터를 표시합니다.";

  return (
    <main className="dashboard-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="오늘의 시장 홈">
          <span className="brand-mark">
            <i />
            <i />
            <i />
          </span>
          <span>
            market<span className="brand-dot">.</span>pulse
          </span>
        </a>
        <div className="topbar-meta">
          <span className="sample-badge">
            <i /> {badgeLabel}
          </span>
          <span className="market-day">KOREA EQUITIES</span>
        </div>
        <ThemeToggle />
      </header>

      <div className="page-content" id="top">
        <nav className="view-navigation" aria-label="대시보드 화면 선택">
          <button
            type="button"
            className={activeView === "home" ? "view-navigation__button is-active" : "view-navigation__button"}
            aria-current={activeView === "home" ? "page" : undefined}
            onClick={() => setActiveView("home")}
          >
            홈
          </button>
          <button
            type="button"
            className={activeView === "comparison" ? "view-navigation__button is-active" : "view-navigation__button"}
            aria-current={activeView === "comparison" ? "page" : undefined}
            onClick={() => setActiveView("comparison")}
          >
            종목 비교
          </button>
        </nav>
        {activeView === "comparison" ? (
          <StockComparison stocks={data.stocks ?? []} />
        ) : (
          <>
            <Watchlist
              stocks={data.stocks ?? []}
              codes={watchlistCodes}
              onAdd={addToWatchlist}
              onRemove={removeFromWatchlist}
            />
        <section className="welcome-row">
          <div>
            <span className="eyebrow">KOREA MARKET OVERVIEW</span>
            <h1>오늘의 시장</h1>
            <p>국내 시장의 흐름을 한눈에 확인하세요.</p>
          </div>
          <div className="session-label">
            <span className="session-icon">◷</span>
            <span>
              MARKET
              <br />
              <strong>OVERVIEW</strong>
            </span>
          </div>
        </section>

        <section className="overview-grid" aria-label="시장 지수와 열기">
          {data.indices.map((index) => (
            <IndexCard index={index} key={index.code} />
          ))}
          <HeatCard heat={data.marketHeat} />
        </section>

        <SectorHeatmap sectors={data.sectors} />

        <section
          className="section-block ranking-section"
          aria-labelledby="ranking-title"
        >
          <div className="section-heading">
            <div>
              <span className="eyebrow">STOCK LEADERS</span>
              <h2 id="ranking-title">종목 순위</h2>
            </div>
            <span className="ranking-note">국내 시장 기준</span>
          </div>
          <div className="rankings-grid">
            <RankingTable
              title="등락률 상위"
              subtitle="기준일 등락률이 가장 높은 종목"
              stocks={data.rankings.byChangeRate}
              metric="changeRate"
            />
            <RankingTable
              title="거래대금 상위"
              subtitle="기준일 거래대금이 가장 큰 종목"
              stocks={data.rankings.byTradingValue}
              metric="tradingValue"
            />
          </div>
        </section>

        <footer className="page-footer">
          <span>MARKET PULSE</span>
          <span>
            종목 시세 기준일 {formatPriceDate(data.priceDate)} ·{" "}
            {sourceGuidance}
          </span>
        </footer>
          </>
        )}
      </div>
    </main>
  );
}

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setError("");
    try {
      setData(await loadDashboardData());
    } catch (loadError) {
      setError(loadError.message || "시장 데이터를 불러오지 못했습니다.");
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (error) {
    return (
      <main className="state-screen">
        <div className="state-card panel">
          <span className="state-symbol">!</span>
          <h1>데이터를 불러오지 못했어요</h1>
          <p>{error}</p>
          <button
            type="button"
            className="retry-button"
            onClick={loadDashboard}
          >
            다시 불러오기 <span>↻</span>
          </button>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="state-screen">
        <div className="loading-card panel">
          <span className="spinner" />
          <p>시장 데이터를 불러오는 중입니다</p>
        </div>
      </main>
    );
  }

  return <Dashboard data={data} />;
}
