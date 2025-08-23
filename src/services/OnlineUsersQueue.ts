import { OnlineUser } from '../types';

export class OnlineUsersQueue {
  private static instance: OnlineUsersQueue;
  private onlineUsers: Map<string, OnlineUser> = new Map();

  private constructor() {}

  static getInstance(): OnlineUsersQueue {
    if (!OnlineUsersQueue.instance) {
      OnlineUsersQueue.instance = new OnlineUsersQueue();
    }
    return OnlineUsersQueue.instance;
  }

  // Add user to online queue
  addUser(user: OnlineUser): void {
    this.onlineUsers.set(user.email, user);
    console.log(`👤 User added to online queue: ${user.email} (Socket: ${user.socketId})`);
    console.log(`📊 Total online users: ${this.onlineUsers.size}`);
  }

  // Remove user from online queue by email
  removeUserByEmail(email: string): boolean {
    const removed = this.onlineUsers.delete(email);
    if (removed) {
      console.log(`👋 User removed from online queue: ${email}`);
      console.log(`📊 Total online users: ${this.onlineUsers.size}`);
    }
    return removed;
  }

  // Remove user from online queue by socket ID
  removeUserBySocketId(socketId: string): boolean {
    for (const [email, user] of this.onlineUsers.entries()) {
      if (user.socketId === socketId) {
        this.onlineUsers.delete(email);
        console.log(`👋 User removed from online queue by socket: ${email}`);
        console.log(`📊 Total online users: ${this.onlineUsers.size}`);
        return true;
      }
    }
    return false;
  }

  // Get user by email
  getUserByEmail(email: string): OnlineUser | undefined {
    return this.onlineUsers.get(email);
  }

  // Get user by socket ID
  getUserBySocketId(socketId: string): OnlineUser | undefined {
    for (const user of this.onlineUsers.values()) {
      if (user.socketId === socketId) {
        return user;
      }
    }
    return undefined;
  }

  // Check if user is online
  isUserOnline(email: string): boolean {
    return this.onlineUsers.has(email);
  }

  // Get all online users
  getAllOnlineUsers(): OnlineUser[] {
    return Array.from(this.onlineUsers.values());
  }

  // Get online users count
  getOnlineUsersCount(): number {
    return this.onlineUsers.size;
  }

  // Clear all online users (for testing)
  clearAll(): void {
    this.onlineUsers.clear();
    console.log('🧹 All online users cleared from queue');
  }
}

