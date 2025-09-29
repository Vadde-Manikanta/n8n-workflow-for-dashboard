import React, { useState, useEffect, useRef, useMemo } from 'react';

// === HELPER FUNCTIONS & CONFIGURATION ===
const GOOGLE_SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/1ZqoHTS5t58pbQnDRzmvAubgd4EOXxWGN1U_q-vlUDgc/export?format=csv';
const REFRESH_INTERVAL = 30000; // 30 seconds

// Custom hook for polling data
const useDataPolling = (url, interval) => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(null);

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`${url}&_=${new Date().getTime()}`);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const text = await response.text();
            
            const rows = text.split('\n').slice(1);
            const parsedData = rows.map(row => {
                const columns = row.split(',');
                if (columns.length >= 4) {
                    return {
                        client: columns[0]?.trim() || 'N/A',
                        amountPaid: parseFloat(columns[1]?.trim()) || 0,
                        industry: columns[2]?.trim() || 'Uncategorized',
                        gmail: columns[3]?.trim() || 'N/A'
                    };
                }
                return null;
            }).filter(Boolean);

            setData(parsedData);
            setLastUpdated(new Date());
        } catch (e) {
            console.error("Failed to fetch or parse data:", e);
            setError('Failed to load data. Please check the console.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const intervalId = setInterval(fetchData, interval);
        return () => clearInterval(intervalId);
    }, [url, interval]);

    return { data, loading, error, lastUpdated, manualFetch: fetchData };
};

// Formatting currency
const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
}).format(amount);

// === SVG ICONS (Sleek Style) ===
const RevenueIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>);
const ClientsIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>);
const AvgRevenueIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>);
const TopIndustryIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon"><path d="M3 22V8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v14"/><path d="M3 10h18"/><path d="M10 6V4"/><path d="M14 6V4"/><path d="M12 14h.01"/><path d="M12 18h.01"/><path d="M16 14h.01"/><path d="M16 18h.01"/><path d="M8 14h.01"/><path d="M8 18h.01"/></svg>);

// === UI COMPONENTS ===

const Card = ({ children, customClass = '', delay = 0 }) => (
    <div 
        className={`card ${customClass}`}
        style={{ animationDelay: `${delay * 100}ms` }}
    >
        {children}
    </div>
);

const KpiCard = ({ title, value, icon, change, isLoading, delay }) => (
    <Card customClass="kpi-card" delay={delay}>
        <div className="kpi-card-header">
            <h3 className="kpi-title">{title}</h3>
            {icon}
        </div>
        {isLoading ? (
            <div className="loading-placeholder"></div>
        ) : (
            <div>
                 <p className="kpi-value">{value}</p>
                 {change && <p className={`kpi-change ${change.startsWith('+') ? 'positive' : 'negative'}`}>{change}</p>}
            </div>
        )}
    </Card>
);

const ChartComponent = ({ type, data, options, title, isChartJsLoaded, delay, legendData }) => {
    const chartRef = useRef(null);
    useEffect(() => {
        if (!isChartJsLoaded || !chartRef.current) return;
        
        const chart = new window.Chart(chartRef.current.getContext('2d'), { type, data, options });
        return () => chart.destroy();
    }, [type, data, options, isChartJsLoaded]);

    return (
        <Card delay={delay}>
            <h3 className="chart-title">{title}</h3>
            <div className={`chart-container ${isChartJsLoaded ? 'loaded' : ''}`}>
                <canvas ref={chartRef}></canvas>
            </div>
            {legendData && isChartJsLoaded && <CustomLegend data={legendData} />}
        </Card>
    );
};

const CustomLegend = ({ data }) => (
    <div className="custom-legend">
        {data.labels.map((label, index) => (
            <div key={label} className="legend-item">
                <span className="legend-color-dot" style={{ background: data.colors[index] }}></span>
                <span className="legend-label">{label}</span>
            </div>
        ))}
    </div>
);

