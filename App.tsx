import React, { useState, useEffect, useMemo } from 'react';
import { Icons } from './components/Icons';
import { VolumeChart, SatisfactionChart, SalesLineChart } from './components/Charts';
import { Product, HistoryRow, SchedulingRow } from './types';
import { VeronicaAssistant } from './components/VeronicaAssistant';
import { ReturnsModule } from './components/ReturnsModule';
import { SchedulingModule } from './components/SchedulingModule';
import { DataManagementModule } from './components/DataManagementModule';
import { WorldMap } from './components/WorldMap';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area, ComposedChart, Line
} from 'recharts';

// Placeholder for user profile image. 
const PROFILE_IMAGE = "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80";

// --- THEME COLORS (Based on index.html config) ---
const THEME = {
    primary: '#FF6B6B',   // lime-accent (Reddish)
    dark: '#171717',      // dark-800
    darker: '#0a0a0a',    // dark-900
    gray: '#9ca3af',      // gray-400
    light: '#f3f4f6',     // gray-100
    white: '#ffffff',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    info: '#3b82f6'
};

// Motivos Mondelez List
const MONDELEZ_REASONS = [
  "C02 - Não existe ped. no cliente - Vendas",
  "C05 - Cliente não aceita shelf life < que 90 dias ou fora da regra Fefo Cliente (Devolução)-C",
  "C11 - Retorno por avarias - Transportadora",
  "C14 - Atraso transportadora - Transportadora",
  "C18 - C18 - Erro de paletização-CD",
  "C20 - Pedido Expirado no sistema do cliente-Cliente",
  "C21 - Retorno por sinistro-sinistro",
  "C30 - Volume físico divergente da NF - Transportadora",
  "C33 - Prazo de circulação da NF expirado-Cliente",
  "C40 - Atraso faturamento/expedição-Operações-",
  "C43 - Excesso de Estoque - Falta de Espaço Fisico",
  "C45 - Divergência Fiscal (Impostos / GNRE / PIM / SUFRAMA/ DUA)-Cliente",
  "C48 - Excesso de veículos",
  "C49 - Transportadora não abriu ocorrência - Transportadora",
  "C51 - Falta de mercadoria dentro da embalagem-Qualidade",
  "C52 - Produto com infestação - Qualidade",
  "C53 - Pedido Cancelado por solicitação de Vendas (Devolução) - Vendas",
  "C56 - Avaria - (amassada/rasgada/molhada/odor estranho) - Qualidade",
  "C57 - Avaria no Lote e/ou Validade - (Sem identificação/Fora do prazo/ilegível) - Qualidade",
  "C61 - Avaria na produto - (mofado/mole/empedrado) - Qualidade",
  "C67 - Inversão de SKU -",
  "C7 - Erro de cadastro do produto no cliente - Vendas",
  "C76 - Erro de cadastro do produto no cliente - Vendas",
  "C77 - Pedido Expirado/cancelado - Cliente",
  "C78 - Pedido em duplicidades - Vendas",
  "C79 - Preço não confere com o pedido/ Batimento - Vendas",
  "C80 - CNPJ ou endereço incorreto-",
  "C82 - Divergência de Pedido - Vendas",
  "C83 - Divergência de Pedido -",
  "C85 - Cliente alega falta de agenda-Comercial",
  "C89 - Erro Sistêmico",
  "C95 - Mercadoria Não embarcada Esquecimento - CD",
  "C96 - Mercadoria Não embarcada Cross - Transportadora",
  "C97 - Inversão de SKU - Transportadora",
  "C98 - Inversão de SKU - CD",
  "C99 - Aprovação por Exceção - NFD > 180 DIAS- NFD Maior que 180 Dias (Devolução)",
  "L8 - Impróprio"
];

const INITIAL_HISTORY_DATA: HistoryRow[] = [
    { month: 'DEZ', mdfe: '18200', date: '10/12/2025', finished: '10/12/2025', driver: 'JESSE', plate: 'KRU8093', trailer: '', type: 'CARRETA', client: 'MONDELEZ', cte: 281801, pallets: 26, dry: 26, chilled: 0, total_plts: 26, invoice: '600100', weight: '12.500,50', checker: 'JOAO', origin: 'CD', issue: 'SEM OCORRÊNCIA', anomaly: '', cross: 'DIRETA' },
    { month: 'DEZ', mdfe: '18201', date: '10/12/2025', finished: '10/12/2025', driver: 'MARCELO', plate: 'GDA3691', trailer: '', type: 'TRUCK', client: 'SC JOHNSON', cte: 281802, pallets: 14, dry: 14, chilled: 0, total_plts: 14, invoice: '600101', weight: '8.400,00', checker: 'MARIA', origin: 'CD', issue: 'COM OCORRÊNCIA', anomaly: 'AVARIA', cross: 'CROSS DOCKING' },
    { month: 'DEZ', mdfe: '18202', date: '11/12/2025', finished: '11/12/2025', driver: 'CARLOS', plate: 'ABC1234', trailer: '', type: 'VUC', client: 'BACIO DI LATTE', cte: 281803, pallets: 6, dry: 0, chilled: 6, total_plts: 6, invoice: '600102', weight: '3.200,00', checker: 'PEDRO', origin: 'CD', issue: 'SEM OCORRÊNCIA', anomaly: '', cross: 'DIRETA' },
    { month: 'DEZ', mdfe: '18203', date: '11/12/2025', finished: '-', driver: 'ROBERTO', plate: 'EWU0H30', trailer: '', type: 'TRUCK', client: 'MONDELEZ', cte: 281804, pallets: 12, dry: 12, chilled: 0, total_plts: 12, invoice: '600103', weight: '7.500,00', checker: 'JOSE', origin: 'CD', issue: 'SEM OCORRÊNCIA', anomaly: '', cross: 'DIRETA' },
    { month: 'DEZ', mdfe: '18204', date: '12/12/2025', finished: '-', driver: 'ALEXANDRE', plate: 'CUC8I42', trailer: '', type: '3/4 REFRIGERADO', client: 'TORRE E CIA', cte: 281805, pallets: 8, dry: 0, chilled: 8, total_plts: 8, invoice: '600104', weight: '4.200,00', checker: 'MARCOS', origin: 'CD', issue: 'SEM OCORRÊNCIA', anomaly: '', cross: 'DIRETA' }
];

