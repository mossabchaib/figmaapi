// services/ClaudeAPIService.ts
import axios from 'axios';

export class ClaudeAPIService {
  private apiKey: string | null = null;
  private static instance: ClaudeAPIService;

  constructor() {
    // Check for environment variable first
    this.apiKey = process.env.CLAUDE_API_KEY || null;
  }

  public static getInstance(): ClaudeAPIService {
    if (!ClaudeAPIService.instance) {
      ClaudeAPIService.instance = new ClaudeAPIService();
    }
    return ClaudeAPIService.instance;
  }

  public setApiKey(apiKey: string): void {
    this.apiKey = apiKey;
  }

  public getApiKey(): string | null {
    return this.apiKey;
  }

  public isConfigured(): boolean {
    return this.apiKey !== null && this.apiKey.trim() !== '';
  }

  public async testConnection(): Promise<boolean> {
    if (!this.isConfigured()) {
      return false;
    }

    try {
      const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 10,
          messages: [
            {
              role: 'user',
              content: 'Hello'
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
            'anthropic-version': '2023-06-01'
          },
          timeout: 10000 // 10 second timeout
        }
      );

      return response.status === 200;
    } catch (error) {
      console.error('Claude API test failed:', error);
      return false;
    }
  }

  public async generateCode(prompt: string, imageData: string, projectType: string): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('Claude API key not configured');
    }

    try {
      const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 4000,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: `Generate ${projectType} code based on this design image. ${prompt}`
                },
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: 'image/png',
                    data: imageData.replace(/^data:image\/[a-z]+;base64,/, '')
                  }
                }
              ]
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
            'anthropic-version': '2023-06-01'
          },
          timeout: 30000 // 30 second timeout for code generation
        }
      );

      return response.data.content[0].text;
    } catch (error) {
      console.error('Claude API code generation failed:', error);
      throw new Error('Failed to generate code with Claude API');
    }
  }
}

// Updated SocketHandler.ts
