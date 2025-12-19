import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Icons } from './Icons';
import { SchedulingRow } from '../types';

interface WorldMapProps {
  schedulingData?: SchedulingRow[];
}

// --- Definição das Zonas/Distritos (Formato Orgânico/Realista RJ) ---
const ZONES = {
  SUL: {
    id: 'SUL',
    label: 'SUL FLUMINENSE',
    // Região Oeste/Sul (Volta Redonda, Angra, Paraty)
    path: "M2,80 L8,65 L22,62 L25,72 L24,85 L10,90 L2,80 Z",
    cities: ['VOLTA REDONDA', 'BARRA MANSA', 'RESENDE', 'ANGRA DOS REIS', 'PARATY'],
    center: { x: 12, y: 75 }
  },
  SERRANA: {
    id: 'SERRANA',
    label: 'SERRANA',
    // Região Norte/Central (Petrópolis, Teresópolis)
    path: "M25,55 L30,30 L55,25 L65,40 L50,52 L40,50 L25,55 Z",
    cities: ['PETRÓPOLIS', 'TERESÓPOLIS', 'NOVA FRIBURGO', 'GUAPIMIRIM'],
    center: { x: 42, y: 38 }
  },
  CAXIAS: {
    id: 'CAXIAS',
    label: 'DUQUE DE CAXIAS',
    // Baixada Norte (Acima de Meriti/Capital, abaixo da Serra)
    path: "M25,72 L25,55 L40,50 L44,58 L38,62 L32,65 L25,72 Z",
    cities: ['DUQUE DE CAXIAS', 'CD', 'XEREM', 'CAMPOS ELISEOS'],
    center: { x: 32, y: 58 }
  },
  MERITI: {
    id: 'MERITI',
    label: 'MERITI / NI',
    // Baixada Sul (Entre Rio e Caxias)
    path: "M32,65 L38,62 L40,65 L38,74 L25,72 Z",
    cities: ['SÃO JOAO DE MERITI', 'NOVA IGUAÇU', 'NILOPOLIS', 'BELFORD ROXO', 'MESQUITA'],
    center: { x: 32, y: 68 }
  },
  CAPITAL: {
    id: 'CAPITAL',
    label: 'RIO (CAPITAL)',
    // Litoral Oeste da Baía
    path: "M24,85 L25,72 L38,74 L40,68 L42,75 L35,90 L24,85 Z",
    cities: ['RIO DE JANEIRO', 'BARRA', 'JACAREPAGUA', 'CAMPO GRANDE', 'BANGU', 'REALENGO'],
    center: { x: 32, y: 82 }
  },
  LESTE: {
    id: 'LESTE',
    label: 'NITERÓI / SG',
    // Litoral Leste da Baía
    path: "M45,75 L44,58 L50,52 L62,65 L55,82 L45,75 Z",
    cities: ['NITERÓI', 'SÃO GONÇALO', 'ITABORAÍ', 'MARICÁ', 'MAGÉ'],
    center: { x: 50, y: 65 }
  },
  LAGOS: {
    id: 'LAGOS',
    label: 'REGIÃO DOS LAGOS',
    // Litoral Leste Extremo
    path: "M55,82 L62,65 L80,60 L95,70 L85,88 L55,82 Z",
    cities: ['CABO FRIO', 'ARARUAMA', 'SÃO PEDRO DA ALDEIA', 'BÚZIOS', 'RIO DAS OSTRAS'],
    center: { x: 75, y: 75 }
  },
  NORTE: {
    id: 'NORTE',
    label: 'CAMPO DE BOITACAS',
    // Norte Fluminense (Campos)
    path: "M50,52 L65,40 L60,20 L90,15 L98,40 L95,70 L80,60 L62,65 L50,52 Z",
    cities: ['CAMPOS DOS GOYTACAZES', 'MACAÉ', 'ITAPERUNA', 'SÃO FIDELIS', 'CAMPOS'],
    center: { x: 78, y: 35 }
  }
};

// Rodovias Principais (Linhas de conexão visual ajustadas ao novo mapa)
const ROADS = [
    { id: 'br101-norte', path: "M50,65 L60,65 L75,70 L95,68", label: 'BR-101' }, // Nit -> Lagos -> Norte
    { id: 'br116', path: "M38,62 L42,58 L55,30", label: 'BR-116' }, // Magé -> Teresopolis
    { id: 'washington', path: "M32,75 L32,58 L40,40", label: 'BR-040' }, // Rio -> Caxias -> Petropolis
    { id: 'dutra', path: "M30,75 L15,70 L2,75", label: 'DUTRA' }, // Rio -> Sul
    { id: 'ponte', path: "M40,70 L45,72", label: 'PONTE' } // Ponte Rio-Niterói
];

