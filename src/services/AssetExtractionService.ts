// services/AssetExtractionService.ts
import { FigmaAPIService } from './FigmaAPIService';
import { FigmaNode, AssetCollection } from '../types';

interface AssetExtractionOptions {
  format: 'png' | 'jpg' | 'svg';
  scale: number;
  includeBase64: boolean;
  optimizeForWeb: boolean;
  extractIcons: boolean;
  extractImages: boolean;
}

interface ExtractedAsset {
  id: string;
  name: string;
  type: 'icon' | 'image' | 'component';
  url?: string;
  base64?: string;
  width: number;
  height: number;
  format: string;
  size: number;
  optimized: boolean;
}

export class AssetExtractionService {
  private apiService: FigmaAPIService;

  constructor(apiService: FigmaAPIService) {
    this.apiService = apiService;
  }

  async extractAssets(
    fileKey: string, 
    targetNode: FigmaNode, 
    options: AssetExtractionOptions
  ): Promise<AssetCollection> {
    const assets: ExtractedAsset[] = [];
    const nodeIds: string[] = [];

    // Collect nodes that should be exported as assets
    this.collectAssetNodes(targetNode, nodeIds, options);

    if (nodeIds.length === 0) {
      return {
        assets: [],
        totalSize: 0,
        summary: {
          icons: 0,
          images: 0,
          components: 0
        }
      };
    }

    try {
      // Get image URLs from Figma API
      const imageResponse = await this.apiService.getImages(
        fileKey, 
        nodeIds, 
        options.format, 
        options.scale
      );

      // Process each asset
      for (const nodeId of nodeIds) {
        const imageUrl = imageResponse.images[nodeId];
        if (imageUrl) {
          const asset = await this.processAsset(
            nodeId, 
            imageUrl, 
            targetNode, 
            options
          );
          if (asset) {
            assets.push(asset);
          }
        }
      }

      const totalSize = assets.reduce((sum, asset) => sum + asset.size, 0);

      return {
        assets,
        totalSize,
        summary: this.generateSummary(assets)
      };

    } catch (error) {
      console.error('Asset extraction failed:', error);
      return {
        assets: [],
        totalSize: 0,
        summary: {
          icons: 0,
          images: 0,
          components: 0
        }
      };
    }
  }

  private collectAssetNodes(
    node: FigmaNode, 
    nodeIds: string[], 
    options: AssetExtractionOptions
  ): void {
    const nodeAny = node as any;

    // Check if this node should be extracted as an asset
    const shouldExtract = this.shouldExtractNode(node, options);
    
    if (shouldExtract) {
      nodeIds.push(node.id);
    }

    // Recursively check children
    if (node.children) {
      for (const child of node.children) {
        this.collectAssetNodes(child, nodeIds, options);
      }
    }
  }

  private shouldExtractNode(node: FigmaNode, options: AssetExtractionOptions): boolean {
    const nodeAny = node as any;

    // Extract icons (small vector graphics)
    if (options.extractIcons) {
      if (node.type === 'VECTOR' || node.type === 'BOOLEAN_OPERATION') {
        const width = nodeAny.absoluteBoundingBox?.width || 0;
        const height = nodeAny.absoluteBoundingBox?.height || 0;
        // Consider it an icon if it's small (typically < 64px)
        if (width <= 64 && height <= 64) {
          return true;
        }
      }
    }

    // Extract images
    if (options.extractImages) {
      if (node.type === 'RECTANGLE' && nodeAny.fills) {
        // Check if it has image fills
        const hasImageFill = nodeAny.fills.some((fill: any) => 
          fill.type === 'IMAGE'
        );
        if (hasImageFill) {
          return true;
        }
      }

      // Extract complex components as images
      if (node.type === 'COMPONENT' || node.type === 'INSTANCE') {
        const width = nodeAny.absoluteBoundingBox?.width || 0;
        const height = nodeAny.absoluteBoundingBox?.height || 0;
        // Extract if it's a reasonable size for an image asset
        if (width >= 32 && height >= 32 && width <= 1024 && height <= 1024) {
          return true;
        }
      }
    }

    return false;
  }

  private async processAsset(
    nodeId: string,
    imageUrl: string,
    targetNode: FigmaNode,
    options: AssetExtractionOptions
  ): Promise<ExtractedAsset | null> {
    try {
      // Find the node in the tree to get its properties
      const node = this.findNodeById(targetNode, nodeId);
      if (!node) {
        console.warn(`Node ${nodeId} not found in tree`);
        return null;
      }

      const nodeAny = node as any;
      const bounds = nodeAny.absoluteBoundingBox || { width: 0, height: 0 };

      // Download the image to get size and optionally base64
      const imageBuffer = await this.apiService.downloadImage(imageUrl);
      const size = imageBuffer.length;

      let base64: string | undefined;
      if (options.includeBase64) {
        base64 = `data:image/${options.format};base64,${imageBuffer.toString('base64')}`;
      }

      // Determine asset type
      const assetType = this.determineAssetType(node, bounds.width, bounds.height);

      return {
        id: nodeId,
        name: node.name || `asset-${nodeId}`,
        type: assetType,
        url: imageUrl,
        base64,
        width: bounds.width,
        height: bounds.height,
        format: options.format,
        size,
        optimized: options.optimizeForWeb
      };

    } catch (error) {
      console.error(`Failed to process asset ${nodeId}:`, error);
      return null;
    }
  }

  private findNodeById(node: FigmaNode, targetId: string): FigmaNode | null {
    if (node.id === targetId) {
      return node;
    }

    if (node.children) {
      for (const child of node.children) {
        const found = this.findNodeById(child, targetId);
        if (found) return found;
      }
    }

    return null;
  }

  private determineAssetType(node: FigmaNode, width: number, height: number): 'icon' | 'image' | 'component' {
    // Icons are typically small vector graphics
    if ((node.type === 'VECTOR' || node.type === 'BOOLEAN_OPERATION') && width <= 64 && height <= 64) {
      return 'icon';
    }

    // Components are reusable design elements
    if (node.type === 'COMPONENT' || node.type === 'INSTANCE') {
      return 'component';
    }

    // Everything else is considered an image
    return 'image';
  }

  private generateSummary(assets: ExtractedAsset[]): { icons: number; images: number; components: number } {
    const summary = {
      icons: 0,
      images: 0,
      components: 0
    };

    for (const asset of assets) {
      summary[asset.type]++;
    }

    return summary;
  }

  // Utility method to optimize assets for web usage
  async optimizeAssets(assets: ExtractedAsset[]): Promise<ExtractedAsset[]> {
    // This would typically integrate with image optimization services
    // For now, we'll just mark them as optimized
    return assets.map(asset => ({
      ...asset,
      optimized: true
    }));
  }

  // Method to generate CSS/SCSS variables for assets
  generateAssetVariables(assets: ExtractedAsset[], format: 'css' | 'scss' = 'css'): string {
    const prefix = format === 'scss' ? '--' : '--';
    const suffix = format === 'css' ? ';' : ';';

    let variables = format === 'css' ? ':root {\n' : '';

    for (const asset of assets) {
      const variableName = asset.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
      variables += `  ${prefix}asset-${variableName}: url('${asset.url}')${suffix}\n`;
    }

    if (format === 'css') {
      variables += '}\n';
    }

    return variables;
  }
}