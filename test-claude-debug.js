const axios = require('axios');

async function testClaudeAPI() {
  console.log('🧪 Testing Claude API connection...');
  
  try {
    // Test basic connection first
    console.log('📡 Testing basic Claude API endpoint...');
    
    const response = await axios.post(
      'http://localhost:3001/api/status',
      {},
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 10000
      }
    );
    
    console.log('✅ Server status check successful!');
    console.log('📊 Response:', response.data);
    
    // Now test a simple design processing request
    console.log('\n🎨 Testing design processing...');
    
    const designRequest = {
      email: 'test@example.com',
      password: 'test123',
      image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', // 1x1 red pixel
      type: 'react',
      generateCode: true
    };
    
    const designResponse = await axios.post(
      'http://localhost:3001/api/design/process',
      designRequest,
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 60000 // 60 second timeout for code generation
      }
    );
    
    console.log('✅ Design processing successful!');
    console.log('📊 Response:', designResponse.data);
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('📊 Error status:', error.response.status);
      console.error('📊 Error data:', error.response.data);
    }
  }
}

testClaudeAPI();
