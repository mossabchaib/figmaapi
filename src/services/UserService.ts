import { PrismaClient, User, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export class UserService {
  // Authenticate user by email and password
  static async authenticateUser(email: string, password: string): Promise<User | null> {
    try {
      const user = await prisma.user.findUnique({
        where: { email }
      });

      if (!user) {
        console.log(`❌ User not found with email: ${email}`);
        return null;
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      
      if (!isPasswordValid) {
        console.log(`❌ Invalid password for user: ${email}`);
        return null;
      }

      console.log(`✅ User authenticated successfully: ${email}`);
      return user;
    } catch (error) {
      console.error('❌ Error authenticating user:', error);
      return null;
    }
  }

  // Create a new user (for testing purposes)
  static async createUser(userData: {
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
    role: Role;
  }): Promise<User | null> {
    try {
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      
      const user = await prisma.user.create({
        data: {
          ...userData,
          password: hashedPassword
        }
      });

      console.log(`✅ User created successfully: ${userData.email}`);
      return user;
    } catch (error) {
      console.error('❌ Error creating user:', error);
      return null;
    }
  }

  // Get user by email
  static async getUserByEmail(email: string): Promise<User | null> {
    try {
      return await prisma.user.findUnique({
        where: { email }
      });
    } catch (error) {
      console.error('❌ Error getting user by email:', error);
      return null;
    }
  }

  // Get all users
  static async getAllUsers(): Promise<User[]> {
    try {
      return await prisma.user.findMany({
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          username: true,
          role: true,
          createdAt: true
        }
      });
    } catch (error) {
      console.error('❌ Error getting all users:', error);
      return [];
    }
  }
}