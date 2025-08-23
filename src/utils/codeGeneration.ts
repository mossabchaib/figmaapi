// utils/codeGeneration.ts
import { FigmaNode, DesignTokens, FileAnalysis } from '../types';

interface ComponentStyle {
  className: string;
  styles: string[];
}

export function generateEnhancedReactComponent(
  node: FigmaNode,
  tokens: DesignTokens,
  analysis: FileAnalysis | null
): string {
  const componentName = sanitizeComponentName(node.name || 'GeneratedComponent');
  const imports = generateImports();
  const component = generateComponentStructure(node, tokens, componentName);
  
  return `${imports}\n\n${component}`;
}

function generateImports(): string {
  return `import React from 'react';`;
}

function generateComponentStructure(
  node: FigmaNode,
  tokens: DesignTokens,
  componentName: string
): string {
  const jsx = generateJSX(node, tokens);
  const styles = generateTailwindStyles(node, tokens);
  
  return `const ${componentName} = () => {
  return (
${jsx}
  );
};

export default ${componentName};`;
}

function generateJSX(node: FigmaNode, tokens: DesignTokens, depth: number = 1): string {
  const indent = '  '.repeat(depth + 1);
  const nodeAny = node as any;
  
  // Determine the appropriate HTML element
  const element = getHTMLElement(node);
  const className = generateClassName(node, tokens);
  const content = getNodeContent(node);
  
  let jsx = `${indent}<${element}`;
  
  if (className) {
    jsx += ` className="${className}"`;
  }
  
  jsx += '>';
  
  // Add text content if it's a text node
  if (content) {
    jsx += content;
  }
  
  // Add children
  if (node.children && node.children.length > 0) {
    jsx += '\n';
    for (const child of node.children) {
      jsx += generateJSX(child, tokens, depth + 1) + '\n';
    }
    jsx += indent;
  }
  
  jsx += `</${element}>`;
  
  return jsx;
}

function getHTMLElement(node: FigmaNode): string {
  switch (node.type) {
    case 'TEXT':
      return 'span';
    case 'RECTANGLE':
    case 'FRAME':
    case 'GROUP':
    case 'COMPONENT':
    case 'INSTANCE':
      return 'div';
    case 'VECTOR':
    case 'BOOLEAN_OPERATION':
      return 'svg';
    default:
      return 'div';
  }
}

function getNodeContent(node: FigmaNode): string | null {
  if (node.type === 'TEXT') {
    const textNode = node as any;
    return textNode.characters || 'Text';
  }
  return null;
}

function generateClassName(node: FigmaNode, tokens: DesignTokens): string {
  const classes: string[] = [];
  const nodeAny = node as any;
  
  // Layout classes
  if (nodeAny.layoutMode === 'HORIZONTAL') {
    classes.push('flex', 'flex-row');
  } else if (nodeAny.layoutMode === 'VERTICAL') {
    classes.push('flex', 'flex-col');
  }
  
  // Spacing classes
  if (nodeAny.itemSpacing) {
    const gapClass = getSpacingClass(nodeAny.itemSpacing, 'gap');
    if (gapClass) classes.push(gapClass);
  }
  
  if (nodeAny.paddingTop || nodeAny.paddingLeft) {
    const paddingClass = getPaddingClasses(nodeAny);
    classes.push(...paddingClass);
  }
  
  // Size classes
  const sizeClasses = getSizeClasses(nodeAny);
  classes.push(...sizeClasses);
  
  // Background classes
  const bgClasses = getBackgroundClasses(nodeAny, tokens);
  classes.push(...bgClasses);
  
  // Border classes
  const borderClasses = getBorderClasses(nodeAny, tokens);
  classes.push(...borderClasses);
  
  // Typography classes
  if (node.type === 'TEXT') {
    const textClasses = getTextClasses(nodeAny, tokens);
    classes.push(...textClasses);
  }
  
  // Shadow classes
  const shadowClasses = getShadowClasses(nodeAny);
  classes.push(...shadowClasses);
  
  return classes.join(' ');
}

