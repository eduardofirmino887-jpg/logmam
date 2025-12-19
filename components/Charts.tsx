import React from 'react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, LineChart, Line, Cell } from 'recharts';

const volumeData = [
  { name: 'Jan', volume: 60, services: 40 },
  { name: 'Feb', volume: 80, services: 50 },
  { name: 'Mar', volume: 45, services: 30 },
  { name: 'Apr', volume: 90, services: 70 },
  { name: 'May', volume: 65, services: 50 },
  { name: 'Jun', volume: 85, services: 60 },
];

const salesData = [
  { name: 'Jan', current: 100, repeat: 140 },
  { name: 'Feb', current: 200, repeat: 220 },
  { name: 'Mar', current: 250, repeat: 280 },
  { name: 'Apr', current: 220, repeat: 260 },
  { name: 'May', current: 300, repeat: 340 },
  { name: 'Jun', current: 350, repeat: 380 },
  { name: 'Jul', current: 280, repeat: 310 },
  { name: 'Aug', current: 320, repeat: 360 },
  { name: 'Sep', current: 380, repeat: 400 },
  { name: 'Oct', current: 360, repeat: 380 },
  { name: 'Nov', current: 340, repeat: 350 },
  { name: 'Dec', current: 310, repeat: 330 },
];

const satisfactionData = [
  { name: '1', satisfied: 30, unsatisfied: 10 },
  { name: '2', satisfied: 40, unsatisfied: 15 },
  { name: '3', satisfied: 55, unsatisfied: 20 },
  { name: '4', satisfied: 35, unsatisfied: 10 },
  { name: '5', satisfied: 70, unsatisfied: 25 },
  { name: '6', satisfied: 45, unsatisfied: 15 },
];

export const VolumeChart = () => (
  <ResponsiveContainer width="100%" height={160}>
    <BarChart data={volumeData} barSize={10} barGap={4}>
      <XAxis dataKey="name" hide />
      <Tooltip 
        contentStyle={{ backgroundColor: '#1f2937', borderRadius: '8px', border: 'none', color: '#fff' }}
        itemStyle={{ color: '#FF6B6B' }}
      />
      {/* Primary Red */}
      <Bar dataKey="volume" fill="#ef4444" radius={[4, 4, 4, 4]} />
      {/* Accent Light Red */}
      <Bar dataKey="services" fill="#FF6B6B" radius={[4, 4, 4, 4]} />
    </BarChart>
  </ResponsiveContainer>
);

export const SatisfactionChart = () => (
  <ResponsiveContainer width="100%" height={180}>
    <BarChart data={satisfactionData} barGap={8} barSize={12}>
      <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ backgroundColor: '#000', color: '#FF6B6B', borderRadius: '8px' }} />
      <Bar dataKey="satisfied" fill="#171717" radius={[4, 4, 4, 4]} />
      <Bar dataKey="unsatisfied" fill="#404040" radius={[4, 4, 4, 4]} />
    </BarChart>
  </ResponsiveContainer>
);

export const SalesLineChart = () => (
  <ResponsiveContainer width="100%" height={220}>
    <LineChart data={salesData}>
      <XAxis 
        dataKey="name" 
        axisLine={false} 
        tickLine={false} 
        tick={{ fontSize: 12, fill: '#9ca3af' }} 
        dy={10}
      />
      <Tooltip 
        contentStyle={{ backgroundColor: '#000', borderRadius: '8px', border: 'none', color: '#fff' }}
      />
      <Line type="monotone" dataKey="current" stroke="#ef4444" strokeWidth={3} dot={false} />
      <Line type="monotone" dataKey="repeat" stroke="#FF6B6B" strokeWidth={3} dot={{ r: 4, fill: '#171717', strokeWidth: 2, stroke: '#FF6B6B' }} activeDot={{ r: 6 }} />
    </LineChart>
  </ResponsiveContainer>
);