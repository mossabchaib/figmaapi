// services/ClaudeAPIService.ts
import axios from 'axios';
import { EnhancedClaudePrompts } from './EnhancedClaudePrompts';

export class ClaudeAPIService {
  private apiKey: string = process.env.CLAUDE_API_KEY || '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';
  private static instance: ClaudeAPIService;

  constructor() {
    console.log(`🔧 Claude API key loaded: ${this.apiKey ? '✅ YES' : '❌ NO'}`);
  }

  public static getInstance(): ClaudeAPIService {
    if (!ClaudeAPIService.instance) {
      ClaudeAPIService.instance = new ClaudeAPIService();
    }
    return ClaudeAPIService.instance;
  }

  public setApiKey(apiKey: string): void {
    console.log('🔑 Setting Claude API key...');
    this.apiKey = apiKey;
    console.log('✅ Claude API key set successfully');
  }

  public getApiKey(): string | null {
    return this.apiKey;
  }

  public isConfigured(): boolean {
    const configured = this.apiKey !== null && this.apiKey.trim() !== '';
    console.log(`🔧 Claude API configured: ${configured ? '✅ YES' : '❌ NO'}`);
    return configured;
  }

  public async testConnection(): Promise<boolean> {
    console.log('🧪 Testing Claude API connection...');

    if (!this.isConfigured()) {
      console.log('❌ Claude API not configured - cannot test connection');
      return false;
    }

    try {
      console.log('📡 Sending test request to Claude API...');
      console.log(`🔑 Using API key: ${this.apiKey.substring(0, 15)}...`);

      const startTime = Date.now();

      const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 10,
          messages: [
            {
              role: 'user',
              content: 'Hello'
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
            'anthropic-version': '2023-06-01'
          },
          timeout: 10000 // 10 second timeout
        }
      );

      const responseTime = Date.now() - startTime;
      console.log(`✅ Claude API test successful! Response time: ${responseTime}ms`);
      console.log(`📊 Response status: ${response.status}`);
      console.log(`📊 Response data:`, response.data);

      return response.status === 200;
    } catch (error) {
      console.error('❌ Claude API test failed:', error);
      if (axios.isAxiosError(error)) {
        console.error(`📊 Error status: ${error.response?.status}`);
        console.error(`📊 Error message: ${error.message}`);
        console.error(`📊 Error data:`, error.response?.data);
        console.error(`📊 Full error response:`, error.response);
      }
      return false;
    }
  }

  // Convert image URL to base64
  public async convertImageUrlToBase64(imageUrl: string): Promise<string> {
    console.log(`🖼️ Converting image URL to base64: ${imageUrl}`);
    
    try {
      const startTime = Date.now();
      
      // Fetch the image
      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: 30000, // 30 second timeout for image download
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const downloadTime = Date.now() - startTime;
      console.log(`✅ Image downloaded successfully! Download time: ${downloadTime}ms`);
      console.log(`📊 Image size: ${response.data.length} bytes`);

      // Convert to base64
      const buffer = Buffer.from(response.data);
      const base64 = buffer.toString('base64');
      
      // Determine MIME type from response headers or URL
      let mimeType = 'image/png'; // default
      const contentType = response.headers['content-type'];
      if (contentType && contentType.startsWith('image/')) {
        mimeType = contentType;
      } else {
        // Try to determine from URL extension
        const url = new URL(imageUrl);
        const pathname = url.pathname.toLowerCase();
        if (pathname.endsWith('.jpg') || pathname.endsWith('.jpeg')) {
          mimeType = 'image/jpeg';
        } else if (pathname.endsWith('.png')) {
          mimeType = 'image/png';
        } else if (pathname.endsWith('.gif')) {
          mimeType = 'image/gif';
        } else if (pathname.endsWith('.webp')) {
          mimeType = 'image/webp';
        }
      }

      const dataUrl = `data:${mimeType};base64,${base64}`;
      console.log(`✅ Image converted to base64 successfully!`);
      console.log(`📊 MIME type: ${mimeType}`);
      console.log(`📊 Base64 length: ${base64.length} characters`);
      
      return dataUrl;
    } catch (error) {
      console.error('❌ Failed to convert image URL to base64:', error);
      if (axios.isAxiosError(error)) {
        console.error(`📊 Error status: ${error.response?.status}`);
        console.error(`📊 Error message: ${error.message}`);
      }
      throw new Error(`Failed to convert image URL to base64: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Check if input is a URL
  private isImageUrl(input: string): boolean {
    try {
      const url = new URL(input);
      const pathname = url.pathname.toLowerCase();
      return url.protocol.startsWith('http') && (
        pathname.endsWith('.jpg') || 
        pathname.endsWith('.jpeg') || 
        pathname.endsWith('.png') || 
        pathname.endsWith('.gif') || 
        pathname.endsWith('.webp') ||
        pathname.includes('image') ||
        url.hostname.includes('img') ||
        url.hostname.includes('cdn')
      );
    } catch {
      return false;
    }
  }

  public async generateCode(prompt: string, imageData: string, projectType: string): Promise<string> {
    console.log('🚀 Starting Claude API code generation...');
    console.log(`📊 Project type: ${projectType}`);
    console.log(`📊 Prompt length: ${prompt.length} characters`);
    console.log(`📊 Image data length: ${imageData.length} characters`);
    
    if (!this.isConfigured()) {
      console.log('❌ Claude API key not configured');
      throw new Error('Claude API key not configured');
    }

    // Validate inputs
    if (!prompt || prompt.trim() === '') {
      console.log('❌ Empty prompt provided');
      throw new Error('Prompt cannot be empty');
    }

    if (!imageData || imageData.trim() === '') {
      console.log('❌ Empty image data provided');
      throw new Error('Image data cannot be empty');
    }

    if (!projectType || !['react', 'react-native', 'react-native-expo'].includes(projectType)) {
      console.log(`❌ Invalid project type: ${projectType}`);
      throw new Error('Invalid project type');
    }

    console.log('✅ Input validation passed');

    // Validate API key format
    if (!this.apiKey.startsWith('sk-ant-api')) {
      console.log('❌ Invalid Claude API key format - should start with "sk-ant-api"');
      throw new Error('Invalid Claude API key format');
    }

    console.log(`🔑 API key format validation passed: ${this.apiKey.substring(0, 15)}...`);

    // Check if imageData is a URL and convert to base64 if needed
    let finalImageData = imageData;
    if (this.isImageUrl(imageData)) {
      console.log('🖼️ Detected image URL, converting to base64...');
      try {
        finalImageData = await this.convertImageUrlToBase64(imageData);
        console.log('✅ Image URL successfully converted to base64');
      } catch (error) {
        console.error('❌ Failed to convert image URL:', error);
        throw new Error('Failed to convert image URL to base64');
      }
    } else if (imageData.startsWith('data:image/')) {
      console.log('🖼️ Image data is already a base64 data URL');
      finalImageData = imageData;
    } else if (imageData.includes('/') || imageData.includes('\\')) {
      console.error('❌ File paths are not supported. Please provide:');
      console.error('   1. A base64 data URL (data:image/png;base64,...)');
      console.error('   2. An image URL (https://example.com/image.png)');
      console.error('   3. A raw base64 string');
      console.error(`📊 Received: ${imageData}`);
      throw new Error('File paths are not supported. Please provide a base64 data URL, image URL, or raw base64 string.');
    } else {
      console.log('⚠️ Image data is not a URL or base64 data URL, treating as base64 string');
      // Assume it's a raw base64 string and add data URL prefix
      finalImageData = `data:image/png;base64,${imageData}`;
    }

    try {
      console.log('📡 Sending code generation request to Claude API...');

      // Debug logging
      console.log(`🔍 Request details:`);
      console.log(`   - API endpoint: https://api.anthropic.com/v1/messages`);
      console.log(`   - Model: claude-3-5-sonnet-20241022`);
      console.log(`   - Max tokens: 4000`);
      console.log(`   - API key length: ${this.apiKey.length}`);
      console.log(`   - API key prefix: ${this.apiKey.substring(0, 15)}...`);
      console.log(`   - Final image data length: ${finalImageData.length}`);
      console.log(`   - Final image data type: ${finalImageData.startsWith('data:') ? 'data URL' : 'raw base64'}`);
      console.log(`   - Prompt length: ${prompt.length}`);

      const startTime = Date.now();

      const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 4000,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'text',
                  text: EnhancedClaudePrompts.generatePrecisionPrompt(projectType, prompt)
                },
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: 'image/png',
                    data: finalImageData.replace(/^data:image\/[a-z]+;base64,/, '')
                  }
                }
              ]
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
            'anthropic-version': '2023-06-01'
          },
          timeout: 30000 // 30 second timeout for code generation
        }
      );

      const responseTime = Date.now() - startTime;
      console.log(`✅ Claude API response received! Response time: ${responseTime}ms`);
      console.log(`📊 Response status: ${response.status}`);
      console.log(`📊 Response headers:`, response.headers);
      
      // Extract the generated code
      const generatedCode = response.data.content[0].text;
      console.log(`📊 Generated code length: ${generatedCode.length} characters`);
      console.log(`📊 Generated code preview:`, generatedCode.substring(0, 200) + '...');
      
      // Analyze the quality of the generated code
      const qualityScore = this.analyzeCodeQuality(generatedCode, projectType);
      console.log(`📊 Code quality score: ${qualityScore}/100`);
      
      if (qualityScore >= 80) {
        console.log('🎉 EXCELLENT code quality!');
      } else if (qualityScore >= 60) {
        console.log('👍 GOOD code quality');
      } else if (qualityScore >= 40) {
        console.log('⚠️ FAIR code quality - may need improvements');
      } else {
        console.log('❌ POOR code quality - consider regenerating');
      }
      
      // Log detailed analysis
      this.logDetailedAnalysis(generatedCode, projectType);
      
      return generatedCode;
    } catch (error) {
      console.error('❌ Claude API code generation failed:', error);

      let errorMessage = 'Failed to generate code with Claude API';

      if (axios.isAxiosError(error)) {
        console.error(`📊 Error status: ${error.response?.status}`);
        console.error(`📊 Error message: ${error.message}`);
        console.error(`📊 Error data:`, error.response?.data);
        console.error(`📊 Request URL: ${error.config?.url}`);
        console.error(`📊 Request headers:`, error.config?.headers);

        // Provide more specific error messages based on status code
        if (error.response?.status === 401) {
          errorMessage = 'Claude API authentication failed - invalid API key';
        } else if (error.response?.status === 429) {
          errorMessage = 'Claude API rate limit exceeded - please try again later';
        } else if (error.response?.status === 400) {
          errorMessage = `Claude API bad request: ${error.response?.data?.error?.message || 'Invalid request format'}`;
        } else if (error.response?.status === 500) {
          errorMessage = 'Claude API server error - please try again later';
        } else if (error.code === 'ECONNABORTED') {
          errorMessage = 'Claude API request timeout - please try again';
        } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
          errorMessage = 'Cannot connect to Claude API - check internet connection';
        } else if (error.response?.status) {
          errorMessage = `Claude API error (${error.response.status}): ${error.response?.data?.error?.message || error.message}`;
        }
      } else if (error instanceof Error) {
        console.error(`📊 Non-axios error: ${error.message}`);
        errorMessage = `Code generation error: ${error.message}`;
      }

      console.error(`🔍 Final error message: ${errorMessage}`);
      throw new Error(errorMessage);
    }
  }

  private analyzeCodeQuality(code: string, projectType: string): number {
    let score = 0;
    const checks = [];

    // Determine if this is JSX-only format (our new standard for 95%+ accuracy)
    const isJSXOnly = !code.includes('import') && !code.includes('export') && !code.includes('function') && !code.includes('const ');

    if (isJSXOnly) {
      // JSX-Only Quality Analysis (optimized for 95%+ accuracy target)

      // Check for valid JSX structure (30 points)
      if (code.includes('<') && code.includes('>')) {
        score += 30;
        checks.push('✅ Has JSX structure');
      } else {
        checks.push('❌ Missing JSX structure');
      }

      // Check for balanced tags (25 points)
      const openTags = (code.match(/<[^/][^>]*>/g) || []).length;
      const closeTags = (code.match(/<\/[^>]*>/g) || []).length;
      const selfClosingTags = (code.match(/<[^>]*\/>/g) || []).length;
      if (Math.abs(openTags - closeTags - selfClosingTags) <= 1) {
        score += 25;
        checks.push('✅ Balanced JSX tags');
      } else {
        checks.push('❌ Unbalanced JSX tags');
      }

      // Check for comprehensive Tailwind styling (20 points)
      const tailwindClasses = code.match(/className="[^"]*"/g) || [];
      const totalClasses = tailwindClasses.join(' ').split(' ').length;
      if (totalClasses > 10) {
        score += 20;
        checks.push('✅ Rich Tailwind styling');
      } else if (totalClasses > 5) {
        score += 15;
        checks.push('✅ Moderate Tailwind styling');
      } else if (code.includes('className')) {
        score += 10;
        checks.push('✅ Basic styling present');
      } else {
        checks.push('❌ Missing styling');
      }

      // Check for semantic HTML elements (15 points)
      const semanticElements = ['button', 'input', 'img', 'svg', 'nav', 'header', 'footer', 'section', 'article', 'aside', 'main', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'li', 'a', 'form', 'label'];
      const foundSemantic = semanticElements.some(tag => code.includes(`<${tag}`));
      if (foundSemantic) {
        score += 15;
        checks.push('✅ Uses semantic HTML');
      } else {
        score += 5; // Still give some points for valid structure
        checks.push('⚠️ Uses generic elements only');
      }

      // Check for responsive design patterns (10 points)
      const responsivePatterns = ['sm:', 'md:', 'lg:', 'xl:', 'flex', 'grid', 'responsive'];
      const hasResponsive = responsivePatterns.some(pattern => code.includes(pattern));
      if (hasResponsive) {
        score += 10;
        checks.push('✅ Responsive design patterns');
      } else {
        checks.push('❌ No responsive patterns detected');
      }

    } else {
      // Full Component Analysis (legacy/fallback)

      // Check for imports
      if (code.includes('import') || code.includes('require')) {
        score += 15;
        checks.push('✅ Has imports');
      } else {
        checks.push('❌ Missing imports');
      }

      // Check for component structure
      if (code.includes('function') || code.includes('const') || code.includes('class')) {
        score += 15;
        checks.push('✅ Has component structure');
      } else {
        checks.push('❌ Missing component structure');
      }

      // Check for JSX syntax
      if (code.includes('<') && code.includes('>') && code.includes('/')) {
        score += 20;
        checks.push('✅ Has JSX syntax');
      } else {
        checks.push('❌ Missing JSX syntax');
      }

      // Check for balanced tags
      const openTags = (code.match(/<[^/][^>]*>/g) || []).length;
      const closeTags = (code.match(/<\/[^>]*>/g) || []).length;
      if (Math.abs(openTags - closeTags) <= 1) {
        score += 15;
        checks.push('✅ Balanced JSX tags');
      } else {
        checks.push('❌ Unbalanced JSX tags');
      }

      // Check for styling
      if (code.includes('className') || code.includes('style')) {
        score += 15;
        checks.push('✅ Has styling');
      } else {
        checks.push('❌ Missing styling');
      }

      // Check for export
      if (code.includes('export')) {
        score += 10;
        checks.push('✅ Has export statement');
      } else {
        checks.push('❌ Missing export statement');
      }
    }

    // Universal checks for syntax quality (apply to both formats)
    if (!code.includes('undefined') && !code.includes('null') && !code.includes('error') && !code.includes('TODO')) {
      score += 10;
      checks.push('✅ Clean code - no errors/TODOs');
    } else {
      checks.push('❌ Contains errors/placeholders');
    }

    console.log(`🔍 Code quality analysis (${isJSXOnly ? 'JSX-Only' : 'Full Component'} format):`, checks);
    return Math.min(score, 100);
  }

  private logDetailedAnalysis(code: string, projectType: string): void {
    console.log('\n📋 DETAILED CODE ANALYSIS:');
    console.log('='.repeat(50));
    
    // Count lines
    const lines = code.split('\n').length;
    console.log(`📊 Total lines: ${lines}`);
    
    // Count characters
    console.log(`📊 Total characters: ${code.length}`);
    
    // Check for specific patterns
    const hasReactImport = code.includes('import React') || code.includes('from "react"') || code.includes("from 'react'");
    console.log(`📊 React import: ${hasReactImport ? '✅ YES' : '❌ NO'}`);
    
    const hasComponentDefinition = code.includes('function') || code.includes('const') || code.includes('class');
    console.log(`📊 Component definition: ${hasComponentDefinition ? '✅ YES' : '❌ NO'}`);
    
    const hasJSX = code.includes('<') && code.includes('>');
    console.log(`📊 JSX syntax: ${hasJSX ? '✅ YES' : '❌ NO'}`);
    
    const hasStyling = code.includes('className') || code.includes('style');
    console.log(`📊 Styling: ${hasStyling ? '✅ YES' : '❌ NO'}`);
    
    const hasExport = code.includes('export');
    console.log(`📊 Export statement: ${hasExport ? '✅ YES' : '❌ NO'}`);
    
    // Check for common issues
    const hasConsoleLog = code.includes('console.log');
    console.log(`📊 Debug code: ${hasConsoleLog ? '⚠️ YES' : '✅ NO'}`);
    
    const hasTodo = code.includes('TODO') || code.includes('FIXME');
    console.log(`📊 TODO comments: ${hasTodo ? '⚠️ YES' : '✅ NO'}`);
    
    const hasHardcodedValues = code.includes('px') || code.includes('margin') || code.includes('padding');
    console.log(`📊 Hardcoded values: ${hasHardcodedValues ? '⚠️ YES' : '✅ NO'}`);
    
    console.log('='.repeat(50));
  }

  // Enhanced React code generation method for Figma processing
  public async enhanceReactCode(
    node: any,
    baseCode: string,
    imageAnalysis?: any,
    userPreferences?: any
  ): Promise<string> {
    console.log('🚀 Starting Claude React code enhancement...');
    console.log(`📊 Base code length: ${baseCode.length} characters`);

    if (!this.isConfigured()) {
      console.log('❌ Claude API key not configured');
      throw new Error('Claude API key not configured');
    }

    try {
      console.log('📡 Sending code enhancement request to Claude API...');
      const startTime = Date.now();

      const nodeDescription = this.generateNodeDescription(node);
      const enhancementPrompt = EnhancedClaudePrompts.generateEnhancementPrompt(baseCode, nodeDescription);

      const response = await axios.post(
        'https://api.anthropic.com/v1/messages',
        {
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 4000,
          messages: [
            {
              role: 'user',
              content: enhancementPrompt
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
            'anthropic-version': '2023-06-01'
          },
          timeout: 30000
        }
      );

      const responseTime = Date.now() - startTime;
      console.log(`✅ Claude code enhancement completed! Response time: ${responseTime}ms`);

      const enhancedCode = response.data.content[0].text;
      console.log(`📊 Enhanced code length: ${enhancedCode.length} characters`);

      return enhancedCode;
    } catch (error) {
      console.error('❌ Claude code enhancement failed:', error);
      throw new Error('Failed to enhance code with Claude API');
    }
  }

  // Helper method to generate node description
  private generateNodeDescription(node: any): string {
    try {
      if (!node) return 'No node data provided';

      const description = [];

      if (node.type) description.push(`Node type: ${node.type}`);
      if (node.name) description.push(`Name: ${node.name}`);
      if (node.width && node.height) description.push(`Dimensions: ${node.width}x${node.height}`);
      if (node.fills) description.push(`Has fills: ${Array.isArray(node.fills) ? node.fills.length : 'yes'}`);
      if (node.children) description.push(`Child nodes: ${Array.isArray(node.children) ? node.children.length : 'yes'}`);
      if (node.backgroundColor) description.push(`Background: ${node.backgroundColor}`);
      if (node.cornerRadius) description.push(`Corner radius: ${node.cornerRadius}`);
      if (node.effects && node.effects.length > 0) description.push(`Effects: ${node.effects.length}`);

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

      if (description.length === 0) {
        description.push('Complex node structure with detailed properties');
      }

      return description.join(', ');
    } catch (error) {
      console.error('Error generating node description:', error);
      return 'Node data processing error';
    }
  }
}

// Updated SocketHandler.ts