function getSpacingClass(value: number, type: 'gap' | 'p' | 'm'): string | null {
  const spacingMap: { [key: number]: string } = {
    0: '0',
    4: '1',
    8: '2',
    12: '3',
    16: '4',
    20: '5',
    24: '6',
    32: '8',
    40: '10',
    48: '12',
    64: '16'
  };
  
  const closest = Object.keys(spacingMap)
    .map(Number)
    .reduce((prev, curr) => 
      Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev
    );
  
  return spacingMap[closest] ? `${type}-${spacingMap[closest]}` : null;
}

function getPaddingClasses(nodeAny: any): string[] {
  const classes: string[] = [];
  
  const top = nodeAny.paddingTop || 0;
  const right = nodeAny.paddingRight || top;
  const bottom = nodeAny.paddingBottom || top;
  const left = nodeAny.paddingLeft || right;
  
  if (top === right && right === bottom && bottom === left) {
    // Uniform padding
    const paddingClass = getSpacingClass(top, 'p');
    if (paddingClass) classes.push(paddingClass);
  } else {
    // Individual padding
    if (top > 0) {
      const ptClass = getSpacingClass(top, 'p');
      if (ptClass) classes.push(`pt-${ptClass.split('-')[1]}`);
    }
    if (right > 0) {
      const prClass = getSpacingClass(right, 'p');
      if (prClass) classes.push(`pr-${prClass.split('-')[1]}`);
    }
    if (bottom > 0) {
      const pbClass = getSpacingClass(bottom, 'p');
      if (pbClass) classes.push(`pb-${pbClass.split('-')[1]}`);
    }
    if (left > 0) {
      const plClass = getSpacingClass(left, 'p');
      if (plClass) classes.push(`pl-${plClass.split('-')[1]}`);
    }
  }
  
  return classes;
}

function getSizeClasses(nodeAny: any): string[] {
  const classes: string[] = [];
  
  if (nodeAny.layoutGrow) {
    classes.push('flex-1');
  }
  
  // Add specific width/height if needed
  const bounds = nodeAny.absoluteBoundingBox;
  if (bounds) {
    // Only add fixed dimensions for small, specific sizes
    if (bounds.width <= 64) {
      const widthClass = getFixedSizeClass(bounds.width, 'w');
      if (widthClass) classes.push(widthClass);
    }
    
    if (bounds.height <= 64) {
      const heightClass = getFixedSizeClass(bounds.height, 'h');
      if (heightClass) classes.push(heightClass);
    }
  }
  
  return classes;
}

function getFixedSizeClass(value: number, type: 'w' | 'h'): string | null {
  const sizeMap: { [key: number]: string } = {
    16: '4',
    20: '5',
    24: '6',
    32: '8',
    40: '10',
    48: '12',
    56: '14',
    64: '16'
  };
  
  const closest = Object.keys(sizeMap)
    .map(Number)
    .reduce((prev, curr) => 
      Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev
    );
  
  return sizeMap[closest] ? `${type}-${sizeMap[closest]}` : null;
}

function getBackgroundClasses(nodeAny: any, tokens: DesignTokens): string[] {
  const classes: string[] = [];
  
  if (nodeAny.fills && Array.isArray(nodeAny.fills)) {
    for (const fill of nodeAny.fills) {
      if (fill.type === 'SOLID' && fill.color && fill.visible !== false) {
        const color = rgbToHex(fill.color);
        const colorClass = getColorClass(color, tokens, 'bg');
        if (colorClass) classes.push(colorClass);
        break; // Only use the first solid fill
      }
    }
  }
  
  return classes;
}

