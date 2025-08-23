// services/FigmaFileAnalyzer.ts
import { FigmaAPIService } from './FigmaAPIService';
import { FigmaFile, FigmaNode, FileAnalysis } from '../types';

interface ComponentInfo {
  id: string;
  name: string;
  type: string;
  children: number;
  hasConstraints: boolean;
  hasEffects: boolean;
}

interface StructureInfo {
  totalNodes: number;
  depth: number;
  complexityScore: number;
  hasComponents: boolean;
  hasVariants: boolean;
}

export class FigmaFileAnalyzer {
  private apiService: FigmaAPIService;

  constructor(apiService: FigmaAPIService) {
    this.apiService = apiService;
  }

  async analyzeFile(file: FigmaFile): Promise<FileAnalysis> {
    const components = this.findComponents(file.document);
    const structure = this.analyzeStructure(file.document);
    const interactions = this.findInteractions(file.document);
    const textStyles = this.analyzeTextStyles(file.document);
    const colorUsage = this.analyzeColorUsage(file.document);

    return {
      fileName: file.name || 'Unknown',
      components,
      structure,
      interactions,
      textStyles,
      colorUsage,
      metadata: {
        analyzedAt: new Date(),
        totalNodes: structure.totalNodes,
        complexityScore: structure.complexityScore
      }
    };
  }

  private findComponents(node: FigmaNode, components: ComponentInfo[] = []): ComponentInfo[] {
    if (node.type === 'COMPONENT' || node.type === 'COMPONENT_SET') {
      components.push({
        id: node.id,
        name: node.name,
        type: node.type,
        children: node.children?.length || 0,
        hasConstraints: !!(node as any).constraints,
        hasEffects: !!(node as any).effects?.length
      });
    }

    if (node.children) {
      for (const child of node.children) {
        this.findComponents(child, components);
      }
    }

    return components;
  }

  private analyzeStructure(node: FigmaNode, depth: number = 0, totalNodes: number = 0): StructureInfo {
    totalNodes++;
    let maxDepth = depth;
    let hasComponents = node.type === 'COMPONENT' || node.type === 'COMPONENT_SET';
    let hasVariants = node.type === 'COMPONENT_SET';

    if (node.children) {
      for (const child of node.children) {
        const childAnalysis = this.analyzeStructure(child, depth + 1, 0);
        maxDepth = Math.max(maxDepth, childAnalysis.depth);
        totalNodes += childAnalysis.totalNodes;
        hasComponents = hasComponents || childAnalysis.hasComponents;
        hasVariants = hasVariants || childAnalysis.hasVariants;
      }
    }

    const complexityScore = this.calculateComplexityScore(totalNodes, maxDepth, hasComponents, hasVariants);

    return {
      totalNodes,
      depth: maxDepth,
      complexityScore,
      hasComponents,
      hasVariants
    };
  }

  private calculateComplexityScore(nodes: number, depth: number, hasComponents: boolean, hasVariants: boolean): number {
    let score = 0;
    
    // Base score from node count
    score += Math.min(nodes / 10, 50);
    
    // Depth penalty
    score += Math.min(depth * 5, 25);
    
    // Component bonus
    if (hasComponents) score += 10;
    if (hasVariants) score += 5;
    
    return Math.min(score, 100);
  }

  private findInteractions(node: FigmaNode, interactions: any[] = []): any[] {
    // Check for interactions/prototyping
    if ((node as any).reactions?.length) {
      interactions.push({
        nodeId: node.id,
        nodeName: node.name,
        reactions: (node as any).reactions
      });
    }

    if (node.children) {
      for (const child of node.children) {
        this.findInteractions(child, interactions);
      }
    }

    return interactions;
  }

  private analyzeTextStyles(node: FigmaNode, styles: Map<string, any> = new Map()): any[] {
    if (node.type === 'TEXT') {
      const textNode = node as any;
      if (textNode.style) {
        const styleKey = JSON.stringify(textNode.style);
        if (!styles.has(styleKey)) {
          styles.set(styleKey, {
            fontSize: textNode.style.fontSize,
            fontFamily: textNode.style.fontFamily,
            fontWeight: textNode.style.fontWeight,
            lineHeight: textNode.style.lineHeightPx,
            usage: 1
          });
        } else {
          const existing = styles.get(styleKey);
          if (existing) existing.usage++;
        }
      }
    }

    if (node.children) {
      for (const child of node.children) {
        this.analyzeTextStyles(child, styles);
      }
    }

    return Array.from(styles.values());
  }

  private analyzeColorUsage(node: FigmaNode, colors: Map<string, any> = new Map()): any[] {
    // Analyze fills
    if ((node as any).fills) {
      for (const fill of (node as any).fills) {
        if (fill.type === 'SOLID' && fill.color) {
          const colorKey = this.colorToHex(fill.color);
          if (!colors.has(colorKey)) {
            colors.set(colorKey, {
              hex: colorKey,
              rgb: fill.color,
              usage: 1,
              opacity: fill.opacity || 1
            });
          } else {
            const existing = colors.get(colorKey);
            if (existing) existing.usage++;
          }
        }
      }
    }

    // Analyze strokes
    if ((node as any).strokes) {
      for (const stroke of (node as any).strokes) {
        if (stroke.type === 'SOLID' && stroke.color) {
          const colorKey = this.colorToHex(stroke.color);
          if (!colors.has(colorKey)) {
            colors.set(colorKey, {
              hex: colorKey,
              rgb: stroke.color,
              usage: 1,
              opacity: stroke.opacity || 1
            });
          } else {
            const existing = colors.get(colorKey);
            if (existing) existing.usage++;
          }
        }
      }
    }

    if (node.children) {
      for (const child of node.children) {
        this.analyzeColorUsage(child, colors);
      }
    }

    return Array.from(colors.values());
  }

  private colorToHex(color: { r: number; g: number; b: number }): string {
    const toHex = (c: number) => {
      const hex = Math.round(c * 255).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    
    return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
  }
}