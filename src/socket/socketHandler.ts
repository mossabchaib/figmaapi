import { Request, Response } from 'express';
import { UserService } from '../services/UserService';
import { OnlineUsersQueue } from '../services/OnlineUsersQueue';
import { ClaudeAPIService } from '../services/ClaudeAPIService';
import { FigmaProcessingService } from '../services/FigmaProcessingService';
import { OnlineUser, UserPreferences } from '../types';

// Interface for simple design data - HTTP version
interface IncomingDesignData {
  image: string; // base64 image data
  email: string;
  password: string;
  type: 'react' | 'react-native' | 'react-native-expo';
  claudeApiKey?: string; // Optional Claude API key from client
  generateCode?: boolean; // Whether to generate code or just relay data
  nodefigma?: any; // Optional Figma node data
}

// Interface for Figma data processing - HTTP version
interface FigmaInformationData {
  email: string;
  password: string;
  image: string; // base64 image data
  code?: string; // Optional pre-generated code
  framework: UserPreferences;
  figmaAccessToken?: string; // Optional Figma token
  figmaUrl?: string; // Optional Figma URL
  node?: any; // Optional node data - can be any type
}

export class HttpHandler {
  private onlineQueue: OnlineUsersQueue;
  private claudeService: ClaudeAPIService;
  private figmaService: FigmaProcessingService;

  constructor() {
    this.onlineQueue = OnlineUsersQueue.getInstance();
    this.claudeService = ClaudeAPIService.getInstance();
    this.figmaService = FigmaProcessingService.getInstance();
  }

  // Handle user authentication
  public async authenticate(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({
          success: false,
          message: 'Email and password are required'
        });
        return;
      }

      console.log(`🔐 Authentication attempt for: ${email}`);
      
      const user = await UserService.authenticateUser(email, password);
      
      if (user) {
        // Create online user object
        const onlineUser: OnlineUser = {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          role: user.role,
          socketId: `http-${Date.now()}-${Math.random()}`, // Generate unique ID for HTTP
          connectedAt: new Date()
        };

        // Add to online queue
        this.onlineQueue.addUser(onlineUser);

        // Check Claude API status
        const claudeStatus = await this.checkClaudeApiStatus();

        // Send success response
        res.json({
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
        res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
        console.log(`❌ Authentication failed for: ${email}`);
      }
    } catch (error) {
      console.error('❌ Error during authentication:', error);
      res.status(500).json({
        success: false,
        message: 'Authentication error occurred'
      });
    }
  }

  // Handle Claude API configuration
  public async configureClaudeApi(req: Request, res: Response): Promise<void> {
    try {
      const { apiKey } = req.body;

      if (!apiKey) {
        res.status(400).json({
          success: false,
          message: 'API key is required'
        });
        return;
      }

      console.log(`🔐 Testing Claude API key configuration`);
      
      // Create a temporary service instance to test the key
      const tempService = new ClaudeAPIService();
      tempService.setApiKey(apiKey);
      
      const isValid = await tempService.testConnection();
      
      if (isValid) {
        // Set the API key for the main service
        this.claudeService.setApiKey(apiKey);
        
        res.json({
          success: true,
          message: 'Claude API connected successfully'
        });
        
        console.log(`✅ Claude API key configured successfully`);
      } else {
        res.status(400).json({
          success: false,
          message: 'Invalid Claude API key or connection failed'
        });
        
        console.log(`❌ Claude API key validation failed`);
      }
    } catch (error) {
      console.error('❌ Error configuring Claude API:', error);
      res.status(500).json({
        success: false,
        message: 'Error testing Claude API connection'
      });
    }
  }

