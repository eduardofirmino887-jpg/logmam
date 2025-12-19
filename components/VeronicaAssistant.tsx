import React, { useState, useRef, useEffect } from 'react';
import { Icons } from './Icons';
import { SchedulingRow } from '../types';
import { continueVeronicaChat, ChatMessage, tools } from '../services/geminiService';
import { GoogleGenAI, Modality, LiveServerMessage, Blob } from "@google/genai";

// --- Audio Utility Functions ---
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function createBlob(data: Float32Array): Blob {
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

interface VeronicaAssistantProps {
  historyData: SchedulingRow[];
  setHistoryData: React.Dispatch<React.SetStateAction<SchedulingRow[]>>;
}

export const VeronicaAssistant = ({ historyData, setHistoryData }: VeronicaAssistantProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasGreeted = useRef(false);
  
  // Refs for audio handling
  const ai = useRef(new GoogleGenAI({ apiKey: process.env.API_KEY || '' })).current;
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const sourcesRef = useRef(new Set<AudioBufferSourceNode>()).current;
  const nextStartTimeRef = useRef(0);
  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  // Initial Greeting Logic
  useEffect(() => {
      if (!hasGreeted.current && messages.length === 0) {
          hasGreeted.current = true;
          const timeOfDay = new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite';
          const greeting: ChatMessage = {
              role: 'model',
              parts: [{ text: `${timeOfDay}! ☀️ Eu sou a Veronica, sua assistente da Logmam RJ.\n\nEstou conectada a todo o sistema. Posso ajudar a lançar viagens, alterar status, excluir registros ou apenas monitorar a frota para você.\n\nO que vamos fazer agora? 😊` }]
          };
          setMessages([greeting]);
      }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if(isListening) {
        stopAudioConversation();
      }
    };
  }, [isListening]);

  // --- CORE FUNCTION EXECUTION LOGIC ---
  const executeLocalFunction = async (name: string, args: any): Promise<string> => {
      console.log(`Veronica Executing: ${name}`, args);
      
      try {
          if (name === 'addSchedulingEntry') {
              const newEntry: SchedulingRow = {
                  id: Math.random().toString(36).substr(2, 9),
                  date: new Date().toLocaleDateString('pt-BR'),
                  plate: (args.plate || 'S/ PLACA').toUpperCase(),
                  driver: (args.driver || 'MOTORISTA').toUpperCase(),
                  client: (args.client || 'CLIENTE').toUpperCase(),
                  operation: 'MONDELEZ', // Default for AI entry
                  fleet: 'AGREGADO',
                  deliveryType: 'AGENDADA',
                  profile: (args.vehicleType || 'CARRETA').toUpperCase(),
                  route: (args.origin || 'RIO DE JANEIRO').toUpperCase(),
                  currentStatus: 'AG LIBERAÇÃO',
                  // Defaults
                  weightCapacity: '0', palletCapacity: '0', tripNumber: '1', cargoType: 'SECA',
                  smp: '', cte: '', cteDate: '-', mdfe: '', shipment: '', originInvoice: '', 
                  weight: '0', occupancyRate: '', invoicePallets: '', palletOccupancy: '', vpInvoice: ''
              };
              setHistoryData(prev => [newEntry, ...prev]);
              return `✅ Feito! Adicionei a programação para o motorista ${args.driver} (Placa: ${args.plate}).`;
          }

          if (name === 'removeSchedulingEntry') {
              const query = (args.identifier || '').toUpperCase();
              let found = false;
              setHistoryData(prev => {
                  const exists = prev.some(r => r.plate.includes(query) || r.driver.includes(query));
                  if(exists) found = true;
                  return prev.filter(r => !r.plate.includes(query) && !r.driver.includes(query));
              });
              
              if(found) return `🗑️ Removi os registros encontrados para "${args.identifier}".`;
              return `⚠️ Não encontrei nenhuma programação com "${args.identifier}" para excluir.`;
          }

          if (name === 'updateVehicleStatus') {
              const plate = (args.plate || '').toUpperCase();
              const status = (args.newStatus || '').toUpperCase();
              let count = 0;
              
              setHistoryData(prev => prev.map(row => {
                  if (row.plate.includes(plate)) {
                      count++;
                      return { ...row, currentStatus: status };
                  }
                  return row;
              }));

              if (count > 0) return `🔄 Status atualizado para ${status} no veículo ${plate}.`;
              return `⚠️ Não encontrei o veículo ${plate} na lista ativa.`;
          }

          if (name === 'getOperationsSummary') {
              const total = historyData.length;
              const emRota = historyData.filter(r => r.currentStatus === 'EM ROTA').length;
              const pernoite = historyData.filter(r => r.currentStatus === 'PERNOITE').length;
              return `📊 Resumo Atual: Temos ${total} viagens programadas. ${emRota} veículos estão em rota e ${pernoite} em pernoite.`;
          }

          if (name === 'searchDatabase') {
              // Simulated search just returns count for the AI to elaborate
              const term = (args.query || '').toUpperCase();
              const matches = historyData.filter(r => JSON.stringify(r).toUpperCase().includes(term));
              return `🔍 Encontrei ${matches.length} registros correspondentes a "${args.query}".`;
          }

          return "Função executada, mas sem retorno específico definido.";

      } catch (error) {
          console.error("Function Execution Failed", error);
          return "❌ Tive um erro ao tentar executar essa operação no sistema.";
      }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const textToSend = userInput.trim();
    if (!textToSend || isListening) return;

    const userMessage: ChatMessage = { role: 'user', parts: [{ text: textToSend }] };
    setMessages(prev => [...prev, userMessage]);
    setUserInput('');
    setIsLoading(true);

    try {
      // 1. Send text to Gemini
      const chatHistory = messages.map(msg => ({
        role: msg.role,
        parts: msg.parts.map(part => (part.text ? { text: part.text } : { functionResponse: part.functionResponse }))
      }));

      const response = await continueVeronicaChat([...chatHistory, userMessage], historyData);
      
      // 2. Check if Gemini wants to call a function
      if (response.functionCall) {
        const { name, args } = response.functionCall;
        
        // Add a "Thinking/Acting" message
        setMessages(prev => [...prev, { role: 'model', parts: [{ text: `⚙️ Processando: ${name}...` }] }]);
        
        // 3. Execute the function LOCALLY (modifying React State)
        const functionResult = await executeLocalFunction(name, args);

        // 4. Send the result back to Gemini to get a final natural language response
        const functionCallMessage: ChatMessage = { role: 'model', parts: [], functionCall: { name, args } }; // Gemini needs to see it asked
        const resultMessage: ChatMessage = {
          role: 'user', 
          parts: [{ functionResponse: { name: name, response: { result: functionResult } } }]
        };

        const finalResponse = await continueVeronicaChat([...messages, userMessage, functionCallMessage, resultMessage], historyData);
        setMessages(prev => [...prev, finalResponse.message]);
      } else {
        // Just text response
        setMessages(prev => [...prev, response.message]);
      }
    } catch (error) {
      console.error("Error communicating with Veronica:", error);
      setMessages(prev => [...prev, { role: 'model', parts: [{ text: 'Ops! Perdi a conexão momentaneamente.' }] }]);
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = async (base64Audio: string) => {
      if (outputAudioContextRef.current) {
          try {
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
            const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContextRef.current, 24000, 1);
            const source = outputAudioContextRef.current.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputAudioContextRef.current.destination);
            
            source.addEventListener('ended', () => {
                sourcesRef.delete(source);
            });
            
            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += audioBuffer.duration;
            sourcesRef.add(source);
          } catch (error) {
              console.error("Error playing audio chunk", error);
          }
      }
  };

  const startAudioConversation = async () => {
    setIsListening(true);
    // Add visual indicator
    setMessages(prev => [...prev, { role: 'model', parts: [{ text: '🎙️ Modo de Voz Ativado. Pode falar!' }] }]);

    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      inputAudioContextRef.current = new AudioContextClass({ sampleRate: 16000 });
      outputAudioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
      
      await inputAudioContextRef.current.resume();
      await outputAudioContextRef.current.resume();

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            if (!inputAudioContextRef.current || !streamRef.current) return;
            const source = inputAudioContextRef.current.createMediaStreamSource(streamRef.current);
            scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
            
            scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then((session) => session.sendRealtimeInput({ media: pcmBlob }));
            };

            source.connect(scriptProcessorRef.current);
            scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Tool Calls in Live API
            if (message.toolCall) {
                for (const fc of message.toolCall.functionCalls) {
                    // Execute locally
                    const resultText = await executeLocalFunction(fc.name, fc.args);
                    // Send response back
                    sessionPromise.then((session) => {
                      session.sendToolResponse({
                        functionResponses: { id : fc.id, name: fc.name, response: { result: resultText } }
                      });
                    });
                }
            }

            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) playAudio(base64Audio);
            
            // Transcription handling for chat UI sync
            if (message.serverContent?.inputTranscription) {
                currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
            }
            if (message.serverContent?.outputTranscription) {
                currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
            }

            if(message.serverContent?.turnComplete) {
                if(currentInputTranscriptionRef.current.trim()) {
                    setMessages(prev => [...prev, { role: 'user', parts: [{ text: currentInputTranscriptionRef.current }] }]);
                }
                if(currentOutputTranscriptionRef.current.trim()) {
                    setMessages(prev => [...prev, { role: 'model', parts: [{ text: currentOutputTranscriptionRef.current }] }]);
                }
                currentInputTranscriptionRef.current = '';
                currentOutputTranscriptionRef.current = '';
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error(e);
            stopAudioConversation();
          },
          onclose: (e: CloseEvent) => {
            stopAudioConversation();
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          systemInstruction: "Você é a Veronica, assistente da Logmam RJ. Seja simpática e útil.",
          tools: [{ functionDeclarations: tools }],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      });
      sessionPromiseRef.current = sessionPromise;

    } catch(error) {
      console.error(error);
      setIsListening(false);
    }
  };

  const stopAudioConversation = () => {
    if (!isListening) return;
    setIsListening(false);
    sessionPromiseRef.current?.then(session => session.close());
    streamRef.current?.getTracks().forEach(track => track.stop());
    inputAudioContextRef.current?.close();
    outputAudioContextRef.current?.close();
  };

  const toggleAudioConversation = () => {
    if (isListening) stopAudioConversation();
    else startAudioConversation();
  };

  return (
    <div className="bg-white rounded-[2rem] shadow-2xl h-full flex flex-col overflow-hidden border border-gray-100 relative">
      
      {/* Header */}
      <div className="bg-dark-900 p-4 flex items-center justify-between shadow-md z-10">
        <div className="flex items-center gap-3">
            <div className="relative">
                <div className="w-10 h-10 bg-lime-accent rounded-full flex items-center justify-center shadow-lg shadow-lime-accent/20 border-2 border-white">
                    <Icons.Chat size={20} className="text-black"/>
                </div>
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-dark-900 animate-pulse"></div>
            </div>
            <div>
                <h2 className="text-lg font-bold text-white leading-tight">Veronica <span className="text-lime-accent font-light">AI</span></h2>
                <p className="text-[10px] text-gray-400 font-medium">Assistente Operacional</p>
            </div>
        </div>
        <button 
            onClick={toggleAudioConversation}
            className={`p-3 rounded-full transition-all duration-300 ${isListening ? 'bg-red-500 text-white shadow-red-500/50 shadow-lg scale-110' : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'}`}
            title={isListening ? "Parar Voz" : "Iniciar Voz"}
        >
            {isListening ? <Icons.Mic size={20} className="animate-pulse" /> : <Icons.Mic size={20} />}
        </button>
      </div>

      {/* Voice Mode Overlay */}
      {isListening && (
          <div className="absolute top-20 left-0 right-0 h-32 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-white/90 to-transparent pointer-events-none">
              <div className="flex gap-1 h-8 items-center">
                  {[1,2,3,4,5].map(i => (
                      <div key={i} className="w-1.5 bg-lime-accent rounded-full animate-bounce" style={{ height: `${Math.random() * 20 + 10}px`, animationDelay: `${i * 0.1}s` }}></div>
                  ))}
              </div>
              <p className="text-xs font-bold text-gray-500 mt-2 uppercase tracking-widest">Ouvindo...</p>
          </div>
      )}

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-gray-50/50">
        {messages.map((msg, idx) => {
            const isModel = msg.role === 'model';
            const text = msg.parts.map(p => p.text).join('');
            if (!text) return null; // Skip function call internal messages

            return (
                <div key={idx} className={`flex ${isModel ? 'justify-start' : 'justify-end'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                    <div className={`
                        max-w-[85%] p-4 rounded-2xl shadow-sm text-sm leading-relaxed relative
                        ${isModel ? 'bg-white text-gray-700 rounded-tl-none border border-gray-100' : 'bg-dark-900 text-white rounded-tr-none'}
                    `}>
                        {/* Triangle */}
                        <div className={`absolute top-0 w-3 h-3 ${isModel ? '-left-1.5 bg-white border-l border-t border-gray-100' : '-right-1.5 bg-dark-900'} transform rotate-45`}></div>
                        
                        <p className="whitespace-pre-wrap">{text}</p>
                        <span className={`text-[9px] block mt-2 opacity-60 font-bold ${isModel ? 'text-gray-400' : 'text-gray-500'}`}>
                            {isModel ? 'Veronica' : 'Você'} • {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </span>
                    </div>
                </div>
            )
        })}
        
        {isLoading && (
            <div className="flex justify-start animate-pulse">
                <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-gray-100 flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-gray-100">
        <div className="relative flex items-center gap-2">
            <input 
                type="text" 
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder={isListening ? "Fale com a Veronica..." : "Digite sua solicitação..."}
                disabled={isListening}
                className="w-full bg-gray-100 text-gray-800 text-sm rounded-xl py-3.5 pl-4 pr-12 outline-none focus:ring-2 focus:ring-lime-accent/50 focus:bg-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button 
                type="submit" 
                disabled={!userInput.trim() || isLoading || isListening}
                className="absolute right-2 p-2 bg-dark-900 text-white rounded-lg hover:bg-black disabled:opacity-50 disabled:hover:bg-dark-900 transition-colors shadow-md"
            >
                <Icons.ChevronRight size={18} />
            </button>
        </div>
        <p className="text-[10px] text-center text-gray-400 mt-2 font-medium">
            Veronica pode cometer erros. Verifique informações importantes.
        </p>
      </form>
    </div>
  );
};