// Coordenadas específicas ajustadas para os novos centroides
const SPECIFIC_LOCATIONS: Record<string, { x: number; y: number }> = {
    'DUQUE DE CAXIAS': { x: 32, y: 58 },
    'SÃO JOAO DE MERITI': { x: 32, y: 68 },
    'CD': { x: 33, y: 59 }, 
    'CAMPOS DOS GOYTACAZES': { x: 80, y: 35 },
    'RIO DE JANEIRO': { x: 32, y: 80 },
    'NITERÓI': { x: 48, y: 70 },
    'PETRÓPOLIS': { x: 40, y: 40 },
    'CABO FRIO': { x: 80, y: 75 }
};

export const WorldMap = ({ schedulingData = [] }: WorldMapProps) => {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  
  // Zoom & Pan State
  const [transform, setTransform] = useState({ scale: 1.4, x: 0, y: 0 }); // Zoom inicial maior para foco no estado
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // 1. Extrair Datas
  const availableDates = useMemo(() => {
    const dates = Array.from(new Set(schedulingData.map(d => d.date))).filter(Boolean).sort();
    return dates;
  }, [schedulingData]);

  // 2. Processar Dados
  const { zoneStats, maxCount, mappedVehicles } = useMemo(() => {
    const stats: Record<string, number> = {};
    Object.keys(ZONES).forEach(k => stats[k] = 0);
    let max = 0;
    const vehicles: any[] = [];

    schedulingData.forEach((row, idx) => {
        if (selectedDate && row.date !== selectedDate) return;

        const route = row.route?.toUpperCase() || '';
        const client = row.client?.toUpperCase() || '';
        const status = row.currentStatus || 'AGUARDANDO';

        let assignedZoneId = 'CAPITAL'; 
        let specificCoords = null;

        for (const [city, coords] of Object.entries(SPECIFIC_LOCATIONS)) {
            if (route.includes(city) || client.includes(city)) {
                specificCoords = coords;
                break;
            }
        }

        let foundZone = false;
        Object.values(ZONES).forEach(zone => {
            if (foundZone) return;
            if (zone.cities.some(c => route.includes(c) || client.includes(c))) {
                assignedZoneId = zone.id;
                stats[zone.id]++;
                foundZone = true;
            }
        });

        if (!foundZone) {
            if (status.includes('LIBERAÇÃO') || status.includes('CONFERENCIA')) {
                 assignedZoneId = 'CAXIAS'; // CD Geralmente Caxias
                 stats['CAXIAS']++;
            } else {
                 stats['CAPITAL']++;
            }
        }

        const zoneCenter = ZONES[assignedZoneId as keyof typeof ZONES].center;
        const baseCoords = specificCoords || zoneCenter;
        
        // Dispersão visual orgânica
        const spread = 2.0; 
        const noiseX = (Math.sin(idx * 99) * spread);
        const noiseY = (Math.cos(idx * 77) * spread);

        vehicles.push({
            ...row,
            x: baseCoords.x + noiseX,
            y: baseCoords.y + noiseY,
            zoneId: assignedZoneId
        });
    });

    Object.values(stats).forEach(val => { if (val > max) max = val; });
    return { zoneStats: stats, maxCount: max > 0 ? max : 1, mappedVehicles: vehicles };
  }, [schedulingData, selectedDate]);

  // Cores do Heatmap
  const getZoneColor = (count: number) => {
      if (count === 0) return '#f1f5f9'; // Slate-100 (Neutro para áreas vazias)
      const intensity = count / maxCount;
      if (intensity < 0.25) return '#dbeafe'; // Blue-100
      if (intensity < 0.50) return '#fbbf24'; // Amber-400
      if (intensity < 0.75) return '#f97316'; // Orange-500
      return '#ef4444'; // Red-500
  };

  // --- Zoom Controls ---
  const handleZoom = (delta: number) => {
      setTransform(prev => {
          const newScale = Math.max(1, Math.min(10, prev.scale + delta)); 
          return { ...prev, scale: newScale };
      });
  };

  // --- Pan Controls ---
  const handleMouseDown = (e: React.MouseEvent) => {
      setIsDragging(true);
      setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      if (!isDragging) return;
      e.preventDefault();
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      setTransform(prev => ({ ...prev, x: newX, y: newY }));
  };

  const handleMouseUp = () => setIsDragging(false);
  const handleReset = () => setTransform({ scale: 1.4, x: 0, y: 0 });

  return (
    <div className="w-full h-full relative rounded-[2rem] overflow-hidden bg-sky-100 border border-gray-200 shadow-xl flex flex-col group select-none">
      
      {/* --- HUD: Filtros e Título --- */}
      <div className="absolute top-0 left-0 right-0 z-40 p-6 pointer-events-none">
          <div className="flex justify-between items-start pointer-events-auto">
              <div className="bg-white/95 backdrop-blur-xl p-4 rounded-2xl shadow-2xl border border-gray-100 min-w-[280px]">
                  <div className="flex items-center gap-3 mb-3 border-b border-gray-100 pb-3">
                      <div className="p-2 bg-indigo-100 rounded-lg text-indigo-700">
                          <Icons.Globe size={20} />
                      </div>
                      <div>
                          <h3 className="text-sm font-black text-gray-800 uppercase tracking-tight">Mapa Operacional RJ</h3>
                          <p className="text-[10px] text-gray-400 font-bold">Monitoramento de Zonas Quentes</p>
                      </div>
                  </div>

                  <div className="space-y-3">
                      <div className="relative">
                          <label className="text-[9px] font-bold text-gray-400 uppercase ml-1 mb-1 block">Filtrar Data</label>
                          <select 
                            className="w-full bg-gray-50 text-xs font-bold p-2.5 rounded-xl text-gray-700 outline-none border border-gray-200 cursor-pointer focus:border-indigo-500 transition-colors"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                          >
                              <option value="">Todas as Datas</option>
                              {availableDates.map(d => <option key={d} value={d}>{d}</option>)}
                          </select>
                      </div>
                  </div>
              </div>

              {/* Zoom Controls (HUD) */}
              <div className="bg-white/90 backdrop-blur rounded-xl shadow-lg border border-gray-100 flex flex-col p-1 gap-1 pointer-events-auto">
                  <button onClick={() => handleZoom(0.5)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors" title="Zoom In">
                      <Icons.ChevronUp size={20} />
                  </button>
                  <button onClick={() => handleReset()} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors" title="Reset">
                      <Icons.Close size={16} />
                  </button>
                  <button onClick={() => handleZoom(-0.5)} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors" title="Zoom Out">
                      <Icons.ChevronDown size={20} />
                  </button>
              </div>
          </div>
      </div>

      {/* --- Visualização do Mapa --- */}
      <div 
        ref={containerRef}
        className={`relative flex-1 w-full h-full overflow-hidden bg-[#e0f2fe] flex items-center justify-center ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={(e) => handleZoom(e.deltaY * -0.001)}
      >
          
          {/* Transform Container */}
          <div 
             className="w-full h-full relative transition-transform duration-100 ease-linear origin-center"
             style={{ 
                 transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
             }}
          >
              <div className="w-full h-full p-4 md:p-10">
                  <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-xl">
                      <defs>
                          <filter id="shadow-zone" x="-20%" y="-20%" width="140%" height="140%">
                              <feGaussianBlur in="SourceAlpha" stdDeviation="0.8" />
                              <feOffset dx="0.5" dy="1" result="offsetblur" />
                              <feComponentTransfer><feFuncA type="linear" slope="0.3" /></feComponentTransfer>
                              <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
                          </filter>
                      </defs>

                      {/* 1. Zonas (Polígonos Orgânicos) */}
                      {Object.values(ZONES).map((zone) => {
                          const count = zoneStats[zone.id];
                          const fillColor = getZoneColor(count);
                          const isHovered = hoveredZone === zone.id;

                          return (
                              <g 
                                key={zone.id} 
                                onMouseEnter={() => setHoveredZone(zone.id)}
                                onMouseLeave={() => setHoveredZone(null)}
                                className="transition-all duration-300"
                              >
                                  <path 
                                    d={zone.path} 
                                    fill={fillColor}
                                    stroke="#ffffff"
                                    strokeWidth={0.3 / transform.scale} // Linhas finas e limpas
                                    strokeLinejoin="round"
                                    strokeLinecap="round"
                                    filter="url(#shadow-zone)"
                                    className="transition-all duration-300 hover:brightness-105"
                                  />
                                  {/* Label da Zona */}
                                  <text 
                                    x={zone.center.x} 
                                    y={zone.center.y} 
                                    fontSize={2.5 / Math.pow(transform.scale, 0.4)} 
                                    fontWeight="900" 
                                    fill="rgba(0,0,0,0.4)" 
                                    textAnchor="middle" 
                                    className="pointer-events-none select-none uppercase tracking-widest"
                                    style={{ textShadow: '0px 1px 2px rgba(255,255,255,0.8)' }}
                                  >
                                      {zone.label.split('/')[0]} 
                                  </text>
                              </g>
                          );
                      })}

                      {/* 2. Camada de Rodovias (Linhas) */}
                      <g className="pointer-events-none opacity-50 mix-blend-multiply">
                          {ROADS.map((road) => (
                              <path 
                                key={road.id}
                                d={road.path}
                                fill="none"
                                stroke="#64748b" // Slate-500
                                strokeWidth={0.4 / transform.scale}
                                strokeDasharray={road.id === 'ponte' ? '0' : '1, 0.5'}
                                strokeLinecap="round"
                              />
                          ))}
                      </g>
                  </svg>

                  {/* 3. Veículos (DOM Overlay) */}
                  <div className="absolute inset-0 pointer-events-none p-4 md:p-10">
                       <div className="relative w-full h-full">
                           {mappedVehicles.map((vehicle, idx) => {
                               const status = vehicle.currentStatus;
                               let statusBg = 'bg-gray-800';
                               let dotColor = 'bg-gray-400';

                               if (status === 'EM ROTA') { statusBg = 'bg-green-600'; dotColor='bg-green-400'; }
                               else if (status === 'ENTREGUE') { statusBg = 'bg-blue-600'; dotColor='bg-blue-400'; }
                               else if (status?.includes('OCORRÊNCIA') || status === 'RETORNO') { statusBg = 'bg-red-600'; dotColor='bg-red-400'; }
                               else if (status?.includes('AG')) { statusBg = 'bg-amber-500'; dotColor='bg-amber-400'; }

                               const isHovered = hoveredZone === vehicle.zoneId;
                               const markerScale = 1.2 / Math.sqrt(transform.scale); // Escala ajustada para melhor visibilidade

                               return (
                                   <div 
                                     key={idx}
                                     className="absolute transform -translate-x-1/2 -translate-y-1/2 pointer-events-auto group z-20 hover:z-50 transition-all duration-500"
                                     style={{ 
                                         left: `${vehicle.x}%`, 
                                         top: `${vehicle.y}%`,
                                         transform: `translate(-50%, -50%) scale(${markerScale})` 
                                     }}
                                   >
                                       {/* Label Flutuante (Estilo Mapa de Referência) */}
                                       <div className={`
                                           absolute bottom-full left-1/2 -translate-x-1/2 mb-3
                                           whitespace-nowrap px-3 py-2 rounded-lg shadow-xl
                                           flex flex-col items-center bg-white border border-gray-100
                                           transition-all duration-300 origin-bottom
                                           ${isHovered || transform.scale > 4 ? 'opacity-100 scale-100' : 'opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100'}
                                       `}>
                                           <div className={`text-[10px] font-black uppercase leading-none mb-1 px-1.5 py-0.5 rounded text-white ${statusBg}`}>
                                                {status}
                                           </div>
                                           <span className="text-[9px] text-gray-600 font-bold">{vehicle.plate}</span>
                                           <span className="text-[8px] text-gray-400 font-medium max-w-[100px] truncate">{vehicle.client}</span>
                                           {/* Triângulo */}
                                           <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white rotate-45 border-b border-r border-gray-100"></div>
                                       </div>

                                       {/* Marcador Circular (Estilo Google Maps) */}
                                       <div className="relative">
                                           {/* Ping de Animação para ativos */}
                                           {(status === 'EM ROTA' || status === 'AG LIBERAÇÃO') && (
                                                <div className={`absolute inset-0 rounded-full animate-ping opacity-75 ${dotColor}`}></div>
                                           )}
                                           
                                           <div className={`
                                               relative w-8 h-8 rounded-full bg-white border-[3px] shadow-md flex items-center justify-center
                                               transition-transform duration-300 group-hover:scale-125
                                               ${status === 'EM ROTA' ? 'border-green-500' : 
                                                 status === 'ENTREGUE' ? 'border-blue-500' :
                                                 status?.includes('OCORRÊNCIA') ? 'border-red-500' : 'border-gray-400'}
                                           `}>
                                               <Icons.Truck size={14} className="text-gray-700" />
                                           </div>
                                       </div>
                                   </div>
                               );
                           })}
                       </div>
                  </div>
              </div>
          </div>
      </div>
      
      {/* Footer Info */}
      <div className="absolute bottom-4 right-6 z-30 flex items-center gap-2 pointer-events-none">
          <div className="text-[9px] font-bold text-gray-500 font-mono bg-white/80 px-3 py-1.5 rounded-full backdrop-blur-sm border border-white shadow-sm">
             RJ STATE MAP // REAL FORMAT
          </div>
      </div>

    </div>
  );
};