// Initial Data Set for Scheduling
const INITIAL_SCHEDULING_DATA: SchedulingRow[] = [
    {
        id: '1', date: '10/12/2025', plate: 'EWU0H30', fleet: 'FROTA', driver: 'ROBERTO PINHEIRO', operation: 'MONDELEZ', client: 'SUPER VINHOS',
        deliveryType: 'REENTREGA', profile: 'TRUCK', weightCapacity: '12000', palletCapacity: '', tripNumber: '1',
        cargoType: 'FRIA', route: 'TRÊS RIOS', smp: '44002044', cte: '46194', cteDate: '-', mdfe: '18268',
        shipment: '7002470436', originInvoice: '598996', weight: '3677,85', occupancyRate: '31%', invoicePallets: '7',
        palletOccupancy: '#DIV/0!', vpInvoice: '600367', currentStatus: 'EM CONFERENCIA',
        statusHistory: [{ status: 'EM ROTA', timestamp: '08:00' }, { status: 'EM CONFERENCIA', timestamp: '10:30' }],
        validationCanhoto: false, validationRecibo: false, validationApp: true, validationSmp: true,
        sdpc: 'SDPC-001', tpn: 'TPN-A', defect: 'Nenhum', mediumType: 'Média', origin: 'CD-RIO', infp: 'INFP-X',
        crane: false, lowAvailability: false, staggeredPayment: true
    },
    {
        id: '2', date: '10/12/2025', plate: 'LSX0923', fleet: 'AGREGADO', driver: 'MARCIO RONILDO', operation: 'MONDELEZ', client: 'DRIFT',
        deliveryType: 'REENTREGA', profile: '3/4 REFRIGERADO', weightCapacity: '3500', palletCapacity: '', tripNumber: '1',
        cargoType: 'SECA', route: 'SÃO PEDRO DA ALDEIA', smp: '', cte: '281805', cteDate: '-', mdfe: '18299',
        shipment: '7002468606', originInvoice: '1131698', weight: '1197,61', occupancyRate: '', invoicePallets: '4',
        palletOccupancy: '', vpInvoice: '1132735', currentStatus: 'AG DESCARGA',
        statusHistory: [{ status: 'EM ROTA', timestamp: '07:45' }],
        validationCanhoto: true, validationRecibo: true, validationApp: true, validationSmp: false,
        sdpc: '', tpn: 'TPN-B', defect: 'Leve atraso', mediumType: 'Leve', origin: 'CD-RIO', infp: '',
        crane: false, lowAvailability: true, staggeredPayment: false
    },
    {
        id: '3', date: '10/12/2025', plate: 'GGV9151', fleet: 'AGREGADO', driver: 'PAULO ALBERTO', operation: 'MONDELEZ', client: 'AMAZON',
        deliveryType: 'AGENDADA', profile: '3/4 REFRIGERADO', weightCapacity: '12000', palletCapacity: '', tripNumber: '1',
        cargoType: 'FRIA', route: 'SÃO JOAO DE MERITI', smp: '', cte: '288833', cteDate: '-', mdfe: '18297',
        shipment: '7002475561', originInvoice: '1136773', weight: '4879,5', occupancyRate: '', invoicePallets: '8',
        palletOccupancy: '', vpInvoice: '1137137', currentStatus: 'RETORNO',
        statusHistory: [],
        validationCanhoto: false, validationRecibo: false, validationApp: false, validationSmp: false,
        sdpc: 'SDPC-003', tpn: '', defect: 'Recusa no local', mediumType: 'Média', origin: 'CD-RIO', infp: 'INFP-Y',
        crane: true, lowAvailability: false, staggeredPayment: false
    },
    {
        id: '4', date: '10/12/2025', plate: 'CUC8I42', fleet: 'AGREGADO', driver: 'ALEXANDRE FRANCISCO', operation: 'MONDELEZ', client: 'TORRE E CIA',
        deliveryType: 'AGENDADA', profile: '3/4 REFRIGERADO', weightCapacity: '3500', palletCapacity: '', tripNumber: '1',
        cargoType: 'FRIA', route: 'BARROS FILHO', smp: '', cte: '46503', cteDate: '-', mdfe: '18296',
        shipment: '7002474882', originInvoice: '602998', weight: '2099,07', occupancyRate: '', invoicePallets: '6',
        palletOccupancy: '', vpInvoice: '604461', currentStatus: 'ENTREGUE',
        statusHistory: [{ status: 'EM ROTA', timestamp: '06:00' }, { status: 'ENTREGUE', timestamp: '14:20' }],
        validationCanhoto: true, validationRecibo: true, validationApp: true, validationSmp: true,
        sdpc: '', tpn: '', defect: '', mediumType: '', origin: 'CD-RIO', infp: '',
        crane: false, lowAvailability: false, staggeredPayment: true
    },
    {
        id: '5', date: '10/12/2025', plate: 'GDH5G95', fleet: 'AGREGADO', driver: 'JOSEMAR RODRIGUES', operation: 'MONDELEZ', client: 'NITEROIENSE',
        deliveryType: 'AGENDADA', profile: 'CAVALO MECANICO', weightCapacity: '22000', palletCapacity: '', tripNumber: '1',
        cargoType: 'SECA', route: 'IRAJÁ', smp: '', cte: '46538', cteDate: '-', mdfe: '18295',
        shipment: '7002474844', originInvoice: '603486', weight: '13883,49', occupancyRate: '', invoicePallets: '19',
        palletOccupancy: '', vpInvoice: '603491', currentStatus: 'PERNOITE',
        statusHistory: [],
        validationCanhoto: false, validationRecibo: false, validationApp: false, validationSmp: false,
        sdpc: 'SDPC-005', tpn: 'TPN-C', defect: '', mediumType: 'Pesada', origin: 'CD-RIO', infp: '',
        crane: false, lowAvailability: false, staggeredPayment: false
    },
    {
        id: '6', date: '10/12/2025', plate: 'DES3J45', fleet: 'AGREGADO', driver: 'THIAGO', operation: 'MONDELEZ', client: 'UNILIDER',
        deliveryType: 'AGENDADA', profile: 'TRUCK REFRIGERADO', weightCapacity: '12000', palletCapacity: '', tripNumber: '1',
        cargoType: 'FRIA', route: 'SÃO FIDELIS', smp: '', cte: '284785', cteDate: '-', mdfe: '',
        shipment: '7002472287', originInvoice: '1133607', weight: '8021,54', occupancyRate: '', invoicePallets: '14',
        palletOccupancy: '', vpInvoice: '601289', currentStatus: 'EM ROTA',
        statusHistory: [],
        validationCanhoto: false, validationRecibo: false, validationApp: true, validationSmp: false,
        sdpc: '', tpn: '', defect: '', mediumType: '', origin: 'CD-RIO', infp: '',
        crane: false, lowAvailability: true, staggeredPayment: false
    },
    {
        id: '7', date: '10/12/2025', plate: 'GAN4B35', fleet: 'AGREGADO', driver: 'VALTER', operation: 'MONDELEZ', client: 'CASAS GUANABARA',
        deliveryType: 'AGENDADA', profile: 'CAVALO MECANICO', weightCapacity: '22000', palletCapacity: '', tripNumber: '1',
        cargoType: 'SECA', route: 'PADRE MIGUEL', smp: '44019457', cte: '46556', cteDate: '-', mdfe: '18300',
        shipment: '7002475101', originInvoice: '603743', weight: '11589', occupancyRate: '', invoicePallets: '28',
        palletOccupancy: '', vpInvoice: 'VP', currentStatus: 'AG LIBERAÇÃO',
        statusHistory: [],
        validationCanhoto: false, validationRecibo: false, validationApp: false, validationSmp: true,
        sdpc: 'SDPC-007', tpn: '', defect: '', mediumType: 'Pesada', origin: 'CD-RIO', infp: 'INFP-Z',
        crane: false, lowAvailability: false, staggeredPayment: true
    },
    {
        id: '8', date: '10/12/2025', plate: 'LOR3A94', fleet: 'AGREGADO', driver: 'THIAGO VINICIUS', operation: 'MONDELEZ', client: 'PACHECO',
        deliveryType: 'AGENDADA', profile: '3/4 REFRIGERADO', weightCapacity: '3500', palletCapacity: '', tripNumber: '1',
        cargoType: 'FRIA', route: 'PAVUNA', smp: '', cte: '46741', cteDate: '-', mdfe: '18330',
        shipment: '7002477010', originInvoice: '605353', weight: '996,56', occupancyRate: '', invoicePallets: '4',
        palletOccupancy: '', vpInvoice: '', currentStatus: 'AG CANHOTO',
        statusHistory: [],
        validationCanhoto: false, validationRecibo: false, validationApp: true, validationSmp: false,
        sdpc: '', tpn: '', defect: '', mediumType: 'Leve', origin: 'CD-RIO', infp: '',
        crane: false, lowAvailability: false, staggeredPayment: false
    },
];

