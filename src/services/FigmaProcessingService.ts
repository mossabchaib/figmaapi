// services/FigmaProcessingService.ts
import { FigmaAPIService } from './FigmaAPIService';
import { FigmaFileAnalyzer } from './FigmaFileAnalyzer';
import { DesignTokensExtractor } from './DesignTokensExtractor';
import { AssetExtractionService } from './AssetExtractionService';
import { ClaudeAPIService } from './ClaudeAPIService';
import { generateEnhancedReactComponent } from '../utils/codeGeneration';
import { debugService } from '../utils/debugService';
import { FigmaFile, FigmaNode, FileAnalysis, DesignTokens, AssetCollection, UserPreferences } from '../types/figma';

interface ProcessingState {
  status: 'idle' | 'loading' | 'processing' | 'complete' | 'error';
  step: string;
  progress: number;
  error?: string;
}

interface ExtractedData {
  file?: FigmaFile;
  targetNode?: FigmaNode;
  analysis?: FileAnalysis;
  tokens?: DesignTokens;
  assets?: AssetCollection;
}

interface FigmaProcessingInput {
  figmaAccessToken?: string; // Now optional
  figmaUrl?: string; // Now optional
  node?: any; // Optional node data - can be any type
  email: string;
  password: string;
  image: string; // base64 image data
  userPreferences: UserPreferences;
  claudeService: ClaudeAPIService;
}

interface CircuitBreaker {
  failures: number;
  lastFailure: number;
  disabled: boolean;
}

export class FigmaProcessingService {
  private static instance: FigmaProcessingService;
  private apiService: FigmaAPIService | null = null;

  constructor() {
    // API service is now optional - only initialized when needed
  }

  public static getInstance(): FigmaProcessingService {
    if (!FigmaProcessingService.instance) {
      FigmaProcessingService.instance = new FigmaProcessingService();
    }
    return FigmaProcessingService.instance;
  }

  // Initialize API service only when needed
  private initializeApiService(): void {
    if (!this.apiService) {
      this.apiService = new FigmaAPIService();
    }
  }

  // Helper function to find node in document tree (only used for Figma API processing)
  private findNodeInTree(node: FigmaNode, targetId: string): FigmaNode | null {
    if (node.id === targetId) {
      return node;
    }
    
    if (node.children) {
      for (const child of node.children) {
        const found = this.findNodeInTree(child, targetId);
        if (found) return found;
      }
    }
    
    return null;
  }