function getBorderClasses(nodeAny: any, tokens: DesignTokens): string[] {
  const classes: string[] = [];
  
  if (nodeAny.strokeWeight && nodeAny.strokeWeight > 0) {
    // Border width
    const borderWidth = getBorderWidthClass(nodeAny.strokeWeight);
    if (borderWidth) classes.push(borderWidth);
    
    // Border color
    if (nodeAny.strokes && nodeAny.strokes[0] && nodeAny.strokes[0].color) {
      const color = rgbToHex(nodeAny.strokes[0].color);
      const colorClass = getColorClass(color, tokens, 'border');
      if (colorClass) classes.push(colorClass);
    }
  }
  
  // Border radius
  if (nodeAny.cornerRadius && nodeAny.cornerRadius > 0) {
    const radiusClass = getBorderRadiusClass(nodeAny.cornerRadius);
    if (radiusClass) classes.push(radiusClass);
  }
  
  return classes;
}

function getBorderWidthClass(width: number): string | null {
  if (width <= 1) return 'border';
  if (width <= 2) return 'border-2';
  if (width <= 4) return 'border-4';
  if (width <= 8) return 'border-8';
  return null;
}

function getBorderRadiusClass(radius: number): string | null {
  const radiusMap: { [key: number]: string } = {
    2: 'rounded-sm',
    4: 'rounded',
    6: 'rounded-md',
    8: 'rounded-lg',
    12: 'rounded-xl',
    16: 'rounded-2xl',
    24: 'rounded-3xl'
  };
  
  const closest = Object.keys(radiusMap)
    .map(Number)
    .reduce((prev, curr) => 
      Math.abs(curr - radius) < Math.abs(prev - radius) ? curr : prev
    );
  
  return radiusMap[closest] || null;
}

function getTextClasses(nodeAny: any, tokens: DesignTokens): string[] {
  const classes: string[] = [];
  
  if (nodeAny.style) {
    const style = nodeAny.style;
    
    // Font size
    const textSizeClass = getTextSizeClass(style.fontSize || 16);
    if (textSizeClass) classes.push(textSizeClass);
    
    // Font weight
    const fontWeightClass = getFontWeightClass(style.fontWeight || 400);
    if (fontWeightClass) classes.push(fontWeightClass);
    
    // Text alignment
    if (style.textAlignHorizontal) {
      const alignClass = getTextAlignClass(style.textAlignHorizontal);
      if (alignClass) classes.push(alignClass);
    }
    
    // Text color
    if (nodeAny.fills && nodeAny.fills[0] && nodeAny.fills[0].color) {
      const color = rgbToHex(nodeAny.fills[0].color);
      const colorClass = getColorClass(color, tokens, 'text');
      if (colorClass) classes.push(colorClass);
    }
  }
  
  return classes;
}

function getTextSizeClass(fontSize: number): string | null {
  const sizeMap: { [key: number]: string } = {
    12: 'text-xs',
    14: 'text-sm',
    16: 'text-base',
    18: 'text-lg',
    20: 'text-xl',
    24: 'text-2xl',
    30: 'text-3xl',
    36: 'text-4xl',
    48: 'text-5xl',
    60: 'text-6xl'
  };
  
  const closest = Object.keys(sizeMap)
    .map(Number)
    .reduce((prev, curr) => 
      Math.abs(curr - fontSize) < Math.abs(prev - fontSize) ? curr : prev
    );
  
  return sizeMap[closest] || null;
}

function getFontWeightClass(weight: number | string): string | null {
  const weightNum = typeof weight === 'string' ? parseInt(weight) : weight;
  
  if (weightNum <= 200) return 'font-extralight';
  if (weightNum <= 300) return 'font-light';
  if (weightNum <= 400) return 'font-normal';
  if (weightNum <= 500) return 'font-medium';
  if (weightNum <= 600) return 'font-semibold';
  if (weightNum <= 700) return 'font-bold';
  if (weightNum <= 800) return 'font-extrabold';
  return 'font-black';
}