const SidebarItem = ({ icon: Icon, label, description, active = false, onClick, collapsed = false }: { icon: any, label: string, description?: string, active?: boolean, onClick?: () => void, collapsed?: boolean }) => (
  <div 
    onClick={onClick}
    className={`flex items-center ${collapsed ? 'justify-center px-2' : 'gap-4 px-4'} py-3 cursor-pointer transition-all duration-200 group ${active ? 'text-black' : 'text-gray-400 hover:text-white'}`}
    title={collapsed ? label : undefined}
  >
    {active && <div className="absolute left-0 w-1 h-10 bg-lime-accent rounded-r-full" />}
    <div className={`p-2 rounded-xl flex-shrink-0 transition-colors ${active ? 'bg-lime-accent shadow-lg shadow-lime-accent/20' : 'bg-dark-900 group-hover:bg-dark-800'}`}>
      <Icon size={20} className={active ? 'text-black' : 'text-gray-400 group-hover:text-white'} />
    </div>
    {!collapsed && (
        <div className="flex flex-col overflow-hidden animate-in fade-in duration-200">
            <span className={`font-medium text-sm whitespace-nowrap ${active ? 'text-lime-accent' : 'text-gray-200 group-hover:text-white'}`}>{label}</span>
            {description && <span className="text-[10px] text-gray-500 whitespace-nowrap truncate">{description}</span>}
        </div>
    )}
  </div>
);

// --- Custom Recharts Tooltip Component ---
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/95 backdrop-blur-md border border-gray-100 p-4 rounded-2xl shadow-xl">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{label || 'Detalhes'}</p>
        <div className="space-y-1">
            {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }}></div>
                <span className="text-xs font-medium text-gray-600 capitalize">{entry.name}:</span>
                <span className="text-sm font-black text-gray-900">
                    {typeof entry.value === 'number' ? entry.value.toLocaleString('pt-BR') : entry.value}
                </span>
            </div>
            ))}
        </div>
      </div>
    );
  }
  return null;
};

