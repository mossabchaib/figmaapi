// services/DesignTokensExtractor.ts
import { FigmaFile, FigmaNode, DesignTokens } from '../types';

interface ColorToken {
  value: string;
  rgb: { r: number; g: number; b: number };
  usage: number;
  name?: string;
}

interface TypographyToken {
  fontFamily: string;
  fontSize: number;
  fontWeight: number | string;
  lineHeight: number;
  letterSpacing?: number;
  usage: number;
}

interface SpacingToken {
  value: number;
  usage: number;
}

interface EffectToken {
  type: string;
  color?: string;
  offset?: { x: number; y: number };
  radius?: number;
  spread?: number;
  usage: number;
}

interface BorderToken {
  width: number;
  color?: string;
  style?: string;
  usage: number;
}

export class DesignTokensExtractor {
  private colors = new Map<string, ColorToken>();
  private typography = new Map<string, TypographyToken>();
  private spacing = new Map<number, SpacingToken>();
  private effects = new Map<string, EffectToken>();
  private borders = new Map<string, BorderToken>();

  extractTokens(file: FigmaFile): DesignTokens {
    // Reset maps for fresh extraction
    this.colors.clear();
    this.typography.clear();
    this.spacing.clear();
    this.effects.clear();
    this.borders.clear();

    // Extract tokens from document tree
    this.extractFromNode(file.document);

    return {
      colors: this.processColorTokens(),
      typography: this.processTypographyTokens(),
      spacing: this.processSpacingTokens(),
      effects: this.processEffectTokens(),
      borders: this.processBorderTokens()
    };
  }

  private extractFromNode(node: FigmaNode): void {
    // Extract color tokens from fills
    this.extractColorTokens(node);
    
    // Extract typography tokens
    this.extractTypographyTokens(node);
    
    // Extract spacing tokens
    this.extractSpacingTokens(node);
    
    // Extract effect tokens
    this.extractEffectTokens(node);
    
    // Extract border tokens
    this.extractBorderTokens(node);

    // Recursively process children
    if (node.children) {
      for (const child of node.children) {
        this.extractFromNode(child);
      }
    }
  }

  private extractColorTokens(node: FigmaNode): void {
    const nodeAny = node as any;

    // Extract from fills
    if (nodeAny.fills && Array.isArray(nodeAny.fills)) {
      for (const fill of nodeAny.fills) {
        if (fill.type === 'SOLID' && fill.color && fill.visible !== false) {
          this.addColorToken(fill.color, fill.opacity || 1);
        }
      }
    }

    // Extract from strokes
    if (nodeAny.strokes && Array.isArray(nodeAny.strokes)) {
      for (const stroke of nodeAny.strokes) {
        if (stroke.type === 'SOLID' && stroke.color && stroke.visible !== false) {
          this.addColorToken(stroke.color, stroke.opacity || 1);
        }
      }
    }
  }

  private addColorToken(color: { r: number; g: number; b: number }, opacity: number = 1): void {
    const hex = this.rgbToHex(color);
    const key = opacity === 1 ? hex : `${hex}-${Math.round(opacity * 100)}`;
    
    if (this.colors.has(key)) {
      const existing = this.colors.get(key)!;
      existing.usage++;
    } else {
      this.colors.set(key, {
        value: opacity === 1 ? hex : `${hex}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`,
        rgb: color,
        usage: 1
      });
    }
  }

  private extractTypographyTokens(node: FigmaNode): void {
    if (node.type === 'TEXT') {
      const textNode = node as any;
      if (textNode.style) {
        const style = textNode.style;
        const key = `${style.fontFamily}-${style.fontSize}-${style.fontWeight}`;
        
        if (this.typography.has(key)) {
          const existing = this.typography.get(key)!;
          existing.usage++;
        } else {
          this.typography.set(key, {
            fontFamily: style.fontFamily || 'Inter',
            fontSize: style.fontSize || 16,
            fontWeight: style.fontWeight || 400,
            lineHeight: style.lineHeightPx || style.fontSize * 1.2,
            letterSpacing: style.letterSpacing,
            usage: 1
          });
        }
      }
    }
  }

  private extractSpacingTokens(node: FigmaNode): void {
    const nodeAny = node as any;

    // Extract padding
    if (nodeAny.paddingTop !== undefined) {
      this.addSpacingToken(nodeAny.paddingTop);
      this.addSpacingToken(nodeAny.paddingRight || nodeAny.paddingTop);
      this.addSpacingToken(nodeAny.paddingBottom || nodeAny.paddingTop);
      this.addSpacingToken(nodeAny.paddingLeft || nodeAny.paddingRight || nodeAny.paddingTop);
    }

    // Extract gap from auto layout
    if (nodeAny.itemSpacing !== undefined) {
      this.addSpacingToken(nodeAny.itemSpacing);
    }

    // Extract common spacing values from positioning
    if (nodeAny.x !== undefined && nodeAny.x > 0) {
      this.addSpacingToken(nodeAny.x);
    }
    if (nodeAny.y !== undefined && nodeAny.y > 0) {
      this.addSpacingToken(nodeAny.y);
    }
  }

  private addSpacingToken(value: number): void {
    if (value <= 0 || value > 200) return; // Filter out extreme values

    if (this.spacing.has(value)) {
      const existing = this.spacing.get(value)!;
      existing.usage++;
    } else {
      this.spacing.set(value, {
        value,
        usage: 1
      });
    }
  }

