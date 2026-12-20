import React from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function TextileChart({metrics}) {
  const data=[
    {name:'Wearable',value:metrics.wearable,color:'#1F7A4D'},
    {name:'Redistributed',value:metrics.redistributed,color:'#0EA5A4'},
    {name:'Recycling',value:metrics.recycling,color:'#D97706'},
    {name:'Repaired',value:metrics.repaired,color:'#2563EB'}
  ];
  return <div className="textile-chart"><p className="muted">Items by outcome. Categories can overlap.</p>
    <div className="textile-chart-area"><ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{left:8,right:18,top:8,bottom:0}}>
        <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false}/>
        <YAxis type="category" dataKey="name" width={100} axisLine={false} tickLine={false}/>
        <Tooltip formatter={v=>[v,'Items']}/>
        <Bar dataKey="value" radius={[0,6,6,0]} maxBarSize={22} isAnimationActive={false}>
          {data.map(d=><Cell key={d.name} fill={d.color}/>)}
        </Bar>
      </BarChart>
    </ResponsiveContainer></div>
  </div>;
}
