export interface SalesData {
  name: string;
  sales: number;
  buyers: number;
  amt: number;
}

export interface Product {
  id: number;
  name: string;
  popularity: number; // 0-100
  sales: string;
}

export interface Metric {
  label: string;
  value: string;
  trend: string; // e.g., "+20% from last month"
  iconType: 'dollar' | 'cart' | 'user';
}

export interface HistoryRow {
  month: string;
  mdfe: string;
  date: string;
  finished: string;
  driver: string;
  plate: string;
  trailer: string;
  type: string;
  client: string;
  cte: number;
  pallets: number;
  dry: number | string;
  chilled: number | string;
  total_plts: number;
  invoice: string;
  weight: string;
  checker: string;
  origin: string;
  issue: string;
  anomaly: string;
  cross: string;
}

export interface ReturnRow {
  id?: string;
  data: string;
  placaVeiculo: string;
  nomeMotorista: string;
  cpfMotorista: string;
  numeroNF: string;
  numeroNFD: string;
  qtdVolumes: string;
  qtdPaletes: string;
  destinatario: string;
  responsabilidade: string;
  motivoOcorrencia: string;
  observacoes: string;
}

export interface StatusChange {
  status: string;
  timestamp: string;
}

export interface SchedulingRow {
  id?: string;
  date: string;
  plate: string;
  fleet: string;
  driver: string;
  operation: string;
  client: string;
  deliveryType: string;
  profile: string;
  weightCapacity: string;
  palletCapacity: string;
  tripNumber: string;
  cargoType: string;
  route: string;
  smp: string;
  cte: string;
  cteDate: string;
  mdfe: string;
  shipment: string;
  originInvoice: string;
  weight: string;
  occupancyRate: string;
  invoicePallets: string;
  palletOccupancy: string;
  vpInvoice: string;
  currentStatus?: string; // New field for real-time status monitoring
  statusHistory?: StatusChange[]; // Log of status changes with timestamps
  returnReason?: string; // Motivo da Ocorrência (Mondelez)
  returnAnalysis?: string; // Análise do Motivo
  
  // Novos campos solicitados
  sdpc?: string;
  tpn?: string;
  defect?: string;
  mediumType?: string; // Tipo Médio
  origin?: string;
  infp?: string;

  // Validações Booleanas (Sim/Não)
  crane?: boolean; // Munck
  lowAvailability?: boolean; // Baixa disponibilidade no app
  staggeredPayment?: boolean; // Pagamento escalonado

  // Validações de encerramento existentes
  validationCanhoto?: boolean;
  validationRecibo?: boolean;
  validationApp?: boolean;
  validationSmp?: boolean;
}

export interface DriverData {
  name: string;
  plates: string[];
  profile: string;
}

export interface ClientData {
  name: string;
  neighborhood: string;
  city: string;
}