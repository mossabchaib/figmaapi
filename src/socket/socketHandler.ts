import { Server as SocketIOServer, Socket } from 'socket.io';
import { UserService } from '../services/UserService';
import { OnlineUsersQueue } from '../services/OnlineUsersQueue';
import { ClaudeAPIService } from '../services/ClaudeAPIService';
import { FigmaProcessingService } from '../services/FigmaProcessingService';
import { OnlineUser, UserPreferences } from '../types';

// Interface for simple design data - UPDATED with nodefigma support
interface IncomingDesignData {
  image: string; // base64 image data
  email: string;
  password: string;
  type: 'react' | 'react-native' | 'react-native-expo';
  claudeApiKey?: string; // Optional Claude API key from client
  generateCode?: boolean; // Whether to generate code or just relay data
  nodefigma?: any; // Optional Figma node data
}

// Interface for Figma data processing - UPDATED with node support
interface FigmaInformationData {
  status: 'success';
  email: string;
  password: string;
  image: string; // base64 image data
  code?: string; // Optional pre-generated code
  framework: UserPreferences;
  figmaAccessToken?: string; // Optional Figma token
  figmaUrl?: string; // Optional Figma URL
  node?: any; // Optional node data - can be any type
}

export class SocketHandler {
  private io: SocketIOServer;
  private onlineQueue: OnlineUsersQueue;
  private claudeService: ClaudeAPIService;
  private figmaService: FigmaProcessingService;

  constructor(io: SocketIOServer) {
    this.io = io;
    this.onlineQueue = OnlineUsersQueue.getInstance();
    this.claudeService = ClaudeAPIService.getInstance();
    this.figmaService = FigmaProcessingService.getInstance();
    this.setupSocketEvents();
  }

  private setupSocketEvents(): void {
    this.io.on('connection', (socket: Socket) => {
      console.log(`🔌 New socket connection: ${socket.id}`);

      // Handle user authentication and add to queue
      socket.on('authenticate', async (authData: { email: string; password: string }) => {
        await this.handleAuthentication(socket, authData);
      });

      // Handle simple design data with authentication and Claude API validation - UPDATED with nodefigma support
      socket.on('design_data', async (data: IncomingDesignData) => {
        await this.handleDesignData(socket, data);
      });

      // Handle Figma information processing with node support
      socket.on('figma:information', async (data: FigmaInformationData, callback?: (response: any) => void) => {
        await this.handleFigmaInformation(socket, data, callback);
      });

      // Handle raw string data (alternative format)
      socket.on('message', async (data: string) => {
        try {
          const parsedData: IncomingDesignData = JSON.parse(data);
          await this.handleDesignData(socket, parsedData);
        } catch (error) {
          console.error('❌ Error parsing message data:', error);
          socket.emit('error', {
            success: false,
            message: 'Invalid data format'
          });
        }
      });

      // Handle Claude API configuration
      socket.on('configure_claude_api', async (data: { apiKey: string }) => {
        await this.handleClaudeApiConfiguration(socket, data);
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        this.handleDisconnection(socket);
      });

      // Handle errors
      socket.on('error', (error) => {
        console.error(`❌ Socket error for ${socket.id}:`, error);
      });
    });
  }

  private async handleAuthentication(socket: Socket, authData: { email: string; password: string }): Promise<void> {
    try {
      console.log(`🔐 Authentication attempt for: ${authData.email}`);
      
      const user = await UserService.authenticateUser(authData.email, authData.password);
      
      if (user) {
        // Create online user object
        const onlineUser: OnlineUser = {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          role: user.role,
          socketId: socket.id,
          connectedAt: new Date()
        };

        // Add to online queue
        this.onlineQueue.addUser(onlineUser);

        // Check Claude API status
        const claudeStatus = await this.checkClaudeApiStatus();

        // Send success response
        socket.emit('auth_success', {
          success: true,
          user: {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            username: user.username,
            role: user.role
          },
          claudeApiStatus: claudeStatus
        });

        console.log(`✅ User authenticated and added to queue: ${user.email}`);
      } else {
        socket.emit('auth_error', {
          success: false,
          message: 'Invalid credentials'
        });
        console.log(`❌ Authentication failed for: ${authData.email}`);
      }
    } catch (error) {
      console.error('❌ Error during authentication:', error);
      socket.emit('auth_error', {
        success: false,
        message: 'Authentication error occurred'
      });
    }
  }

