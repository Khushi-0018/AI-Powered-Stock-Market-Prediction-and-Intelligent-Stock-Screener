import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, BarChart3, BrainCircuit, CandlestickChart, ChevronDown, Database,
  Download, LayoutDashboard, Moon, Search, Settings2, ShieldCheck, Sparkles,
  Sun, Target, Wallet, RefreshCw, Star, Trash2, TrendingUp, AlertCircle,
  CheckCircle2, Clock3, Layers3, Gauge, Info
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart as ReBarChart, Bar, LineChart, Line
} from 'recharts';

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';
const NAV = [
  ['Overview', LayoutDashboard], ['AI Screener', Target],
  ['Stock Intelligence', CandlestickChart], ['Model Lab', BrainCircuit],
  ['Explainable AI', Sparkles], ['Stability Lab', ShieldCheck],
  ['Backtesting', BarChart3], ['Watchlist', Wallet], ['Data Center', Database]
];
const money = (v) => v == null || !Number.isFinite(Number(v)) ? '—' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 });
const pct = (v) => v == null || !Number.isFinite(Number(v)) ? '—' : `${(Number(v) * 100).toFixed(2)}%`;

function groupPrices(rows) {
  const grouped = {};
  rows.forEach((r) => {
    (grouped[r.symbol] ||= []).push(r);
  });
  Object.values(grouped).forEach((items) => items.sort((a, b) => String(a.trade_date).localeCompare(String(b.trade_date))));
  return grouped;
}
function returnsFor(items) {
  return items.slice(1).map((r, i) => Number(r.close) / Number(items[i].close) - 1).filter(Number.isFinite);
}
function Metric({ icon: Icon, label, value, foot, color = 'blue' }) {
  return <div className="metric"><div className={`metricicon ${color}`}><Icon size={18}/></div><div className="metriclabel">{label}</div><div className="metricvalue">{value}</div><div className="metricfoot">{foot}</div></div>;
}
function PanelTitle({ eyebrow, title, detail, right }) {
  return <div className="panelhead"><div><div className="eyebrow">{eyebrow}</div><h3>{title}</h3>{detail && <p>{detail}</p>}</div>{right}</div>;
}
function Empty({ children = 'No data available yet. Sync daily history first.' }) {
  return <div className="empty-state"><Database size={25}/><p>{children}</p></div>;
}
function Table({ headers, children }) {
  return <div className="tablewrap"><table><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('sm-theme') || 'dark');
  const [page, setPage] = useState('Overview');
  const [market, setMarket] = useState('BOTH');
  const [summary, setSummary] = useState({ total_price_records: 0, markets: [] });
  const [prices, setPrices] = useState([]);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('Connect the API and sync daily history to populate this workspace.');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [watchlist, setWatchlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sm-watchlist') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('sm-theme', theme);
  }, [theme]);
  useEffect(() => {
    localStorage.setItem('sm-watchlist', JSON.stringify(watchlist));
  }, [watchlist]);

  const refresh = useCallback(async (quiet = false) => {
    if (refreshing) return;
    setRefreshing(true);
    if (!quiet) { setError(''); setMessage('Refreshing saved market data…'); }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const [summaryResponse, pricesResponse] = await Promise.all([
        fetch(`${API}/api/summary`, { signal: controller.signal, cache: 'no-store' }),
        fetch(`${API}/api/prices?limit=5000`, { signal: controller.signal, cache: 'no-store' })
      ]);
      if (!summaryResponse.ok) throw new Error(`Summary API returned ${summaryResponse.status}`);
      if (!pricesResponse.ok) throw new Error(`Prices API returned ${pricesResponse.status}`);
      const [nextSummary, nextPrices] = await Promise.all([summaryResponse.json(), pricesResponse.json()]);
      if (!Array.isArray(nextPrices)) throw new Error('Prices API returned an unexpected response.');
      setSummary(nextSummary);
      setPrices(nextPrices);
      setSelectedSymbol(current => current || nextPrices[0]?.symbol || '');
      setMessage(`Connected. Loaded ${nextPrices.length.toLocaleString()} recent records.`);
      setError('');
    } catch (e) {
      const msg = e.name === 'AbortError' ? 'Refresh timed out after 15 seconds. Check that the backend is running.' : e.message;
      setError(msg);
      setMessage('Could not refresh market data.');
    } finally {
      clearTimeout(timeout);
      setRefreshing(false);
    }
  }, [refreshing]);

  useEffect(() => { refresh(true); }, []); // initial load

  const sync = async () => {
    if (busy) return;
    setBusy(true); setError(''); setMessage('Downloading daily history from the configured market-data provider…');
    try {
      const response = await fetch(`${API}/api/market/sync?market=${market}&period=2y`, { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || `Sync failed (${response.status})`);
      setMessage(`Sync complete: ${Number(data.saved_or_updated || 0).toLocaleString()} rows saved or updated.`);
      await refresh(true);
    } catch (e) {
      setError(e.message || 'Market data sync failed.');
      setMessage('Sync did not complete.');
    } finally { setBusy(false); }
  };

  const bySymbol = useMemo(() => groupPrices(prices), [prices]);
  const symbols = useMemo(() => Object.keys(bySymbol).sort(), [bySymbol]);
  const filteredPrices = useMemo(() => prices.filter(p =>
    `${p.symbol} ${p.market}`.toLowerCase().includes(query.toLowerCase())
  ), [prices, query]);
  const screenerRows = useMemo(() => symbols.map(symbol => {
    const rows = bySymbol[symbol];
    const latest = rows.at(-1);
    const old = rows.length > 21 ? rows.at(-22) : rows[0];
    const momentum = old && Number(old.close) ? Number(latest.close) / Number(old.close) - 1 : null;
    const dailyReturns = returnsFor(rows);
    const volatility = dailyReturns.length ? Math.sqrt(dailyReturns.reduce((s, r) => s + r*r, 0) / dailyReturns.length) * Math.sqrt(252) : null;
    return { symbol, market: latest.market, date: latest.trade_date, close: latest.close, momentum, volatility, observations: rows.length };
  }).sort((a,b) => (b.momentum ?? -Infinity) - (a.momentum ?? -Infinity)), [symbols, bySymbol]);

  const toggleWatch = (symbol) => setWatchlist(current => current.includes(symbol) ? current.filter(s => s !== symbol) : [...current, symbol]);
  const selectedRows = selectedSymbol ? (bySymbol[selectedSymbol] || []) : [];
  const selectedChart = selectedRows.slice(-120).map(r => ({ date: String(r.trade_date).slice(5), close: Number(r.close) }));
  const latestMarkets = summary.markets || [];

  const renderOverview = () => {
    const marketChart = selectedRows.length ? selectedChart : [];
    return <>
      <div className="metrics">
        <Metric icon={Database} label="Saved price records" value={Number(summary.total_price_records || 0).toLocaleString()} foot="Persisted in local database" color="blue"/>
        <Metric icon={Layers3} label="Markets connected" value={String(latestMarkets.length).padStart(2,'0')} foot="S&P 500 · NSE India" color="violet"/>
        <Metric icon={Activity} label="Symbols with data" value={symbols.length} foot="From saved market records" color="green"/>
        <Metric icon={ShieldCheck} label="Research engine" value="Scaffolded" foot="Predictive models not trained" color="amber"/>
      </div>
      <div className="gridmain">
        <div className="panel chartpanel">
          <PanelTitle eyebrow="SAVED MARKET DATA" title="Historical closing price" detail={selectedSymbol ? `${selectedSymbol} · Actual saved daily closes` : 'Select a stock after syncing market history.'}
            right={<select className="selectlike" value={selectedSymbol} onChange={e=>setSelectedSymbol(e.target.value)}><option value="">Select symbol</option>{symbols.map(s=><option key={s}>{s}</option>)}</select>}/>
          {marketChart.length ? <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={marketChart}><defs><linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6d7cff" stopOpacity=".3"/><stop offset="100%" stopColor="#6d7cff" stopOpacity="0"/></linearGradient></defs><CartesianGrid stroke="var(--grid)" vertical={false}/><XAxis dataKey="date" tickLine={false} axisLine={false} stroke="var(--muted)" tick={{fontSize:10}} minTickGap={25}/><YAxis hide domain={['auto','auto']}/><Tooltip contentStyle={{background:'var(--panel)',border:'1px solid var(--border)',borderRadius:10,color:'var(--text)'}}/><Area type="monotone" dataKey="close" name="Close" stroke="#7887ff" strokeWidth={2} fill="url(#priceFill)"/></AreaChart></ResponsiveContainer></div> : <Empty/>}
        </div>
        <div className="panel engine">
          <PanelTitle eyebrow="RESEARCH FRAMEWORK" title="Intelligence engine" detail="Implementation status"/>
          {[
            ['Random Forest','Model utility is present; training workflow not connected.'],
            ['XGBoost','Model utility is present; training workflow not connected.'],
            ['LSTM · 60-day sequence','Architecture helper only; not trained.'],
            ['Ridge stacking','Meta-learner helper is present.'],
            ['SHAP + ESI','Stability and scoring utilities are present; no fitted SHAP run.']
          ].map(([name,desc],i)=><div className="engine-row" key={name}><span className="engine-num">0{i+1}</span><div><b>{name}</b><small>{desc}</small></div><span className="state">SCAFFOLD</span></div>)}
        </div>
      </div>
      <div className="panel tablepanel"><PanelTitle eyebrow="PERSISTENT DATA STORE" title="Recently saved market records" detail="Daily OHLCV observations from the configured provider." right={<div className="searchbox"><Search size={15}/><input placeholder="Filter symbols…" value={query} onChange={e=>setQuery(e.target.value)}/></div>}/>
        {filteredPrices.length ? <Table headers={['SYMBOL','MARKET','TRADE DATE','CLOSE','VOLUME','STATUS']}>{filteredPrices.slice(0,12).map((p,i)=><tr key={`${p.symbol}-${p.trade_date}-${i}`}><td className="symbol">{p.symbol}</td><td>{p.market}</td><td>{p.trade_date}</td><td>{money(p.close)}</td><td>{money(p.volume)}</td><td><span className="saved"><i/> SAVED</span></td></tr>)}</Table> : <Empty/>}
        <div className="tablefoot">Showing up to 12 matching observations · Source data may be delayed or incomplete.</div>
      </div>
    </>;
  };

  const renderScreener = () => <div className="panel tablepanel">
    <PanelTitle eyebrow="RULE-BASED PRE-SCREEN" title="AI Screener" detail="Ranks available symbols by observed 21-observation price momentum. This is not a trained AI prediction." right={<div className="searchbox"><Search size={15}/><input placeholder="Search symbol…" value={query} onChange={e=>setQuery(e.target.value)}/></div>}/>
    {screenerRows.length ? <Table headers={['RANK','SYMBOL','MARKET','LATEST CLOSE','~21-SESSION MOMENTUM','ANNUALIZED VOLATILITY','WATCHLIST']}>{screenerRows.filter(r=>r.symbol.toLowerCase().includes(query.toLowerCase())).map((r,i)=><tr key={r.symbol}><td>{i+1}</td><td className="symbol">{r.symbol}</td><td>{r.market}</td><td>{money(r.close)}</td><td className={r.momentum>=0?'positive':'negative'}>{pct(r.momentum)}</td><td>{pct(r.volatility)}</td><td><button className="tiny-action" onClick={()=>toggleWatch(r.symbol)}>{watchlist.includes(r.symbol)?'★ Saved':'☆ Add'}</button></td></tr>)}</Table> : <Empty/>}
    <p className="disclaimer"><Info size={14}/> Momentum is calculated from the available stored observations, not necessarily exactly 21 exchange sessions for every symbol.</p>
  </div>;

  const renderStock = () => <div className="stack">
    <div className="panel"><PanelTitle eyebrow="STOCK INTELLIGENCE" title="Individual stock overview" detail="Inspect saved historical prices for a selected symbol." right={<select className="selectlike" value={selectedSymbol} onChange={e=>setSelectedSymbol(e.target.value)}><option value="">Select symbol</option>{symbols.map(s=><option key={s}>{s}</option>)}</select>}/>
      {selectedRows.length ? <><div className="metrics compact"><Metric icon={TrendingUp} label="Latest close" value={money(selectedRows.at(-1).close)} foot={selectedRows.at(-1).trade_date}/><Metric icon={Activity} label="Available observations" value={selectedRows.length} foot="Saved daily rows"/><Metric icon={Gauge} label="Approx. 21-session return" value={pct(selectedRows.length>21?Number(selectedRows.at(-1).close)/Number(selectedRows.at(-22).close)-1:null)} foot="Historical, not forecast" color="green"/><Metric icon={Database} label="Market" value={selectedRows.at(-1).market} foot="Data provider: yfinance" color="violet"/></div>
      <div className="chart tall"><ResponsiveContainer width="100%" height="100%"><LineChart data={selectedChart}><CartesianGrid stroke="var(--grid)" vertical={false}/><XAxis dataKey="date" stroke="var(--muted)" tick={{fontSize:10}} minTickGap={25}/><YAxis domain={['auto','auto']} stroke="var(--muted)" tick={{fontSize:10}}/><Tooltip contentStyle={{background:'var(--panel)',border:'1px solid var(--border)',borderRadius:10,color:'var(--text)'}}/><Line dataKey="close" name="Closing price" stroke="#7887ff" dot={false} strokeWidth={2}/></LineChart></ResponsiveContainer></div></> : <Empty/>}
    </div>
    <div className="panel"><PanelTitle eyebrow="RECENT OBSERVATIONS" title="Price history" detail="Latest saved rows for the selected symbol."/>
      {selectedRows.length ? <Table headers={['DATE','OPEN','HIGH','LOW','CLOSE','VOLUME']}>{[...selectedRows].reverse().slice(0,20).map(r=><tr key={r.trade_date}><td>{r.trade_date}</td><td>{money(r.open)}</td><td>{money(r.high)}</td><td>{money(r.low)}</td><td>{money(r.close)}</td><td>{money(r.volume)}</td></tr>)}</Table> : <Empty/>}
    </div>
  </div>;

  const renderModelLab = () => <div className="stack">
    <div className="panel"><PanelTitle eyebrow="MODEL LAB" title="Research model status" detail="The repository includes model-building helpers, but no trained model artifacts or validated predictions yet."/>
      <div className="notice"><div className="notice-icon"><AlertCircle size={17}/></div><div><b>Training has not been run</b><p>Do not interpret the current dashboard as producing AI forecasts. These are implementation components, not trained models.</p></div></div>
      {[['Random Forest','Implemented helper','Regression baseline using tree ensembles.'],['XGBoost','Implemented helper','Gradient-boosted regression model.'],['LSTM','Architecture helper','Sequence model expects a 60-day feature window.'],['Ridge stacking','Implemented helper','Meta-learner utility for combining model outputs.']].map(([a,b,c])=><div className="feature-row" key={a}><BrainCircuit size={19}/><div><b>{a}</b><small>{c}</small></div><span className="state">{b}</span></div>)}
    </div>
    <div className="panel"><PanelTitle eyebrow="NEXT REQUIRED MILESTONE" title="Before displaying predictions" detail="A reliable research pipeline needs these steps."/>
      <ol className="steps"><li>Build point-in-time training rows and relative 21-session targets.</li><li>Use chronological train, validation and test periods (no random shuffle).</li><li>Train and save each model, then generate out-of-sample predictions.</li><li>Fit the Ridge stacker only on eligible validation predictions.</li><li>Evaluate monthly walk-forward performance and report metrics.</li></ol>
    </div>
  </div>;

  const renderExplain = () => <div className="stack">
    <div className="panel"><PanelTitle eyebrow="EXPLAINABLE AI" title="How a model explanation will work" detail="The project contains explanation-related research utilities, but a fitted model and SHAP values are not yet available."/>
      <div className="feature-grid">
        {[['Feature importance','SHAP values estimate how each input feature contributes to a model output.'],['Positive contribution','A positive SHAP value pushes the model output higher relative to its baseline.'],['Negative contribution','A negative SHAP value pushes the model output lower relative to its baseline.'],['Reason cards','The intended interface can summarize the strongest positive and negative drivers.']].map(([a,b])=><div className="feature-card" key={a}><Sparkles size={18}/><b>{a}</b><p>{b}</p></div>)}
      </div>
      <div className="notice"><div className="notice-icon"><Info size={17}/></div><div><b>No live SHAP explanation yet</b><p>SHAP should only be shown after training a model and calculating explanations for a specific prediction. This page does not invent feature contributions.</p></div></div>
    </div>
    <div className="panel"><PanelTitle eyebrow="AVAILABLE INPUT FEATURES" title="Feature engineering in the backend" detail="Feature utilities calculate these historical indicators per stock."/>
      <div className="feature-grid">{[['Momentum','5, 21 and 63 observation price returns'],['Volatility','21-observation rolling return volatility'],['Drawdown','Distance from the rolling 63-observation peak'],['Volume change','Percentage change in trading volume'],['RSI','14-observation relative strength index'],['MACD','12/26 EMA difference and 9-period signal']].map(([a,b])=><div className="feature-card" key={a}><b>{a}</b><p>{b}</p></div>)}</div>
    </div>
  </div>;

  const renderStability = () => {
    const rows = symbols.map(symbol => {
      const rs = returnsFor(bySymbol[symbol]);
      const vol = rs.length ? Math.sqrt(rs.reduce((s,r)=>s+r*r,0)/rs.length)*Math.sqrt(252) : null;
      return {symbol, observations: rs.length, volatility: vol};
    }).filter(r=>r.volatility!=null).sort((a,b)=>a.volatility-b.volatility);
    return <div className="stack">
      <div className="panel"><PanelTitle eyebrow="STABILITY LAB" title="Historical return variability" detail="Descriptive volatility calculated from stored daily close-to-close returns; this is not model stability or ESI."/>
        {rows.length ? <><div className="chart tall"><ResponsiveContainer width="100%" height="100%"><ReBarChart data={rows.slice(0,20)}><CartesianGrid stroke="var(--grid)" vertical={false}/><XAxis dataKey="symbol" stroke="var(--muted)" tick={{fontSize:9}} interval={0} angle={-25} textAnchor="end" height={55}/><YAxis stroke="var(--muted)" tick={{fontSize:10}} tickFormatter={v=>`${(v*100).toFixed(0)}%`}/><Tooltip formatter={v=>pct(v)} contentStyle={{background:'var(--panel)',border:'1px solid var(--border)',borderRadius:10,color:'var(--text)'}}/><Bar dataKey="volatility" fill="#7887ff" radius={[5,5,0,0]}/></ReBarChart></ResponsiveContainer></div>
        <Table headers={['SYMBOL','DAILY RETURN OBSERVATIONS','APPROX. ANNUALIZED VOLATILITY']}>{rows.map(r=><tr key={r.symbol}><td className="symbol">{r.symbol}</td><td>{r.observations}</td><td>{pct(r.volatility)}</td></tr>)}</Table></> : <Empty/>}
      </div>
      <div className="panel"><PanelTitle eyebrow="RESEARCH ESI" title="Explanation Stability Index" detail="The backend utility expects current SHAP values and the previous three monthly SHAP vectors. Those values are not yet generated or stored, so ESI cannot be reported honestly."/></div>
    </div>;
  };

  const renderBacktest = () => <div className="stack">
    <div className="panel"><PanelTitle eyebrow="BACKTESTING" title="Backtest readiness" detail="A valid model backtest is not yet available because no model predictions or point-in-time constituent history have been produced."/>
      <div className="notice"><div className="notice-icon"><AlertCircle size={17}/></div><div><b>Model backtest is not enabled</b><p>Showing a fabricated strategy return would be misleading. The project README also notes that full walk-forward evaluation requires point-in-time constituents and historical data.</p></div></div>
      <div className="feature-grid">{[['Training window','5-year historical training period'],['Validation','Subsequent-year tuning period'],['Testing','Next-month out-of-sample test'],['Rebalancing','Monthly rolling walk-forward evaluation']].map(([a,b])=><div className="feature-card" key={a}><Clock3 size={18}/><b>{a}</b><p>{b}</p></div>)}</div>
    </div>
  </div>;

  const renderWatchlist = () => {
    const rows = watchlist.map(s => screenerRows.find(r=>r.symbol===s)).filter(Boolean);
    return <div className="panel tablepanel"><PanelTitle eyebrow="PERSONAL TRACKING" title="Watchlist" detail="Your selections are saved in this browser using local storage."/>
      {rows.length ? <Table headers={['SYMBOL','MARKET','LATEST CLOSE','~21-SESSION MOMENTUM','LATEST DATE','ACTION']}>{rows.map(r=><tr key={r.symbol}><td className="symbol">{r.symbol}</td><td>{r.market}</td><td>{money(r.close)}</td><td className={r.momentum>=0?'positive':'negative'}>{pct(r.momentum)}</td><td>{r.date}</td><td><button className="tiny-action danger" onClick={()=>toggleWatch(r.symbol)}><Trash2 size={13}/> Remove</button></td></tr>)}</Table> : <Empty>{watchlist.length ? 'No saved symbols have market data yet. Sync data or add symbols from AI Screener.' : 'Your watchlist is empty. Open AI Screener and press ☆ Add beside a symbol.'}</Empty>}
    </div>;
  };

  const renderData = () => <div className="panel tablepanel"><PanelTitle eyebrow="DATA CENTER" title="Market data records" detail={`${prices.length.toLocaleString()} rows loaded from the local database.`} right={<div className="searchbox"><Search size={15}/><input placeholder="Search symbol or market…" value={query} onChange={e=>setQuery(e.target.value)}/></div>}/>
    <div className="market-summary">{latestMarkets.map(m=><div className="summary-chip" key={m.market}><b>{m.market}</b><span>{Number(m.records).toLocaleString()} records</span><small>Latest: {m.latest_date || '—'}</small></div>)}</div>
    {filteredPrices.length ? <Table headers={['SYMBOL','MARKET','TRADE DATE','OPEN','HIGH','LOW','CLOSE','VOLUME']}>{filteredPrices.slice(0,250).map((p,i)=><tr key={`${p.symbol}-${p.trade_date}-${i}`}><td className="symbol">{p.symbol}</td><td>{p.market}</td><td>{p.trade_date}</td><td>{money(p.open)}</td><td>{money(p.high)}</td><td>{money(p.low)}</td><td>{money(p.close)}</td><td>{money(p.volume)}</td></tr>)}</Table> : <Empty/>}
    <div className="tablefoot">Showing up to 250 matching rows. The API loads a maximum of 5,000 recent observations for this view.</div>
  </div>;

  const pageContent = {
    'Overview': renderOverview, 'AI Screener': renderScreener,
    'Stock Intelligence': renderStock, 'Model Lab': renderModelLab,
    'Explainable AI': renderExplain, 'Stability Lab': renderStability,
    'Backtesting': renderBacktest, 'Watchlist': renderWatchlist,
    'Data Center': renderData
  }[page] || renderOverview;

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brandmark"><Activity size={22}/></div><div><b>stockmind<span>AI</span></b><small>INTELLIGENCE TERMINAL</small></div></div>
      <div className="workspace"><span className="live-dot"/> RESEARCH WORKSPACE <ChevronDown size={14}/></div>
      <div className="navlabel">PLATFORM</div>
      {NAV.map(([name, Icon])=><button key={name} onClick={()=>{setPage(name);setQuery('');}} className={`navitem ${page===name?'active':''}`}><Icon size={17}/>{name}{name==='AI Screener'&&<span className="soon">CORE</span>}</button>)}
      <div className="sidebottom"><div className="profile"><div className="avatar">SM</div><div><b>Research Analyst</b><small>Local workspace</small></div><Settings2 size={17}/></div><small className="version">STOCKMIND AI · BUILD 0.2.0</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="crumb"><span>Workspace</span><b>/</b>{page}</div><div className="topactions"><div className="market-pill"><span className="live-dot"/> Market data workspace</div><button className="iconbtn" title="Toggle theme" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button><div className="avatar small">SM</div></div></header>
      <section className="content">
        <div className="welcome"><div><div className="eyebrow"><Sparkles size={14}/> EXPLAINABLE MARKET INTELLIGENCE</div><h1>{page==='Overview'?'See beyond the signal.':page}</h1><p>Predict relative performance. Understand the reasoning. Measure consistency.</p></div>
          <div className="welcome-actions"><select className="selectlike market-select" value={market} onChange={e=>setMarket(e.target.value)}><option value="BOTH">Both markets</option><option value="SP500">S&amp;P 500</option><option value="NSE">NSE India</option></select><button className="secondary" onClick={()=>refresh(false)} disabled={refreshing}><RefreshCw size={16} className={refreshing?'spin':''}/>{refreshing?'Refreshing…':'Refresh'}</button><button className="primary" onClick={sync} disabled={busy || refreshing}><Download size={16}/>{busy?'Syncing…':'Sync daily history'}</button></div>
        </div>
        <div className={`notice ${error?'notice-error':''}`}><div className="notice-icon">{error?<AlertCircle size={17}/>:<Database size={17}/>}</div><div><b>Data pipeline status</b><p>{error || message}</p></div><span className="notice-tag">{error?'ACTION NEEDED':'LOCAL DATA'}</span></div>
        {pageContent()}
        <footer><span>© 2026 StockMind AI · Research prototype</span><span>Educational decision-support tool · Not investment advice</span></footer>
      </section>
    </main>
  </div>;
}
export default App;