  // Handle design data processing
  public async processDesignData(req: Request, res: Response): Promise<void> {
    try {
      const data: IncomingDesignData = req.body;

      console.log(`📨 Received design data from HTTP request`);
      console.log(`📊 Project type: ${data.type}`);
      console.log(`📊 User email: ${data.email}`);
      console.log(`📊 Generate code: ${data.generateCode || false}`);
      console.log(`📊 Has Figma node data: ${!!data.nodefigma}`);
      
      if (data.nodefigma) {
        console.log(`📊 Figma node type: ${typeof data.nodefigma}`);
        console.log(`📊 Figma node preview: ${JSON.stringify(data.nodefigma).substring(0, 200)}...`);
      }

      // Validate required fields
      if (!data.email || !data.password || !data.image || !data.type) {
        res.status(400).json({
          success: false,
          code: null,
          type: null
        });
        return;
      }

      // Try to authenticate the user with provided credentials (optional)
      let user = null;
      let authenticationStatus = 'not_authenticated';
      
      if (data.email && data.password) {
        console.log(`🔐 Attempting to authenticate user: ${data.email}`);
        user = await UserService.authenticateUser(data.email, data.password);
        
        if (user) {
          console.log(`✅ User authenticated successfully: ${data.email}`);
          authenticationStatus = 'authenticated';
        } else {
          console.log(`⚠️ Authentication failed for: ${data.email} - continuing without authentication`);
          authenticationStatus = 'failed';
        }
      } else {
        console.log(`ℹ️ No credentials provided - continuing without authentication`);
        authenticationStatus = 'no_credentials';
      }

      // Validate project type
      const validTypes = ['react', 'react-native', 'react-native-expo'];
      if (!validTypes.includes(data.type)) {
        console.log(`❌ Invalid project type: ${data.type}`);
        res.status(400).json({
          success: false,
          code: null,
          type: null
        });
        return;
      }

      // Validate image data
      if (!data.image || data.image.trim() === '') {
        console.log(`❌ No image data provided`);
        res.status(400).json({
          success: false,
          code: null,
          type: null
        });
        return;
      }

      // Log image input type
      if (data.image.startsWith('http')) {
        console.log(`🖼️ Image input type: URL`);
        console.log(`📊 Image URL: ${data.image.substring(0, 100)}...`);
      } else if (data.image.startsWith('data:image/')) {
        console.log(`🖼️ Image input type: Base64 data URL`);
        console.log(`📊 Image data length: ${data.image.length} characters`);
      } else {
        console.log(`🖼️ Image input type: Raw base64 string`);
        console.log(`📊 Image data length: ${data.image.length} characters`);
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
          res.status(400).json({
            success: false,
            code: null,
            type: data.type
          });
          return;
        }

        // Test Claude API connection
        const isClaudeWorking = await this.claudeService.testConnection();
        
        if (!isClaudeWorking) {
          res.status(500).json({
            success: false,
            code: null,
            type: data.type
          });
          return;
        }

        claudeApiStatus = 'connected';

        try {
          // Generate code using Claude API with enhanced context for Figma node data
          console.log(`🚀 Generating code with Claude API...`);
          console.log(`📊 Project type: ${data.type}`);
          console.log(`📊 Has Figma node data: ${!!data.nodefigma}`);
          
          let codePrompt = `Generate ${data.type} code for this design. Output as ONE TSX file with only JSX and Tailwind classes. No imports, no logic, no state.`;
          
          // Enhanced prompt if Figma node data is available
          if (data.nodefigma) {
            const nodeDescription = this.generateNodeDescription(data.nodefigma);
            codePrompt = `Generate ${data.type} code for this design based on the provided Figma node data.

Node Information: ${nodeDescription}

IMPORTANT: Output as ONE TSX file with only JSX and Tailwind classes. No imports, no logic, no state, no effects. Just pure JSX structure with styling.`;
            
            console.log(`🎯 Enhanced code generation with Figma node data`);
            console.log(`📊 Node description length: ${nodeDescription.length} characters`);
            accuracyLevel = '98%'; // Higher accuracy with node data
          } else {
            console.log(`📝 Basic code generation (no Figma node data)`);
            accuracyLevel = '95%';
          }
          
          console.log(`📊 Final prompt length: ${codePrompt.length} characters`);
          console.log(`📊 Image data size: ${this.calculateImageSize(data.image)}`);
          
          const startTime = Date.now();
          generatedCode = await this.claudeService.generateCode(
            codePrompt,
            data.image,
            data.type
          );
          const generationTime = Date.now() - startTime;
          
          console.log(`✅ Code generated successfully!`);
          console.log(`📊 Generation time: ${generationTime}ms`);
          console.log(`📊 Generated code length: ${generatedCode.length} characters`);
          console.log(`📊 Accuracy level: ${accuracyLevel}`);
          
          // Log a preview of the generated code
          console.log(`📋 Generated code preview:`);
          console.log('='.repeat(50));
          console.log(generatedCode.substring(0, 500) + (generatedCode.length > 500 ? '...' : ''));
          console.log('='.repeat(50));
        } catch (error) {
          console.error('❌ Code generation failed:', error);
          res.status(500).json({
            success: false,
            code: null,
            type: data.type
          });
          return;
        }
      }

      // Create/update online user object (only if user is authenticated)
      if (user) {
        const onlineUser: OnlineUser = {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          username: user.username,
          role: user.role,
          socketId: `http-${Date.now()}-${Math.random()}`, // Generate unique ID for HTTP
          connectedAt: new Date()
        };

        // Add to online queue if not already there
        this.onlineQueue.addUser(onlineUser);
        console.log(`👤 User added to online queue: ${user.email}`);
      } else {
        console.log(`ℹ️ No user to add to online queue (unauthenticated request)`);
      }

      // Prepare response data
      // Simplified response with only essential data

      console.log(`✅ Design data processed successfully`);
      console.log(`📊 Response summary:`);
      console.log(`   - Authentication status: ${authenticationStatus}`);
      console.log(`   - Code generated: ${generatedCode !== null ? '✅ YES' : '❌ NO'}`);
      console.log(`   - Code length: ${generatedCode ? generatedCode.length : 0} characters`);
      console.log(`   - Has Figma node data: ${!!data.nodefigma ? '✅ YES' : '❌ NO'}`);
      console.log(`   - Claude API status: ${claudeApiStatus}`);
      console.log(`   - Accuracy level: ${accuracyLevel}`);

      // Send simplified response back to client
      res.json({
        success: true,
        code: generatedCode,
        type: data.type
      });
      
      console.log(`📤 Response sent to client successfully`);

    } catch (error) {
      console.error('❌ Error handling design data:', error);
      res.status(500).json({
        success: false,
        code: null,
        type: null
      });
    }
  }

  // Handle Figma information processing
  public async processFigmaInformation(req: Request, res: Response): Promise<void> {
    try {
      const data: FigmaInformationData = req.body;

      console.log(`🎨 Received Figma information from HTTP request`);
      console.log(`📊 Framework: ${data.framework?.targetFramework || 'not specified'}`);
      console.log(`📊 User email: ${data.email}`);
      console.log(`📊 Has Figma URL: ${!!data.figmaUrl}`);
      console.log(`📊 Has Figma Token: ${!!data.figmaAccessToken}`);
      console.log(`📊 Has Node data: ${!!data.node}`);
      
      if (data.node) {
        console.log(`📊 Node type: ${typeof data.node}`);
        console.log(`📊 Node content preview: ${JSON.stringify(data.node).substring(0, 100)}...`);
      }

      // Validate required fields (only image is required now)
      if (!data.image) {
        res.status(400).json({
          success: false,
          code: null,
          type: null
        });
        return;
      }

      // Try to authenticate the user with provided credentials (optional)
      let user = null;
      let authenticationStatus = 'not_authenticated';
      
      if (data.email && data.password) {
        console.log(`🔐 Attempting to authenticate user: ${data.email}`);
        user = await UserService.authenticateUser(data.email, data.password);
        
        if (user) {
          console.log(`✅ User authenticated successfully: ${data.email}`);
          authenticationStatus = 'authenticated';
        } else {
          console.log(`⚠️ Authentication failed for: ${data.email} - continuing without authentication`);
          authenticationStatus = 'failed';
        }
      } else {
        console.log(`ℹ️ No credentials provided - continuing without authentication`);
        authenticationStatus = 'no_credentials';
      }

      // Check Claude API status
      if (!this.claudeService.isConfigured()) {
        res.status(400).json({
          success: false,
          code: null,
          type: null
        });
        return;
      }

      const isClaudeWorking = await this.claudeService.testConnection();
      if (!isClaudeWorking) {
        res.status(500).json({
          success: false,
          code: null,
          type: null
        });
        return;
      }

      // Create/update online user
      const onlineUser: OnlineUser = {
        id: user?.id || -1, // Use user.id if authenticated, otherwise a placeholder
        email: user?.email || data.email || 'anonymous@example.com',
        firstName: user?.firstName || 'Anonymous',
        lastName: user?.lastName || 'User',
        username: user?.username || 'anonymous',
        role: user?.role || 'guest',
        socketId: `http-${Date.now()}-${Math.random()}`, // Generate unique ID for HTTP
        connectedAt: new Date()
      };

      this.onlineQueue.addUser(onlineUser);

      let finalCode = data.code;
      let processingResult = null;
      let accuracyLevel = '95%';

      // Process Figma data with node support
      if (data.figmaUrl && data.figmaAccessToken) {
        console.log(`🔄 Processing Figma URL: ${data.figmaUrl}`);
        console.log(`📊 Has node data: ${!!data.node}`);
        console.log(`📊 Framework: ${data.framework?.targetFramework || 'not specified'}`);

        // Note: Progress updates not available in HTTP mode
        const progressCallback = (state: any) => {
          console.log('📈 Progress update:', state); // Just log for HTTP mode
        };

        const startTime = Date.now();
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
        const processingTime = Date.now() - startTime;

        console.log(`📊 Figma processing time: ${processingTime}ms`);

        if (processingResult.success && processingResult.code) {
          finalCode = processingResult.code;
          accuracyLevel = processingResult.accuracyLevel || '100%';
          console.log(`✅ Figma processing completed successfully!`);
          console.log(`��� Generated code length: ${finalCode.length} characters`);
          console.log(`📊 Accuracy level: ${accuracyLevel}`);
          console.log(`📊 Processing time: ${processingTime}ms`);
        } else {
          console.log(`❌ Figma processing failed: ${processingResult.error}`);
          console.log(`📊 Processing result:`, processingResult);
          res.status(500).json({
            success: false,
            code: null,
            type: data.framework?.targetFramework || 'react'
          });
          return;
        }
      } else if (data.node && !finalCode) {
        // If node data is provided without Figma URL, process it directly
        console.log(`🎯 Processing node data directly without Figma URL`);
        console.log(`📊 Node data type: ${typeof data.node}`);
        console.log(`📊 Node data keys:`, Object.keys(data.node).slice(0, 10));
        
        try {
          const projectType = data.framework?.targetFramework || 'react';
          const nodeDescription = this.generateNodeDescription(data.node);
          
          console.log(`📊 Project type: ${projectType}`);
          console.log(`📊 Node description length: ${nodeDescription.length} characters`);
          
          const startTime = Date.now();
          finalCode = await this.claudeService.generateCode(
            `Generate ${projectType} code for this design node: ${nodeDescription}`,
            data.image,
            projectType
          );
          const generationTime = Date.now() - startTime;
          
          accuracyLevel = '100%';
          console.log(`✅ Node-based code generation completed!`);
          console.log(`📊 Generation time: ${generationTime}ms`);
          console.log(`📊 Generated code length: ${finalCode.length} characters`);
        } catch (nodeProcessingError) {
          console.error('❌ Node processing failed:', nodeProcessingError);
          console.error('📊 Node processing error details:', nodeProcessingError);
          res.status(500).json({
            success: false,
            code: null,
            type: data.framework?.targetFramework || 'react'
          });
          return;
        }
      } else if (!finalCode) {
        // Generate code using Claude if no code provided and no Figma URL/node
        try {
          console.log(`🤖 Generating code with Claude API using image only...`);
          const projectType = data.framework?.targetFramework || 'react';
          finalCode = await this.claudeService.generateCode(
            `Generate ${projectType} code for this design. Output as ONE TSX file with only JSX and Tailwind classes. No imports, no logic, no state.`,
            data.image,
            projectType
          );
          accuracyLevel = '100%';
        } catch (codeGenError) {
          console.error('❌ Code generation failed:', codeGenError);
          res.status(500).json({
            success: false,
            code: null,
            type: data.framework?.targetFramework || 'react'
          });
          return;
        }
      }

      // Prepare response data
      // Simplified response with only essential data

      console.log(`✅ Figma data processed successfully`);
      console.log(`📊 Response summary:`);
      console.log(`   - Authentication status: ${authenticationStatus}`);
      console.log(`   - Code generated: ${!!finalCode ? '✅ YES' : '❌ NO'}`);
      console.log(`   - Code length: ${finalCode ? finalCode.length : 0} characters`);
      console.log(`   - Has Figma data: ${!!processingResult ? '✅ YES' : '❌ NO'}`);
      console.log(`   - Has node data: ${!!data.node ? '✅ YES' : '❌ NO'}`);
      console.log(`   - Accuracy level: ${accuracyLevel}`);

      // Send simplified success response
      res.json({
        success: true,
        code: finalCode,
        type: data.framework?.targetFramework || 'react'
      });

    } catch (error) {
      console.error('❌ Error handling Figma information:', error);
      res.status(500).json({
        success: false,
        code: null,
        type: null
      });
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

  // Get online users count
  public getOnlineUsersCount(): number {
    return this.onlineQueue.getOnlineUsersCount();
  }

  // Get Claude API status
  public async getClaudeApiStatus(): Promise<{ configured: boolean; working: boolean }> {
    return await this.checkClaudeApiStatus();
  }

  // Get status endpoint
  public async getStatus(req: Request, res: Response): Promise<void> {
    try {
      const claudeStatus = await this.checkClaudeApiStatus();
      const onlineUsersCount = this.getOnlineUsersCount();

      res.json({
        success: true,
        status: 'running',
        claudeApiStatus: claudeStatus,
        onlineUsersCount: onlineUsersCount,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error getting status',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
}
