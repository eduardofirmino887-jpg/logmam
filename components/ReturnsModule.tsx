import React, { useState, useMemo } from 'react';
import { Icons } from './Icons';
import { ReturnRow } from '../types';

// Helper to convert CSV headers to camelCase keys
const toCamelCase = (str: string): string => {
  return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "") // Remove accents
    .replace(/[^a-zA-Z0-9]+(.)?/g, (match, chr) => chr ? chr.toUpperCase() : '').replace(/^./, (match) => match.toLowerCase());
};

const LABEL_MAP: Record<string, string> = {
  data: 'Data',
  placaVeiculo: 'Placa do Veículo',
  nomeMotorista: 'Nome do Motorista',
  cpfMotorista: 'CPF',
  numeroNF: 'Nota Fiscal',
  numeroNFD: 'NFD',
  qtdVolumes: 'Qtd. Volumes',
  qtdPaletes: 'Qtd. Paletes',
  destinatario: 'Destinatário',
  responsabilidade: 'Responsabilidade',
  motivoOcorrencia: 'Motivo Ocorrência',
  observacoes: 'Observações'
};

const EXPECTED_HEADERS = [
  'data', 'placadoveiculo', 'nomedomotorista', 'cpfdomotorista', 
  'numerodanf', 'numerodonfd', 'qtdvolumes', 'qtdpaletes', 
  'destinatario', 'responsabilidade', 'motivodaocorrencia', 'observacoes'
];

