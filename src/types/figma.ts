// types/figma.ts
import { Role } from '@prisma/client';

export { Role };

// Base Figma types
export interface FigmaFile {
  document: FigmaNode;
  name: string;
  lastModified?: string;
  version?: string;
}

export interface FigmaNode {
  id: string;
  name: string;
  type: string;
  children?: FigmaNode[];
  visible?: boolean;
  locked?: boolean;
  absoluteBoundingBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  relativeTransform?: number[][];
  fills?: Fill[];
  strokes?: Stroke[];
  strokeWeight?: number;
  strokeAlign?: string;
  cornerRadius?: number;
  effects?: Effect[];
  opacity?: number;
  blendMode?: string;
  constraints?: LayoutConstraint;
  layoutMode?: 'NONE' | 'HORIZONTAL' | 'VERTICAL';
  itemSpacing?: number;
  paddingLeft?: number;
  paddingRight?: number;
  paddingTop?: number;
  paddingBottom?: number;
  layoutGrow?: number;
  style?: TextStyle;
  characters?: string;
}

export interface Fill {
  type: 'SOLID' | 'GRADIENT_LINEAR' | 'GRADIENT_RADIAL' | 'GRADIENT_ANGULAR' | 'GRADIENT_DIAMOND' | 'IMAGE';
  visible?: boolean;
  opacity?: number;
  blendMode?: string;
  color?: RGB;
  gradientStops?: GradientStop[];
  imageRef?: string;
  scaleMode?: string;
}

export interface Stroke {
  type: 'SOLID' | 'GRADIENT_LINEAR' | 'GRADIENT_RADIAL' | 'GRADIENT_ANGULAR' | 'GRADIENT_DIAMOND' | 'IMAGE';
  visible?: boolean;
  opacity?: number;
  blendMode?: string;
  color?: RGB;
  gradientStops?: GradientStop[];
}

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface GradientStop {
  position: number;
  color: RGB;
}

export interface Effect {
  type: 'INNER_SHADOW' | 'DROP_SHADOW' | 'LAYER_BLUR' | 'BACKGROUND_BLUR';
  visible?: boolean;
  radius?: number;
  color?: RGB;
  blendMode?: string;
  offset?: { x: number; y: number };
  spread?: number;
}

export interface LayoutConstraint {
  vertical: 'TOP' | 'BOTTOM' | 'CENTER' | 'TOP_BOTTOM' | 'SCALE';
  horizontal: 'LEFT' | 'RIGHT' | 'CENTER' | 'LEFT_RIGHT' | 'SCALE';
}

export interface TextStyle {
  fontFamily?: string;
  fontPostScriptName?: string;
  fontWeight?: number | string;
  fontSize?: number;
  textAlignHorizontal?: 'LEFT' | 'CENTER' | 'RIGHT' | 'JUSTIFIED';
  textAlignVertical?: 'TOP' | 'CENTER' | 'BOTTOM';
  letterSpacing?: number;
  lineHeightPx?: number;
  lineHeightPercent?: number;
  lineHeightPercentFontSize?: number;
  lineHeightUnit?: 'PIXELS' | 'FONT_SIZE_%' | 'INTRINSIC_%';
}

// Analysis types
export interface FileAnalysis {
  fileName: string;
  components: ComponentInfo[];
  structure: StructureInfo;
  interactions: InteractionInfo[];
  textStyles: TextStyleInfo[];
  colorUsage: ColorUsageInfo[];
  metadata: {
    analyzedAt: Date;
    totalNodes: number;
    complexityScore: number;
  };
}

export interface ComponentInfo {
  id: string;
  name: string;
  type: string;
  children: number;
  hasConstraints: boolean;
  hasEffects: boolean;
}

export interface StructureInfo {
  totalNodes: number;
  depth: number;
  complexityScore: number;
  hasComponents: boolean;
  hasVariants: boolean;
}

export interface InteractionInfo {
  nodeId: string;
  nodeName: string;
  reactions: any[];
}

export interface TextStyleInfo {
  fontSize: number;
  fontFamily: string;
  fontWeight: number | string;
  lineHeight: number;
  usage: number;
}

export interface ColorUsageInfo {
  hex: string;
  rgb: RGB;
  usage: number;
  opacity: number;
}