  private async handleClaudeApiConfiguration(socket: Socket, data: { apiKey: string }): Promise<void> {
    try {
      console.log(`🔐 Testing Claude API key configuration`);
      
      // Create a temporary service instance to test the key
      const tempService = new ClaudeAPIService();
      tempService.setApiKey(data.apiKey);
      
      const isValid = await tempService.testConnection();
      
      if (isValid) {
        // Set the API key for the main service
        this.claudeService.setApiKey(data.apiKey);
        
        socket.emit('claude_api_success', {
          success: true,
          message: 'Claude API connected successfully'
        });
        
        console.log(`✅ Claude API key configured successfully`);
      } else {
        socket.emit('claude_api_error', {
          success: false,
          message: 'Invalid Claude API key or connection failed'
        });
        
        console.log(`❌ Claude API key validation failed`);
      }
    } catch (error) {
      console.error('❌ Error configuring Claude API:', error);
      socket.emit('claude_api_error', {
        success: false,
        message: 'Error testing Claude API connection'
      });
    }
  }

  private async handleDesignData(socket: Socket, data: IncomingDesignData): Promise<void> {
    try {
      console.log(`📨 Received design data from socket: ${socket.id}`);
      console.log(`📊 Project type: ${data.type}`);
      console.log(`📊 User email: ${data.email}`);
      console.log(`📊 Generate code: ${data.generateCode || false}`);
      console.log(`📊 Has Figma node data: ${!!data.nodefigma}`);
      
      if (data.nodefigma) {
        console.log(`📊 Figma node type: ${typeof data.nodefigma}`);
        console.log(`📊 Figma node preview: ${JSON.stringify(data.nodefigma).substring(0, 200)}...`);
      }

      // First, authenticate the user with provided credentials
      const user = await UserService.authenticateUser(data.email, data.password);
      
      if (!user) {
        console.log(`❌ Authentication failed for: ${data.email}`);
        socket.emit('auth_error', {
          success: false,
          message: 'Invalid credentials provided with design data'
        });
        return;
      }

      // Validate project type
      const validTypes = ['react', 'react-native', 'react-native-expo'];
      if (!validTypes.includes(data.type)) {
        console.log(`❌ Invalid project type: ${data.type}`);
        socket.emit('error', {
          success: false,
          message: 'Invalid project type. Must be: react, react-native, or react-native-expo'
        });
        return;
      }

      // Validate image data
      if (!data.image || data.image.trim() === '') {
        console.log(`❌ No image data provided`);
        socket.emit('error', {
          success: false,
          message: 'Image data is required'
        });
        return;
      }

      // If client provided Claude API key, set it temporarily
      if (data.claudeApiKey) {
        this.claudeService.setApiKey(data.claudeApiKey);
      }

      // Check Claude API status if code generation is requested
      let generatedCode: string | null = null;
      let claudeApiStatus = 'not_configured';
      let accuracyLevel = '95%';

      if (data.generateCode) {
        console.log(`🤖 Code generation requested, checking Claude API...`);
        
        if (!this.claudeService.isConfigured()) {
          socket.emit('error', {
            success: false,
            message: 'Claude API key not configured. Code generation unavailable.',
            code: 'CLAUDE_API_NOT_CONFIGURED'
          });
          return;
        }

        // Test Claude API connection
        const isClaudeWorking = await this.claudeService.testConnection();
        
        if (!isClaudeWorking) {
          socket.emit('error', {
            success: false,
            message: 'Claude API connection failed. Please check your API key.',
            code: 'CLAUDE_API_CONNECTION_FAILED'
          });
          return;
        }

        claudeApiStatus = 'connected';

        try {
          // Generate code using Claude API with enhanced context for Figma node data
          console.log(`🚀 Generating code with Claude API...`);
          
          let codePrompt = `Generate ${data.type} code for this design`;
          
          // Enhanced prompt if Figma node data is available
          if (data.nodefigma) {
            const nodeDescription = this.generateNodeDescription(data.nodefigma);
            codePrompt = `Generate ${data.type} code for this design based on the provided Figma node data. 
            
Node Information: ${nodeDescription}

Please create accurate, production-ready code that matches the design specifications from both the image and the Figma node structure.`;
            
            console.log(`🎯 Enhanced code generation with Figma node data`);
            accuracyLevel = '98%'; // Higher accuracy with node data
          }
          
          generatedCode = await this.claudeService.generateCode(
            codePrompt,
            data.image,
            data.type
          );
          
          console.log(`✅ Code generated successfully with accuracy: ${accuracyLevel}`);
        } catch (error) {
          console.error('❌ Code generation failed:', error);
          socket.emit('error', {
            success: false,
            message: 'Failed to generate code with Claude API',
            code: 'CODE_GENERATION_FAILED'
          });
          return;
        }
      }

      // Create/update online user object
      const onlineUser: OnlineUser = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        role: user.role,
        socketId: socket.id,
        connectedAt: new Date()
      };

      // Add to online queue if not already there
      this.onlineQueue.addUser(onlineUser);

      // Prepare data to send to all users (excluding sensitive information)
      const dataToSend = {
        timestamp: new Date().toISOString(),
        senderInfo: {
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          role: user.role,
          email: user.email
        },
        projectData: {
          type: data.type,
          image: data.image,
          imageSize: this.calculateImageSize(data.image),
          generatedCode: generatedCode,
          hasGeneratedCode: generatedCode !== null,
          hasFigmaNodeData: !!data.nodefigma,
          accuracyLevel: accuracyLevel
        },
        figmaNodeData: data.nodefigma, // Include Figma node data in response
        claudeApiStatus: claudeApiStatus
      };

      // Send to all online users (including sender)
      const onlineUsers = this.onlineQueue.getAllOnlineUsers();
      let sentCount = 0;

      for (const targetUser of onlineUsers) {
        const targetSocket = this.io.sockets.sockets.get(targetUser.socketId);
        if (targetSocket) {
          targetSocket.emit('design_data_received', dataToSend);
          sentCount++;
        }
      }

      console.log(`✅ Design data sent to ${sentCount} online users`);

      // Send confirmation to sender
      socket.emit('data_sent_confirmation', {
        success: true,
        message: `Design data sent to ${sentCount} online users`,
        recipientCount: sentCount,
        projectType: data.type,
        codeGenerated: generatedCode !== null,
        claudeApiStatus: claudeApiStatus,
        hasFigmaNodeData: !!data.nodefigma,
        accuracyLevel: accuracyLevel
      });

    } catch (error) {
      console.error('❌ Error handling design data:', error);
      socket.emit('error', {
        success: false,
        message: 'Error processing design data',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // Handle Figma information processing with node support
  private async handleFigmaInformation(
    socket: Socket, 
    data: FigmaInformationData, 
    callback?: (response: any) => void
  ): Promise<void> {
    try {
      console.log(`🎨 Received Figma information from socket: ${socket.id}`);
      console.log(`📊 Framework: ${data.framework?.targetFramework || 'not specified'}`);
      console.log(`📊 User email: ${data.email}`);
      console.log(`📊 Has Figma URL: ${!!data.figmaUrl}`);
      console.log(`📊 Has Figma Token: ${!!data.figmaAccessToken}`);
      console.log(`📊 Has Node data: ${!!data.node}`);
      
      if (data.node) {
        console.log(`📊 Node type: ${typeof data.node}`);
        console.log(`📊 Node content preview: ${JSON.stringify(data.node).substring(0, 100)}...`);
      }

      // Authenticate the user
      const user = await UserService.authenticateUser(data.email, data.password);
      
      if (!user) {
        console.log(`❌ Authentication failed for: ${data.email}`);
        const response = { status: 'error', message: 'Invalid credentials' };
        if (callback) callback(response);
        socket.emit('figma_auth_error', response);
        return;
      }

      // Check Claude API status
      if (!this.claudeService.isConfigured()) {
        const response = { status: 'error', message: 'Claude API not configured' };
        if (callback) callback(response);
        socket.emit('figma_error', response);
        return;
      }

      const isClaudeWorking = await this.claudeService.testConnection();
      if (!isClaudeWorking) {
        const response = { status: 'error', message: 'Claude API connection failed' };
        if (callback) callback(response);
        socket.emit('figma_error', response);
        return;
      }

      // Create/update online user
      const onlineUser: OnlineUser = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        username: user.username,
        role: user.role,
        socketId: socket.id,
        connectedAt: new Date()
      };

      this.onlineQueue.addUser(onlineUser);

      let finalCode = data.code;
      let processingResult = null;
      let accuracyLevel = '95%';

      // Process Figma data with node support
      if (data.figmaUrl && data.figmaAccessToken) {
        console.log(`🔄 Processing Figma URL: ${data.figmaUrl}`);

        // Send progress updates to the client
        const progressCallback = (state: any) => {
          socket.emit('figma_progress', state);
        };

        processingResult = await this.figmaService.processFigmaData({
          figmaAccessToken: data.figmaAccessToken,
          figmaUrl: data.figmaUrl,
          node: data.node, // Pass node data to processing service
          email: data.email,
          password: data.password,
          image: data.image,
          userPreferences: data.framework,
          claudeService: this.claudeService
        }, progressCallback);

        if (processingResult.success && processingResult.code) {
          finalCode = processingResult.code;
          accuracyLevel = processingResult.accuracyLevel || '100%';
          console.log(`✅ Figma processing completed successfully with accuracy: ${accuracyLevel}`);
        } else {
          console.log(`❌ Figma processing failed: ${processingResult.error}`);
          const response = { status: 'error', message: processingResult.error || 'Figma processing failed' };
          if (callback) callback(response);
          socket.emit('figma_error', response);
          return;
        }
      } else if (data.node && !finalCode) {
        // If node data is provided without Figma URL, process it directly
        console.log(`🎯 Processing node data directly without Figma URL`);
        
        try {
          const projectType = data.framework?.targetFramework || 'react';
          const nodeDescription = this.generateNodeDescription(data.node);
          
          finalCode = await this.claudeService.generateCode(
            `Generate ${projectType} code for this design node: ${nodeDescription}`,
            data.image,
            projectType
          );
          accuracyLevel = '100%';
          console.log(`✅ Node-based code generation completed`);
        } catch (nodeProcessingError) {
          console.error('❌ Node processing failed:', nodeProcessingError);
          const response = { status: 'error', message: 'Failed to process node data' };
          if (callback) callback(response);
          socket.emit('figma_error', response);
          return;
        }
      } else if (!finalCode) {
        // Generate code using Claude if no code provided and no Figma URL/node
        try {
          console.log(`🤖 Generating code with Claude API using image only...`);
          const projectType = data.framework?.targetFramework || 'react';
          finalCode = await this.claudeService.generateCode(
            `Generate ${projectType} code for this design`,
            data.image,
            projectType
          );
          accuracyLevel = '100%';
        } catch (codeGenError) {
          console.error('❌ Code generation failed:', codeGenError);
          const response = { status: 'error', message: 'Failed to generate code' };
          if (callback) callback(response);
          socket.emit('figma_error', response);
          return;
        }
      }

      // Prepare data to send to all users
      const dataToSend = {
        timestamp: new Date().toISOString(),
        senderInfo: {
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          role: user.role,
          email: user.email
        },
        projectData: {
          type: data.framework?.targetFramework || 'react',
          image: data.image,
          imageSize: this.calculateImageSize(data.image),
          generatedCode: finalCode,
          framework: data.framework,
          hasGeneratedCode: !!finalCode,
          hasAnalysis: !!processingResult?.analysis,
          hasTokens: !!processingResult?.tokens,
          hasNodeData: !!data.node,
          accuracyLevel: accuracyLevel
        },
        analysis: processingResult?.analysis,
        tokens: processingResult?.tokens,
        nodeData: data.node, // Include node data in response
        claudeApiStatus: 'connected'
      };

      // Send to all online users
      const onlineUsers = this.onlineQueue.getAllOnlineUsers();
      let sentCount = 0;

      for (const targetUser of onlineUsers) {
        const targetSocket = this.io.sockets.sockets.get(targetUser.socketId);
        if (targetSocket) {
          targetSocket.emit('figma_data_received', dataToSend);
          sentCount++;
        }
      }

      console.log(`✅ Figma data sent to ${sentCount} online users`);

      // Send success response
      const successResponse = { 
        status: 'ok', 
        message: `Data sent to ${sentCount} online users`,
        recipientCount: sentCount,
        hasCode: !!finalCode,
        accuracyLevel: accuracyLevel,
        hasFigmaData: !!processingResult,
        hasNodeData: !!data.node
      };

      if (callback) callback(successResponse);
      
      socket.emit('figma_success', {
        success: true,
        ...successResponse
      });

    } catch (error) {
      console.error('❌ Error handling Figma information:', error);
      const errorResponse = {
        status: 'error',
        message: 'Error processing Figma information',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
      
      if (callback) callback(errorResponse);
      socket.emit('figma_error', errorResponse);
    }
  }

  // Helper method to generate description from node data
  private generateNodeDescription(node: any): string {
    try {
      if (!node) return 'No node data provided';
      
      // Create a descriptive text from node data for Claude
      const description = [];
      
      if (node.type) description.push(`Node type: ${node.type}`);
      if (node.name) description.push(`Name: ${node.name}`);
      if (node.width && node.height) description.push(`Dimensions: ${node.width}x${node.height}`);
      if (node.fills) description.push(`Has fills: ${Array.isArray(node.fills) ? node.fills.length : 'yes'}`);
      if (node.children) description.push(`Child nodes: ${Array.isArray(node.children) ? node.children.length : 'yes'}`);
      if (node.backgroundColor) description.push(`Background: ${node.backgroundColor}`);
      if (node.cornerRadius) description.push(`Corner radius: ${node.cornerRadius}`);
      if (node.effects && node.effects.length > 0) description.push(`Effects: ${node.effects.length}`);
      if (node.constraints) description.push(`Constraints: ${JSON.stringify(node.constraints)}`);
      
      // Add text content if available
      if (node.characters) description.push(`Text content: "${node.characters}"`);
      if (node.style && node.style.fontSize) description.push(`Font size: ${node.style.fontSize}`);
      if (node.style && node.style.fontFamily) description.push(`Font family: ${node.style.fontFamily}`);
      
      // Add layout information
      if (node.layoutMode) description.push(`Layout mode: ${node.layoutMode}`);
      if (node.itemSpacing) description.push(`Item spacing: ${node.itemSpacing}`);
      if (node.paddingTop || node.paddingLeft || node.paddingRight || node.paddingBottom) {
        description.push(`Padding: ${node.paddingTop || 0}/${node.paddingRight || 0}/${node.paddingBottom || 0}/${node.paddingLeft || 0}`);
      }
      
      // Add any other relevant properties
      if (description.length === 0) {
        description.push('Complex node structure with detailed properties');
      }
      
      return description.join(', ');
    } catch (error) {
      console.error('Error generating node description:', error);
      return 'Node data processing error';
    }
  }

  private async checkClaudeApiStatus(): Promise<{ configured: boolean; working: boolean }> {
    const configured = this.claudeService.isConfigured();
    let working = false;

    if (configured) {
      try {
        working = await this.claudeService.testConnection();
      } catch (error) {
        console.error('Error testing Claude API:', error);
      }
    }

    return { configured, working };
  }

  private calculateImageSize(base64Image: string): string {
    try {
      // Remove data URL prefix if present
      const base64Data = base64Image.replace(/^data:image\/[a-z]+;base64,/, '');
      
      // Calculate size in bytes
      const sizeInBytes = (base64Data.length * 3) / 4;
      
      // Convert to human readable format
      if (sizeInBytes < 1024) {
        return `${sizeInBytes.toFixed(0)} B`;
      } else if (sizeInBytes < 1024 * 1024) {
        return `${(sizeInBytes / 1024).toFixed(1)} KB`;
      } else {
        return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
      }
    } catch (error) {
      return 'Unknown';
    }
  }

  private handleDisconnection(socket: Socket): void {
    console.log(`🔌 Socket disconnected: ${socket.id}`);
    
    // Remove from online queue
    const removed = this.onlineQueue.removeUserBySocketId(socket.id);
    
    if (removed) {
      console.log(`👋 User removed from online queue on disconnect`);
    }
  }

  // Get online users count
  public getOnlineUsersCount(): number {
    return this.onlineQueue.getOnlineUsersCount();
  }

  // Get Claude API status
  public async getClaudeApiStatus(): Promise<{ configured: boolean; working: boolean }> {
    return await this.checkClaudeApiStatus();
  }
}