import { Request, Response } from 'express';
import { UserService } from '../services/UserService';
import { OnlineUsersQueue } from '../services/OnlineUsersQueue';

export class UserController {
  // Get all users
  static async getAllUsers(req: Request, res: Response): Promise<void> {
    try {
      const users = await UserService.getAllUsers();
      res.json({
        success: true,
        data: users,
        count: users.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching users',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Get online users
  static async getOnlineUsers(req: Request, res: Response): Promise<void> {
    try {
      const onlineQueue = OnlineUsersQueue.getInstance();
      const onlineUsers = onlineQueue.getAllOnlineUsers();
      
      // Remove sensitive data before sending
      const sanitizedUsers = onlineUsers.map(user => ({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        role: user.role,
        connectedAt: user.connectedAt
      }));

      res.json({
        success: true,
        data: sanitizedUsers,
        count: sanitizedUsers.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching online users',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Create user (for testing)
  static async createUser(req: Request, res: Response): Promise<void> {
    try {
      const { firstName, lastName, email, username, password, role } = req.body;
      
      if (!firstName || !lastName || !email || !username || !password || !role) {
        res.status(400).json({
          success: false,
          message: 'All fields are required'
        });
        return;
      }

      const user = await UserService.createUser({
        firstName,
        lastName,
        email,
        username,
        password,
        role
      });

      if (user) {
        res.status(201).json({
          success: true,
          message: 'User created successfully',
          data: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            username: user.username,
            role: user.role
          }
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Failed to create user'
        });
      }
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error creating user',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}