// --- MODIFIED COMPONENT: General Dashboard (Monitoramento) ---
const GeneralDashboard = ({ data, schedulingData, setSchedulingData }: { data: HistoryRow[], schedulingData: SchedulingRow[], setSchedulingData: React.Dispatch<React.SetStateAction<SchedulingRow[]>> }) => {
  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'status' | 'map'>('dashboard');
  const [statusDateFilter, setStatusDateFilter] = useState('');
  const [statusSearchFilter, setStatusSearchFilter] = useState('');
  
  // NEW: State for Detail Modal
  const [selectedDetailRow, setSelectedDetailRow] = useState<SchedulingRow | null>(null);

  // States for Mondelez Reason Modal
  const [reasonModalOpen, setReasonModalOpen] = useState(false);
  const [pendingStatusUpdate, setPendingStatusUpdate] = useState<{ index: number, newStatus: string } | null>(null);
  const [reasonForm, setReasonForm] = useState({ reason: '', analysis: '' });

  // -- Dynamic Data Processing for Dashboard --
  const { vehicleByOperation, weightPalletData, totalTrips, vehicleTypeData, issueStatusData, crossDockingData, avgPalletsByVehicle, driverRanking, statusTrendData } = useMemo(() => {
     const clientCounts: Record<string, number> = {};
     const vehicleTypeCounts: Record<string, number> = {};
     const issueCounts: Record<string, number> = {};
     const crossCounts: Record<string, number> = {};
     const clientMetrics: Record<string, { weight: number, pallets: number }> = {};
     const vehiclePallets: Record<string, { count: number, totalPallets: number }> = {};

     // Driver Ranking Calculations
     const driverStats: Record<string, { trips: number, weight: number, issues: number, score: number }> = {};

     let trips = 0;

     // 1. Process HistoryRow (Past data)
     data.forEach(row => {
        trips++;
        const client = row.client || 'OUTROS';
        const type = row.type || 'N/A';
        const issue = row.issue || 'SEM OCORRÊNCIA';
        const cross = row.cross || 'N/A';
        const driverName = row.driver || 'DESCONHECIDO';
        
        clientCounts[client] = (clientCounts[client] || 0) + 1;
        vehicleTypeCounts[type] = (vehicleTypeCounts[type] || 0) + 1;
        issueCounts[issue] = (issueCounts[issue] || 0) + 1;
        crossCounts[cross] = (crossCounts[cross] || 0) + 1;

        if (!clientMetrics[client]) clientMetrics[client] = { weight: 0, pallets: 0 };
        const weightVal = parseFloat(row.weight.replace(/\./g, '').replace(',', '.')) || 0;
        clientMetrics[client].weight += weightVal;
        clientMetrics[client].pallets += (Number(row.pallets) || 0);

        if (!vehiclePallets[type]) vehiclePallets[type] = { count: 0, totalPallets: 0 };
        vehiclePallets[type].count++;
        vehiclePallets[type].totalPallets += (Number(row.pallets) || 0);

        // Driver Ranking Logic
        if (!driverStats[driverName]) driverStats[driverName] = { trips: 0, weight: 0, issues: 0, score: 0 };
        driverStats[driverName].trips += 1;
        driverStats[driverName].weight += weightVal;
        
        if (issue === 'COM OCORRÊNCIA') {
            driverStats[driverName].issues += 1;
        }
     });

     // 2. Process SchedulingData (Current data) for specific status analytics
     const statusTrends: Record<string, { date: string, pernoite: number, retorno: number, conferencia: number }> = {};
     
     // Initialize structure for existing dates in scheduling
     schedulingData.forEach(row => {
         const date = row.date;
         if (!statusTrends[date]) {
             statusTrends[date] = { date, pernoite: 0, retorno: 0, conferencia: 0 };
         }
         
         // Helper to increment status count
         const incrementStatus = (status: string, targetDate: string) => {
             const s = status.toUpperCase();
             if (s === 'PERNOITE') statusTrends[targetDate].pernoite++;
             if (s === 'RETORNO') statusTrends[targetDate].retorno++;
             if (s.includes('CONFERENCIA')) statusTrends[targetDate].conferencia++;
         };

         // Check current status
         if (row.currentStatus) {
             incrementStatus(row.currentStatus, date);
         }

         // Check history for that row to capture past states on that day
         if (row.statusHistory) {
             row.statusHistory.forEach(change => {
                 incrementStatus(change.status, date);
             });
         }
     });

     // Convert statusTrends to Array and Sort by Date
     const trendArray = Object.values(statusTrends).sort((a, b) => {
         const da = a.date.split('/').reverse().join('');
         const db = b.date.split('/').reverse().join('');
         return da.localeCompare(db);
     });


     // Calculate Driver Score
     // Formula: (Trips * 10) + (Weight / 500) - (Issues * 50) + Base 50
     const rankedDrivers = Object.keys(driverStats).map(driver => {
         const s = driverStats[driver];
         const score = Math.round((s.trips * 10) + (s.weight / 500) - (s.issues * 50) + 50);
         
         const efficiency = s.trips > 0 
            ? Math.min(100, Math.round((s.weight / (s.trips * 2000)) * 100)) 
            : 0;

         return {
             name: driver,
             trips: s.trips,
             weight: s.weight,
             issues: s.issues,
             score: score > 0 ? score : 0,
             efficiency: efficiency
         };
     }).sort((a, b) => b.score - a.score);

     // Enhanced Colors for Charts
     const vByOp = Object.keys(clientCounts).map(key => ({
        name: key,
        value: clientCounts[key],
        percent: trips > 0 ? ((clientCounts[key] / trips) * 100).toFixed(1) : '0',
        color: key === 'MONDELEZ' ? THEME.dark : 
               key === 'SC JOHNSON' ? THEME.primary : 
               key === 'BACIO DI LATTE' ? THEME.warning : THEME.gray
     }));

     const vTypeData = Object.keys(vehicleTypeCounts).map((key, index) => {
        const colors = [THEME.dark, THEME.primary, THEME.warning, THEME.success, THEME.info];
        return {
             name: key,
             value: vehicleTypeCounts[key],
             percent: trips > 0 ? ((vehicleTypeCounts[key] / trips) * 100).toFixed(1) : '0',
             color: colors[index % colors.length]
        };
     });

     const issueData = Object.keys(issueCounts).map((key) => ({
         name: key,
         value: issueCounts[key],
         percent: trips > 0 ? ((issueCounts[key] / trips) * 100).toFixed(1) : '0',
         color: key === 'COM OCORRÊNCIA' ? THEME.danger : THEME.success
     }));

     const crossData = Object.keys(crossCounts).map((key, index) => {
         const colors = [THEME.success, THEME.info, THEME.warning, THEME.danger];
         return {
             name: key,
             value: crossCounts[key],
             color: colors[index % colors.length]
         };
     });

     const wpData = Object.keys(clientMetrics).map(key => ({
        name: key,
        peso: clientMetrics[key].weight,
        paletes: clientMetrics[key].pallets
     }));

     const avgPalletsData = Object.keys(vehiclePallets).map(key => ({
         name: key,
         media: vehiclePallets[key].count > 0 
            ? parseFloat((vehiclePallets[key].totalPallets / vehiclePallets[key].count).toFixed(1)) 
            : 0
     }));

     return { 
         vehicleByOperation: vByOp, 
         weightPalletData: wpData, 
         totalTrips: trips,
         vehicleTypeData: vTypeData,
         issueStatusData: issueData,
         crossDockingData: crossData,
         avgPalletsByVehicle: avgPalletsData,
         driverRanking: rankedDrivers,
         statusTrendData: trendArray
     };
  }, [data, schedulingData]);

  // Filter Logic for Status Tab
  const filteredStatusData = useMemo(() => {
      return schedulingData.filter(row => {
          const matchDate = statusDateFilter ? row.date === statusDateFilter : true;
          const matchSearch = statusSearchFilter ? (
              row.plate.toLowerCase().includes(statusSearchFilter.toLowerCase()) ||
              row.driver.toLowerCase().includes(statusSearchFilter.toLowerCase())
          ) : true;
          return matchDate && matchSearch;
      });
  }, [schedulingData, statusDateFilter, statusSearchFilter]);

  // Date Options for Filter
  const statusDateOptions = useMemo(() => {
      return Array.from(new Set(schedulingData.map(r => r.date))).sort();
  }, [schedulingData]);

  // Handler to update status
  const handleStatusUpdate = (index: number, newStatus: string) => {
      const targetRow = filteredStatusData[index];
      const realIndex = schedulingData.indexOf(targetRow);
      
      if (realIndex !== -1) {
          const row = schedulingData[realIndex];
          const isMondelez = row.operation && row.operation.trim().toUpperCase() === 'MONDELEZ';
          const isTriggerStatus = newStatus === 'PERNOITE' || newStatus === 'RETORNO';

          if (isMondelez && isTriggerStatus) {
              setPendingStatusUpdate({ index: realIndex, newStatus });
              setReasonForm({ reason: '', analysis: '' });
              setReasonModalOpen(true);
              return;
          }
          updateStatusLogic(realIndex, newStatus);
      }
  };

  // Handler to toggle validation checkboxes
  const toggleValidation = (index: number, field: 'validationCanhoto' | 'validationRecibo' | 'validationApp' | 'validationSmp') => {
      const targetRow = filteredStatusData[index];
      const realIndex = schedulingData.indexOf(targetRow);
      
      if (realIndex !== -1) {
          const newData = [...schedulingData];
          newData[realIndex] = {
              ...newData[realIndex],
              [field]: !newData[realIndex][field]
          };
          setSchedulingData(newData);
      }
  };

  const updateStatusLogic = (realIndex: number, newStatus: string, reason?: string, analysis?: string) => {
      const currentTime = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const newData = [...schedulingData];
      const currentHistory = newData[realIndex].statusHistory || [];
      const updateObject: any = { 
          currentStatus: newStatus,
          statusHistory: [...currentHistory, { status: newStatus, timestamp: currentTime }] 
      };
      if (reason) updateObject.returnReason = reason;
      if (analysis) updateObject.returnAnalysis = analysis;
      newData[realIndex] = { ...newData[realIndex], ...updateObject };
      setSchedulingData(newData);
  };

  const handleConfirmReason = (e: React.FormEvent) => {
      e.preventDefault();
      if (pendingStatusUpdate) {
          updateStatusLogic(pendingStatusUpdate.index, pendingStatusUpdate.newStatus, reasonForm.reason, reasonForm.analysis);
          setReasonModalOpen(false);
          setPendingStatusUpdate(null);
      }
  };

  const closeReasonModal = () => {
      setReasonModalOpen(false);
      setPendingStatusUpdate(null);
  }

  const getLastUpdate = (row: SchedulingRow) => {
      if (row.statusHistory && row.statusHistory.length > 0) {
          return row.statusHistory[row.statusHistory.length - 1].timestamp;
      }
      return '-';
  };

  const statusOptions = [
      'EM ROTA',
      'AG LIBERAÇÃO',
      'AG DESCARGA',
      'EM CONFERENCIA',
      'PERNOITE',
      'RETORNO',
      'ENTREGUE',
      'AG CANHOTO'
  ];

  const ModalDetailItem = ({ label, value }: { label: string, value: string | undefined }) => (
      <div className="flex flex-col border-b border-gray-50 pb-2 last:border-0">
          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-0.5">{label}</span>
          <span className="text-sm font-semibold text-gray-800 break-words">{value || '-'}</span>
      </div>
  );

  const ModalValidationItem = ({ label, value }: { label: string, value: boolean | undefined }) => (
      <div className={`flex items-center justify-between p-3 rounded-xl border ${value ? 'bg-green-50 border-green-100' : 'bg-gray-50 border-gray-100'}`}>
          <span className="text-xs font-bold text-gray-600 uppercase">{label}</span>
          {value ? (
              <div className="flex items-center gap-1 text-green-600">
                  <Icons.Check size={16} />
                  <span className="text-xs font-black">SIM</span>
              </div>
          ) : (
              <div className="flex items-center gap-1 text-gray-400">
                  <Icons.Close size={16} />
                  <span className="text-xs font-bold">NÃO</span>
              </div>
          )}
      </div>
  );

  return (
    <div className="space-y-6 overflow-y-auto pb-8 h-full pr-2 custom-scrollbar relative">
      
      {/* Detail Modal */}
      {selectedDetailRow && (
          <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200 backdrop-blur-sm">
              <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl relative flex flex-col">
                  {/* Header */}
                  <div className="bg-dark-900 px-8 py-5 flex justify-between items-center sticky top-0 z-10">
                      <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-lime-accent rounded-xl flex items-center justify-center text-black shadow-lg shadow-lime-accent/20">
                              <Icons.FileText size={24} />
                          </div>
                          <div>
                              <h3 className="text-xl font-bold text-white leading-none mb-1">Detalhes da Programação</h3>
                              <p className="text-gray-400 text-xs font-mono">
                                  {selectedDetailRow.plate} • {selectedDetailRow.date} • Viagem #{selectedDetailRow.tripNumber}
                              </p>
                          </div>
                      </div>
                      <button onClick={() => setSelectedDetailRow(null)} className="p-2 bg-gray-800 rounded-full text-gray-400 hover:text-white hover:bg-gray-700 transition-colors">
                          <Icons.Close size={20} />
                      </button>
                  </div>

                  <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                      {/* Left Column: Info Blocks */}
                      <div className="lg:col-span-2 space-y-8">
                          {/* Block 1: Dados Principais */}
                          <div className="bg-white">
                              <h4 className="flex items-center gap-2 text-sm font-black text-gray-800 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">
                                  <Icons.Truck size={16} className="text-lime-accent" /> Informações da Rota
                              </h4>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                  <ModalDetailItem label="Status Atual" value={selectedDetailRow.currentStatus} />
                                  <ModalDetailItem label="Data" value={selectedDetailRow.date} />
                                  <ModalDetailItem label="Cliente" value={selectedDetailRow.client} />
                                  <ModalDetailItem label="Rota / Origem" value={`${selectedDetailRow.route} / ${selectedDetailRow.origin}`} />
                                  <ModalDetailItem label="Operação" value={selectedDetailRow.operation} />
                                  <ModalDetailItem label="Tipo Entrega" value={selectedDetailRow.deliveryType} />
                              </div>
                          </div>
                          {/* Block 2: Veículo e Motorista */}
                          <div>
                              <h4 className="flex items-center gap-2 text-sm font-black text-gray-800 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">
                                  <Icons.User size={16} className="text-lime-accent" /> Veículo e Condutor
                              </h4>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                  <ModalDetailItem label="Placa" value={selectedDetailRow.plate} />
                                  <ModalDetailItem label="Frota" value={selectedDetailRow.fleet} />
                                  <ModalDetailItem label="Motorista" value={selectedDetailRow.driver} />
                                  <ModalDetailItem label="Perfil" value={selectedDetailRow.profile} />
                                  <ModalDetailItem label="Tipo Médio" value={selectedDetailRow.mediumType} />
                                  <ModalDetailItem label="Nº Viagem" value={selectedDetailRow.tripNumber} />
                              </div>
                          </div>
                          {/* Block 3: Logística e Documentação */}
                          <div>
                              <h4 className="flex items-center gap-2 text-sm font-black text-gray-800 uppercase tracking-widest mb-4 border-b border-gray-100 pb-2">
                                  <Icons.Package size={16} className="text-lime-accent" /> Logística e Documentação
                              </h4>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                  <ModalDetailItem label="SDPC" value={selectedDetailRow.sdpc} />
                                  <ModalDetailItem label="TPN" value={selectedDetailRow.tpn} />
                                  <ModalDetailItem label="INFP" value={selectedDetailRow.infp} />
                                  <ModalDetailItem label="Defeito" value={selectedDetailRow.defect} />
                                  <ModalDetailItem label="Peso Total" value={selectedDetailRow.weight} />
                                  <ModalDetailItem label="Taxa Ocupação" value={selectedDetailRow.occupancyRate} />
                                  <ModalDetailItem label="Qtd Paletes" value={selectedDetailRow.invoicePallets} />
                                  <ModalDetailItem label="Ocup. Palete" value={selectedDetailRow.palletOccupancy} />
                              </div>
                          </div>
                      </div>

                      {/* Right Column: Validations & Status History */}
                      <div className="space-y-6">
                          {/* Validations Card */}
                          <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100">
                              <h4 className="text-sm font-black text-gray-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                                  <Icons.Check size={16} className="text-lime-600" /> Validações
                              </h4>
                              <div className="space-y-3">
                                  <ModalValidationItem label="Munck" value={selectedDetailRow.crane} />
                                  <ModalValidationItem label="Baixa Disp. App" value={selectedDetailRow.lowAvailability} />
                                  <ModalValidationItem label="Pagto. Escalonado" value={selectedDetailRow.staggeredPayment} />
                                  <div className="h-px bg-gray-200 my-4"></div>
                                  <ModalValidationItem label="Canhoto" value={selectedDetailRow.validationCanhoto} />
                                  <ModalValidationItem label="Recibo" value={selectedDetailRow.validationRecibo} />
                                  <ModalValidationItem label="App" value={selectedDetailRow.validationApp} />
                                  <ModalValidationItem label="SMP" value={selectedDetailRow.validationSmp} />
                              </div>
                          </div>
                          {/* History Timeline */}
                          <div className="bg-dark-900 rounded-2xl p-6 text-white shadow-lg overflow-hidden flex flex-col max-h-[300px]">
                              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                                  <Icons.Monitoring size={14} className="text-lime-accent"/> Histórico de Status
                              </h4>
                              <div className="overflow-y-auto custom-scrollbar flex-1 pr-2">
                                  {selectedDetailRow.statusHistory && selectedDetailRow.statusHistory.length > 0 ? (
                                      <div className="space-y-4 relative pl-4 border-l border-gray-800 ml-2">
                                          {[...selectedDetailRow.statusHistory].reverse().map((hist, idx) => (
                                              <div key={idx} className="relative">
                                                  <div className={`absolute -left-[21px] top-1.5 w-3 h-3 rounded-full border-2 border-dark-900 ${idx === 0 ? 'bg-lime-accent animate-pulse' : 'bg-gray-600'}`}></div>
                                                  <div className="flex flex-col">
                                                      <span className={`text-sm font-bold ${idx === 0 ? 'text-lime-accent' : 'text-gray-300'}`}>{hist.status}</span>
                                                      <span className="text-[10px] text-gray-500 font-mono">{hist.timestamp}</span>
                                                  </div>
                                              </div>
                                          ))}
                                      </div>
                                  ) : (
                                      <div className="text-center text-gray-600 text-xs py-4 italic">Nenhum histórico registrado</div>
                                  )}
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Reason Modal */}
      {reasonModalOpen && (
          <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200 backdrop-blur-sm">
              <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden">
                  <div className="bg-dark-900 px-6 py-4 flex justify-between items-center">
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                          <Icons.Report size={20} className="text-lime-accent" />
                          Motivo da Ocorrência
                      </h3>
                      <button onClick={closeReasonModal} className="text-gray-400 hover:text-white transition-colors">
                          <Icons.Close size={20} />
                      </button>
                  </div>
                  
                  <form onSubmit={handleConfirmReason} className="p-6 space-y-6">
                      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 rounded-r-lg">
                          <p className="text-xs text-yellow-800 font-medium">
                              A operação <strong>MONDELEZ</strong> requer justificativa para o status <span className="font-bold">{pendingStatusUpdate?.newStatus}</span>.
                          </p>
                      </div>
                      <div className="space-y-2">
                          <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Selecione o Motivo</label>
                          <div className="relative">
                              <select 
                                  required
                                  value={reasonForm.reason}
                                  onChange={(e) => setReasonForm({...reasonForm, reason: e.target.value})}
                                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm font-medium text-gray-800 outline-none focus:ring-2 focus:ring-lime-accent appearance-none"
                              >
                                  <option value="">Selecione um motivo...</option>
                                  {MONDELEZ_REASONS.map((reason, idx) => (
                                      <option key={idx} value={reason} title={reason}>{reason}</option>
                                  ))}
                              </select>
                              <Icons.ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                          </div>
                      </div>
                      {reasonForm.reason && (
                          <div className="space-y-2 animate-in slide-in-from-top-2 duration-300">
                              <label className="text-xs font-bold text-gray-700 uppercase tracking-wide">Análise Técnica</label>
                              <textarea 
                                  required
                                  rows={4}
                                  placeholder="Descreva a análise detalhada do ocorrido..."
                                  value={reasonForm.analysis}
                                  onChange={(e) => setReasonForm({...reasonForm, analysis: e.target.value})}
                                  className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-lime-accent resize-none"
                              ></textarea>
                          </div>
                      )}
                      <div className="flex gap-3 pt-2">
                          <button type="button" onClick={closeReasonModal} className="flex-1 px-4 py-3 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-100 transition-colors">
                              Cancelar
                          </button>
                          <button type="submit" className="flex-1 px-4 py-3 rounded-xl bg-dark-900 text-white text-sm font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center justify-center gap-2">
                              <Icons.Save size={16} /> Confirmar
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-2">
         <div className="mb-4 md:mb-0">
            <h2 className="text-2xl font-bold text-gray-800">Monitoramento</h2>
            <p className="text-gray-400 text-sm mt-1">Acompanhamento operacional</p>
         </div>
         <div className="flex bg-gray-100 p-1 rounded-full">
            <button 
                onClick={() => setActiveSubTab('dashboard')}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 flex items-center gap-2 ${activeSubTab === 'dashboard' ? 'bg-dark-900 text-white shadow-lg' : 'text-gray-500 hover:text-gray-800'}`}
            >
                <Icons.GeneralDashboard size={14} />
                Visão Geral
            </button>
            <button 
                onClick={() => setActiveSubTab('status')}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 flex items-center gap-2 ${activeSubTab === 'status' ? 'bg-dark-900 text-white shadow-lg' : 'text-gray-500 hover:text-gray-800'}`}
            >
                <Icons.Monitoring size={14} />
                Status em Tempo Real
            </button>
            <button 
                onClick={() => setActiveSubTab('map')}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all duration-300 flex items-center gap-2 ${activeSubTab === 'map' ? 'bg-dark-900 text-white shadow-lg' : 'text-gray-500 hover:text-gray-800'}`}
            >
                <Icons.Globe size={14} />
                Mapa Operacional
            </button>
         </div>
      </div>

      {activeSubTab === 'map' && (
        <div className="h-[700px] w-full animate-in fade-in duration-300 bg-white rounded-[2rem] overflow-hidden shadow-sm border border-gray-200">
            <WorldMap schedulingData={schedulingData} />
        </div>
      )}

      {activeSubTab === 'dashboard' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
            
            {/* Component: Driver Ranking - Podium Style */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm flex flex-col relative h-[360px] row-span-1 border border-gray-100 overflow-hidden">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide">Melhores Motoristas</h3>
                    <div className="p-1.5 bg-yellow-50 rounded-lg text-yellow-600">
                        <Icons.Award size={18} />
                    </div>
                </div>

                {/* Top 3 Podium */}
                <div className="flex items-end justify-center gap-4 mb-6 border-b border-gray-100 pb-6">
                    {/* 2nd Place */}
                    {driverRanking[1] && (
                        <div className="flex flex-col items-center">
                            <span className="text-[10px] font-bold text-gray-500 mb-1">{driverRanking[1].name.split(' ')[0]}</span>
                            <div className="w-16 h-24 bg-gray-200 rounded-t-xl flex flex-col items-center justify-end pb-2 relative">
                                <span className="text-xl font-black text-gray-400">2</span>
                            </div>
                            <span className="text-[10px] font-bold bg-gray-100 px-2 py-0.5 rounded mt-1 text-gray-600">{driverRanking[1].score}</span>
                        </div>
                    )}
                    {/* 1st Place */}
                    {driverRanking[0] && (
                        <div className="flex flex-col items-center z-10">
                            <Icons.Crown size={24} className="text-yellow-500 mb-1 animate-bounce" />
                            <span className="text-xs font-bold text-gray-800 mb-1">{driverRanking[0].name.split(' ')[0]}</span>
                            <div className="w-20 h-32 bg-gradient-to-b from-yellow-300 to-yellow-500 rounded-t-xl flex flex-col items-center justify-end pb-3 shadow-lg">
                                <span className="text-3xl font-black text-white drop-shadow-md">1</span>
                            </div>
                            <span className="text-xs font-bold bg-yellow-100 border border-yellow-200 px-3 py-0.5 rounded mt-1 text-yellow-800">{driverRanking[0].score} pts</span>
                        </div>
                    )}
                    {/* 3rd Place */}
                    {driverRanking[2] && (
                        <div className="flex flex-col items-center">
                            <span className="text-[10px] font-bold text-gray-500 mb-1">{driverRanking[2].name.split(' ')[0]}</span>
                            <div className="w-16 h-16 bg-orange-200 rounded-t-xl flex flex-col items-center justify-end pb-2">
                                <span className="text-xl font-black text-orange-800/50">3</span>
                            </div>
                            <span className="text-[10px] font-bold bg-orange-50 px-2 py-0.5 rounded mt-1 text-orange-800">{driverRanking[2].score}</span>
                        </div>
                    )}
                </div>

                {/* Remaining List */}
                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-2">
                    {driverRanking.slice(3).map((driver, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg transition-colors border-b border-gray-50 last:border-0 group">
                            <div className="flex items-center gap-3">
                                <span className="text-xs font-bold text-gray-300 w-4 group-hover:text-gray-500">{idx + 4}</span>
                                <span className="text-xs font-semibold text-gray-600 truncate">{driver.name}</span>
                            </div>
                            <span className="text-[10px] font-bold text-gray-400">{driver.score} pts</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Chart 1: Veículo por Operação (Donut) */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm flex flex-col relative h-[360px]">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide w-full text-left mb-2">Veículo por Operação</h3>
                <div className="flex flex-1 items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <PieChart>
                        <Pie
                            data={vehicleByOperation}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                        >
                        {vehicleByOperation.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                        </Pie>
                        <RechartsTooltip content={<CustomTooltip />} />
                        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle">
                            <tspan x="50%" dy="-0.5em" fontSize="24" fontWeight="bold" fill={THEME.dark}>{totalTrips}</tspan>
                            <tspan x="50%" dy="1.2em" fontSize="10" fill={THEME.gray} textAnchor="middle">TOTAL</tspan>
                        </text>
                    </PieChart>
                    </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap justify-center gap-3 mt-2">
                    {vehicleByOperation.map((item, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{backgroundColor: item.color}}></span>
                            <span className="text-[10px] text-gray-500 font-bold">{item.name}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Chart 2: Tipo de Veículo (Donut) */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm flex flex-col relative h-[360px]">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide w-full text-left mb-2">Frota Ativa</h3>
                <div className="flex flex-1 items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <PieChart>
                        <Pie
                            data={vehicleTypeData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={2}
                            dataKey="value"
                            stroke="none"
                        >
                        {vehicleTypeData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                        </Pie>
                        <RechartsTooltip content={<CustomTooltip />} />
                        <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle">
                            <tspan x="50%" dy="-0.5em" fontSize="24" fontWeight="bold" fill={THEME.dark}>{totalTrips}</tspan>
                            <tspan x="50%" dy="1.2em" fontSize="10" fill={THEME.gray} textAnchor="middle">VEÍCULOS</tspan>
                        </text>
                    </PieChart>
                    </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 mt-2 px-4 max-h-[60px] overflow-y-auto custom-scrollbar">
                    {vehicleTypeData.map((item, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{backgroundColor: item.color}}></span>
                            <span className="text-[10px] text-gray-500 font-bold">{item.name}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* NEW: Status Trend Chart (Area) - Improved Colors */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm col-span-1 md:col-span-2 lg:col-span-2 h-[340px]">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide w-full text-left mb-6">Tendência de Gargalos Operacionais</h3>
                <div className="w-full h-[240px]">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <AreaChart data={statusTrendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorPernoite" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={THEME.dark} stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor={THEME.dark} stopOpacity={0}/>
                                </linearGradient>
                                <linearGradient id="colorRetorno" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={THEME.primary} stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor={THEME.primary} stopOpacity={0}/>
                                </linearGradient>
                                <linearGradient id="colorConf" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={THEME.gray} stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor={THEME.gray} stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <XAxis 
                                dataKey="date" 
                                tick={{fontSize: 10, fill: THEME.gray}} 
                                axisLine={false} 
                                tickLine={false} 
                                dy={10}
                            />
                            <YAxis 
                                hide 
                            />
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={THEME.light}/>
                            <RechartsTooltip content={<CustomTooltip />} cursor={{ stroke: THEME.gray, strokeWidth: 1, strokeDasharray: '4 4' }} />
                            <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}/>
                            <Area type="monotone" dataKey="pernoite" stroke={THEME.dark} strokeWidth={2} fillOpacity={1} fill="url(#colorPernoite)" name="Pernoite" stackId="1"/>
                            <Area type="monotone" dataKey="retorno" stroke={THEME.primary} strokeWidth={2} fillOpacity={1} fill="url(#colorRetorno)" name="Retorno" stackId="1"/>
                            <Area type="monotone" dataKey="conferencia" stroke={THEME.gray} strokeWidth={2} fillOpacity={1} fill="url(#colorConf)" name="Conferência" stackId="1"/>
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Chart 3: Status de Ocorrência */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm flex flex-col relative h-[340px]">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide w-full text-left mb-2">Performance de Entrega</h3>
                <div className="flex flex-1 items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <PieChart>
                        <Pie
                            data={issueStatusData}
                            cx="50%"
                            cy="50%"
                            innerRadius={0}
                            outerRadius={80}
                            paddingAngle={2}
                            dataKey="value"
                            stroke="white"
                            strokeWidth={2}
                        >
                        {issueStatusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                        </Pie>
                        <RechartsTooltip content={<CustomTooltip />} />
                    </PieChart>
                    </ResponsiveContainer>
                </div>
                <div className="flex justify-center gap-4 mt-2">
                    {issueStatusData.map((item, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{backgroundColor: item.color}}></span>
                            <span className="text-[10px] text-gray-500 font-bold">{item.name}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Chart 4: Movimentação Peso e Palete (Composed Chart) */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm col-span-1 md:col-span-2 lg:col-span-2">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide w-full text-left mb-6">Volume: Peso vs Paletes</h3>
                <div className="w-full h-[250px]">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <ComposedChart data={weightPalletData} barGap={10}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={THEME.light} />
                            <XAxis dataKey="name" tick={{fontSize: 10, fill: THEME.gray}} axisLine={false} tickLine={false} dy={10} />
                            <YAxis yAxisId="left" orientation="left" stroke={THEME.primary} hide />
                            <YAxis yAxisId="right" orientation="right" stroke={THEME.dark} hide />
                            <RechartsTooltip content={<CustomTooltip />} cursor={{fill: 'transparent'}} />
                            <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                            <Bar yAxisId="left" dataKey="peso" name="Peso (Kg)" fill={THEME.primary} radius={[4, 4, 0, 0]} barSize={30} />
                            <Line yAxisId="right" type="monotone" dataKey="paletes" name="Qtd Paletes" stroke={THEME.dark} strokeWidth={3} dot={{r: 4, fill: THEME.dark}} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Chart 5: Tipo de Cross (Bar Chart Clean) */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm flex flex-col items-center justify-center">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide w-full text-left mb-6">Operações Cross Docking</h3>
                <div className="w-full h-[250px]">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <BarChart data={crossDockingData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={THEME.light} />
                            <XAxis dataKey="name" tick={{fontSize: 10, fill: THEME.gray}} axisLine={false} tickLine={false} interval={0} dy={10} />
                            <RechartsTooltip content={<CustomTooltip />} cursor={{fill: '#f9fafb'}} />
                            <Bar dataKey="value" name="Viagens" radius={[6, 6, 0, 0]} barSize={40}>
                                {crossDockingData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Chart 6: Média Paletes por Veículo */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm col-span-1 md:col-span-3">
                <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wide w-full text-left mb-6">Média de Paletes por Perfil</h3>
                <div className="w-full h-[250px]">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                        <BarChart data={avgPalletsByVehicle} layout="horizontal">
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={THEME.light} />
                            <XAxis dataKey="name" tick={{fontSize: 11, fill: THEME.gray}} axisLine={false} tickLine={false} dy={10} />
                            <YAxis hide />
                            <RechartsTooltip content={<CustomTooltip />} cursor={{fill: '#f9fafb'}} />
                            <Bar dataKey="media" name="Média de Paletes" fill={THEME.success} radius={[6, 6, 6, 6]} barSize={40} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export const App = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'schedule' | 'returns' | 'data'>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  // Using generic history data for charts (mock)
  const [historyData] = useState<HistoryRow[]>(INITIAL_HISTORY_DATA);
  // Using scheduling data for active operations
  const [schedulingData, setSchedulingData] = useState<SchedulingRow[]>(INITIAL_SCHEDULING_DATA);

  return (
    <div className="flex h-screen bg-gray-100 font-sans overflow-hidden selection:bg-lime-accent selection:text-black">
      {/* Sidebar */}
      <div className={`${collapsed ? 'w-20' : 'w-72'} bg-dark-900 text-white transition-all duration-300 flex flex-col justify-between py-6 shadow-2xl z-20`}>
        {/* Logo */}
        <div className={`flex items-center gap-3 px-6 mb-10 ${collapsed ? 'justify-center' : ''}`}>
           <div className="w-10 h-10 bg-lime-accent rounded-xl flex items-center justify-center shadow-lg shadow-lime-accent/20 flex-shrink-0">
              <Icons.Truck size={24} className="text-black" />
           </div>
           {!collapsed && (
               <div className="overflow-hidden">
                  <h1 className="text-xl font-black tracking-tight text-white leading-none">LOGMAM</h1>
                  <span className="text-[10px] font-bold text-gray-500 tracking-[0.2em] uppercase">Transportes</span>
               </div>
           )}
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-4 space-y-2 custom-scrollbar">
           <SidebarItem 
              icon={Icons.Dashboard} 
              label="Dashboard" 
              active={activeTab === 'dashboard'} 
              onClick={() => setActiveTab('dashboard')} 
              collapsed={collapsed}
           />
           <SidebarItem 
              icon={Icons.Schedule} 
              label="Programação" 
              description="Gestão de Viagens"
              active={activeTab === 'schedule'} 
              onClick={() => setActiveTab('schedule')} 
              collapsed={collapsed}
           />
           <SidebarItem 
              icon={Icons.Returns} 
              label="Devoluções" 
              description="Controle de Ocorrências"
              active={activeTab === 'returns'} 
              onClick={() => setActiveTab('returns')} 
              collapsed={collapsed}
           />
           <SidebarItem 
              icon={Icons.Settings} 
              label="Gestão & Cadastros" 
              active={activeTab === 'data'} 
              onClick={() => setActiveTab('data')} 
              collapsed={collapsed}
           />
        </div>

        {/* User Profile */}
        <div className="px-4 mt-4 pt-4 border-t border-gray-800">
            <div className={`flex items-center gap-3 p-2 rounded-xl bg-gray-800/50 ${collapsed ? 'justify-center' : ''}`}>
                <img src={PROFILE_IMAGE} alt="User" className="w-8 h-8 rounded-full border-2 border-gray-700 object-cover" />
                {!collapsed && (
                    <div className="flex flex-col overflow-hidden">
                        <span className="text-sm font-bold text-white truncate">Operador Logístico</span>
                        <span className="text-[10px] text-gray-400">admin@logmam.com.br</span>
                    </div>
                )}
            </div>
            <button 
                onClick={() => setCollapsed(!collapsed)}
                className="w-full mt-4 p-2 flex items-center justify-center text-gray-500 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
            >
                {collapsed ? <Icons.ChevronRight size={20} /> : <Icons.ChevronLeft size={20} />}
            </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full relative overflow-hidden bg-gray-100">
         <div className="flex-1 p-4 md:p-6 overflow-hidden flex gap-6">
            <div className="flex-1 h-full overflow-hidden flex flex-col">
                {activeTab === 'dashboard' && <GeneralDashboard data={historyData} schedulingData={schedulingData} setSchedulingData={setSchedulingData} />}
                {activeTab === 'schedule' && <SchedulingModule data={schedulingData} setData={setSchedulingData} />}
                {activeTab === 'returns' && <ReturnsModule />}
                {activeTab === 'data' && <DataManagementModule />}
            </div>
            
            {/* Veronica Assistant Panel */}
            <div className="w-80 hidden xl:flex flex-col h-full flex-shrink-0 animate-in slide-in-from-right duration-500">
                <VeronicaAssistant historyData={schedulingData} setHistoryData={setSchedulingData} />
            </div>
         </div>
      </div>
    </div>
  );
};
