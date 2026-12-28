// 외부에서 긁어 온 문자열이 HTML 로 해석되지 않게 바꾼다.
function escapeStrings(value) {
  if (typeof value === 'string') {
    return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }
  if (Array.isArray(value)) return value.map(escapeStrings);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, escapeStrings(v)]));
  }
  return value;
}

export function buildHtml(rawMarketData, analysis) {
  const marketData = escapeStrings(rawMarketData);
  const { kospi, kosdaq, nasdaq, exchangeRate, exchangeChange, wti, nqFutures, sox, spx,
          eurostoxx, dax, ftse, nikkei, hangseng, shanghai, cnnFearGreed, foreignInvestor } = marketData;
  const { tags, bearScore, bearScoreMax, mode, allocations, details, scores, timestamp } = analysis;

  const foreignStr = foreignInvestor
    ? `${foreignInvestor.foreign >= 0 ? '+' : ''}${foreignInvestor.foreign.toLocaleString()}억원`
    : 'N/A';

  const getSnapClass = (rate) => {
    const val = parseFloat(rate.replace(/[%+]/g, ''));
    if (val > 0) return 'up';
    if (val < 0) return 'down';
    return 'neutral';
  };

  return `<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>국장 방향 체크리스트 & 포트폴리오</title>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700;900&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --bg: #0a0e17;
            --surface: #111827;
            --surface2: #1a2235;
            --border: #1e2d45;
            --accent-green: #00e5a0;
            --accent-red: #ff4d6d;
            --accent-yellow: #ffd166;
            --accent-blue: #38bdf8;
            --accent-purple: #a78bfa;
            --accent-orange: #fb923c;
            --text-primary: #f0f4ff;
            --text-secondary: #8899bb;
            --text-dim: #4a5a7a;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }

        body {
            background: var(--bg);
            color: var(--text-primary);
            font-family: 'Noto Sans KR', sans-serif;
            min-height: 100vh;
            padding: 24px 16px 60px;
            background-image:
                radial-gradient(ellipse 80% 40% at 50% -10%, rgba(0,229,160,0.06) 0%, transparent 60%),
                radial-gradient(ellipse 60% 30% at 80% 80%, rgba(56,189,248,0.04) 0%, transparent 50%);
        }

        .header { text-align: center; margin-bottom: 36px; animation: fadeDown 0.6s ease both; }
        .header-badge {
            display: inline-block;
            background: rgba(0,229,160,0.1);
            border: 1px solid rgba(0,229,160,0.3);
            color: var(--accent-green);
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 2px;
            padding: 4px 14px;
            border-radius: 20px;
            margin-bottom: 14px;
            font-family: 'JetBrains Mono', monospace;
        }

        h1 { font-size: clamp(20px, 4vw, 30px); font-weight: 900; line-height: 1.3; letter-spacing: -0.5px; }
        h1 span { color: var(--accent-green); }
        .subtitle { color: var(--text-secondary); font-size: 13px; margin-top: 8px; }

        .snapshot-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 28px; animation: fadeUp 0.6s 0.1s ease both; }
        .snap-card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 14px 12px; text-align: center; position: relative; overflow: hidden; }
        .snap-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px; }
        .snap-card.up::before { background: var(--accent-red); }
        .snap-card.down::before { background: var(--accent-green); }
        .snap-card.neutral::before { background: var(--accent-yellow); }
        .snap-label { font-size: 10px; color: var(--text-dim); letter-spacing: 1px; font-family: 'JetBrains Mono', monospace; margin-bottom: 6px; }
        .snap-value { font-size: clamp(15px, 3vw, 20px); font-weight: 700; font-family: 'JetBrains Mono', monospace; line-height: 1; }
        .snap-value.up { color: var(--accent-red); }
        .snap-value.down { color: var(--accent-green); }
        .snap-change { font-size: 11px; margin-top: 4px; color: var(--text-secondary); }

        .section-title { font-size: 13px; font-weight: 700; letter-spacing: 2px; color: var(--text-secondary); text-transform: uppercase; margin-bottom: 14px; display: flex; align-items: center; gap: 8px; font-family: 'JetBrains Mono', monospace; }
        .section-title::after { content: ''; flex: 1; height: 1px; background: var(--border); }

        .check-group { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; overflow: hidden; margin-bottom: 28px; animation: fadeUp 0.6s 0.2s ease both; }
        .check-item { display: grid; grid-template-columns: 1fr auto; align-items: center; padding: 12px 16px; border-bottom: 1px solid rgba(30,45,69,0.5); gap: 12px; }
        .check-item:last-child { border-bottom: none; }
        .check-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.4; }
        .check-desc strong { color: var(--text-primary); }
        .check-tag { font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 6px; font-family: 'JetBrains Mono', monospace; }
        .tag-green { background: rgba(0,229,160,0.15); color: var(--accent-green); }
        .tag-red { background: rgba(255,77,109,0.15); color: var(--accent-red); }
        .tag-yellow { background: rgba(255,209,102,0.15); color: var(--accent-yellow); }
        .tag-orange { background: rgba(251,146,60,0.15); color: var(--accent-orange); }

        .portfolio-section { animation: fadeUp 0.6s 0.4s ease both; }
        .alloc-bar-wrapper { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 18px 16px; margin-top: 10px; }
        .alloc-row { margin-bottom: 14px; }
        .alloc-row:last-child { margin-bottom: 0; }
        .alloc-meta { display: flex; justify-content: space-between; align-items: center; margin-bottom: 7px; }
        .alloc-name { font-size: 13px; font-weight: 700; display: flex; align-items: center; gap: 6px; }
        .alloc-pct { font-size: 14px; font-weight: 700; font-family: 'JetBrains Mono', monospace; color: var(--accent-green); }
        .bar-track { height: 8px; background: rgba(255,255,255,0.06); border-radius: 99px; overflow: hidden; }
        .bar-fill { height: 100%; border-radius: 99px; transition: width 1s ease-in-out; }
        .alloc-tickers { font-size: 11px; color: var(--text-dim); margin-top: 4px; font-family: 'JetBrains Mono', monospace; }

        .c1 { background: linear-gradient(90deg, #00e5a0, #00b37a); }
        .c2 { background: linear-gradient(90deg, #38bdf8, #0ea5e9); }
        .c3 { background: linear-gradient(90deg, #a78bfa, #7c3aed); }
        .c4 { background: linear-gradient(90deg, #ffd166, #f59e0b); }
        .c5 { background: linear-gradient(90deg, #fb923c, #ea580c); }
        .c6 { background: linear-gradient(90deg, #ff4d6d, #e11d48); }
        .c7 { background: linear-gradient(90deg, #34d399, #059669); }

        .tip-card { background: var(--surface); border: 1px solid var(--border); border-left: 3px solid var(--accent-orange); border-radius: 10px; padding: 13px 15px; margin-top: 20px; font-size: 12.5px; color: var(--text-secondary); line-height: 1.6; display: flex; gap: 10px; }
        .tip-card strong { color: var(--text-primary); }

        /* Donation Popup */
        #donation-popup {
            position: fixed;
            bottom: 24px;
            right: 24px;
            width: calc(100% - 48px);
            max-width: 320px;
            background: rgba(26, 34, 53, 0.85);
            backdrop-filter: blur(12px);
            border: 1px solid rgba(0, 229, 160, 0.3);
            border-radius: 20px;
            padding: 24px;
            box-shadow: 0 20px 50px rgba(0,0,0,0.5);
            z-index: 1000;
            animation: slideIn 0.5s cubic-bezier(0.4, 0, 0.2, 1) both;
            display: none;
        }

        #donation-popup.active { display: block; }
        .popup-title { font-size: 16px; font-weight: 900; color: var(--accent-green); margin-bottom: 8px; text-align: center; }
        .popup-text { font-size: 13px; color: var(--text-secondary); line-height: 1.5; margin-bottom: 16px; text-align: center; }
        .popup-qr { width: 100%; border-radius: 12px; margin-bottom: 16px; border: 1px solid rgba(255,255,255,0.1); }
        .popup-btns { display: block; }
        .btn-close { width: 100%; background: rgba(255,255,255,0.05); color: var(--text-secondary); border: 1px solid var(--border); padding: 10px; border-radius: 10px; font-size: 12px; font-weight: 700; cursor: pointer; }

        .warning-banner { background: rgba(255,77,109,0.1); border: 1px solid rgba(255,77,109,0.3); border-radius: 12px; padding: 16px; margin-bottom: 30px; display: flex; gap: 12px; align-items: center; animation: fadeDown 0.6s ease both; }
        .warning-icon { font-size: 24px; }
        .warning-content { font-size: 12px; color: #ff99aa; line-height: 1.6; }
        .warning-content strong { color: var(--accent-red); font-weight: 900; display: block; margin-bottom: 2px; font-size: 14px; }

        @keyframes slideIn { from { opacity: 0; transform: translateY(30px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }

        @keyframes fadeDown { from { opacity: 0; transform: translateY(-16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .dot-live { width: 7px; height: 7px; border-radius: 50%; background: var(--accent-green); display: inline-block; animation: pulse 1.5s infinite; vertical-align: middle; margin-right: 4px; }
        @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(0.8); } }
    </style>
</head>
<body>
    <div class="header">
        <div class="header-badge"><span class="dot-live"></span> ${timestamp} 기준 업데이트 완료</div>
        <h1>국외 전산 지표 기반<br><span>국장 방향 체크리스트</span></h1>
        <p class="subtitle">나스닥·환율·야간선물 통합 분석 대시보드</p>
    </div>

    <div class="snapshot-grid">
        <div class="snap-card ${getSnapClass(nasdaq.rate)}">
            <div class="snap-label">NASDAQ (현지)</div>
            <div class="snap-value ${getSnapClass(nasdaq.rate)}">${nasdaq.price}</div>
            <div class="snap-change">${nasdaq.rate}</div>
        </div>
        <div class="snap-card ${parseFloat(exchangeRate.replace(/,/g, '')) > 1450 ? 'down' : 'up'}">
            <div class="snap-label">USD/KRW</div>
            <div class="snap-value">${exchangeRate}</div>
            <div class="snap-change">실시간 환율</div>
        </div>
        <div class="snap-card ${getSnapClass(nqFutures.rate)}">
            <div class="snap-label">NQ 야간선물</div>
            <div class="snap-value ${getSnapClass(nqFutures.rate)}">${nqFutures.rate}</div>
            <div class="snap-change">현재 하락/상승폭</div>
        </div>
    </div>

    <div class="snapshot-grid" style="margin-top:-18px;">
        <div class="snap-card ${getSnapClass(kospi.rate)}">
            <div class="snap-label">KOSPI</div>
            <div class="snap-value">${kospi.price}</div>
            <div class="snap-change">${kospi.rate}</div>
        </div>
        <div class="snap-card ${getSnapClass(kosdaq.rate)}">
            <div class="snap-label">KOSDAQ</div>
            <div class="snap-value">${kosdaq.price}</div>
            <div class="snap-change">${kosdaq.rate}</div>
        </div>
        <div class="snap-card down">
            <div class="snap-label">WTI 유가</div>
            <div class="snap-value">$${wti}</div>
            <div class="snap-change">에너지 지표</div>
        </div>
    </div>

    <div class="snapshot-grid" style="margin-top:-18px;">
        <div class="snap-card ${getSnapClass(sox.rate)}">
            <div class="snap-label">SOX 반도체</div>
            <div class="snap-value ${getSnapClass(sox.rate)}">${sox.rate}</div>
            <div class="snap-change">필라델피아 반도체</div>
        </div>
        <div class="snap-card ${getSnapClass(spx.rate)}">
            <div class="snap-label">S&amp;P 500</div>
            <div class="snap-value ${getSnapClass(spx.rate)}">${spx.rate}</div>
            <div class="snap-change">미국 전체 시장</div>
        </div>
        <div class="snap-card ${cnnFearGreed && cnnFearGreed.score < 25 ? 'down' : 'up'}">
            <div class="snap-label">CNN 공포탐욕</div>
            <div class="snap-value ${cnnFearGreed && cnnFearGreed.score < 25 ? 'down' : ''}">${cnnFearGreed ? cnnFearGreed.score : 'N/A'}</div>
            <div class="snap-change">${cnnFearGreed ? cnnFearGreed.rating : '-'}</div>
        </div>
    </div>

    <div class="snapshot-grid" style="margin-top:-18px;">
        <div class="snap-card ${getSnapClass(eurostoxx.rate)}">
            <div class="snap-label">EURO STOXX 50</div>
            <div class="snap-value ${getSnapClass(eurostoxx.rate)}">${eurostoxx.rate}</div>
            <div class="snap-change">유럽 대표지수</div>
        </div>
        <div class="snap-card ${getSnapClass(dax.rate)}">
            <div class="snap-label">DAX (독일)</div>
            <div class="snap-value ${getSnapClass(dax.rate)}">${dax.rate}</div>
            <div class="snap-change">유럽 제조·수출</div>
        </div>
        <div class="snap-card ${getSnapClass(ftse.rate)}">
            <div class="snap-label">FTSE 100</div>
            <div class="snap-value ${getSnapClass(ftse.rate)}">${ftse.rate}</div>
            <div class="snap-change">영국</div>
        </div>
    </div>

    <div class="snapshot-grid" style="margin-top:-18px;">
        <div class="snap-card ${getSnapClass(nikkei.rate)}">
            <div class="snap-label">닛케이 225</div>
            <div class="snap-value ${getSnapClass(nikkei.rate)}">${nikkei.rate}</div>
            <div class="snap-change">일본 (코스피 직접 연동)</div>
        </div>
        <div class="snap-card ${getSnapClass(hangseng.rate)}">
            <div class="snap-label">항셍</div>
            <div class="snap-value ${getSnapClass(hangseng.rate)}">${hangseng.rate}</div>
            <div class="snap-change">홍콩·중국 기술주</div>
        </div>
        <div class="snap-card ${getSnapClass(shanghai.rate)}">
            <div class="snap-label">상하이 종합</div>
            <div class="snap-value ${getSnapClass(shanghai.rate)}">${shanghai.rate}</div>
            <div class="snap-change">중국 내수</div>
        </div>
    </div>

    <div class="section-title">📊 MARKET CHECKLIST</div>
    <div class="check-group">
        <div class="check-item">
            <div class="check-desc"><strong>SOX 반도체 지수</strong> — 코스피 반도체 섹터와 가장 높은 상관관계 (가중치 ×2)</div>
            <span class="check-tag ${tags.sox}">${sox.rate}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>나스닥 종합</strong> — 미국 기술주 전반 등락</div>
            <span class="check-tag ${tags.nasdaq}">${nasdaq.rate}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>S&amp;P 500</strong> — 미국 전체 시장 바로미터</div>
            <span class="check-tag ${tags.spx}">${spx.rate}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>NQ100 야간선물</strong> — 한국 장 개장 전 선물 흐름</div>
            <span class="check-tag ${getSnapClass(nqFutures.rate) === 'up' ? 'tag-green' : getSnapClass(nqFutures.rate) === 'down' ? 'tag-red' : 'tag-yellow'}">${nqFutures.rate}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>환율 전일 대비</strong> — 급등 시 외국인 수급 이탈 신호 (현재: ${exchangeRate}원)</div>
            <span class="check-tag ${tags.exchangeChange}">${exchangeChange ? `${parseFloat(exchangeChange) > 0 ? '+' : ''}${exchangeChange}원` : '변동없음'}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>CNN 공포탐욕지수</strong> — 시장 심리 (25↓: Fear, 15↓: Extreme Fear)</div>
            <span class="check-tag ${tags.cnn}">${cnnFearGreed ? `${cnnFearGreed.score} / 100` : 'N/A'}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>닛케이 225</strong> — 한국과 섹터 구성 가장 유사, 직접 연동 (-1.5%: Bear +1, -2.5%: +1)</div>
            <span class="check-tag ${tags.nikkei}">${nikkei.rate}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>Euro Stoxx 50</strong> — 글로벌 리스크오프 선행 지표 (-1.5%: Bear +1, -2.5%: +1)</div>
            <span class="check-tag ${tags.eurostoxx}">${eurostoxx.rate}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>DAX / FTSE100</strong> — 유럽 제조·금융 (참고용)</div>
            <span class="check-tag ${tags.dax}">DAX ${dax.rate}</span>
            <span class="check-tag ${tags.ftse}" style="margin-left:4px">FTSE ${ftse.rate}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>항셍 / 상하이</strong> — 중국 소비·기술주 수급 (참고용)</div>
            <span class="check-tag ${tags.hangseng}">항셍 ${hangseng.rate}</span>
            <span class="check-tag ${tags.shanghai}" style="margin-left:4px">상하이 ${shanghai.rate}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>전날 KOSPI</strong> — 한국 자체 모멘텀 (전일 종가 기준, -1.5% 이하 시 Bear +1)</div>
            <span class="check-tag ${tags.kospi}">${kospi.rate}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>전날 KOSDAQ</strong> — 성장주 모멘텀 (전일 종가 기준, -2.0% 이하 시 Bear +1)</div>
            <span class="check-tag ${tags.kosdaq}">${kosdaq.rate}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>외국인 순매수</strong> — 코스피 외국인 수급 (억원, 장중 데이터는 10·14시 갱신)</div>
            <span class="check-tag ${tags.foreign}">${foreignStr}</span>
        </div>
        <div class="check-item">
            <div class="check-desc"><strong>WTI 유가</strong> — 구조적 인플레이션 지표 (참고용)</div>
            <span class="check-tag ${tags.wti}">$${wti}</span>
        </div>
    </div>

    <div class="warning-banner" style="margin-top: 20px; margin-bottom: 20px;">
        <div class="warning-icon">⚠️</div>
        <div class="warning-content">
            <strong>핵심 투자 주의 사항</strong>
            본 자료는 기술적 지표에 기반한 자동 분석 결과일 뿐, 어떠한 경우에도 투자 결과에 대한 책임을 지지 않습니다. 시장의 변동성은 예측 불가능하므로 반드시 본인의 책임 하에 신중히 결정하시기 바랍니다.
        </div>
    </div>
    <div class="section-title">💼 ${mode} CASE PORTFOLIO <span style="font-size:10px; background:rgba(255,209,102,0.15); color:#ffd166; border:1px solid rgba(255,209,102,0.3); padding:2px 8px; border-radius:6px; font-family:'JetBrains Mono',monospace; letter-spacing:1px; font-weight:700;">예시</span></div>
    <div class="portfolio-section">
        <p style="font-size: 14px; margin-bottom: 10px; color: var(--accent-orange); font-weight: bold;">🎯 ${details}</p>
        <div class="alloc-bar-wrapper">
            ${allocations.map(a => `
            <div class="alloc-row">
                <div class="alloc-meta">
                    <div class="alloc-name">${a.name}</div>
                    <div class="alloc-pct">${a.pct}%</div>
                </div>
                <div class="bar-track"><div class="bar-fill ${a.color}" style="width:${a.pct}%"></div></div>
                <div class="alloc-tickers">${a.tickers}</div>
            </div>
            `).join('')}
        </div>
        <div class="tip-card">
            <span>💡</span>
            <div><strong>${mode} 모드 대응 전략:</strong> Bear Score ${bearScore}/${bearScoreMax}를 기록 중입니다. 현재 지배적인 시장 심리에 맞춘 ${mode} 포트폴리오 비중을 준수하며, 개별 종목의 펀더멘털보다는 거시 지표의 흐름을 최우선으로 고려하세요.</div>
        </div>
    </div>

    <div id="donation-popup">
        <div class="popup-title">☕ 개발자에게 커피 한 잔</div>
        <div class="popup-text">이 대시보드가 도움이 되셨나요?<br>QR코드를 스캔하여 응원해주세요!</div>
        <img src="donation-qr.png" alt="Donation QR" class="popup-qr">
        <div class="popup-btns">
            <button class="btn-close" onclick="closePopup()">다음에 할게요</button>
        </div>
    </div>

    <div style="margin-top: 32px; padding: 14px 16px; background: rgba(255,77,109,0.06); border: 1px solid rgba(255,77,109,0.2); border-radius: 10px; font-size: 11px; color: var(--text-dim); text-align: center; line-height: 1.6;">
        ⚠️ 본 자료는 투자 참고용이며, 투자 권유가 아닙니다. 모든 투자 판단과 책임은 본인에게 있습니다.
    </div>
    <div style="margin-top: 12px; font-size: 11px; color: var(--text-dim); text-align: center; line-height: 1.6;">
        GitHub Pages 로 제공하며 글꼴은 Google Fonts 에서 불러옵니다. 접속 기록은 각 제공자가 처리할 수 있고, 팝업을 닫은 시각은 이 브라우저에만 저장합니다.
        <a href="https://bsjuuny2026.mycafe24.com/privacy.html" style="color: inherit;">운영자 문의처</a>
    </div>
</body>
<script>
    function closePopup() {
        document.getElementById('donation-popup').classList.remove('active');
        localStorage.setItem('popup-closed', new Date().getTime());
    }

    window.onload = function() {
        const closedTime = localStorage.getItem('popup-closed');
        const now = new Date().getTime();
        // 24시간 동안은 보이지 않음
        if (!closedTime || (now - closedTime > 24 * 60 * 60 * 1000)) {
            setTimeout(() => {
                document.getElementById('donation-popup').classList.add('active');
            }, 2000);
        }
    }
</script>
</html>`;
}