export const ReturnsModule = () => {
  const [data, setData] = useState<ReturnRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReason, setSelectedReason] = useState('');
  const [editingRow, setEditingRow] = useState<{ id?: string, index?: number, data: ReturnRow } | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    setError(null);
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      setError('Tipo de arquivo inválido. Por favor, selecione um arquivo .csv');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      try {
        const lines = text.split(/\r\n|\n/).filter(line => line.trim() !== '');
        if (lines.length < 2) {
          throw new Error("Arquivo CSV vazio ou inválido.");
        }
        
        const headerLine = lines[0];
        
        // Bug Fix #4: Auto-detect delimiter
        let delimiter = '\t';
        if (headerLine.includes('\t')) delimiter = '\t';
        else if (headerLine.includes(';')) delimiter = ';';
        else if (headerLine.includes(',')) delimiter = ',';

        const headers = headerLine.split(delimiter).map(h => h.trim().replace(/^"|"$/g, ''));

        // Bug Fix #5: Normalize headers for comparison (Case Insensitive)
        const normalizedHeaders = headers.map(h => toCamelCase(h.toLowerCase()));
        
        const headerMap = headers.reduce((acc, header, index) => {
          acc[toCamelCase(header)] = index;
          return acc;
        }, {} as Record<string, number>);

        const parsedData: ReturnRow[] = [];
        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(delimiter).map(val => val.trim().replace(/^"|"$/g, ''));
          
          if (values.length < 2) continue; // Skip empty rows

          const row: any = {};
          
          if (Object.keys(headerMap).length > 0) {
             for (const key in headerMap) {
                 row[key] = values[headerMap[key]]?.trim() || '';
             }
          } else {
             // Fallback mapping
             row.data = values[0];
             row.placaVeiculo = values[1];
             row.nomeMotorista = values[2];
             row.cpfMotorista = values[3];
             row.numeroNF = values[4];
             row.numeroNFD = values[5];
             row.qtdVolumes = values[6];
             row.qtdPaletes = values[7];
             row.destinatario = values[8];
             row.responsabilidade = values[9];
             row.motivoOcorrencia = values[10];
             row.observacoes = values[11];
          }
          // Assign unique ID for deletion
          row.id = Math.random().toString(36).substr(2, 9);
          parsedData.push(row as ReturnRow);
        }
        setData(parsedData);
      } catch (err: any) {
        setError(err.message || 'Ocorreu um erro ao processar o arquivo.');
        setData([]);
      }
    };
    reader.readAsText(file, 'UTF-8');
  };

  // Get unique reasons for the dropdown
  const uniqueReasons = useMemo(() => {
    const reasons = new Set(data.map(row => row.motivoOcorrencia).filter(Boolean));
    return Array.from(reasons).sort();
  }, [data]);

  const filteredData = useMemo(() => {
    return data.filter(row => {
      // Filter by Search Query
      const matchesSearch = !searchQuery || Object.values(row).some(value =>
        String(value).toLowerCase().includes(searchQuery.toLowerCase())
      );

      // Filter by Selected Reason
      const matchesReason = !selectedReason || row.motivoOcorrencia === selectedReason;

      return matchesSearch && matchesReason;
    });
  }, [data, searchQuery, selectedReason]);
  
  const resetState = () => {
      setData([]);
      setError(null);
      setSearchQuery('');
      setSelectedReason('');
  }

  const handleDelete = (row: ReturnRow) => {
      if(window.confirm('Tem certeza que deseja excluir este registro de devolução?')) {
          if (row.id) {
            setData(prev => prev.filter(item => item.id !== row.id));
          } else {
            // Fallback for old data without ID (unlikely in new flow but safe)
            setData(prev => prev.filter(item => item !== row));
          }
      }
  }

  const handleEdit = (row: ReturnRow) => {
      setEditingRow({ data: { ...row } });
  }

  const handleSaveEdit = (e: React.FormEvent) => {
      e.preventDefault();
      if(editingRow) {
          const newData = data.map(item => {
             if (item.id && editingRow.data.id && item.id === editingRow.data.id) {
                 return editingRow.data;
             }
             return item;
          });
          setData(newData);
          setEditingRow(null);
      }
  }
  
  const handleEditChange = (field: keyof ReturnRow, value: string) => {
      if(editingRow) {
          setEditingRow({
              ...editingRow,
              data: { ...editingRow.data, [field]: value }
          });
      }
  }

  if (data.length === 0) {
    return (
        <div className="bg-white rounded-[2rem] p-8 shadow-sm h-full flex flex-col items-center justify-center text-center">
            <h2 className="text-2xl font-bold text-gray-800">Módulo de Devoluções</h2>
            <p className="text-gray-400 text-sm mt-1 mb-8">Importe e visualize os dados de ocorrências de devolução.</p>
            
            <label htmlFor="csv-upload" className="relative w-full max-w-lg cursor-pointer">
                <div className="border-2 border-dashed border-gray-300 rounded-2xl p-8 hover:bg-gray-50 transition-colors group">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-lime-accent transition-colors">
                        <Icons.Refund size={32} className="text-gray-500 group-hover:text-black transition-colors" />
                    </div>
                    <h4 className="font-bold text-gray-700">Importar Planilha de Devoluções</h4>
                    <p className="text-xs text-gray-400 mt-1">Arraste o arquivo .csv ou clique aqui para selecionar</p>
                </div>
                <input id="csv-upload" type="file" className="opacity-0 absolute inset-0 w-full h-full" accept=".csv" onChange={handleFileChange} />
            </label>
            
            {error && (
                <div className="mt-6 bg-red-100 border border-red-300 text-red-700 px-4 py-3 rounded-xl text-sm max-w-lg w-full">
                    <p><span className="font-bold">Erro:</span> {error}</p>
                </div>
            )}
        </div>
    );
  }

  return (
    <div className="bg-white rounded-[2rem] p-8 shadow-sm h-full flex flex-col overflow-hidden relative">
        {/* Edit Modal */}
        {editingRow && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
                    <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
                        <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                            <Icons.Edit size={24} className="text-lime-accent" />
                            Editar Devolução
                        </h3>
                        <button onClick={() => setEditingRow(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                            <Icons.Close size={20} className="text-gray-500" />
                        </button>
                    </div>
                    <form onSubmit={handleSaveEdit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Object.keys(editingRow.data).map((key) => {
                                // Skip ID field in form
                                if (key === 'id') return null;
                                const label = LABEL_MAP[key] || key;
                                
                                return (
                                    <div key={key} className="space-y-1">
                                        <label className="text-xs font-bold text-gray-500 uppercase">{label}</label>
                                        <input 
                                            type="text"
                                            value={(editingRow.data as any)[key]}
                                            onChange={(e) => handleEditChange(key as keyof ReturnRow, e.target.value)}
                                            className="w-full bg-gray-50 rounded-lg p-2 text-sm border border-gray-200 outline-none focus:border-lime-accent text-gray-900"
                                        />
                                    </div>
                                )
                            })}
                            <div className="md:col-span-2 pt-4 flex justify-end gap-3 border-t border-gray-100 mt-4">
                                <button type="button" onClick={() => setEditingRow(null)} className="px-4 py-2 rounded-lg text-sm font-bold text-gray-500 hover:bg-gray-100">Cancelar</button>
                                <button type="submit" className="px-6 py-2 rounded-lg bg-dark-900 text-white text-sm font-bold shadow-lg flex items-center gap-2">
                                    <Icons.Check size={16} /> Salvar Alterações
                                </button>
                            </div>
                    </form>
                </div>
            </div>
        )}

        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-6 border-b border-gray-100 pb-4 flex-shrink-0 gap-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Devoluções</h2>
              <p className="text-gray-400 text-sm mt-1">Registros importados do sistema <span className="bg-gray-100 px-2 py-0.5 rounded-full text-xs font-bold text-gray-600">{filteredData.length} registros</span></p>
            </div>
            
            <div className="flex flex-col md:flex-row items-center gap-3 w-full xl:w-auto">
               
               {/* Reason Filter Dropdown */}
               <div className="relative w-full md:w-auto">
                  <select
                    value={selectedReason}
                    onChange={(e) => setSelectedReason(e.target.value)}
                    className="w-full md:w-56 bg-gray-50 border border-gray-200 rounded-xl py-2.5 pl-4 pr-10 text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-lime-accent/50 appearance-none cursor-pointer transition-all hover:bg-gray-100"
                  >
                    <option value="">Todos os Motivos</option>
                    {uniqueReasons.map(reason => (
                        <option key={reason} value={reason}>{reason}</option>
                    ))}
                  </select>
                  <Icons.ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
               </div>

               <div className="bg-gray-50 border border-gray-200 rounded-xl p-2.5 flex items-center px-4 w-full md:w-64 focus-within:ring-2 focus-within:ring-lime-accent/50 transition-all">
                  <Icons.Search size={16} className="text-gray-400 mr-2"/>
                  <input 
                      type="text" 
                      placeholder="Buscar NF, Motorista..." 
                      className="text-sm outline-none bg-transparent w-full font-medium"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                  />
               </div>
               
               <button 
                  onClick={resetState}
                  className="px-4 py-2.5 rounded-xl text-sm font-bold bg-red-50 text-red-600 hover:bg-red-100 transition-colors flex items-center gap-2 whitespace-nowrap w-full md:w-auto justify-center"
                >
                  <Icons.Delete size={16} />
                  Limpar
                </button>
            </div>
        </div>

        <div className="flex-1 overflow-auto custom-scrollbar border border-gray-200 rounded-xl shadow-inner">
           <table className="w-full text-left border-collapse whitespace-nowrap">
             <thead className="bg-dark-900 text-white sticky top-0 z-10">
                <tr>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800 text-center w-24 sticky left-0 bg-dark-900">Ações</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800">Data</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800">Placa</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800">Motorista</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800">CPF</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800">NF</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800">NFD</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800 text-center">Vol.</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800 text-center">Paletes</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800">Destinatário</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800">Responsabilidade</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider border-r border-gray-800">Motivo</th>
                   <th className="p-3 text-[10px] font-bold uppercase tracking-wider">Observações</th>
                </tr>
             </thead>
             <tbody className="text-xs text-gray-700 font-medium bg-white">
                {filteredData.map((row, index) => (
                    <tr key={row.id || index} className="hover:bg-lime-50 border-b border-gray-100 transition-colors">
                        <td className="p-2 border-r border-gray-100 text-center sticky left-0 bg-white group-hover:bg-lime-50 z-10 flex items-center justify-center gap-2">
                             <button onClick={() => handleEdit(row)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-full transition-colors" title="Editar">
                                 <Icons.Edit size={14} />
                             </button>
                             <button onClick={() => handleDelete(row)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-full transition-colors" title="Excluir">
                                 <Icons.Delete size={14} />
                             </button>
                        </td>
                        <td className="p-3 border-r border-gray-100">{row.data}</td>
                        <td className="p-3 border-r border-gray-100 font-bold">{row.placaVeiculo}</td>
                        <td className="p-3 border-r border-gray-100">{row.nomeMotorista}</td>
                        <td className="p-3 border-r border-gray-100 font-mono">{row.cpfMotorista}</td>
                        <td className="p-3 border-r border-gray-100 font-mono">{row.numeroNF}</td>
                        <td className="p-3 border-r border-gray-100 font-mono">{row.numeroNFD}</td>
                        <td className="p-3 border-r border-gray-100 text-center">{row.qtdVolumes}</td>
                        <td className="p-3 border-r border-gray-100 text-center">{row.qtdPaletes}</td>
                        <td className="p-3 border-r border-gray-100 truncate max-w-[150px]" title={row.destinatario}>{row.destinatario}</td>
                        <td className="p-3 border-r border-gray-100">{row.responsabilidade}</td>
                        <td className="p-3 border-r border-gray-100">
                            {row.motivoOcorrencia && (
                                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-gray-100 text-gray-700 border border-gray-200">
                                    {row.motivoOcorrencia}
                                </span>
                            )}
                        </td>
                        <td className="p-3 truncate max-w-[200px]" title={row.observacoes}>{row.observacoes}</td>
                    </tr>
                ))}
             </tbody>
           </table>
        </div>
    </div>
  );
};