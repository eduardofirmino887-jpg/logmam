import React, { useState, useMemo, useEffect } from 'react';
import { Icons } from './Icons';
import { DRIVERS_DATA, CLIENTS_DATA } from '../data/mockData';
import { DriverData } from '../types';

// Mapeamento de imagens baseadas no perfil do veículo com fallbacks seguros
const getVehicleImage = (profile?: string) => {
  if (!profile) return "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&q=80&w=600"; // Default Truck
  
  const p = profile.toUpperCase();
  // Atualizado para uma imagem mais próxima de um Scania/Carreta branca moderna
  if (p.includes('CARRETA')) return "https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?auto=format&fit=crop&q=80&w=600"; 
  if (p.includes('CAVALO')) return "https://images.unsplash.com/photo-1591768793355-74d04bb6608f?auto=format&fit=crop&q=80&w=600"; // Cavalo Mecanico White
  if (p.includes('VUC') || p.includes('3/4')) return "https://images.unsplash.com/photo-1586191582118-2742777db702?auto=format&fit=crop&q=80&w=600"; // VUC/3/4
  if (p.includes('VAN')) return "https://images.unsplash.com/photo-1523393952796-01d71329a1b2?auto=format&fit=crop&q=80&w=600"; // Van
  if (p.includes('TOCO')) return "https://images.unsplash.com/photo-1616432043562-3671ea2e5242?auto=format&fit=crop&q=80&w=600"; // Toco
  
  return "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&q=80&w=600"; 
};

// Simulação de status e progresso para visualização rica
const getSimulatedStatus = (name: string) => {
    // Determinístico baseado no nome para não pular a cada render
    const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const statuses = ['On Route', 'Waiting', 'Maintenance', 'On Route'];
    const status = statuses[hash % statuses.length];
    
    return {
        status,
        color: status === 'On Route' ? 'text-green-600' : status === 'Waiting' ? 'text-red-500' : 'text-amber-500',
        dotColor: status === 'On Route' ? 'bg-green-500' : status === 'Waiting' ? 'bg-red-500' : 'bg-amber-500',
        occupancy: 40 + (hash % 60) // 40% to 99%
    };
};