function getTextAlignClass(align: string): string | null {
  switch (align.toLowerCase()) {
    case 'left': return 'text-left';
    case 'center': return 'text-center';
    case 'right': return 'text-right';
    case 'justify': return 'text-justify';
    default: return null;
  }
}

function getShadowClasses(nodeAny: any): string[] {
  const classes: string[] = [];
  
  if (nodeAny.effects && Array.isArray(nodeAny.effects)) {
    for (const effect of nodeAny.effects) {
      if (effect.type === 'DROP_SHADOW' && effect.visible !== false) {
        const shadowClass = getShadowClass(effect);
        if (shadowClass) classes.push(shadowClass);
        break; // Only use first shadow
      }
    }
  }
  
  return classes;
}

function getShadowClass(effect: any): string | null {
  // Simple shadow mapping based on blur radius
  const blur = effect.radius || 0;
  
  if (blur <= 1) return 'shadow-sm';
  if (blur <= 3) return 'shadow';
  if (blur <= 6) return 'shadow-md';
  if (blur <= 10) return 'shadow-lg';
  if (blur <= 15) return 'shadow-xl';
  return 'shadow-2xl';
}

function getColorClass(hex: string, tokens: DesignTokens, prefix: 'bg' | 'text' | 'border'): string | null {
  // Try to find matching color in tokens first
  for (const [tokenName, tokenValue] of Object.entries(tokens.colors)) {
    if (tokenValue.toLowerCase() === hex.toLowerCase()) {
      return `${prefix}-${tokenName}`;
    }
  }
  
  // Fallback to common Tailwind colors
  const commonColors = getCommonTailwindColors();
  const closest = findClosestColor(hex, commonColors);
  
  return closest ? `${prefix}-${closest}` : null;
}

function getCommonTailwindColors(): { [key: string]: string } {
  return {
    'black': '#000000',
    'white': '#ffffff',
    'gray-100': '#f7fafc',
    'gray-200': '#edf2f7',
    'gray-300': '#e2e8f0',
    'gray-400': '#cbd5e0',
    'gray-500': '#a0aec0',
    'gray-600': '#718096',
    'gray-700': '#4a5568',
    'gray-800': '#2d3748',
    'gray-900': '#1a202c',
    'blue-500': '#4299e1',
    'green-500': '#48bb78',
    'red-500': '#f56565',
    'yellow-500': '#ed8936',
    'purple-500': '#9f7aea',
    'pink-500': '#ed64a6'
  };
}

function findClosestColor(targetHex: string, colors: { [key: string]: string }): string | null {
  const target = hexToRgb(targetHex);
  if (!target) return null;
  
  let closest = null;
  let minDistance = Infinity;
  
  for (const [colorName, colorHex] of Object.entries(colors)) {
    const color = hexToRgb(colorHex);
    if (color) {
      const distance = Math.sqrt(
        Math.pow(target.r - color.r, 2) +
        Math.pow(target.g - color.g, 2) +
        Math.pow(target.b - color.b, 2)
      );
      
      if (distance < minDistance) {
        minDistance = distance;
        closest = colorName;
      }
    }
  }
  
  return closest;
}

function rgbToHex(color: { r: number; g: number; b: number }): string {
  const toHex = (c: number) => {
    const hex = Math.round(c * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

function sanitizeComponentName(name: string): string {
  // Remove special characters and ensure it starts with a capital letter
  let sanitized = name
    .replace(/[^a-zA-Z0-9]/g, '')
    .replace(/^\d+/, ''); // Remove leading numbers
  
  if (sanitized.length === 0) {
    sanitized = 'Component';
  }
  
  // Capitalize first letter
  return sanitized.charAt(0).toUpperCase() + sanitized.slice(1);
}

function generateTailwindStyles(node: FigmaNode, tokens: DesignTokens): string {
  // This function could generate additional custom styles if needed
  // For now, we rely on Tailwind classes
  return '';
}