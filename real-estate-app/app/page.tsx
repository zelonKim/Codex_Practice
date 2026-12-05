"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import {
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Home,
  MapPin,
  Search,
} from "lucide-react";
import type { TransactionQuery, TransactionResponse } from "../src/types";

const REGION_CODE = "11680";
const PAGE_SIZE = 10;
const REGION_NAME = "서울특별시 강남구";

function previousCompletedMonth() {
  const now = new Date();
  const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}`;
}

const DEFAULT_MONTH = previousCompletedMonth();

function formatAmount(amountEok: number) {
  const eok = Math.floor(amountEok);
  const remainder = Math.round((amountEok - eok) * 10000);
  if (remainder === 0) return `${eok.toLocaleString("ko-KR")}억`;
  return `${eok ? `${eok.toLocaleString("ko-KR")}억 ` : ""}${remainder.toLocaleString("ko-KR")}만원`;
}

function formatDate(date: string) {
  const [, month, day] = date.split("-");
  return `${Number(month)}월 ${Number(day)}일`;
}

function transactionHref(item: TransactionResponse["items"][number], regionCode: string) {
  const query = new URLSearchParams({
    regionCode,
    complexName: item.complexName,
    legalDong: item.legalDong,
    dealAmountEok: String(item.dealAmountEok),
    exclusiveAreaSqm: String(item.exclusiveAreaSqm),
    floor: String(item.floor),
    contractDate: item.contractDate,
    buildYear: String(item.buildYear),
    fields: JSON.stringify(item.rawFields ?? {}),
  });
  return `/transactions/${encodeURIComponent(item.id)}?${query.toString()}`;
}

function App() {
  const router = useRouter();
  const [regionName, setRegionName] = useState(REGION_NAME);
  const [appliedRegionName, setAppliedRegionName] = useState(REGION_NAME);
  const [contractMonth, setContractMonth] = useState(DEFAULT_MONTH);
  const [minAreaInput, setMinAreaInput] = useState("");
  const [maxAreaInput, setMaxAreaInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState<TransactionQuery>({
    regionCode: REGION_CODE,
    contractMonth: DEFAULT_MONTH.replace("-", ""),
    page: 1,
    rows: PAGE_SIZE,
  });
  const [result, setResult] = useState<TransactionResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [networkError, setNetworkError] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  const monthLabel = useMemo(() => {
    const [year, month] =
      appliedQuery.contractMonth.split("-").length === 2
        ? appliedQuery.contractMonth.split("-")
        : [
            appliedQuery.contractMonth.slice(0, 4),
            appliedQuery.contractMonth.slice(4, 6),
          ];
    return `${year}년 ${Number(month)}월`;
  }, [appliedQuery.contractMonth]);
  const regionLabel = appliedRegionName;
  const pageCount = result
    ? Math.max(1, Math.ceil(result.totalCount / result.rows))
    : 1;
  const minArea = minAreaInput.trim() === "" ? null : Number(minAreaInput);
  const maxArea = maxAreaInput.trim() === "" ? null : Number(maxAreaInput);
  const areaFilterError = minArea !== null && (!Number.isFinite(minArea) || minArea < 0)
    ? "최소 면적은 0 이상 숫자로 입력해 주세요."
    : maxArea !== null && (!Number.isFinite(maxArea) || maxArea < 0)
      ? "최대 면적은 0 이상 숫자로 입력해 주세요."
      : minArea !== null && maxArea !== null && minArea > maxArea
        ? "최소 면적은 최대 면적보다 클 수 없습니다."
        : null;
  const visibleItems = useMemo(() => {
    if (!result || areaFilterError) return [];
    return result.items.filter(
      (item) =>
        (minArea === null || item.exclusiveAreaSqm >= minArea) &&
        (maxArea === null || item.exclusiveAreaSqm <= maxArea),
    );
  }, [areaFilterError, maxArea, minArea, result]);

  async function load(query: TransactionQuery, requestedRegionName?: string) {
    setLoading(true);
    setNetworkError(false);
    setRequestError(null);
    try {
      const params = new URLSearchParams({
        contractMonth: query.contractMonth,
        page: String(query.page),
        rows: String(query.rows),
      });
      if (requestedRegionName) params.set("regionName", requestedRegionName);
      else params.set("regionCode", query.regionCode);
      const response = await fetch(`/api/transactions?${params.toString()}`);
      const payload = (await response.json()) as TransactionResponse;
      if (
        !response.ok &&
        !["api_key_missing", "api_auth_error", "api_error"].includes(payload.status)
      ) {
        setRequestError(payload.message || "조회 조건을 확인해 주세요.");
        setResult(null);
        return;
      }
      setAppliedQuery({ ...query, regionCode: payload.regionCode || query.regionCode });
      setRegionName(requestedRegionName ?? REGION_NAME);
      setAppliedRegionName(payload.regionName ?? requestedRegionName ?? REGION_NAME);
      setContractMonth(`${query.contractMonth.slice(0, 4)}-${query.contractMonth.slice(4, 6)}`);
      setResult(payload);
    } catch {
      setNetworkError(true);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(appliedQuery);
    // Initial lookup only; subsequent lookups are explicit form submissions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{4}-\d{2}$/.test(contractMonth)) return;
    void load({
      regionCode: "",
      contractMonth: contractMonth.replace("-", ""),
      page: 1,
      rows: PAGE_SIZE,
    }, regionName.trim());
  }

  function changePage(page: number) {
    if (page < 1 || page > pageCount || loading) return;
    void load({ ...appliedQuery, page });
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="집값노트 홈">
          <span className="brand-mark">
            <Home size={18} strokeWidth={2.5} />
          </span>
          <span>집값노트</span>
        </a>
        <nav className="main-nav" aria-label="주요 메뉴">
          <a className="active" href="#results">
            실거래 조회
          </a>
        </nav>
        <div className="top-actions">
          <span
            className={`source-badge ${result?.source === "molit" ? "is-live" : ""}`}
          >
            <i />
            공공 데이터
          </span>
          <button className="help-button" aria-label="도움말">
            <CircleHelp size={18} />
          </button>
        </div>
      </header>

      <main id="top" className="page-wrap">
        <section className="hero">
          <div>
            <div className="eyebrow">
              <span /> REAL TRANSACTION <b>·</b> 아파트 매매
            </div>
            <h1>
              아파트 실거래가,
              <br className="mobile-break" /> <em>얼마에 거래됐을까요?</em>
            </h1>
            <p>계약월을 선택해 신고된 아파트 매매 내역을 확인하세요.</p>
          </div>
          <div className="hero-note">
            <Clock3 size={15} />
            <span>계약월 기준으로 조회합니다</span>
          </div>
        </section>

        <section className="search-card" aria-label="거래 조회 조건">
          <div className="search-card-heading">
            <div className="search-heading-icon">
              <Search size={17} />
            </div>
            <div>
              <h2>거래 조회</h2>
              <p>지역명과 계약월을 선택해 주세요</p>
            </div>
          </div>
          <form onSubmit={submit}>
            <div className="form-grid">
              <label className="form-field">
                <span className="field-label">지역명</span>
                <span className="control">
                  <MapPin size={16} />
                  <input
                    type="text"
                    value={regionName}
                    onChange={(event) => setRegionName(event.target.value)}
                    required
                    aria-label="지역명"
                  />
                </span>
              </label>
              <label className="form-field">
                <span className="field-label">계약년월</span>
                <span className="control">
                  <CalendarDays size={16} />
                  <input
                    type="month"
                    value={contractMonth}
                    onChange={(event) => setContractMonth(event.target.value)}
                    required
                    aria-label="계약년월"
                  />
                </span>
              </label>
              <button
                className="search-submit"
                type="submit"
                disabled={loading}
              >
                <Search size={16} />
                {loading ? "조회 중…" : "조회하기"}
              </button>
            </div>
            <div className="form-footnote">
              예: 서울특별시 강남구
              <span>·</span> 한 페이지에 {PAGE_SIZE}건 표시
            </div>
          </form>
        </section>

        <div className="section-heading" id="results">
          <div>
            <h2>거래 내역</h2>
            <span>선택한 계약월의 매매 신고 정보입니다</span>
          </div>
          {result && (
            <span className="result-total">
              총 <b>{result.totalCount.toLocaleString("ko-KR")}</b>건
            </span>
          )}
        </div>

        <section className="summary-strip" aria-label="조회 요약">
          <div className="summary-cell">
            <span className="summary-icon">
              <MapPin size={16} />
            </span>
            <div>
              <small>조회 지역</small>
              <b>{regionLabel}</b>
            </div>
          </div>
          <div className="summary-separator" />
          <div className="summary-cell">
            <span className="summary-icon date-icon">
              <CalendarDays size={16} />
            </span>
            <div>
              <small>계약월</small>
              <b>{monthLabel}</b>
            </div>
          </div>
          <div className="summary-separator" />
          <div className="summary-cell">
            <span className="summary-icon count-icon">
              <Building2 size={16} />
            </span>
            <div>
              <small>거래 건수</small>
              <b>
                {result
                  ? `${result.totalCount.toLocaleString("ko-KR")}건`
                  : "—"}
              </b>
            </div>
          </div>
          <div className="summary-source">국토교통부 실거래가 자료</div>
        </section>

        <section className="table-card" aria-label="아파트 매매 거래 목록">
          <div className="table-heading">
            <div>
              <h3>{monthLabel} {regionLabel} 아파트 매매</h3>
              <p>거래 금액은 억원 및 만원 단위로 표시합니다</p>
            </div>
            <span className="table-sort">
              <Clock3 size={14} /> 계약일 최신순
            </span>
          </div>
          <div className="area-filter-bar">
            <div className="area-filter-copy">
              <b>면적 필터</b>
              <span>현재 페이지 거래에서 전용면적 기준</span>
            </div>
            <label>
              <span>최소 ㎡</span>
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={minAreaInput}
                onChange={(event) => setMinAreaInput(event.target.value)}
                aria-label="최소 전용 면적"
              />
            </label>
            <span className="area-range-separator">~</span>
            <label>
              <span>최대 ㎡</span>
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={maxAreaInput}
                onChange={(event) => setMaxAreaInput(event.target.value)}
                aria-label="최대 전용 면적"
              />
            </label>
            {(minAreaInput || maxAreaInput) && (
              <button
                className="clear-filter-button"
                type="button"
                onClick={() => {
                  setMinAreaInput("");
                  setMaxAreaInput("");
                }}
              >
                초기화
              </button>
            )}
          </div>
          {loading ? (
            <div className="state-panel">
              <span className="spinner" />
              <b>거래 내역을 조회하고 있어요</b>
              <p>잠시만 기다려 주세요.</p>
            </div>
          ) : requestError ? (
            <div className="state-panel error-state" role="alert">
              <span className="state-symbol">!</span>
              <b>조회 조건을 확인해 주세요</b>
              <p>{requestError}</p>
            </div>
          ) : networkError ? (
            <div className="state-panel error-state" role="alert">
              <span className="state-symbol">!</span>
              <b>서버에 연결할 수 없습니다</b>
              <p>잠시 후 다시 조회해 주세요.</p>
              <button onClick={() => void load(appliedQuery)}>다시 시도</button>
            </div>
          ) : result?.status === "api_key_missing" ? (
            <div className="state-panel error-state" role="alert">
              <span className="state-symbol">!</span>
              <b>공공 데이터 API 키가 설정되지 않았어요</b>
              <p>
                서버 환경변수 PUBLIC_DATA_SERVICE_KEY를 설정한 뒤 다시 시도해 주세요.
              </p>
            </div>
          ) : result?.status === "api_auth_error" ? (
            <div className="state-panel error-state" role="alert">
              <span className="state-symbol">!</span>
              <b>공공 데이터 API 인증에 실패했어요</b>
              <p>
                {result.message ||
                  "서버 키와 공공데이터포털의 서비스 활용 승인을 확인해 주세요."}
              </p>
            </div>
          ) : result?.status === "api_error" ? (
            <div className="state-panel error-state" role="alert">
              <span className="state-symbol">!</span>
              <b>실거래 정보를 불러오지 못했어요</b>
              <p>
                {result.message ||
                  "공공 데이터 연결 상태를 확인한 뒤 다시 시도해 주세요."}
              </p>
              <button onClick={() => void load(appliedQuery)}>다시 시도</button>
            </div>
          ) : areaFilterError ? (
            <div className="state-panel compact-state" role="alert">
              <b>면적 범위를 확인해 주세요</b>
              <p>{areaFilterError}</p>
            </div>
          ) : result?.status === "empty" ? (
            <div className="state-panel" role="status">
              <span className="state-symbol empty-symbol">
                <Search size={19} />
              </span>
              <b>해당 계약월의 거래가 없습니다</b>
              <p>
                {regionLabel} · {monthLabel} 조건에 맞는 거래 내역이 없습니다.
              </p>
            </div>
          ) : result && result.items.length > 0 && visibleItems.length === 0 ? (
            <div className="state-panel">
              <span className="state-symbol empty-symbol"><Search size={19} /></span>
              <b>면적 조건에 맞는 거래가 없습니다</b>
              <p>현재 {result.page}페이지의 {result.items.length}건에서 일치하는 거래를 찾지 못했습니다.</p>
              <button
                className="clear-filter-button state-clear-button"
                type="button"
                onClick={() => {
                  setMinAreaInput("");
                  setMaxAreaInput("");
                }}
              >
                면적 필터 초기화
              </button>
            </div>
          ) : result && result.items.length > 0 ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>아파트</th>
                      <th>거래 금액</th>
                      <th>전용 면적</th>
                      <th>층</th>
                      <th>계약일</th>
                      <th>건축년도</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleItems.map((item) => (
                      <tr
                        key={item.id}
                        className="transaction-row"
                        tabIndex={0}
                        role="link"
                        aria-label={`${item.complexName}, ${formatDate(item.contractDate)} 거래 상세 보기`}
                        onClick={() => router.push(transactionHref(item, appliedQuery.regionCode))}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            router.push(transactionHref(item, appliedQuery.regionCode));
                          }
                        }}
                      >
                        <td>
                          <div className="apartment-cell">
                            <span className="building-thumb">
                              <Building2 size={18} />
                            </span>
                            <span>
                              <b>{item.complexName}</b>
                              <small>{item.legalDong}</small>
                            </span>
                          </div>
                        </td>
                        <td>
                          <b className="amount">
                            {formatAmount(item.dealAmountEok)}
                          </b>
                        </td>
                        <td>
                          {item.exclusiveAreaSqm.toLocaleString("ko-KR", {
                            maximumFractionDigits: 2,
                          })}
                          ㎡
                        </td>
                        <td>{item.floor}층</td>
                        <td>{formatDate(item.contractDate)}</td>
                        <td>{item.buildYear}년</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          ) : result && result.totalCount > 0 ? (
            <div className="state-panel">
              <span className="state-symbol empty-symbol"><Search size={19} /></span>
              <b>이 페이지에는 거래가 없습니다</b>
              <p>전체 {result.totalCount.toLocaleString("ko-KR")}건 중 {pageCount}페이지까지 조회할 수 있습니다.</p>
              <button className="state-clear-button" onClick={() => changePage(pageCount)}>
                마지막 페이지로 이동
              </button>
            </div>
          ) : (
            <div className="state-panel">
              <span className="state-symbol empty-symbol">
                <Search size={19} />
              </span>
              <b>계약월을 선택하고 조회해 주세요</b>
              <p>
                조회 조건을 정한 뒤 조회하기를 누르면 거래 내역을 보여드립니다.
              </p>
            </div>
          )}
          {result && result.totalCount > 0 && (
            <div className="table-footer">
              <span>
                현재 페이지 {visibleItems.length}건 표시 · 전체 {result.totalCount.toLocaleString("ko-KR")}건
              </span>
              <div className="pagination">
                <button
                  className="pagination-labeled"
                  disabled={result.page <= 1 || loading}
                  onClick={() => changePage(result.page - 1)}
                  aria-label="이전 페이지"
                >
                  <ChevronLeft size={16} /> 이전
                </button>
                <span aria-live="polite">{result.page} / {pageCount}</span>
                <button
                  className="pagination-labeled"
                  disabled={result.page >= pageCount || loading}
                  onClick={() => changePage(result.page + 1)}
                  aria-label="다음 페이지"
                >
                  다음 <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </section>
        <footer className="page-footer">
          <span>
            <CircleHelp size={14} /> 거래 정보는 신고·정정·해제에 따라 변경될 수
            있습니다.
          </span>
          <span>출처: 국토교통부 아파트 매매 실거래가 자료</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
