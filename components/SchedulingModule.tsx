import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Icons } from './Icons';
import { SchedulingRow, DriverData } from '../types';
import { DRIVERS_DATA } from '../data/mockData';

interface SchedulingModuleProps {
  data: SchedulingRow[];
  setData: React.Dispatch<React.SetStateAction<SchedulingRow[]>>;
}

// Interface for the optimized flat structure
interface PlateSuggestion {
    plate: string;
    driverName: string;
    profile: string;
    fullDriverData: DriverData;
}

export const SchedulingModule = ({ data: history, setData: setHistory }: SchedulingModuleProps) => {
  const [activeTab, setActiveTab] = useState<'form' | 'history'>('history');
  
  const [editingRow, setEditingRow] = useState<{ originalIndex?: number, data: SchedulingRow } | null>(null);
  // Bug Fix #2: Using ID (string) instead of index (number) for expansion to persist correctly across filters
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  // Form State for Controlled Inputs
  const [formState, setFormState] = useState<SchedulingRow>({
    date: '', plate: '', fleet: 'FROTA', driver: '', operation: '', client: '',
    deliveryType: 'AGENDADA', profile: 'CARRETA', weightCapacity: '', palletCapacity: '',
    tripNumber: '', cargoType: 'SECA', route: '', smp: '', cte: '', cteDate: '',
    mdfe: '', shipment: '', originInvoice: '', weight: '', occupancyRate: '',
    invoicePallets: '', palletOccupancy: '', vpInvoice: '', currentStatus: 'AG LIBERAÇÃO'
  });

  // Autocomplete State
  const [plateSuggestions, setPlateSuggestions] = useState<PlateSuggestion[]>([]);
  const [showPlateSuggestions, setShowPlateSuggestions] = useState(false);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Bug Fix #3: Optimization - Pre-calculate flat list of plates
  const flatPlatesList = useMemo(() => {
      return DRIVERS_DATA.flatMap(driver => 
          driver.plates.map(plate => ({
              plate: plate,
              driverName: driver.name,
              profile: driver.profile,
              fullDriverData: driver
          }))
      );
  }, []);

  // Helpers for Date Conversion
  const toISO = (dateStr: string) => {
      if (!dateStr) return '';
      if (dateStr.includes('-')) return dateStr; // Already ISO
      const parts = dateStr.split('/');
      if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
      return dateStr;
  };

  const toDisplay = (dateStr: string) => {
      if (!dateStr) return '';
      if (dateStr.includes('/')) return dateStr; // Already Display
      const parts = dateStr.split('-');
      if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
      return dateStr;
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
            setShowPlateSuggestions(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Filter States
  const [selectedClient, setSelectedClient] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(''); // New Status Filter State
  const [searchText, setSearchText] = useState('');

  // Derive unique options for filters from the current history state
  const clientOptions = useMemo(() => {
    return Array.from(new Set(history.map(item => item.client))).filter(Boolean).sort();
  }, [history]);

  const dateOptions = useMemo(() => {
    return Array.from(new Set(history.map(item => item.date))).filter(Boolean).sort();
  }, [history]);

  const statusOptions = useMemo(() => {
    return Array.from(new Set(history.map(item => item.currentStatus || 'AG LIBERAÇÃO'))).filter(Boolean).sort();
  }, [history]);

  // Filter Data Logic
  const filteredData = useMemo(() => {
    return history.filter(row => {
        const matchesClient = selectedClient ? row.client === selectedClient : true;
        const matchesDate = selectedDate ? row.date === selectedDate : true;
        const matchesStatus = selectedStatus ? (row.currentStatus || 'AG LIBERAÇÃO') === selectedStatus : true;
        const matchesSearch = searchText ? (
            row.plate.toLowerCase().includes(searchText.toLowerCase()) || 
            row.route.toLowerCase().includes(searchText.toLowerCase()) ||
            row.driver.toLowerCase().includes(searchText.toLowerCase()) ||
            row.mdfe.includes(searchText)
        ) : true;

        return matchesClient && matchesDate && matchesStatus && matchesSearch;
    });
  }, [history, selectedClient, selectedDate, selectedStatus, searchText]);


  // Helper for conditional styling
  const getOperationBadgeColor = (op: string) => {
    const normalized = op?.trim().toUpperCase() || '';
    if (normalized === 'SC JOHNSON') return 'bg-red-500'; 
    if (normalized === 'MONDELEZ') return 'bg-purple-600'; 
    if (normalized === 'NIVEA') return 'bg-blue-600'; 
    if (normalized === 'BACIO DI LATTE') return 'bg-amber-700';
    return 'bg-gray-600';
  };

  const getDeliveryTypeStyle = (type: string) => {
    const normalized = type?.trim().toUpperCase() || '';
    if (normalized === 'AGENDADA') return 'bg-green-50 text-green-700 border-green-200';
    if (normalized === 'REENTREGA') return 'bg-red-50 text-red-700 border-red-200';
    if (normalized === 'PERNOITE') return 'bg-purple-50 text-purple-700 border-purple-200';
    if (normalized === 'LEAD TIME') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-gray-50 text-gray-600 border-gray-200';
  };
  
  const getOccupancyStyle = (rate: string) => {
      if(!rate) return 'text-gray-700';
      const num = parseInt(rate.replace('%', ''));
      if (!isNaN(num) && num < 50) return 'text-red-500 font-bold';
      return 'text-gray-700';
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { name, value } = e.target;
      
      let newValue = value;
      // Auto-uppercase certain fields
      if (['plate', 'driver', 'operation', 'client', 'route'].includes(name)) {
          newValue = value.toUpperCase();
      }

      setFormState(prev => ({ ...prev, [name]: newValue }));

      // Plate Autocomplete Logic - Optimized
      if (name === 'plate') {
        const query = newValue.trim().toUpperCase();
        if (query.length > 0) { 
            const matches = flatPlatesList
                .filter(item => item.plate.includes(query))
                .slice(0, 8); 
            
            setPlateSuggestions(matches);
            setShowPlateSuggestions(matches.length > 0);
        } else {
            setShowPlateSuggestions(false);
        }
      }
  };

  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      if (name === 'plate') {
          const query = value.trim().toUpperCase();
          if (query.length > 0) {
              const matches = flatPlatesList
                .filter(item => item.plate.includes(query))
                .slice(0, 8);
              setPlateSuggestions(matches);
              setShowPlateSuggestions(matches.length > 0);
          }
      }
  };

  const selectPlate = (item: PlateSuggestion) => {
    setFormState(prev => ({
        ...prev,
        plate: item.plate,
        driver: item.driverName,
        profile: item.profile || 'CARRETA'
    }));
    setShowPlateSuggestions(false);
  };

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    const newEntry: SchedulingRow = {
        ...formState,
        id: Math.random().toString(36).substr(2, 9), // Generate unique ID
        date: toDisplay(formState.date),
        cteDate: toDisplay(formState.cteDate),
        currentStatus: 'AG LIBERAÇÃO' 
    };

    setHistory([newEntry, ...history]);
    
    // Reset form completely
    setFormState({
        date: '', plate: '', fleet: 'FROTA', driver: '', operation: '', client: '',
        deliveryType: 'AGENDADA', profile: 'CARRETA', weightCapacity: '', palletCapacity: '',
        tripNumber: '', cargoType: 'SECA', route: '', smp: '', cte: '', cteDate: '',
        mdfe: '', shipment: '', originInvoice: '', weight: '', occupancyRate: '',
        invoicePallets: '', palletOccupancy: '', vpInvoice: '', currentStatus: 'AG LIBERAÇÃO'
    });
    
    setActiveTab('history');
  };

  const handleDelete = (row: SchedulingRow, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      
      if(window.confirm('Tem certeza que deseja excluir esta programação?')) {
          if (row.id) {
              setHistory(prev => prev.filter(item => item.id !== row.id));
          } else {
              // Fallback to value matching if ID is somehow missing
              setHistory(prev => prev.filter(h => 
                  !(h.plate === row.plate && 
                    h.date === row.date && 
                    h.tripNumber === row.tripNumber &&
                    h.cte === row.cte)
              ));
          }
      }
  };

  const handleEdit = (row: SchedulingRow) => {
    // Create a deep copy and convert dates to ISO for the input field
    const rowData = { ...row };
    rowData.date = toISO(rowData.date);
    rowData.cteDate = toISO(rowData.cteDate);
    
    setEditingRow({ data: rowData });
  };

  // Helper to generate unique ID for rows (fallback)
  const getRowId = (row: SchedulingRow, idx: number) => row.id || `${row.plate}-${row.date}-${row.tripNumber}-${idx}`;

  const toggleDetails = (id: string) => {
      setExpandedRowId(expandedRowId === id ? null : id);
  }

  const handleSaveEdit = (e: React.FormEvent) => {
      e.preventDefault();
      if(editingRow) {
          const newData = history.map(item => {
              if (item.id && editingRow.data.id && item.id === editingRow.data.id) {
                   const saveData = { ...editingRow.data };
                   saveData.date = toDisplay(saveData.date);
                   saveData.cteDate = toDisplay(saveData.cteDate);
                   return saveData;
              }
              // Fallback for items without ID (legacy)
              if (!item.id && !editingRow.data.id && 
                  item.plate === editingRow.data.plate && 
                  item.tripNumber === editingRow.data.tripNumber) {
                   const saveData = { ...editingRow.data };
                   saveData.date = toDisplay(saveData.date);
                   saveData.cteDate = toDisplay(saveData.cteDate);
                   return saveData;
              }
              return item;
          });

          setHistory(newData);
          setEditingRow(null);
      }
  };

  const handleEditChange = (field: keyof SchedulingRow, value: string) => {
      if(editingRow) {
          let finalValue = value;
          // Maintain uppercase consistency
          if (['plate', 'driver', 'operation', 'client', 'route'].includes(field)) {
              finalValue = value.toUpperCase();
          }

          setEditingRow({
              ...editingRow,
              data: { ...editingRow.data, [field]: finalValue }
          });
      }
  };

  // Helper for Detail View Items
  const DetailItem = ({ label, value }: { label: string, value: string | undefined }) => (
      <div className="flex flex-col">
          <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">{label}</span>
          <span className="text-sm font-semibold text-gray-800 break-words">{value || '-'}</span>
      </div>
  );

  return (
    <div className="bg-white rounded-[2rem] p-8 shadow-sm h-full flex flex-col overflow-hidden relative">
      
      {/* Edit Modal - UPDATED STRUCTURE */}
      {editingRow && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
                    <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
                        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                            <Icons.Edit size={24} className="text-lime-accent" />
                            Editar Programação
                        </h3>
                        <button onClick={() => setEditingRow(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                            <Icons.Close size={20} className="text-gray-500" />
                        </button>
                    </div>
                    <form onSubmit={handleSaveEdit} className="space-y-6">
                        
                        {/* Seção 1: Dados Principais */}
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                            <h4 className="text-xs font-bold text-lime-600 uppercase mb-3 flex items-center gap-1">
                                <Icons.Truck size={14} /> Veículo e Rota
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Data</label>
                                    <input type="date" value={editingRow.data.date} onChange={e => handleEditChange('date', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Placa</label>
                                    <input type="text" value={editingRow.data.plate} onChange={e => handleEditChange('plate', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent font-mono" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Frota</label>
                                    <select value={editingRow.data.fleet} onChange={e => handleEditChange('fleet', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent">
                                        <option>FROTA</option>
                                        <option>AGREGADO</option>
                                        <option>TERCEIRO</option>
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Perfil</label>
                                    <select value={editingRow.data.profile} onChange={e => handleEditChange('profile', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent">
                                        <option>CARRETA</option>
                                        <option>TRUCK</option>
                                        <option>TOCO</option>
                                        <option>VUC</option>
                                        <option>3/4 REFRIGERADO</option>
                                        <option>TRUCK REFRIGERADO</option>
                                        <option>CAVALO MECANICO</option>
                                        <option>TRUCK SECA</option>
                                        <option>VUC / BONGO - REFRIGERADA</option>
                                        <option>VAN</option>
                                    </select>
                                </div>
                                <div className="space-y-1 md:col-span-2">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Motorista</label>
                                    <input type="text" value={editingRow.data.driver} onChange={e => handleEditChange('driver', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Operação</label>
                                    <input type="text" value={editingRow.data.operation} onChange={e => handleEditChange('operation', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Cliente</label>
                                    <input type="text" value={editingRow.data.client} onChange={e => handleEditChange('client', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                            </div>
                        </div>

                        {/* Seção 2: Detalhes da Carga */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                             <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Tipo Entrega</label>
                                <select value={editingRow.data.deliveryType} onChange={e => handleEditChange('deliveryType', e.target.value)} className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent">
                                    <option>AGENDADA</option>
                                    <option>REENTREGA</option>
                                    <option>LEAD TIME</option>
                                    <option>DEDICADA</option>
                                    <option>FRACIONADA</option>
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Tipo Carga</label>
                                <select value={editingRow.data.cargoType} onChange={e => handleEditChange('cargoType', e.target.value)} className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent">
                                    <option>SECA</option>
                                    <option>FRIA</option>
                                    <option>CONGELADO</option>
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Nº Viagem</label>
                                <input type="text" value={editingRow.data.tripNumber} onChange={e => handleEditChange('tripNumber', e.target.value)} className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Rota</label>
                                <input type="text" value={editingRow.data.route} onChange={e => handleEditChange('route', e.target.value)} className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                            </div>
                        </div>

                        {/* Seção 3: Capacidade e Métricas */}
                        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Cap. Peso</label>
                                <input type="text" value={editingRow.data.weightCapacity} onChange={e => handleEditChange('weightCapacity', e.target.value)} className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Cap. Palete</label>
                                <input type="text" value={editingRow.data.palletCapacity} onChange={e => handleEditChange('palletCapacity', e.target.value)} className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Peso Total</label>
                                <input type="text" value={editingRow.data.weight} onChange={e => handleEditChange('weight', e.target.value)} className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Ocupação %</label>
                                <input type="text" value={editingRow.data.occupancyRate} onChange={e => handleEditChange('occupancyRate', e.target.value)} className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Paletes NF</label>
                                <input type="text" value={editingRow.data.invoicePallets} onChange={e => handleEditChange('invoicePallets', e.target.value)} className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-gray-500 uppercase">Ocup. Palete</label>
                                <input type="text" value={editingRow.data.palletOccupancy} onChange={e => handleEditChange('palletOccupancy', e.target.value)} className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                            </div>
                        </div>

                        {/* Seção 4: Documentação */}
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                            <h4 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-1">
                                <Icons.FileText size={14} /> Documentação Fiscal
                            </h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">SMP</label>
                                    <input type="text" value={editingRow.data.smp} onChange={e => handleEditChange('smp', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">CTe</label>
                                    <input type="text" value={editingRow.data.cte} onChange={e => handleEditChange('cte', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Data CTe</label>
                                    <input type="date" value={editingRow.data.cteDate} onChange={e => handleEditChange('cteDate', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">MDFe</label>
                                    <input type="text" value={editingRow.data.mdfe} onChange={e => handleEditChange('mdfe', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">Shipment</label>
                                    <input type="text" value={editingRow.data.shipment} onChange={e => handleEditChange('shipment', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">NF Origem</label>
                                    <input type="text" value={editingRow.data.originInvoice} onChange={e => handleEditChange('originInvoice', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-gray-500 uppercase">NF VP</label>
                                    <input type="text" value={editingRow.data.vpInvoice} onChange={e => handleEditChange('vpInvoice', e.target.value)} className="w-full bg-white rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent" />
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 flex justify-end gap-3 border-t border-gray-100 mt-4">
                            <button type="button" onClick={() => setEditingRow(null)} className="px-6 py-3 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-100 transition-colors">Cancelar</button>
                            <button type="submit" className="px-8 py-3 rounded-xl bg-dark-900 text-white text-sm font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-2">
                                <Icons.Check size={18} /> Salvar Alterações
                            </button>
                        </div>
                    </form>
                </div>
            </div>
      )}

      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 border-b border-gray-100 pb-2 flex-shrink-0">
        <div className="mb-4 md:mb-0">
          <h2 className="text-2xl font-bold text-gray-800">Módulo de Programação</h2>
          <p className="text-gray-400 text-sm mt-1">Planejamento de viagens e alocação de veículos</p>
        </div>
        
        <div className="flex bg-gray-100 p-1 rounded-full">
            <button 
                onClick={() => setActiveTab('form')}
                className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 flex items-center gap-2 ${activeTab === 'form' ? 'bg-dark-900 text-white shadow-lg' : 'text-gray-500 hover:text-gray-800'}`}
            >
                <Icons.Schedule size={16} />
                Nova Programação
            </button>
            <button 
                onClick={() => setActiveTab('history')}
                className={`px-6 py-2 rounded-full text-sm font-bold transition-all duration-300 flex items-center gap-2 ${activeTab === 'history' ? 'bg-dark-900 text-white shadow-lg' : 'text-gray-500 hover:text-gray-800'}`}
            >
                <Icons.Report size={16} />
                Histórico
            </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
          
          {/* TAB: FORMULÁRIO */}
          {activeTab === 'form' && (
            <form className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300" onSubmit={handleSave}>
                
                {/* Grupo 1: Dados do Motorista e Frota */}
                <div className="bg-gray-50/50 p-6 rounded-2xl border border-gray-100">
                    <h3 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2 uppercase tracking-wide">
                        <span className="w-1 h-4 bg-lime-accent rounded-full"></span> Veículo e Motorista
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Data</label>
                            <input name="date" type="date" value={formState.date} onChange={handleInputChange} className="w-full bg-white rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-gray-200 text-sm" />
                        </div>
                        <div className="space-y-1 relative" ref={suggestionsRef}>
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Placa</label>
                            <input 
                                name="plate" 
                                type="text" 
                                placeholder="ABC-1234" 
                                value={formState.plate} 
                                onChange={handleInputChange} 
                                onFocus={handleInputFocus}
                                autoComplete="off"
                                className="w-full bg-white rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-gray-200 text-sm uppercase text-center font-medium" 
                            />
                            {/* Autocomplete Dropdown - Improved */}
                            {showPlateSuggestions && (
                                <div className="absolute top-full left-0 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-2xl z-[100] max-h-60 overflow-y-auto">
                                    {plateSuggestions.map((item, idx) => (
                                        <div 
                                            key={`${item.plate}-${idx}`} 
                                            onClick={() => selectPlate(item)}
                                            className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-0 flex justify-between items-center group transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="bg-gray-100 p-2 rounded-lg group-hover:bg-lime-accent group-hover:text-black transition-colors flex-shrink-0">
                                                    <Icons.Truck size={16} className="text-gray-500 group-hover:text-black"/>
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-sm text-gray-800">{item.plate}</span>
                                                    <div className="flex items-center gap-1.5 mt-0.5">
                                                        <span className="text-[10px] font-bold bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded uppercase">{item.profile}</span>
                                                        <span className="text-xs text-gray-500 truncate max-w-[120px]">{item.driverName}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <Icons.ChevronDown size={14} className="-rotate-90 text-gray-300 group-hover:text-lime-600 transition-transform" />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Frota</label>
                            <select name="fleet" value={formState.fleet} onChange={handleInputChange} className="w-full bg-white rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-gray-200 text-sm">
                                <option>FROTA</option>
                                <option>AGREGADO</option>
                                <option>TERCEIRO</option>
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Motorista</label>
                            <input name="driver" type="text" placeholder="Nome Completo" value={formState.driver} onChange={handleInputChange} className="w-full bg-white rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-gray-200 text-sm" />
                        </div>
                    </div>
                </div>

                {/* Grupo 2: Capacidade e Perfil */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="space-y-1">
                         <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Perfil Veículo</label>
                         <select name="profile" value={formState.profile} onChange={handleInputChange} className="w-full bg-gray-50 rounded-xl p-3 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-transparent focus:bg-white transition-all text-sm">
                            <option>CARRETA</option>
                            <option>TRUCK</option>
                            <option>TOCO</option>
                            <option>VUC</option>
                            <option>3/4 REFRIGERADO</option>
                            <option>TRUCK REFRIGERADO</option>
                            <option>CAVALO MECANICO</option>
                            <option>TRUCK SECA</option>
                            <option>VUC / BONGO - REFRIGERADA</option>
                            <option>VAN</option>
                         </select>
                    </div>
                    <div className="space-y-1">
                         <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Capacidade Peso (Kg)</label>
                         <input name="weightCapacity" type="number" placeholder="0" value={formState.weightCapacity} onChange={handleInputChange} className="w-full bg-gray-50 rounded-xl p-3 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-transparent focus:bg-white transition-all text-sm" />
                    </div>
                    <div className="space-y-1">
                         <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Capacidade Palete</label>
                         <input name="palletCapacity" type="number" placeholder="0" value={formState.palletCapacity} onChange={handleInputChange} className="w-full bg-gray-50 rounded-xl p-3 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-transparent focus:bg-white transition-all text-sm" />
                    </div>
                    <div className="space-y-1">
                         <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Tipo de Carga</label>
                         <select name="cargoType" value={formState.cargoType} onChange={handleInputChange} className="w-full bg-gray-50 rounded-xl p-3 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-transparent focus:bg-white transition-all text-sm">
                            <option>SECA</option>
                            <option>FRIA</option>
                            <option>CONGELADO</option>
                         </select>
                    </div>
                </div>

                {/* Grupo 3: Detalhes da Operação e Rota */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Operação</label>
                        <input name="operation" type="text" placeholder="Ex: MONDELEZ" value={formState.operation} onChange={handleInputChange} className="w-full bg-gray-50 rounded-xl p-3 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-transparent focus:bg-white transition-all text-sm" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Cliente</label>
                        <input name="client" type="text" placeholder="Nome do Cliente" value={formState.client} onChange={handleInputChange} className="w-full bg-gray-50 rounded-xl p-3 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-transparent focus:bg-white transition-all text-sm" />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Tipo Entrega</label>
                        <select name="deliveryType" value={formState.deliveryType} onChange={handleInputChange} className="w-full bg-gray-50 rounded-xl p-3 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-transparent focus:bg-white transition-all text-sm">
                            <option>AGENDADA</option>
                            <option>REENTREGA</option>
                            <option>LEAD TIME</option>
                            <option>DEDICADA</option>
                            <option>FRACIONADA</option>
                        </select>
                    </div>
                    
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Viagem</label>
                        <input name="tripNumber" type="text" placeholder="Nº Viagem" value={formState.tripNumber} onChange={handleInputChange} className="w-full bg-gray-50 rounded-xl p-3 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-transparent focus:bg-white transition-all text-sm" />
                    </div>
                    <div className="space-y-1 md:col-span-2">
                        <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Rota</label>
                        <input name="route" type="text" placeholder="Origem x Destino" value={formState.route} onChange={handleInputChange} className="w-full bg-gray-50 rounded-xl p-3 outline-none focus:ring-2 focus:ring-lime-accent/50 text-gray-800 border border-transparent focus:bg-white transition-all text-sm" />
                    </div>
                </div>

                {/* Grupo 4: Métricas da Carga (Dark Card) */}
                <div className="bg-dark-900 p-6 rounded-2xl text-white">
                    <h3 className="text-sm font-bold text-gray-400 mb-4 flex items-center gap-2 uppercase tracking-wide">
                        <Icons.Package size={16} className="text-lime-accent"/> Métricas da Carga e Ocupação
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Peso Total</label>
                            <input name="weight" type="number" step="0.01" placeholder="0.00" value={formState.weight} onChange={handleInputChange} className="w-full bg-gray-800 rounded-lg p-2 outline-none focus:ring-1 focus:ring-lime-accent text-white text-sm border border-gray-700" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Ocupação %</label>
                            <input name="occupancyRate" type="text" placeholder="0%" value={formState.occupancyRate} onChange={handleInputChange} className="w-full bg-gray-800 rounded-lg p-2 outline-none focus:ring-1 focus:ring-lime-accent text-white text-sm border border-gray-700" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Qtde Paletes NF</label>
                            <input name="invoicePallets" type="number" placeholder="0" value={formState.invoicePallets} onChange={handleInputChange} className="w-full bg-gray-800 rounded-lg p-2 outline-none focus:ring-1 focus:ring-lime-accent text-white text-sm border border-gray-700" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Ocupação Palete %</label>
                            <input name="palletOccupancy" type="text" placeholder="0%" value={formState.palletOccupancy} onChange={handleInputChange} className="w-full bg-gray-800 rounded-lg p-2 outline-none focus:ring-1 focus:ring-lime-accent text-white text-sm border border-gray-700" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider text-lime-accent">Shipment/OS</label>
                            <input name="shipment" type="text" placeholder="-" value={formState.shipment} onChange={handleInputChange} className="w-full bg-gray-800 rounded-lg p-2 outline-none focus:ring-1 focus:ring-lime-accent text-white font-bold text-sm border border-lime-900/50" />
                        </div>
                    </div>
                </div>

                {/* Grupo 5: Documentação Fiscal */}
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                    <h3 className="text-sm font-bold text-gray-800 mb-4 flex items-center gap-2 uppercase tracking-wide">
                        <Icons.FileText size={16} className="text-blue-500"/> Documentação Fiscal
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">SMP</label>
                            <input name="smp" type="text" value={formState.smp} onChange={handleInputChange} className="w-full bg-white rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 text-gray-800 border border-gray-200 text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">CTe</label>
                            <input name="cte" type="text" value={formState.cte} onChange={handleInputChange} className="w-full bg-white rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 text-gray-800 border border-gray-200 text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">Data CTe</label>
                            <input name="cteDate" type="date" value={formState.cteDate} onChange={handleInputChange} className="w-full bg-white rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 text-gray-800 border border-gray-200 text-sm" />
                        </div>
                         <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">MDFe</label>
                            <input name="mdfe" type="text" value={formState.mdfe} onChange={handleInputChange} className="w-full bg-white rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 text-gray-800 border border-gray-200 text-sm" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">NF Orig.</label>
                            <input name="originInvoice" type="text" value={formState.originInvoice} onChange={handleInputChange} className="w-full bg-white rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 text-gray-800 border border-gray-200 text-sm" />
                        </div>
                         <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wider ml-1">NF VP</label>
                            <input name="vpInvoice" type="text" value={formState.vpInvoice} onChange={handleInputChange} className="w-full bg-white rounded-xl p-2.5 outline-none focus:ring-2 focus:ring-blue-500/30 text-gray-800 border border-gray-200 text-sm" />
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end items-center gap-4 pt-4 border-t border-gray-100">
                    <button type="button" className="px-6 py-3 rounded-xl text-sm font-bold text-gray-500 hover:bg-gray-100 transition-colors">
                    Limpar
                    </button>
                    <button type="submit" className="px-8 py-3 rounded-xl bg-dark-900 text-white text-sm font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all flex items-center gap-2">
                    <Icons.Schedule size={18} />
                    Salvar Programação
                    </button>
                </div>
            </form>
          )}

          {/* TAB: HISTÓRICO */}
          {activeTab === 'history' && (
              <div className="animate-in fade-in slide-in-from-right-4 duration-300 h-full flex flex-col">
                  {/* Filters / Toolbar */}
                  <div className="flex justify-between items-center mb-4">
                      <div className="flex gap-2">
                         <div className="relative">
                            <select 
                                className="bg-gray-100 text-xs font-bold pl-3 pr-8 py-2 rounded-lg text-gray-600 appearance-none cursor-pointer hover:bg-gray-200 outline-none focus:ring-2 focus:ring-lime-accent"
                                value={selectedClient}
                                onChange={e => setSelectedClient(e.target.value)}
                            >
                                <option value="">Filtro: Todos Clientes</option>
                                {clientOptions.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <Icons.ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                         </div>

                         <div className="relative">
                            <select 
                                className="bg-gray-100 text-xs font-bold pl-3 pr-8 py-2 rounded-lg text-gray-600 appearance-none cursor-pointer hover:bg-gray-200 outline-none focus:ring-2 focus:ring-lime-accent"
                                value={selectedDate}
                                onChange={e => setSelectedDate(e.target.value)}
                            >
                                <option value="">Todas as Datas</option>
                                {dateOptions.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                            <Icons.ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                         </div>

                         <div className="relative">
                            <select 
                                className="bg-gray-100 text-xs font-bold pl-3 pr-8 py-2 rounded-lg text-gray-600 appearance-none cursor-pointer hover:bg-gray-200 outline-none focus:ring-2 focus:ring-lime-accent"
                                value={selectedStatus}
                                onChange={e => setSelectedStatus(e.target.value)}
                            >
                                <option value="">Todos Status</option>
                                {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <Icons.ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                         </div>
                      </div>

                      <div className="bg-white border border-gray-200 rounded-lg p-1 flex items-center px-3 relative">
                          <Icons.Search size={14} className="text-gray-400 mr-2"/>
                          <input 
                              type="text" 
                              placeholder="Buscar Rota, Placa, Motorista..." 
                              className="text-xs outline-none bg-transparent w-48"
                              value={searchText}
                              onChange={e => setSearchText(e.target.value)}
                          />
                      </div>
                  </div>

                  {/* Table Container */}
                  <div className="border border-gray-200 rounded-xl overflow-hidden overflow-x-auto shadow-sm flex-1">
                      <div className="max-h-[600px] overflow-y-auto custom-scrollbar">
                        <table className="w-full text-left border-collapse min-w-[3000px] relative">
                            <thead>
                                <tr className="bg-dark-900 text-white text-[10px] uppercase tracking-wider sticky top-0 z-10">
                                    <th className="p-3 font-bold border-r border-gray-800 text-center w-32 sticky left-0 bg-dark-900 z-10">Ações</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Status</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Data</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Placa</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Frota</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Motorista</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Operação</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Cliente</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Tipo Entrega</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Perfil</th>
                                    <th className="p-3 font-bold border-r border-gray-800 text-center sticky top-0 bg-dark-900">Cap. Peso</th>
                                    <th className="p-3 font-bold border-r border-gray-800 text-center sticky top-0 bg-dark-900">Cap. Palete</th>
                                    <th className="p-3 font-bold border-r border-gray-800 text-center sticky top-0 bg-dark-900">Viagem</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Tipo Carga</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Rota</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">SMP</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">CTe</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Data CTe</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">MDFe</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Shipment</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">NF Orig.</th>
                                    <th className="p-3 font-bold border-r border-gray-800 sticky top-0 bg-dark-900">Peso</th>
                                    <th className="p-3 font-bold border-r border-gray-800 text-center sticky top-0 bg-dark-900">Ocupação</th>
                                    <th className="p-3 font-bold border-r border-gray-800 text-center sticky top-0 bg-dark-900">Qtd. Paletes</th>
                                    <th className="p-3 font-bold border-r border-gray-800 text-center sticky top-0 bg-dark-900">Ocupação Palete</th>
                                    <th className="p-3 font-bold border-gray-800 sticky top-0 bg-dark-900">NF VP</th>
                                </tr>
                            </thead>
                            <tbody className="text-[10px] text-gray-700 font-medium">
                                {filteredData.length > 0 ? filteredData.map((row, index) => {
                                    const rowId = getRowId(row, index);
                                    return (
                                    <React.Fragment key={rowId}>
                                    <tr className={`hover:bg-lime-accent/10 transition-colors border-b border-gray-100 last:border-0 ${expandedRowId === rowId ? 'bg-lime-50/50' : (index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50')}`}>
                                        <td className="p-2 border-r border-gray-100 text-center whitespace-nowrap sticky left-0 bg-white group-hover:bg-lime-50 z-10 flex items-center justify-center gap-2 h-full">
                                            <button onClick={() => toggleDetails(rowId)} className="p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800 rounded-full transition-colors" title={expandedRowId === rowId ? "Recolher Detalhes" : "Ver Detalhes"}>
                                                {expandedRowId === rowId ? <Icons.ChevronUp size={14} /> : <Icons.ChevronDown size={14} />}
                                            </button>
                                            <div className="w-[1px] h-4 bg-gray-200"></div>
                                            <button onClick={() => handleEdit(row)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-full transition-colors" title="Editar">
                                                <Icons.Edit size={14} />
                                            </button>
                                            <button onClick={(e) => handleDelete(row, e)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-full transition-colors" title="Excluir">
                                                <Icons.Delete size={14} />
                                            </button>
                                        </td>
                                        <td className="p-3 border-r border-gray-100 whitespace-nowrap">
                                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                                row.currentStatus === 'PERNOITE' ? 'bg-purple-100 text-purple-700 border border-purple-200' :
                                                row.currentStatus === 'AG DESCARGA' ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' :
                                                row.currentStatus === 'EM CONFERENCIA' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                                                row.currentStatus === 'RETORNO' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                                                row.currentStatus === 'EM ROTA' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                                                row.currentStatus === 'ENTREGUE' ? 'bg-green-100 text-green-700 border border-green-200' :
                                                row.currentStatus === 'AG LIBERAÇÃO' ? 'bg-cyan-100 text-cyan-700 border border-cyan-200' :
                                                row.currentStatus === 'AG CANHOTO' ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' :
                                                'bg-gray-100 text-gray-600 border border-gray-200'
                                            }`}>
                                                {row.currentStatus || 'AG LIBERAÇÃO'}
                                            </span>
                                        </td>
                                        <td className="p-3 border-r border-gray-100 whitespace-nowrap">{row.date}</td>
                                        <td className="p-3 border-r border-gray-100 font-mono font-bold text-black">{row.plate}</td>
                                        <td className="p-3 border-r border-gray-100">
                                            {row.fleet}
                                        </td>
                                        <td className="p-3 border-r border-gray-100 truncate max-w-[150px]">{row.driver}</td>
                                        <td className="p-3 border-r border-gray-100">
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] text-white font-bold ${getOperationBadgeColor(row.operation)}`}>
                                                {row.operation}
                                            </span>
                                        </td>
                                        <td className="p-3 border-r border-gray-100">{row.client}</td>
                                        <td className="p-3 border-r border-gray-100 text-center">
                                            <span className={`px-2 py-1 rounded text-[9px] font-bold border ${getDeliveryTypeStyle(row.deliveryType)}`}>
                                                {row.deliveryType}
                                            </span>
                                        </td>
                                        <td className="p-3 border-r border-gray-100">{row.profile}</td>
                                        <td className="p-3 border-r border-gray-100 text-center">{row.weightCapacity}</td>
                                        <td className="p-3 border-r border-gray-100 text-center">{row.palletCapacity}</td>
                                        <td className="p-3 border-r border-gray-100 text-center">{row.tripNumber}</td>
                                        <td className="p-3 border-r border-gray-100">{row.cargoType}</td>
                                        <td className="p-3 border-r border-gray-100 truncate max-w-[180px]" title={row.route}>{row.route}</td>
                                        <td className="p-3 border-r border-gray-100 font-mono">{row.smp}</td>
                                        <td className="p-3 border-r border-gray-100 font-mono">{row.cte}</td>
                                        <td className="p-3 border-r border-gray-100 font-mono">{row.cteDate}</td>
                                        <td className="p-3 border-r border-gray-100 font-mono">{row.mdfe}</td>
                                        <td className="p-3 border-r border-gray-100 font-mono">{row.shipment}</td>
                                        <td className="p-3 border-r border-gray-100 font-mono">{row.originInvoice}</td>
                                        <td className="p-3 border-r border-gray-100 font-bold text-right">{row.weight}</td>
                                        <td className={`p-3 border-r border-gray-100 text-center ${getOccupancyStyle(row.occupancyRate)}`}>{row.occupancyRate}</td>
                                        <td className="p-3 border-r border-gray-100 text-center">{row.invoicePallets}</td>
                                        <td className="p-3 border-r border-gray-100 text-center font-bold">{row.palletOccupancy}</td>
                                        <td className="p-3 border-gray-100">{row.vpInvoice}</td>
                                    </tr>
                                    {expandedRowId === rowId && (
                                        <tr className="bg-gray-50 border-b border-gray-200 animate-in fade-in duration-200">
                                            <td colSpan={26} className="p-6 sticky left-0 z-0">
                                                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                                                    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
                                                        <Icons.FileText size={18} className="text-lime-accent" />
                                                        <h4 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Detalhes da Viagem</h4>
                                                    </div>
                                                    
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                                                        {/* Coluna 1: Dados Principais */}
                                                        <div className="space-y-3">
                                                            <h5 className="text-xs font-bold text-lime-600 mb-2 border-l-2 border-lime-500 pl-2">Dados Principais</h5>
                                                            <DetailItem label="Status Atual" value={row.currentStatus} />
                                                            <DetailItem label="Data" value={row.date} />
                                                            <DetailItem label="Operação" value={row.operation} />
                                                            <DetailItem label="Cliente" value={row.client} />
                                                        </div>

                                                        {/* Coluna 2: Transporte */}
                                                        <div className="space-y-3">
                                                            <h5 className="text-xs font-bold text-lime-600 mb-2 border-l-2 border-lime-500 pl-2">Transporte</h5>
                                                            <DetailItem label="Placa" value={row.plate} />
                                                            <DetailItem label="Frota" value={row.fleet} />
                                                            <DetailItem label="Motorista" value={row.driver} />
                                                            <DetailItem label="Perfil Veículo" value={row.profile} />
                                                            <DetailItem label="Cap. Peso / Palete" value={`${row.weightCapacity} / ${row.palletCapacity}`} />
                                                        </div>

                                                        {/* Coluna 3: Rota e Carga */}
                                                        <div className="space-y-3">
                                                            <h5 className="text-xs font-bold text-lime-600 mb-2 border-l-2 border-lime-500 pl-2">Rota e Carga</h5>
                                                            <DetailItem label="Rota" value={row.route} />
                                                            <DetailItem label="Nº Viagem" value={row.tripNumber} />
                                                            <DetailItem label="Tipo Entrega" value={row.deliveryType} />
                                                            <DetailItem label="Tipo Carga" value={row.cargoType} />
                                                        </div>

                                                        {/* Coluna 4: Documentação */}
                                                        <div className="space-y-3">
                                                            <h5 className="text-xs font-bold text-lime-600 mb-2 border-l-2 border-lime-500 pl-2">Documentação</h5>
                                                            <DetailItem label="CTe" value={`${row.cte} (${row.cteDate})`} />
                                                            <DetailItem label="MDFe" value={row.mdfe} />
                                                            <DetailItem label="SMP" value={row.smp} />
                                                            <DetailItem label="Shipment" value={row.shipment} />
                                                            <DetailItem label="NF Origem / NF VP" value={`${row.originInvoice} / ${row.vpInvoice}`} />
                                                        </div>

                                                        {/* Coluna 5: Métricas */}
                                                        <div className="space-y-3">
                                                             <h5 className="text-xs font-bold text-lime-600 mb-2 border-l-2 border-lime-500 pl-2">Métricas</h5>
                                                             <DetailItem label="Peso Total" value={row.weight} />
                                                             <DetailItem label="Taxa Ocupação" value={row.occupancyRate} />
                                                             <DetailItem label="Qtd. Paletes" value={row.invoicePallets} />
                                                             <DetailItem label="Ocupação Palete" value={row.palletOccupancy} />
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                    </React.Fragment>
                                )}) : (
                                    <tr>
                                        <td colSpan={25} className="p-8 text-center text-gray-400 italic">
                                            Nenhum registro encontrado com os filtros selecionados.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                      </div>
                  </div>
              </div>
          )}

      </div>
    </div>
  );
};