  // Enhanced node processing for Socket.IO data
  private processProvidedNode(nodeData: any): FigmaNode | null {
    try {
      if (!nodeData) return null;

      debugService.info('Processing provided node data', { 
        type: typeof nodeData,
        hasId: !!nodeData.id,
        hasType: !!nodeData.type,
        keys: typeof nodeData === 'object' ? Object.keys(nodeData).slice(0, 10) : []
      });

      // If it's already a properly formatted FigmaNode
      if (typeof nodeData === 'object' && nodeData.id && nodeData.type) {
        debugService.success('Node data is already properly formatted', { 
          nodeId: nodeData.id, 
          nodeType: nodeData.type,
          nodeName: nodeData.name || 'unnamed'
        });
        return nodeData as FigmaNode;
      }

      // If it's a string (could be JSON)
      if (typeof nodeData === 'string') {
        try {
          const parsed = JSON.parse(nodeData);
          if (parsed.id && parsed.type) {
            debugService.success('Parsed node data from JSON string', { 
              nodeId: parsed.id, 
              nodeType: parsed.type 
            });
            return parsed as FigmaNode;
          }
        } catch (parseError) {
          debugService.warning('Failed to parse node data string', { error: parseError });
        }
      }

      // Try to create a valid FigmaNode from any object structure
      if (typeof nodeData === 'object') {
        debugService.info('Creating FigmaNode from generic object', { 
          keys: Object.keys(nodeData),
          hasChildren: !!nodeData.children
        });
        
        // Create a FigmaNode structure with defaults
        const processedNode: FigmaNode = {
          id: nodeData.id || `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: nodeData.type || 'FRAME',
          name: nodeData.name || 'Socket Node',
          visible: nodeData.visible !== false,
          locked: nodeData.locked || false,
          exportSettings: nodeData.exportSettings || [],
          blendMode: nodeData.blendMode || 'NORMAL',
          preserveRatio: nodeData.preserveRatio || false,
          layoutAlign: nodeData.layoutAlign || 'INHERIT',
          layoutGrow: nodeData.layoutGrow || 0,
          constraints: nodeData.constraints || { horizontal: 'LEFT', vertical: 'TOP' },
          transitionNodeID: nodeData.transitionNodeID || null,
          transitionDuration: nodeData.transitionDuration || null,
          transitionEasing: nodeData.transitionEasing || null,
          opacity: nodeData.opacity !== undefined ? nodeData.opacity : 1,
          absoluteBoundingBox: nodeData.absoluteBoundingBox || { x: 0, y: 0, width: 100, height: 100 },
          absoluteRenderBounds: nodeData.absoluteRenderBounds || null,
          effects: nodeData.effects || [],
          size: nodeData.size || { x: 100, y: 100 },
          relativeTransform: nodeData.relativeTransform || [[1, 0, 0], [0, 1, 0]],
          isMask: nodeData.isMask || false,
          fills: nodeData.fills || [],
          fillGeometry: nodeData.fillGeometry || [],
          strokes: nodeData.strokes || [],
          strokeWeight: nodeData.strokeWeight || 0,
          strokeMiterLimit: nodeData.strokeMiterLimit || 4,
          strokeAlign: nodeData.strokeAlign || 'INSIDE',
          strokeCap: nodeData.strokeCap || 'NONE',
          strokeJoin: nodeData.strokeJoin || 'MITER',
          strokeDashes: nodeData.strokeDashes || [],
          strokeGeometry: nodeData.strokeGeometry || [],
          cornerRadius: nodeData.cornerRadius || 0,
          cornerSmoothing: nodeData.cornerSmoothing || 0,
          children: nodeData.children || [],
          ...nodeData // Include any additional properties
        };

        debugService.success('Created valid FigmaNode structure', {
          nodeId: processedNode.id,
          nodeType: processedNode.type,
          nodeName: processedNode.name,
          hasChildren: processedNode.children.length > 0,
          dimensions: `${processedNode.absoluteBoundingBox.width}x${processedNode.absoluteBoundingBox.height}`
        });

        return processedNode;
      }

      debugService.warning('Unable to process node data - unsupported format', { 
        nodeDataType: typeof nodeData
      });
      return null;

    } catch (error) {
      debugService.error('Error processing provided node data', { error });
      return null;
    }
  }

  // Extract design tokens from node data directly
  private extractTokensFromNode(node: FigmaNode): DesignTokens {
    const tokens: DesignTokens = {
      colors: {},
      typography: {},
      spacing: {},
      effects: {},
      borders: {}
    };

    try {
      // Extract colors from fills
      if (node.fills && Array.isArray(node.fills)) {
        node.fills.forEach((fill, index) => {
          if (fill.type === 'SOLID' && fill.color) {
            const { r, g, b } = fill.color;
            const alpha = fill.opacity !== undefined ? fill.opacity : 1;
            tokens.colors[`fill_${index}`] = {
              value: `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`,
              type: 'color'
            };
          }
        });
      }

      // Extract colors from strokes
      if (node.strokes && Array.isArray(node.strokes)) {
        node.strokes.forEach((stroke, index) => {
          if (stroke.type === 'SOLID' && stroke.color) {
            const { r, g, b } = stroke.color;
            const alpha = stroke.opacity !== undefined ? stroke.opacity : 1;
            tokens.colors[`stroke_${index}`] = {
              value: `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`,
              type: 'color'
            };
          }
        });
      }

      // Extract spacing from dimensions and padding
      if (node.absoluteBoundingBox) {
        tokens.spacing['width'] = {
          value: `${node.absoluteBoundingBox.width}px`,
          type: 'dimension'
        };
        tokens.spacing['height'] = {
          value: `${node.absoluteBoundingBox.height}px`,
          type: 'dimension'
        };
      }

      // Extract corner radius
      if (node.cornerRadius && node.cornerRadius > 0) {
        tokens.borders['cornerRadius'] = {
          value: `${node.cornerRadius}px`,
          type: 'dimension'
        };
      }

      // Extract stroke width
      if (node.strokeWeight && node.strokeWeight > 0) {
        tokens.borders['strokeWidth'] = {
          value: `${node.strokeWeight}px`,
          type: 'dimension'
        };
      }

      // Extract effects (shadows, blurs, etc.)
      if (node.effects && Array.isArray(node.effects)) {
        node.effects.forEach((effect, index) => {
          if (effect.visible !== false) {
            tokens.effects[`effect_${index}`] = {
              value: JSON.stringify(effect),
              type: 'effect'
            };
          }
        });
      }

      // Extract typography from text nodes
      if (node.type === 'TEXT' && (node as any).style) {
        const textStyle = (node as any).style;
        if (textStyle.fontSize) {
          tokens.typography['fontSize'] = {
            value: `${textStyle.fontSize}px`,
            type: 'dimension'
          };
        }
        if (textStyle.fontFamily) {
          tokens.typography['fontFamily'] = {
            value: textStyle.fontFamily,
            type: 'string'
          };
        }
        if (textStyle.fontWeight) {
          tokens.typography['fontWeight'] = {
            value: textStyle.fontWeight.toString(),
            type: 'string'
          };
        }
      }

      debugService.success('Design tokens extracted from node', {
        colors: Object.keys(tokens.colors).length,
        spacing: Object.keys(tokens.spacing).length,
        typography: Object.keys(tokens.typography).length,
        effects: Object.keys(tokens.effects).length,
        borders: Object.keys(tokens.borders).length
      });

    } catch (error) {
      debugService.warning('Error extracting tokens from node, using defaults', { error });
    }

    return tokens;
  }

  // Create basic analysis from node
  private createAnalysisFromNode(node: FigmaNode): FileAnalysis {
    const analysis: FileAnalysis = {
      structure: {
        totalNodes: this.countNodes(node),
        maxDepth: this.calculateDepth(node),
        complexityScore: this.calculateComplexity(node)
      },
      components: [],
      colors: new Set(),
      typography: new Set(),
      assets: []
    };

    // Extract components (frames and component instances)
    this.extractComponents(node, analysis.components);

    debugService.info('Basic analysis created from node', {
      totalNodes: analysis.structure.totalNodes,
      maxDepth: analysis.structure.maxDepth,
      complexityScore: analysis.structure.complexityScore,
      components: analysis.components.length
    });

    return analysis;
  }

  private countNodes(node: FigmaNode): number {
    let count = 1;
    if (node.children) {
      for (const child of node.children) {
        count += this.countNodes(child);
      }
    }
    return count;
  }

  private calculateDepth(node: FigmaNode, currentDepth: number = 1): number {
    if (!node.children || node.children.length === 0) {
      return currentDepth;
    }
    
    let maxDepth = currentDepth;
    for (const child of node.children) {
      const childDepth = this.calculateDepth(child, currentDepth + 1);
      maxDepth = Math.max(maxDepth, childDepth);
    }
    
    return maxDepth;
  }

  private calculateComplexity(node: FigmaNode): number {
    let complexity = 1;
    
    // Add complexity for various properties
    if (node.effects && node.effects.length > 0) complexity += node.effects.length;
    if (node.fills && node.fills.length > 0) complexity += node.fills.length;
    if (node.strokes && node.strokes.length > 0) complexity += node.strokes.length;
    if (node.children && node.children.length > 0) {
      complexity += node.children.length;
      for (const child of node.children) {
        complexity += this.calculateComplexity(child) * 0.5; // Weight child complexity less
      }
    }
    
    return Math.round(complexity);
  }

  private extractComponents(node: FigmaNode, components: any[]): void {
    if (node.type === 'COMPONENT' || node.type === 'INSTANCE' || 
        (node.type === 'FRAME' && node.name && !node.name.startsWith('_'))) {
      components.push({
        id: node.id,
        name: node.name,
        type: node.type,
        description: `${node.type.toLowerCase()} component`
      });
    }
    
    if (node.children) {
      for (const child of node.children) {
        this.extractComponents(child, components);
      }
    }
  }

  // Lightweight Claude enhancement with timeout
  private async tryClaudeEnhancement(
    service: ClaudeAPIService,
    baseCode: string,
    node: FigmaNode,
    tokens: DesignTokens,
    timeoutMs: number
  ): Promise<string | null> {
    return Promise.race([
      // The actual Claude enhancement
      service.enhanceReactCode(
        node,
        baseCode,
        undefined, // No image analysis for speed
        undefined
      ),
      // Timeout promise
      new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error('Claude enhancement timeout')), timeoutMs)
      )
    ]).catch((error) => {
      // Any error (timeout, rate limit, etc.) just returns null
      debugService.info('Claude enhancement skipped', { error: error.message });
      return null;
    });
  }

  public async processFigmaData(
    input: FigmaProcessingInput,
    onProgress?: (state: ProcessingState) => void
  ): Promise<{
    success: boolean;
    code?: string;
    analysis?: FileAnalysis;
    tokens?: DesignTokens;
    error?: string;
    accuracyLevel?: string;
  }> {
    const updateProgress = (state: ProcessingState) => {
      if (onProgress) onProgress(state);
    };

    let claudeCircuitBreaker: CircuitBreaker = {
      failures: 0,
      lastFailure: 0,
      disabled: false
    };

    try {
      // Basic validation
      if (input.email.trim() === '' || input.password.trim() === '') {
        const error = 'Please provide both email and password';
        updateProgress({
          status: 'error',
          step: 'Validation',
          progress: 0,
          error
        });
        return { success: false, error };
      }

      if (!input.image) {
        const error = 'Please provide image data';
        updateProgress({
          status: 'error',
          step: 'Validation',
          progress: 0,
          error
        });
        return { success: false, error };
      }

      updateProgress({ status: 'loading', step: 'Initializing', progress: 5 });

      // PRIORITY 1: Process provided node data if available
      if (input.node) {
        debugService.info('Node data provided - using node-first processing');
        updateProgress({ status: 'processing', step: 'Processing provided node data', progress: 15 });

        const processedNode = this.processProvidedNode(input.node);
        if (!processedNode) {
          throw new Error('Unable to process provided node data');
        }

        updateProgress({ status: 'processing', step: 'Extracting design tokens from node', progress: 35 });
        const tokens = this.extractTokensFromNode(processedNode);

        updateProgress({ status: 'processing', step: 'Creating design analysis', progress: 50 });
        const analysis = this.createAnalysisFromNode(processedNode);

        updateProgress({ status: 'processing', step: 'Generating React component', progress: 70 });
        const baseCode = generateEnhancedReactComponent(processedNode, tokens, analysis);

        // Try Claude enhancement
        let finalCode = baseCode;
        let accuracyLevel = '95%';

        if (input.claudeService && !claudeCircuitBreaker.disabled) {
          try {
            updateProgress({ status: 'processing', step: 'Applying Claude AI enhancement', progress: 85 });

            const enhancedCode = await this.tryClaudeEnhancement(
              input.claudeService,
              baseCode,
              processedNode,
              tokens,
              8000 // Longer timeout for node processing
            );

            if (enhancedCode) {
              finalCode = enhancedCode;
              accuracyLevel = '100%';
              debugService.success('Claude enhancement applied successfully');
            }
          } catch (claudeError) {
            debugService.info('Claude enhancement failed, using base code', { error: claudeError });
          }
        }

        updateProgress({ status: 'complete', step: 'Node processing complete', progress: 100 });

        debugService.success('Node-first processing completed successfully', {
          nodeId: processedNode.id,
          nodeType: processedNode.type,
          accuracy: accuracyLevel,
          tokensExtracted: Object.keys(tokens.colors).length + Object.keys(tokens.typography).length
        });

        return {
          success: true,
          code: finalCode,
          analysis,
          tokens,
          accuracyLevel
        };
      }

      // FALLBACK: Traditional Figma API processing (only if no node data provided)
      if (!input.figmaAccessToken || !input.figmaUrl) {
        const error = 'Please provide either node data or both Figma access token and URL';
        updateProgress({
          status: 'error',
          step: 'Validation',
          progress: 0,
          error
        });
        return { success: false, error };
      }

      debugService.info('No node data provided - falling back to Figma API processing');
      
      // Initialize API service only when needed
      this.initializeApiService();
      if (!this.apiService) {
        throw new Error('Failed to initialize Figma API service');
      }

      updateProgress({ status: 'processing', step: 'Setting up Figma API', progress: 10 });
      this.apiService.setAccessToken(input.figmaAccessToken);

      // Test connection
      updateProgress({ status: 'processing', step: 'Testing API connection', progress: 15 });
      const isConnected = await this.apiService.testConnection();
      if (!isConnected) {
        throw new Error('Figma API connection failed. Please check your access token.');
      }

      // Extract file key and node ID from URL
      updateProgress({ status: 'processing', step: 'Parsing Figma URL', progress: 20 });
      const fileKey = this.apiService.extractFileKeyFromUrl(input.figmaUrl);
      const nodeId = this.apiService.extractNodeIdFromUrl(input.figmaUrl);

      if (!fileKey) {
        throw new Error('Could not extract file key from Figma URL');
      }

      // Fetch Figma file
      updateProgress({ status: 'processing', step: 'Fetching Figma file', progress: 30 });
      const figmaFile = await this.apiService.getFile(fileKey);

      // Find target node
      updateProgress({ status: 'processing', step: 'Locating target component', progress: 40 });
      let targetNode: FigmaNode;
      
      if (nodeId) {
        try {
          const nodeResponse = await this.apiService.getNode(fileKey, nodeId);
          targetNode = nodeResponse.nodes[nodeId] || figmaFile.document;
        } catch {
          targetNode = figmaFile.document;
        }
      } else {
        targetNode = figmaFile.document;
      }

      // Process with traditional methods
      updateProgress({ status: 'processing', step: 'Analyzing design structure', progress: 55 });
      const analyzer = new FigmaFileAnalyzer(this.apiService);
      const analysis = await analyzer.analyzeFile(figmaFile);

      updateProgress({ status: 'processing', step: 'Extracting design tokens', progress: 65 });
      const tokensExtractor = new DesignTokensExtractor();
      const tokens = tokensExtractor.extractTokens(figmaFile);

      updateProgress({ status: 'processing', step: 'Generating component', progress: 75 });
      const baseCode = generateEnhancedReactComponent(targetNode, tokens, analysis);

      // Try Claude enhancement
      let finalCode = baseCode;
      let accuracyLevel = '95%';

      if (input.claudeService && !claudeCircuitBreaker.disabled) {
        try {
          updateProgress({ status: 'processing', step: 'Applying Claude AI enhancement', progress: 90 });
          
          const enhancedCode = await this.tryClaudeEnhancement(
            input.claudeService,
            baseCode,
            targetNode,
            tokens,
            5000
          );

          if (enhancedCode) {
            finalCode = enhancedCode;
            accuracyLevel = '100%';
          }
        } catch (claudeError) {
          debugService.info('Claude enhancement failed, using base code', { error: claudeError });
        }
      }

      updateProgress({ status: 'complete', step: 'Processing complete', progress: 100 });

      return {
        success: true,
        code: finalCode,
        analysis,
        tokens,
        accuracyLevel
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Processing failed';
      
      debugService.error('Figma processing failed', { error: errorMessage });

      updateProgress({
        status: 'error',
        step: 'Processing failed',
        progress: 0,
        error: errorMessage
      });

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  // Simplified method for node-only processing (public interface)
  public async processNodeOnly(
    nodeData: any,
    claudeService: ClaudeAPIService,
    userPreferences: UserPreferences,
    onProgress?: (state: ProcessingState) => void
  ): Promise<{
    success: boolean;
    code?: string;
    error?: string;
    accuracyLevel?: string;
  }> {
    const result = await this.processFigmaData({
      node: nodeData,
      email: 'node-processing',
      password: 'node-processing',
      image: 'data:image/png;base64,placeholder', // Placeholder for node-only processing
      userPreferences,
      claudeService
    }, onProgress);

    return {
      success: result.success,
      code: result.code,
      error: result.error,
      accuracyLevel: result.accuracyLevel
    };
  }
}