// types/index.ts
// Import and re-export everything from figma types
export * from './figma';

// Import Role enum from Prisma client
import { Role } from '@prisma/client';
export { Role };

// Keep existing interfaces for backward compatibility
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