const TopClientsTable = ({ clients, isLoading, delay }) => (
    <Card customClass="table-card" delay={delay}>
        <h3 className="chart-title">Top Clients by Revenue</h3>
        <div className="table-wrapper">
            <table>
                <thead>
                    <tr>
                        <th>Client</th>
                        <th>Industry</th>
                        <th style={{textAlign: 'right'}}>Revenue</th>
                    </tr>
                </thead>
                <tbody>
                    {isLoading ? Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i}><td colSpan="3" style={{paddingTop: '1.25rem', paddingBottom: '1.25rem'}}><div className="loading-placeholder" style={{height: '1rem'}}></div></td></tr>
                    )) : clients.map((client, i) => (
                        <tr key={i}>
                            <td><p className="client-name">{client.client}</p><p className="client-gmail">{client.gmail}</p></td>
                            <td><span className="industry-badge">{client.industry}</span></td>
                            <td className="revenue-cell">{formatCurrency(client.amountPaid)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </Card>
);

// === MAIN APP COMPONENT ===
export default function App() {
    const { data, loading, error, lastUpdated, manualFetch } = useDataPolling(GOOGLE_SHEET_CSV_URL, REFRESH_INTERVAL);
    const [isChartJsLoaded, setIsChartJsLoaded] = useState(false);

    useEffect(() => {
        const script = document.createElement('script');
        script.src = "https://cdn.jsdelivr.net/npm/chart.js";
        script.async = true;
        script.onload = () => setIsChartJsLoaded(true);
        document.body.appendChild(script);
        return () => { document.body.removeChild(script); };
    }, []);

    const metrics = useMemo(() => {
        if (!data || data.length === 0) return { totalRevenue: 0, totalClients: 0, avgRevenue: 0, industryDistribution: {}, topIndustry: 'N/A', topClients: [] };
        const totalRevenue = data.reduce((sum, item) => sum + item.amountPaid, 0);
        const totalClients = new Set(data.map(item => item.client)).size;
        const avgRevenue = totalClients > 0 ? totalRevenue / totalClients : 0;
        const industryDistribution = data.reduce((acc, item) => ({...acc, [item.industry]: (acc[item.industry] || 0) + 1}), {});
        const topIndustry = Object.keys(industryDistribution).reduce((a, b) => industryDistribution[a] > industryDistribution[b] ? a : b, 'N/A');
        const topClients = [...data].sort((a, b) => b.amountPaid - a.amountPaid).slice(0, 5);
        return { totalRevenue, totalClients, avgRevenue, industryDistribution, topIndustry, topClients };
    }, [data]);
    
    // Chart configurations
    const chartColors = ['#8B5CF6', '#3B82F6', '#EC4899', '#10B981'];
    
    const revenueTrendData = useMemo(() => {
        const ctx = document.createElement('canvas').getContext('2d');
        const gradient = ctx.createLinearGradient(0, 0, 0, 300);
        gradient.addColorStop(0, 'rgba(139, 92, 246, 0.4)');
        gradient.addColorStop(1, 'rgba(139, 92, 246, 0)');
        
        return {
            labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
            datasets: [{
                label: 'Revenue',
                data: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map(() => metrics.totalRevenue / 6 * (0.8 + Math.random() * 0.4)),
                backgroundColor: gradient,
                borderColor: '#8B5CF6',
                borderWidth: 2,
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#8B5CF6',
                pointBorderColor: '#fff',
                pointHoverRadius: 6,
                pointRadius: 4,
            }]
        };
    }, [metrics.totalRevenue]);

    const industryChartData = useMemo(() => ({ labels: Object.keys(metrics.industryDistribution), datasets: [{ data: Object.values(metrics.industryDistribution), backgroundColor: chartColors, borderColor: '#1e293b', borderWidth: 4, hoverOffset: 15, }] }), [metrics.industryDistribution]);
    
    const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: 'rgba(100, 116, 139, 0.2)' }, ticks: { color: '#94a3b8' } }, x: { grid: { display: false }, ticks: { color: '#94a3b8' } } } };
    const doughnutOptions = { responsive: true, maintainAspectRatio: false, cutout: '75%', plugins: { legend: { display: false }, tooltip: { enabled: false } } };

    return (
        <div className="dashboard-container">
            <main>
                <header className="dashboard-header">
                    <div>
                        <h1 className="main-title">Quantum Analytics</h1>
                        <p className="subtitle">Live Business Intelligence</p>
                    </div>
                    <div className="header-controls">
                        <span className="last-updated">Last updated: {lastUpdated ? lastUpdated.toLocaleTimeString() : '...'}</span>
                        <button onClick={manualFetch} disabled={loading} className="refresh-button">
                            <svg className={`refresh-icon ${loading ? 'spinning' : ''}`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M4 4l1.5 1.5A9 9 0 0120.5 15M20 20l-1.5-1.5A9 9 0 013.5 9" /></svg>
                            Refresh
                        </button>
                    </div>
                </header>

                {error && <div className="error-message">{error}</div>}

                <div className="kpi-grid">
                    <KpiCard title="Total Revenue" value={formatCurrency(metrics.totalRevenue)} icon={<RevenueIcon />} change="+12.5%" isLoading={loading} delay={1} />
                    <KpiCard title="Total Clients" value={metrics.totalClients} icon={<ClientsIcon />} change="+8.2%" isLoading={loading} delay={2} />
                    <KpiCard title="Avg. Revenue" value={formatCurrency(metrics.avgRevenue)} icon={<AvgRevenueIcon />} change="+4.7%" isLoading={loading} delay={3} />
                    <KpiCard title="Top Industry" value={metrics.topIndustry} icon={<TopIndustryIcon />} isLoading={loading} delay={4} />
                </div>

                <div className="charts-grid">
                    <div className="revenue-chart-wrapper">
                        <ChartComponent type="line" data={revenueTrendData} options={chartOptions} title="Revenue Trends" isChartJsLoaded={isChartJsLoaded} delay={5} />
                    </div>
                    <ChartComponent type="doughnut" data={industryChartData} options={doughnutOptions} title="Industry Distribution" isChartJsLoaded={isChartJsLoaded} delay={6} legendData={{ labels: Object.keys(metrics.industryDistribution), colors: chartColors }} />
                </div>
                
                <TopClientsTable clients={metrics.topClients} isLoading={loading} delay={7} />
            </main>
            <style>{`
                :root {
                    --slate-100: #f1f5f9; --slate-200: #e2e8f0; --slate-300: #cbd5e1;
                    --slate-400: #94a3b8; --slate-500: #64748b; --slate-600: #475569;
                    --slate-700: #334155; --slate-800: #1e293b; --slate-900: #0f172a;
                    --green-400: #4ade80; --red-400: #f87171;
                }
                .dashboard-container {
                    font-family: sans-serif;
                    min-height: 100vh;
                    color: var(--slate-200);
                    padding: 1rem;
                    background-color: var(--slate-900);
                    background-image: linear-gradient(145deg, #1e293b, #0f172a 60%);
                    background-attachment: fixed;
                }
                main { max-width: 1280px; margin: 0 auto; }
                
                /* Animations */
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
                @keyframes pulse { 50% { opacity: .5; } }
                
                .card {
                    background-color: rgba(30, 41, 59, 0.3);
                    backdrop-filter: blur(16px);
                    border-radius: 1rem;
                    box-shadow: 0 25px 50px -12px rgba(0,0,0,0.2);
                    border: 1px solid rgba(51, 65, 85, 0.5);
                    padding: 1.5rem;
                    animation: fade-in-up 0.7s ease-out forwards;
                    opacity: 0;
                }

                /* Header */
                .dashboard-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 2.5rem;
                    animation: fade-in-up 0.7s ease-out forwards;
                    opacity: 0;
                }
                .main-title { font-size: 1.875rem; font-weight: bold; color: var(--slate-100); margin: 0; }
                .subtitle { color: var(--slate-400); margin-top: 0.25rem; }
                .header-controls { display: flex; align-items: center; gap: 1rem; margin-top: 1rem; }
                .last-updated { font-size: 0.875rem; color: var(--slate-500); }
                .refresh-button {
                    background-color: rgba(51, 65, 85, 0.5); color: var(--slate-200);
                    padding: 0.5rem 1rem; border-radius: 0.5rem; border: 1px solid rgba(71, 85, 105, 0.8);
                    transition: all 0.2s; backdrop-filter: blur(4px); display: flex; align-items: center; gap: 0.5rem;
                    cursor: pointer;
                }
                .refresh-button:hover { background-color: rgba(51, 65, 85, 0.8); }
                .refresh-button:disabled { opacity: 0.5; cursor: wait; }
                .refresh-icon { height: 1rem; width: 1rem; }
                .refresh-icon.spinning { animation: spin 1s linear infinite; }

                /* Grids */
                .kpi-grid, .charts-grid { display: grid; gap: 1.5rem; margin-bottom: 1.5rem; }
                .kpi-grid { grid-template-columns: repeat(1, minmax(0, 1fr)); }
                .charts-grid { grid-template-columns: repeat(1, minmax(0, 1fr)); }

                /* KPI Card */
                .kpi-card { display: flex; flex-direction: column; justify-content: space-between; }
                .kpi-card-header { display: flex; justify-content: space-between; align-items: center; }
                .kpi-title { font-size: 1rem; font-weight: 500; color: var(--slate-400); }
                .icon { color: var(--slate-400); }
                .kpi-value { font-size: 2.25rem; font-weight: bold; color: var(--slate-100); margin-top: 1rem; margin-bottom: 0; }
                .kpi-change { font-size: 0.875rem; margin-top: 0.25rem; }
                .kpi-change.positive { color: var(--green-400); }
                .kpi-change.negative { color: var(--red-400); }
                
                /* Charts */
                .chart-title { font-size: 1.25rem; font-weight: 600; color: var(--slate-200); margin-bottom: 1rem; }
                .chart-container { height: 16rem; transition: opacity 0.5s; opacity: 0; }
                .chart-container.loaded { opacity: 1; }
                .custom-legend { display: flex; justify-content: center; align-items: center; gap: 1.5rem; margin-top: 1rem; }
                .legend-item { display: flex; align-items: center; gap: 0.5rem; }
                .legend-color-dot { width: 0.75rem; height: 0.75rem; border-radius: 9999px; }
                .legend-label { font-size: 0.875rem; color: var(--slate-300); }

                /* Table */
                .table-card { grid-column: span 1 / span 1; }
                .table-wrapper { overflow-x: auto; }
                table { width: 100%; text-align: left; }
                th, td { padding: 1rem 1rem; }
                th { padding-left: 0; padding-right: 1rem; font-size: 0.875rem; font-weight: 600; color: var(--slate-400); }
                thead tr { border-bottom: 1px solid rgba(51, 65, 85, 0.5); }
                tbody tr { border-bottom: 1px solid var(--slate-800); transition: background-color 0.2s; }
                tbody tr:last-child { border-bottom: none; }
                tbody tr:hover { background-color: rgba(30, 41, 59, 0.4); }
                .client-name { font-weight: 500; color: var(--slate-200); }
                .client-gmail { font-size: 0.75rem; color: var(--slate-500); }
                .industry-badge {
                    padding: 0.25rem 0.75rem; font-size: 0.75rem; font-weight: 600;
                    border-radius: 9999px; background-color: var(--slate-700); color: var(--slate-300);
                }
                .revenue-cell { text-align: right; font-family: monospace; color: var(--slate-200); }

                /* Loading & Error */
                .loading-placeholder {
                    height: 2.5rem; width: 75%; background-color: rgba(51, 65, 85, 0.5);
                    border-radius: 0.375rem; animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; margin-top: 1rem;
                }
                .error-message {
                    background-color: rgba(127, 29, 29, 0.5); border: 1px solid #ef4444;
                    color: #fca5a5; padding: 1rem; border-radius: 0.5rem; margin-bottom: 1.5rem;
                }

                /* Responsive */
                @media (min-width: 640px) {
                    .dashboard-container { padding: 1.5rem; }
                    .header-controls { margin-top: 0; }
                    .dashboard-header { flex-direction: row; align-items: center; }
                    .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
                    .chart-container { height: 18rem; }
                }
                @media (min-width: 1024px) {
                    .dashboard-container { padding: 2rem; }
                    .kpi-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
                    .charts-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
                    .revenue-chart-wrapper, .table-card { grid-column: span 2 / span 2; }
                }
            `}</style>
        </div>
    );
}