export const DataManagementModule = () => {
  const [activeTab, setActiveTab] = useState('Motoristas');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Local state to manage CRUD operations
  const [localDrivers, setLocalDrivers] = useState<DriverData[]>(DRIVERS_DATA);
  const [editingDriver, setEditingDriver] = useState<DriverData | null>(null);

  // Helper state for the edit form
  const [editForm, setEditForm] = useState<DriverData>({ name: '', profile: '', plates: [] });
  const [newPlateInput, setNewPlateInput] = useState('');

  const filteredDrivers = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return localDrivers;

    return localDrivers.filter(driver => 
        driver.name.toLowerCase().includes(term) ||
        (driver.plates && driver.plates.some(plate => plate.toLowerCase().includes(term)))
    );
  }, [searchTerm, localDrivers]);

  const filteredClients = useMemo(() => {
    return CLIENTS_DATA.filter(client =>
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.neighborhood.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  // CRUD Handlers
  const handleDeleteDriver = (name: string, e: React.MouseEvent) => {
      e.stopPropagation(); 
      if (window.confirm(`Tem certeza que deseja excluir o motorista ${name}?`)) {
          setLocalDrivers(prev => prev.filter(d => d.name !== name));
      }
  };

  const openEditModal = (driver: DriverData, e: React.MouseEvent) => {
      e.stopPropagation();
      setEditingDriver(driver);
      setEditForm({ ...driver, plates: [...(driver.plates || [])] });
      setNewPlateInput('');
  };

  const handleSaveDriver = (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingDriver) return;

      const updatedList = localDrivers.map(d => 
          d.name === editingDriver.name ? editForm : d
      );
      
      setLocalDrivers(updatedList);
      setEditingDriver(null);
  };

  const addPlateToForm = () => {
      if (newPlateInput.trim()) {
          setEditForm(prev => ({
              ...prev,
              plates: [...prev.plates, newPlateInput.toUpperCase().trim()]
          }));
          setNewPlateInput('');
      }
  };

  const removePlateFromForm = (plateToRemove: string) => {
      setEditForm(prev => ({
          ...prev,
          plates: prev.plates.filter(p => p !== plateToRemove)
      }));
  };

  return (
    <div className="bg-white rounded-[2rem] p-6 md:p-8 shadow-sm h-full flex flex-col overflow-hidden relative">
      
      {/* Edit Modal */}
      {editingDriver && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
                <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
                    <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                        <Icons.Edit size={24} className="text-lime-accent" />
                        Editar Veículo/Motorista
                    </h3>
                    <button onClick={() => setEditingDriver(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                        <Icons.Close size={20} className="text-gray-500" />
                    </button>
                </div>
                
                <form onSubmit={handleSaveDriver} className="space-y-4">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-500 uppercase">Nome Motorista</label>
                        <input 
                            type="text" 
                            value={editForm.name} 
                            onChange={e => setEditForm({...editForm, name: e.target.value.toUpperCase()})}
                            className="w-full bg-gray-50 rounded-lg p-3 text-sm text-gray-900 border border-gray-200 outline-none focus:border-lime-accent transition-colors"
                        />
                    </div>
                    
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-gray-500 uppercase">Perfil do Veículo</label>
                        <select 
                            value={editForm.profile} 
                            onChange={e => setEditForm({...editForm, profile: e.target.value})}
                            className="w-full bg-gray-50 rounded-lg p-3 text-sm text-gray-900 border border-gray-200 outline-none focus:border-lime-accent transition-colors"
                        >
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

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase">Placas Vinculadas</label>
                        <div className="flex gap-2">
                            <input 
                                type="text" 
                                placeholder="Nova Placa (ABC-1234)"
                                value={newPlateInput}
                                onChange={e => setNewPlateInput(e.target.value.toUpperCase())}
                                className="flex-1 bg-gray-50 rounded-lg p-2 text-sm text-gray-900 border border-gray-200 outline-none focus:border-lime-accent text-center font-mono uppercase"
                            />
                            <button type="button" onClick={addPlateToForm} className="bg-lime-100 text-lime-700 px-4 rounded-lg font-bold hover:bg-lime-200 transition-colors">
                                <Icons.Check size={18} />
                            </button>
                        </div>
                        
                        <div className="bg-gray-50 p-2 rounded-lg max-h-32 overflow-y-auto border border-gray-100">
                            {editForm.plates && editForm.plates.length > 0 ? editForm.plates.map(plate => (
                                <div key={plate} className="flex justify-between items-center bg-white p-2 rounded shadow-sm mb-2 last:mb-0">
                                    <span className="font-mono text-sm font-bold text-gray-700">{plate}</span>
                                    <button 
                                        type="button" 
                                        onClick={() => removePlateFromForm(plate)}
                                        className="text-red-500 hover:bg-red-50 p-1.5 rounded transition-colors"
                                    >
                                        <Icons.Delete size={14} />
                                    </button>
                                </div>
                            )) : (
                                <p className="text-xs text-gray-400 text-center py-2">Nenhuma placa cadastrada</p>
                            )}
                        </div>
                    </div>

                    <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                        <button type="button" onClick={() => setEditingDriver(null)} className="px-4 py-2 rounded-lg text-sm font-bold text-gray-500 hover:bg-gray-100 transition-colors">Cancelar</button>
                        <button type="submit" className="px-6 py-2 rounded-lg bg-dark-900 text-white text-sm font-bold shadow-lg flex items-center gap-2 hover:bg-black transition-colors">
                            <Icons.Save size={16} /> Salvar
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Header Area */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 border-b border-gray-100 pb-4 flex-shrink-0 gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-800 tracking-tight">Gestão e <span className="text-lime-accent">Cadastros</span></h2>
          <p className="text-gray-400 text-sm font-medium mt-1">Central de cadastros operacionais</p>
        </div>
        
        <div className="flex gap-2">
            <button 
                onClick={() => { setActiveTab('Motoristas'); setSearchTerm(''); }}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 flex items-center gap-2 ${activeTab === 'Motoristas' ? 'bg-dark-900 text-white shadow-lg scale-105' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}
            >
                <Icons.Truck size={18} />
                Veículos
            </button>
            <button 
                onClick={() => { setActiveTab('Clientes'); setSearchTerm(''); }}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 flex items-center gap-2 ${activeTab === 'Clientes' ? 'bg-dark-900 text-white shadow-lg scale-105' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}
            >
                <Icons.User size={18} />
                Clientes
            </button>
        </div>
      </div>

      {activeTab === 'Motoristas' && (
        <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
           
           {/* Tracking Filter Toolbar */}
           <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center w-full lg:w-auto">
                 <div className="flex gap-2">
                    <button className="px-3 py-1.5 rounded-lg bg-lime-accent/10 text-lime-700 text-xs font-bold border border-lime-accent/20 hover:bg-lime-accent/20 transition-colors">
                        Active <span className="bg-lime-500 text-white px-1.5 rounded-md ml-1">{Math.floor(filteredDrivers.length * 0.8)}</span>
                    </button>
                    <button className="px-3 py-1.5 rounded-lg bg-gray-50 text-gray-500 text-xs font-bold border border-gray-200 hover:bg-gray-100 transition-colors">
                        Inactive <span className="bg-gray-400 text-white px-1.5 rounded-md ml-1">{Math.ceil(filteredDrivers.length * 0.2)}</span>
                    </button>
                    <button className="px-3 py-1.5 rounded-lg bg-dark-900 text-white text-xs font-bold shadow-md">
                        All <span className="text-gray-400 ml-1">{filteredDrivers.length}</span>
                    </button>
                 </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3 flex items-center px-4 w-full lg:w-96 focus-within:ring-2 focus-within:ring-lime-accent/50 transition-all shadow-sm">
                  <Icons.Search size={20} className="text-gray-400 mr-3"/>
                  <input 
                      type="text" 
                      placeholder="Buscar por placa, motorista ou perfil..." 
                      className="text-sm outline-none bg-transparent w-full font-semibold text-gray-700 placeholder-gray-400"
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                  />
              </div>
           </div>

           {/* Grid Cards View - Tracking Style */}
           <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 pb-4">
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredDrivers.map((driver) => {
                  const { status, color, dotColor, occupancy } = getSimulatedStatus(driver.name);
                  
                  return (
                    <div key={driver.name} className="bg-white border border-gray-100 rounded-[1.5rem] p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group flex flex-col relative">
                      
                      {/* Card Header */}
                      <div className="flex justify-between items-start mb-4">
                          <div className="flex flex-col">
                              <span className="font-mono text-xl font-black text-gray-800 tracking-tighter">
                                  {driver.plates && driver.plates.length > 0 ? driver.plates[0] : 'S/ PLACA'}
                              </span>
                              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">
                                  {driver.profile || 'VEÍCULO'}
                              </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                               <div className={`w-2 h-2 rounded-full ${dotColor} animate-pulse`}></div>
                               <span className={`text-[11px] font-bold ${color}`}>{status}</span>
                          </div>
                      </div>

                      {/* Vehicle Visualization */}
                      <div className="relative w-full h-40 rounded-2xl mb-5 overflow-hidden group-hover:shadow-md transition-all duration-300 bg-gray-50">
                          <img 
                            src={getVehicleImage(driver.profile)} 
                            alt={driver.profile}
                            className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                            loading="lazy"
                          />
                          {/* Overlay Gradient */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60"></div>
                          
                          {/* Driver Info Overlay */}
                          <div className="absolute bottom-0 left-0 w-full p-3 flex items-center justify-between">
                             <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md border border-white/40 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                                    {driver.name.substring(0, 1)}
                                </div>
                                <span className="text-white text-xs font-bold shadow-black/50 drop-shadow-md truncate max-w-[120px]">
                                    {driver.name.split(' ')[0]}
                                </span>
                             </div>
                             {driver.plates && driver.plates.length > 1 && (
                                <span className="bg-white/20 backdrop-blur-md text-white text-[9px] font-bold px-1.5 py-0.5 rounded border border-white/30">
                                    +{driver.plates.length - 1}
                                </span>
                             )}
                          </div>
                      </div>

                      {/* Stats / Progress */}
                      <div className="mb-5">
                          <div className="flex justify-between items-end mb-1">
                              <span className="text-[10px] font-bold text-gray-400 uppercase">Capacidade Atual</span>
                              <span className="text-xs font-black text-gray-800">{occupancy}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all duration-1000 ${occupancy > 80 ? 'bg-red-500' : occupancy > 50 ? 'bg-lime-accent' : 'bg-blue-500'}`} 
                                style={{ width: `${occupancy}%` }}
                              ></div>
                          </div>
                      </div>

                      {/* Actions Footer */}
                      <div className="flex gap-3 mt-auto">
                          <button 
                            className="flex-1 py-2.5 rounded-xl bg-gray-50 text-gray-600 text-xs font-bold hover:bg-dark-900 hover:text-white transition-all flex items-center justify-center gap-2 group/btn"
                            onClick={(e) => { e.stopPropagation(); alert(`Simulando chamada para ${driver.name}`); }}
                          >
                              <Icons.Mic size={14} className="group-hover/btn:scale-110 transition-transform"/> Chamar
                          </button>
                          <button 
                            onClick={(e) => openEditModal(driver, e)}
                            className="px-4 py-2.5 rounded-xl bg-lime-accent/10 text-lime-700 hover:bg-lime-accent hover:text-black transition-colors"
                            title="Editar"
                          >
                              <Icons.Edit size={16} />
                          </button>
                          <button 
                            onClick={(e) => handleDeleteDriver(driver.name, e)}
                            className="px-4 py-2.5 rounded-xl bg-red-50 text-red-500 hover:bg-red-100 transition-colors"
                            title="Excluir"
                          >
                              <Icons.Delete size={16} />
                          </button>
                      </div>

                    </div>
                  );
                })}
             </div>
           </div>
        </div>
      )}

      {activeTab === 'Clientes' && (
         <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300">
             <div className="flex justify-between items-center mb-6">
                <div className="bg-gray-100 px-4 py-2 rounded-xl text-sm font-bold text-gray-600">
                   Total de Clientes: <span className="text-black ml-1">{filteredClients.length}</span>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-2xl p-2.5 flex items-center px-4 w-64 focus-within:ring-2 focus-within:ring-lime-accent/50 transition-all">
                    <Icons.Search size={18} className="text-gray-400 mr-2"/>
                    <input 
                        type="text" 
                        placeholder="Buscar cliente..." 
                        className="text-sm outline-none bg-transparent w-full font-medium"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
             </div>
             
             <div className="flex-1 overflow-auto custom-scrollbar border border-gray-100 rounded-2xl shadow-sm bg-white">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-gray-50 text-gray-500 sticky top-0 z-10">
                        <tr>
                            <th className="p-5 text-xs font-bold uppercase tracking-wider border-b border-gray-200">Destinatário</th>
                            <th className="p-5 text-xs font-bold uppercase tracking-wider border-b border-gray-200">Bairro</th>
                            <th className="p-5 text-xs font-bold uppercase tracking-wider border-b border-gray-200">Município</th>
                        </tr>
                    </thead>
                    <tbody className="text-sm text-gray-700 font-medium">
                        {filteredClients.map((client, index) => (
                            <tr key={index} className="hover:bg-lime-50/50 border-b border-gray-50 transition-colors group">
                                <td className="p-5 group-hover:text-black transition-colors">{client.name}</td>
                                <td className="p-5 text-gray-500">{client.neighborhood}</td>
                                <td className="p-5 font-bold text-gray-800">{client.city}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
             </div>
         </div>
      )}
    </div>
  );
};