"use client";

import { useEffect, useState } from "react";
import "./stock-comparison.css";

const STORAGE_KEY = "market-pulse:comparison";
const numberFormat = new Intl.NumberFormat("ko-KR");

function defaults(stocks) {
  const [first, second] = stocks.slice(0, 2);
  return [first?.code ?? "", second?.code ?? ""];
}

function readSelection(stocks) {
  const fallback = defaults(stocks);
  if (typeof window === "undefined") return fallback;

  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
    if (!Array.isArray(saved) || saved.length !== 2) return fallback;
    const codes = new Set(stocks.map((stock) => stock.code));
    if (!codes.has(saved[0]) || !codes.has(saved[1]) || saved[0] === saved[1]) {
      return fallback;
    }
    return saved;
  } catch {
    return fallback;
  }
}

function StockSummary({ stock }) {
  if (!stock) {
    return <p className="comparison-empty">비교할 종목을 선택해 주세요.</p>;
  }

  const direction = stock.changeRate > 0 ? "up" : stock.changeRate < 0 ? "down" : "flat";
  const signedRate = `${stock.changeRate > 0 ? "+" : ""}${stock.changeRate.toFixed(2)}%`;

  return (
    <div className="comparison-summary">
      <span className="comparison-code">{stock.code}</span>
      <strong className="comparison-name">{stock.name}</strong>
      <span className="comparison-price">{numberFormat.format(stock.price)}원</span>
      <strong className={`comparison-change comparison-change--${direction}`}>
        <span aria-hidden="true">{direction === "up" ? "▲ " : direction === "down" ? "▼ " : "— "}</span>
        <span className="sr-only">{direction === "up" ? "상승 " : direction === "down" ? "하락 " : "보합 "}</span>
        {signedRate}
      </strong>
    </div>
  );
}

function ComparisonSide({ label, stocks, selectedCode, unavailableCode, onChange }) {
  const stock = stocks.find((item) => item.code === selectedCode);
  const selectId = `comparison-${label === "첫 번째" ? "first" : "second"}`;

  return (
    <article className="comparison-side">
      <label className="comparison-label" htmlFor={selectId}>{label} 종목</label>
      <select
        id={selectId}
        className="comparison-select"
        value={selectedCode}
        onChange={(event) => onChange(event.target.value)}
        aria-label={`${label} 비교 종목 선택`}
      >
        {!selectedCode && <option value="">종목을 선택하세요</option>}
        {stocks.map((item) => (
          <option key={item.code} value={item.code}>
            {item.name} ({item.code}){item.code === unavailableCode ? " · 다른 쪽에서 선택됨" : ""}
          </option>
        ))}
      </select>
      <StockSummary stock={stock} />
    </article>
  );
}

export default function StockComparison({ stocks }) {
  const [selection, setSelection] = useState(() => defaults(stocks));
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setSelection(readSelection(stocks));
    setLoaded(true);
  }, [stocks]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
    } catch {
      // Keep the comparison usable for this session if storage is unavailable.
    }
  }, [selection, loaded]);

  function choose(side, code) {
    const otherCode = selection[side === 0 ? 1 : 0];
    if (code && code === otherCode) {
      setMessage("같은 종목은 함께 비교할 수 없습니다. 다른 종목을 선택해 주세요.");
      return;
    }
    setSelection((current) => current.map((currentCode, index) => index === side ? code : currentCode));
    setMessage("");
  }

  return (
    <section className="comparison-section" aria-labelledby="comparison-title">
      <div className="comparison-heading">
        <div>
          <span className="eyebrow">STOCK COMPARISON</span>
          <h2 id="comparison-title">종목 비교</h2>
        </div>
        <p>현재가와 오늘 등락률을 나란히 비교합니다.</p>
      </div>
      <div className="comparison-grid">
        <ComparisonSide
          label="첫 번째"
          stocks={stocks}
          selectedCode={selection[0]}
          unavailableCode={selection[1]}
          onChange={(code) => choose(0, code)}
        />
        <span className="comparison-versus" aria-hidden="true">VS</span>
        <ComparisonSide
          label="두 번째"
          stocks={stocks}
          selectedCode={selection[1]}
          unavailableCode={selection[0]}
          onChange={(code) => choose(1, code)}
        />
      </div>
      <p className="comparison-message" role="status" aria-live="polite">
        {message || "서로 다른 두 종목을 선택할 수 있습니다."}
      </p>
    </section>
  );
}
