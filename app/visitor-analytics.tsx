'use client';
import {useEffect,useMemo,useState} from 'react';
import {Download,Users,Eye,BarChart3,ShieldCheck} from 'lucide-react';

type Grain='hourly'|'daily'|'weekly'|'monthly';
type Report={timezone:string;grain:Grain;from:string;today:string;uniqueVisitors:number;pageViews:number;trend:{period:string;visitors:number;pageViews:number}[];topPages:{page:string;visitors:number;pageViews:number}[];devices:{device:string;visitors:number;pageViews:number}[];hasData:boolean};
const escapeCsv=(value:unknown)=>'"'+String(value??'').replace(/"/g,'""')+'"';
const labelPeriod=(period:string,grain:Grain)=>grain==='hourly'?new Date(period.replace(' ','T')+':00Z').toLocaleTimeString('en-IN',{hour:'numeric',timeZone:'UTC'}):grain==='monthly'?new Date(period+'-01T00:00:00Z').toLocaleDateString('en-IN',{month:'short',year:'2-digit',timeZone:'UTC'}):grain==='weekly'?'Week of '+new Date(period+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'}):new Date(period+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'});
function exportReport(report:Report){
 const rows:string[][]=[['section','period_or_page','unique_visitors','page_views','device']];
 report.trend.forEach(x=>rows.push(['trend',x.period,String(x.visitors),String(x.pageViews),'']));
 report.topPages.forEach(x=>rows.push(['top_page',x.page,String(x.visitors),String(x.pageViews),'']));
 report.devices.forEach(x=>rows.push(['device','',String(x.visitors),String(x.pageViews),x.device]));
 const csv='\uFEFF'+rows.map(row=>row.map(escapeCsv).join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=`amulya-visitor-analytics-${report.grain}-${report.today}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function linePoints(items:Report['trend'],key:'visitors'|'pageViews'){
 const max=Math.max(1,...items.map(x=>x[key]));
 return items.map((item,index)=>({x:24+(index/(Math.max(items.length-1,1)))*852,y:196-(item[key]/max)*162,value:item[key],period:item.period}));
}
export function VisitorAnalytics(){
 const [grain,setGrain]=useState<Grain>('daily');
 const [report,setReport]=useState<Report|null>(null);
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(true);
 useEffect(()=>{let current=true;setLoading(true);setError('');fetch('/api/analytics?grain='+grain,{cache:'no-store'}).then(async r=>{const d=await r.json() as Report & {error?:string};if(!r.ok)throw new Error(d.error||'Could not load visitor analytics');return d}).then(d=>{if(current)setReport(d)}).catch(e=>{if(current)setError(e.message||'Could not load visitor analytics')}).finally(()=>{if(current)setLoading(false)});return()=>{current=false}},[grain]);
 const visitors=useMemo(()=>report?linePoints(report.trend,'visitors'):[],[report]);
 const views=useMemo(()=>report?linePoints(report.trend,'pageViews'):[],[report]);
 const granularityText=grain==='hourly'?'Today by hour':grain==='daily'?'Last 14 days':grain==='weekly'?'Last 12 weeks':'Last 12 months';
 if(error)return <div className="panel analytics-error"><h3>Visitor analytics unavailable</h3><p>{error}</p></div>;
 return <div className="analytics-page">
  <div className="analytics-toolbar"><div><span className="badge">IST · Asia/Kolkata</span><p className="muted">{granularityText} · Live measurements from tracked storefront page views</p></div><div className="actions"><select aria-label="Analytics trend interval" value={grain} onChange={e=>setGrain(e.target.value as Grain)}><option value="hourly">Hourly trend · today</option><option value="daily">Daily trend</option><option value="weekly">Weekly trend</option><option value="monthly">Monthly trend</option></select><button className="btn outline" onClick={()=>report&&exportReport(report)} disabled={!report||loading}><Download size={16}/> Export CSV</button></div></div>
  {loading&&!report?<div className="loading"><BarChart3 className="spin"/> Loading tracked visits…</div>:<>
   <div className="stats analytics-stats">
    <div className="stat panel"><div><span>Unique visitors</span><Users size={18}/></div><strong>{report?.uniqueVisitors.toLocaleString('en-IN')||0}</strong><small>{granularityText} · browser-based estimate</small></div>
    <div className="stat panel"><div><span>Page views</span><Eye size={18}/></div><strong>{report?.pageViews.toLocaleString('en-IN')||0}</strong><small>Real storefront page loads</small></div>
    <div className="stat panel"><div><span>Top page</span><BarChart3 size={18}/></div><strong className="top-page-metric">{report?.topPages[0]?.page||'—'}</strong><small>{report?.topPages[0]?`${report.topPages[0].pageViews.toLocaleString('en-IN')} views in this period`:'No tracked visits yet'}</small></div>
   </div>
   {!report?.hasData&&<div className="info"><ShieldCheck size={19}/><div><b>No tracked visits yet.</b><p>Metrics will appear after real visitors load public storefront pages. CMS staff traffic is excluded and no sample figures are shown.</p></div></div>}
   <div className="panel analytics-chart-panel"><div className="panel-heading"><div><h3>Traffic trends</h3><p className="muted">Unique browsers and page views by {grain==='hourly'?'hour':grain==='daily'?'day':grain==='weekly'?'week':'month'} · {grain==='hourly'?'IST':`${report?.from} to ${report?.today}`}</p></div><div className="chart-legend"><span><i className="legend-visitors"/> Visitors</span><span><i className="legend-views"/> Page views</span></div></div>
    <div className="analytics-chart-scroll"><svg className="analytics-chart" viewBox="0 0 900 246" role="img" aria-label={`${grain} storefront visitors and page views`}>
     {[34,88,142,196].map(y=><line key={y} x1="24" y1={y} x2="876" y2={y} className="chart-gridline"/>)}
     <polyline points={views.map(p=>`${p.x},${p.y}`).join(' ')} className="chart-line chart-line-views"/>
     <polyline points={visitors.map(p=>`${p.x},${p.y}`).join(' ')} className="chart-line chart-line-visitors"/>
     {views.map((p,i)=><circle key={'v'+i} cx={p.x} cy={p.y} r="3" className="chart-dot-views"><title>{labelPeriod(p.period,grain)}: {p.value} page views</title></circle>)}
     {visitors.map((p,i)=><circle key={'u'+i} cx={p.x} cy={p.y} r="3" className="chart-dot-visitors"><title>{labelPeriod(p.period,grain)}: {p.value} unique visitors</title></circle>)}
     {report?.trend.filter((_,i)=>i===0||i===report.trend.length-1||i===Math.floor(report.trend.length/2)).map(p=>{const x=24+(report.trend.indexOf(p)/(Math.max(report.trend.length-1,1)))*852;return <text key={p.period} x={x} y="230" textAnchor="middle" className="chart-axis-label">{labelPeriod(p.period,grain)}</text>})}
    </svg></div><p className="muted chart-note">Each line scales to its own peak to make both trends readable; hover points for values.</p>
   </div>
   <div className="analytics-detail-grid"><div className="panel"><div className="panel-heading"><h3>Top pages</h3><span className="badge">{report?.topPages.length||0} pages</span></div>{report?.topPages.length?<div className="analytics-list">{report.topPages.map((p,i)=><div className="analytics-list-row" key={p.page}><div className="rank">{i+1}</div><div className="analytics-page-name"><b>{p.page}</b><small>{p.visitors.toLocaleString('en-IN')} unique browsers</small></div><strong>{p.pageViews.toLocaleString('en-IN')} <small>views</small></strong></div>)}</div>:<p className="muted">Page rankings will appear after real storefront visits.</p>}</div>
    <div className="panel"><div className="panel-heading"><h3>Devices</h3><span className="badge">Broad categories only</span></div>{report?.devices.length?<div className="device-list">{report.devices.map(d=>{const total=report.devices.reduce((a,x)=>a+x.visitors,0);const pct=total?Math.round(d.visitors/total*100):0;return <div className="device-row" key={d.device}><div className="row"><b>{d.device[0].toUpperCase()+d.device.slice(1)}</b><span>{d.visitors.toLocaleString('en-IN')} visitors · {pct}%</span></div><div className="device-track"><i style={{width:pct+'%'}}/></div><small>{d.pageViews.toLocaleString('en-IN')} page views</small></div>})}</div>:<p className="muted">Device breakdown will appear after real storefront visits.</p>}</div>
   </div>
   <div className="analytics-privacy"><ShieldCheck size={17}/><p><b>Privacy:</b> Analytics use a random first-party browser key stored locally and saved only as a one-way hash. We do not store names, contact details, IP addresses, referrers, search terms, or full browser fingerprints. Admin traffic is excluded. Records are retained for up to 400 days.</p></div>
  </>}
 </div>
}
