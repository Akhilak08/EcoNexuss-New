import React from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { statuses, statusGroup } from './reportStatus';

export default function StatusChart({reports}) {
  const data=statuses.map(s=>({...s,count:reports.filter(r=>statusGroup(r.status)===s.name).length}));
  return <section className="panel" aria-labelledby="chart-title">
    <h2 id="chart-title">Report status</h2>
    <p className="muted">Assigned reports are included in In Progress.</p>
    <div className="legend">{statuses.map(s=><span key={s.name}><i style={{background:s.color}}/>{s.name}</span>)}</div>
    {reports.length ? <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{top:12,right:12,bottom:0,left:0}}>
          <XAxis dataKey="name" tick={{fill:'#4B5563',fontSize:12}} axisLine={false} tickLine={false}/>
          <YAxis allowDecimals={false} tick={{fill:'#4B5563',fontSize:12}} axisLine={false} tickLine={false}/>
          <Tooltip formatter={value=>[value,'Reports']} cursor={{fill:'#F2FAF5'}}/>
          <Bar dataKey="count" radius={[6,6,0,0]} maxBarSize={60} isAnimationActive={false}>
            {data.map(s=><Cell key={s.name} fill={s.color}/>)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div> : <div className="empty-state">No reports yet</div>}
  </section>;
}