  private extractEffectTokens(node: FigmaNode): void {
    const nodeAny = node as any;

    if (nodeAny.effects && Array.isArray(nodeAny.effects)) {
      for (const effect of nodeAny.effects) {
        if (effect.visible !== false) {
          const key = this.getEffectKey(effect);
          
          if (this.effects.has(key)) {
            const existing = this.effects.get(key)!;
            existing.usage++;
          } else {
            this.effects.set(key, {
              type: effect.type,
              color: effect.color ? this.rgbToHex(effect.color) : undefined,
              offset: effect.offset,
              radius: effect.radius,
              spread: effect.spread,
              usage: 1
            });
          }
        }
      }
    }
  }

  private getEffectKey(effect: any): string {
    const parts = [effect.type];
    if (effect.color) parts.push(this.rgbToHex(effect.color));
    if (effect.offset) parts.push(`${effect.offset.x}-${effect.offset.y}`);
    if (effect.radius) parts.push(effect.radius.toString());
    if (effect.spread) parts.push(effect.spread.toString());
    return parts.join('-');
  }

  private extractBorderTokens(node: FigmaNode): void {
    const nodeAny = node as any;

    if (nodeAny.strokeWeight && nodeAny.strokeWeight > 0) {
      const color = nodeAny.strokes && nodeAny.strokes[0] && nodeAny.strokes[0].color 
        ? this.rgbToHex(nodeAny.strokes[0].color)
        : undefined;
      
      const key = `${nodeAny.strokeWeight}-${color || 'transparent'}`;
      
      if (this.borders.has(key)) {
        const existing = this.borders.get(key)!;
        existing.usage++;
      } else {
        this.borders.set(key, {
          width: nodeAny.strokeWeight,
          color,
          style: 'solid', // Figma default
          usage: 1
        });
      }
    }
  }

  private processColorTokens(): { [key: string]: string } {
    const result: { [key: string]: string } = {};
    const sortedColors = Array.from(this.colors.entries())
      .sort(([, a], [, b]) => b.usage - a.usage);

    sortedColors.forEach(([key, token], index) => {
      // Generate semantic names for most used colors
      const colorName = this.generateColorName(token.value, index, token.usage);
      result[colorName] = token.value;
    });

    return result;
  }

  private processTypographyTokens(): { [key: string]: any } {
    const result: { [key: string]: any } = {};
    const sortedTypography = Array.from(this.typography.entries())
      .sort(([, a], [, b]) => b.usage - a.usage);

    sortedTypography.forEach(([key, token], index) => {
      const typeName = this.generateTypographyName(token, index);
      result[typeName] = {
        fontFamily: token.fontFamily,
        fontSize: `${token.fontSize}px`,
        fontWeight: token.fontWeight,
        lineHeight: `${token.lineHeight}px`,
        letterSpacing: token.letterSpacing ? `${token.letterSpacing}px` : undefined
      };
    });

    return result;
  }

  private processSpacingTokens(): { [key: string]: string } {
    const result: { [key: string]: string } = {};
    const sortedSpacing = Array.from(this.spacing.entries())
      .sort(([a], [b]) => a - b);

    sortedSpacing.forEach(([value, token]) => {
      if (token.usage > 1) { // Only include commonly used spacing
        const spacingName = this.generateSpacingName(value);
        result[spacingName] = `${value}px`;
      }
    });

    return result;
  }

  private processEffectTokens(): { [key: string]: any } {
    const result: { [key: string]: any } = {};
    const sortedEffects = Array.from(this.effects.entries())
      .sort(([, a], [, b]) => b.usage - a.usage);

    sortedEffects.forEach(([key, token], index) => {
      const effectName = `shadow-${index + 1}`;
      if (token.type === 'DROP_SHADOW') {
        result[effectName] = {
          boxShadow: `${token.offset?.x || 0}px ${token.offset?.y || 0}px ${token.radius || 0}px ${token.spread || 0}px ${token.color || 'rgba(0,0,0,0.1)'}`
        };
      }
    });

    return result;
  }

  private processBorderTokens(): { [key: string]: any } {
    const result: { [key: string]: any } = {};
    const sortedBorders = Array.from(this.borders.entries())
      .sort(([, a], [, b]) => b.usage - a.usage);

    sortedBorders.forEach(([key, token], index) => {
      const borderName = `border-${token.width}`;
      result[borderName] = {
        borderWidth: `${token.width}px`,
        borderStyle: token.style || 'solid',
        borderColor: token.color || 'currentColor'
      };
    });

    return result;
  }

  private rgbToHex(color: { r: number; g: number; b: number }): string {
    const toHex = (c: number) => {
      const hex = Math.round(c * 255).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };
    
    return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
  }

  private generateColorName(hex: string, index: number, usage: number): string {
    // Generate semantic color names based on hue and usage
    const commonColors = ['primary', 'secondary', 'accent', 'neutral', 'success', 'warning', 'error'];
    
    if (index < commonColors.length && usage > 2) {
      return commonColors[index];
    }
    
    // Fallback to generic naming
    return `color-${index + 1}`;
  }

  private generateTypographyName(token: TypographyToken, index: number): string {
    // Generate typography names based on size and usage
    if (token.fontSize >= 32) return 'heading-large';
    if (token.fontSize >= 24) return 'heading-medium';
    if (token.fontSize >= 18) return 'heading-small';
    if (token.fontSize >= 16) return 'body-large';
    if (token.fontSize >= 14) return 'body-medium';
    return 'body-small';
  }

  private generateSpacingName(value: number): string {
    // Generate spacing names based on common scale
    const spacingScale = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96];
    const closest = spacingScale.reduce((prev, curr) => 
      Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev
    );
    
    const index = spacingScale.indexOf(closest);
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl'];
    
    return sizes[index] || `spacing-${value}`;
  }
}