// Design tokens types
export interface DesignTokens {
  colors: { [key: string]: string };
  typography: { [key: string]: TypographyToken };
  spacing: { [key: string]: string };
  effects: { [key: string]: EffectToken };
  borders: { [key: string]: BorderToken };
}

export interface TypographyToken {
  fontFamily: string;
  fontSize: string;
  fontWeight: number | string;
  lineHeight: string;
  letterSpacing?: string;
}

export interface EffectToken {
  boxShadow?: string;
  filter?: string;
  backdropFilter?: string;
}

export interface BorderToken {
  borderWidth: string;
  borderStyle: string;
  borderColor: string;
}

// Asset types
export interface AssetCollection {
  assets: Asset[];
  totalSize: number;
  summary: {
    icons: number;
    images: number;
    components: number;
  };
}

export interface Asset {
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

// User preferences
export interface UserPreferences {
  targetFramework: 'react' | 'react-native' | 'react-native-expo' | 'vue' | 'angular';
  styleApproach: 'tailwind' | 'css-modules' | 'styled-components' | 'emotion' | 'vanilla-css';
  typescript: boolean;
  accessibility: 'none' | 'basic' | 'wcag-aa' | 'wcag-aaa';
  responsive: boolean;
  darkMode: boolean;
  animations: boolean;
  codeStyle: 'functional' | 'class' | 'mixed';
  naming: 'camelCase' | 'PascalCase' | 'kebab-case' | 'snake_case';
  imports: 'named' | 'default' | 'namespace';
  formatting: {
    semicolons: boolean;
    quotes: 'single' | 'double';
    trailingCommas: boolean;
    tabSize: number;
  };
}

// Online user types (from main types)
export interface OnlineUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  username: string;
  role: Role;
  socketId: string;
  connectedAt: Date;
}

// Legacy compatibility types
export interface FigmaDesignData {
  type: string;
  timestamp: number;
  userSettings: {
    email: string;
    password: string;
    projectType: 'react' | 'react-native' | 'react-native-expo';
    hasImage: boolean;
    imageName?: string;
    imageSize?: number;
    imageData?: string;
  };
  designData: any[];
  metadata: {
    totalNodes: number;
    figmaFileKey: string;
    figmaFileName: string;
    currentPageName: string;
  };
}

export interface SocketAuthData {
  email: string;
  password: string;
}

// Processing state types
export interface ProcessingState {
  status: 'idle' | 'loading' | 'processing' | 'complete' | 'error';
  step: string;
  progress: number;
  error?: string;
}

export interface ProcessingResult {
  success: boolean;
  code?: string;
  analysis?: FileAnalysis;
  tokens?: DesignTokens;
  assets?: AssetCollection;
  error?: string;
  accuracyLevel?: string;
}

// Enhanced component generation types
export interface ComponentGenerationOptions {
  framework: UserPreferences['targetFramework'];
  styleApproach: UserPreferences['styleApproach'];
  typescript: boolean;
  accessibility: UserPreferences['accessibility'];
  responsive: boolean;
  darkMode: boolean;
  animations: boolean;
}

export interface GeneratedComponent {
  code: string;
  dependencies: string[];
  assets: Asset[];
  documentation?: string;
  tests?: string;
  storybook?: string;
}

// Error types
export interface ProcessingError {
  code: string;
  message: string;
  details?: any;
  recoverable: boolean;
  suggestions?: string[];
}

// Circuit breaker types
export interface CircuitBreakerState {
  failures: number;
  lastFailure: number;
  disabled: boolean;
  threshold: number;
  timeout: number;
}

// API response types
export interface FigmaAPIResponse<T = any> {
  err?: string;
  status?: number;
  document?: T;
  nodes?: { [key: string]: FigmaNode };
  images?: { [key: string]: string };
  meta?: {
    images: { [key: string]: string | null };
  };
}

// Progress callback type
export type ProgressCallback = (state: ProcessingState) => void;

// File processing types
export interface FileProcessingOptions {
  extractAssets: boolean;
  generateTokens: boolean;
  analyzeStructure: boolean;
  optimizeImages: boolean;
  includeMetadata: boolean;
}

// Component tree types
export interface ComponentTree {
  node: FigmaNode;
  children: ComponentTree[];
  depth: number;
  path: string[];
  metadata: {
    isComponent: boolean;
    isInstance: boolean;
    hasVariants: boolean;
    complexity: number;
  };
}