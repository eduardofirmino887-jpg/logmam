import React from 'react';
import { 
  LayoutDashboard, 
  BarChart2, 
  ShoppingCart, 
  FileText, 
  Settings, 
  LogOut, 
  Search, 
  Bell, 
  MessageSquare, 
  ChevronDown,
  ChevronUp,      // For collapsing details
  ChevronLeft,    // New: For collapsing sidebar
  ChevronRight,   // New: For expanding sidebar
  DollarSign, 
  TrendingUp, 
  Users,
  Inbox,          // For Recebimento
  Warehouse,      // For Armazenamento
  CalendarDays,   // For Programação
  MonitorPlay,    // For Monitoramento
  RotateCcw,      // For Retornos
  PackageX,       // For Devolução
  Layers,         // For Palete+Stretch
  Wrench,         // For Equipamentos
  Truck,          // For Carretas
  PackageCheck,   // For Entregas Realizadas
  Package,        // Generic Package
  PieChart,       // For Dashboard Geral
  Mic,            // For Audio Input
  Globe,           // For 3D Map View
  Pencil,         // Edit
  Trash2,         // Delete
  X,              // Close
  Save,           // Save
  Check,          // Check
  Award,          // Ranking
  Crown,          // Top 1
  Medal,          // Top 2/3
  Star            // Score
} from 'lucide-react';

export const Icons = {
  Dashboard: LayoutDashboard,
  Leaderboard: BarChart2,
  Order: ShoppingCart,
  Report: FileText,
  FileText: FileText,
  Settings: Settings,
  SignOut: LogOut,
  Search: Search,
  Notification: Bell,
  Chat: MessageSquare,
  ChevronDown: ChevronDown,
  ChevronUp: ChevronUp,
  ChevronLeft: ChevronLeft,
  ChevronRight: ChevronRight,
  Dollar: DollarSign,
  Trend: TrendingUp,
  User: Users,
  // Logistics Icons
  GeneralDashboard: PieChart,
  Receiving: Inbox,
  Storage: Warehouse,
  Schedule: CalendarDays,
  Monitoring: MonitorPlay,
  Returns: RotateCcw,
  Refund: PackageX,
  Pallet: Layers,
  Equipment: Wrench,
  Truck: Truck,
  Delivery: PackageCheck,
  Package: Package,
  Mic: Mic,
  Globe: Globe,
  Edit: Pencil,
  Delete: Trash2,
  Close: X,
  Save: Save,
  Check: Check,
  Award: Award,
  Crown: Crown,
  Medal: Medal,
  Star: Star,
  // Exposed for specific usage in WorldMap and others
  CalendarDays: CalendarDays,
  PieChart: PieChart
};