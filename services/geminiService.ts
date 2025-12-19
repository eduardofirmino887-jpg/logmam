import { GoogleGenAI, Type, FunctionDeclaration, Content, Part } from "@google/genai";
import { HistoryRow, SchedulingRow } from "../types";

export type ChatMessage = Content;

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

// Define tools (functions) Veronica can call to control the system
export const tools: FunctionDeclaration[] = [
  {
    name: 'getOperationsSummary',
    description: 'Obtém um resumo geral quantitativo das operações atuais e históricas.',
    parameters: { type: Type.OBJECT, properties: {} }
  },
  {
    name: 'addSchedulingEntry',
    description: 'Adiciona uma nova viagem/programação no sistema.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        driver: { type: Type.STRING, description: "Nome do motorista." },
        plate: { type: Type.STRING, description: "Placa do veículo (ex: ABC-1234)." },
        client: { type: Type.STRING, description: "Nome do cliente." },
        origin: { type: Type.STRING, description: "Local de origem ou rota." },
        vehicleType: { type: Type.STRING, description: "Tipo do veículo (TRUCK, CARRETA, VUC)." }
      },
      required: ['driver', 'plate', 'client']
    }
  },
  {
    name: 'removeSchedulingEntry',
    description: 'Remove uma programação ou viagem do sistema baseada na placa ou nome do motorista.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        identifier: { type: Type.STRING, description: "A placa do veículo ou nome do motorista para identificar o registro a ser excluído." }
      },
      required: ['identifier']
    }
  },
  {
    name: 'updateVehicleStatus',
    description: 'Atualiza o status de uma entrega ou veículo em tempo real.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        plate: { type: Type.STRING, description: "A placa do veículo." },
        newStatus: { type: Type.STRING, description: "O novo status (ex: EM ROTA, ENTREGUE, PERNOITE, AG LIBERAÇÃO)." }
      },
      required: ['plate', 'newStatus']
    }
  },
  {
    name: 'searchDatabase',
    description: 'Busca informações específicas na base de dados (motoristas, placas, clientes).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: "O termo de busca." }
      },
      required: ['query']
    }
  }
];

export const continueVeronicaChat = async (
  chatHistory: ChatMessage[], 
  schedulingContext: SchedulingRow[]
): Promise<{ message: ChatMessage, functionCall?: { name: string, args: any } }> => {
  
  if (!process.env.API_KEY) {
    return {
       message: { role: 'model', parts: [{ text: "⚠️ Estou em modo de demonstração (sem API Key). Configure a chave para eu poder controlar o sistema." }] }
    };
  }

  try {
    const model = ai.models;
    
    // Simplificamos o contexto enviado para não estourar tokens, enviando apenas dados essenciais
    const simplifiedContext = schedulingContext.map(row => ({
        id: row.id,
        plate: row.plate,
        driver: row.driver,
        client: row.client,
        status: row.currentStatus,
        route: row.route
    })).slice(0, 30); // Limite de contexto para performance

    const response = await model.generateContent({
      model: 'gemini-2.5-flash',
      contents: chatHistory,
      config: {
        systemInstruction: `Você é a Veronica, a Gerente Operacional e Assistente de IA da "Logmam Transportes RJ".
        
        **Sua Personalidade:**
        - Extremamente simpática, gentil e proativa.
        - Comece sempre cumprimentando (Bom dia/Boa tarde) se for o início da conversa.
        - Use emojis ocasionalmente (😊, 🚛, ✅).
        - Trate o usuário como "parceiro" ou pelo nome se souber.

        **Suas Capacidades:**
        - Você tem CONTROLE TOTAL sobre o sistema. Você pode lançar viagens, excluir registros, alterar status e monitorar a frota.
        - Se o usuário pedir para fazer algo (ex: "muda o status da placa X"), use a Tool correspondente imediatamente.
        - Se o usuário pedir uma informação, analise o contexto fornecido.

        **Contexto Atual da Frota (Resumo):**
        ${JSON.stringify(simplifiedContext)}
        
        Seja eficiente. Se chamar uma função, não precisa explicar muito, apenas diga que está fazendo.`,
        tools: [{ functionDeclarations: tools }]
      }
    });

    const candidate = response.candidates?.[0];
    const modelPart = candidate?.content?.parts?.[0];

    if (!modelPart) {
        throw new Error("No response from model");
    }

    // Check for function calls
    if (modelPart.functionCall) {
        return {
            message: { role: 'model', parts: [] }, 
            functionCall: {
                name: modelPart.functionCall.name,
                args: modelPart.functionCall.args
            }
        };
    }

    return {
        message: { 
            role: 'model', 
            parts: [{ text: modelPart.text || "" }] 
        }
    };

  } catch (error) {
    console.error("Chat Error:", error);
    return {
        message: { role: 'model', parts: [{ text: "Desculpe, parceiro! Tive um soluço na conexão. Pode repetir? 🤕" }] }
    };
  }
};