// test-claude-api.js
// Test script to verify Claude API with hardcoded key

const axios = require('axios');

const CLAUDE_API_KEY = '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';

async function testClaudeAPI() {
  console.log('🧪 Testing Claude API with hardcoded key...\n');
  
  console.log('📋 API Key Information:');
  console.log('='.repeat(50));
  console.log(`🔑 API Key: ${CLAUDE_API_KEY ? '✅ SET' : '❌ NOT SET'}`);
  console.log(`📏 Length: ${CLAUDE_API_KEY.length} characters`);
  console.log(`🔍 Starts with: ${CLAUDE_API_KEY.substring(0, 10)}...`);
  console.log(`🔍 Ends with: ...${CLAUDE_API_KEY.substring(CLAUDE_API_KEY.length - 10)}`);
  console.log('='.repeat(50));
  
  try {
    console.log('\n📡 Testing Claude API connection...');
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
          'x-api-key': CLAUDE_API_KEY,
          'anthropic-version': '2023-06-01'
        },
        timeout: 10000 // 10 second timeout
      }
    );

    const responseTime = Date.now() - startTime;
    console.log(`✅ Claude API test successful!`);
    console.log(`📊 Response time: ${responseTime}ms`);
    console.log(`📊 Response status: ${response.status}`);
    console.log(`📊 Response data:`, response.data);
    
    console.log('\n🎉 Claude API is working correctly!');
    
  } catch (error) {
    console.error('❌ Claude API test failed:', error.message);
    if (error.response) {
      console.error(`📊 Error status: ${error.response.status}`);
      console.error(`📊 Error data:`, error.response.data);
    }
  }
  
  console.log('\n✅ Test completed!');
}

// Run the test
testClaudeAPI();



