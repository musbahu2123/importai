export interface AITool {
  name: string;
  description: string;
  parameters: Record<string, any>;
}

export interface AIAgentRequest {
  message: string;
  sessionId?: string;
}

export interface AIAgentResponse {
  message: string;
  toolCalls?: { tool: string; params: any }[];
  data?: any;
}
