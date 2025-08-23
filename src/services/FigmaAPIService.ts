// services/FigmaAPIService.ts
import { FigmaFile, FigmaNode } from '../types';

interface FigmaNodeResponse {
  nodes: { [nodeId: string]: FigmaNode };
}

interface FigmaImageResponse {
  images: { [nodeId: string]: string };
}

export class FigmaAPIService {
  private accessToken: string = '';
  private baseUrl = 'https://api.figma.com/v1';

  setAccessToken(token: string): void {
    this.accessToken = token;
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/me`, {
        headers: {
          'X-Figma-Token': this.accessToken
        }
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  extractFileKeyFromUrl(url: string): string {
    const match = url.match(/figma\.com\/file\/([a-zA-Z0-9]+)/);
    if (!match) {
      throw new Error('Invalid Figma URL: could not extract file key');
    }
    return match[1];
  }

  extractNodeIdFromUrl(url: string): string | null {
    const match = url.match(/node-id=([^&]+)/);
    if (!match) return null;
    return decodeURIComponent(match[1]);
  }

  async getFile(fileKey: string): Promise<FigmaFile> {
    const response = await fetch(`${this.baseUrl}/files/${fileKey}`, {
      headers: {
        'X-Figma-Token': this.accessToken
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch file: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return data.document ? data : { document: data, name: 'Unknown' };
  }

  async getNode(fileKey: string, nodeId: string): Promise<FigmaNodeResponse> {
    const response = await fetch(`${this.baseUrl}/files/${fileKey}/nodes?ids=${encodeURIComponent(nodeId)}`, {
      headers: {
        'X-Figma-Token': this.accessToken
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch node: ${response.status} ${errorText}`);
    }

    return await response.json();
  }

  async getImages(fileKey: string, nodeIds: string[], format: string = 'png', scale: number = 1): Promise<FigmaImageResponse> {
    const idsParam = nodeIds.map(id => encodeURIComponent(id)).join(',');
    const response = await fetch(`${this.baseUrl}/images/${fileKey}?ids=${idsParam}&format=${format}&scale=${scale}`, {
      headers: {
        'X-Figma-Token': this.accessToken
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch images: ${response.status} ${errorText}`);
    }

    return await response.json();
  }

  async downloadImage(url: string): Promise<Buffer> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.status}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }
}