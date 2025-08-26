// test-claude-logging.js
// Test script to demonstrate Claude API logging with optional authentication and image URL support

const axios = require('axios');

// Test data with authentication and image URL
const testDataWithAuthAndUrl = {
  image: "https://via.placeholder.com/300x200/0066cc/ffffff?text=Test+Button",
  email: "test@example.com",
  password: "testpassword",
  type: "react",
  generateCode: true,
  nodefigma: {
    id: "1:2",
    name: "Test Button",
    type: "COMPONENT",
    children: [
      {
        id: "1:3",
        name: "Button Text",
        type: "TEXT",
        characters: "Click me",
        style: {
          fontSize: 16,
          fontWeight: 500,
          fontFamily: "Inter"
        },
        fills: [
          {
            type: "SOLID",
            color: { r: 0.2, g: 0.4, b: 0.8 }
          }
        ]
      }
    ],
    absoluteBoundingBox: {
      x: 0,
      y: 0,
      width: 120,
      height: 40
    },
    cornerRadius: 8,
    fills: [
      {
        type: "SOLID",
        color: { r: 0.1, g: 0.2, b: 0.6 }
      }
    ]
  }
};

// Test data with authentication and base64 image
const testDataWithAuth = {
  image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", // 1x1 pixel
  email: "test@example.com",
  password: "testpassword",
  type: "react",
  generateCode: true,
  nodefigma: {
    id: "1:2",
    name: "Test Button",
    type: "COMPONENT",
    children: [
      {
        id: "1:3",
        name: "Button Text",
        type: "TEXT",
        characters: "Click me",
        style: {
          fontSize: 16,
          fontWeight: 500,
          fontFamily: "Inter"
        },
        fills: [
          {
            type: "SOLID",
            color: { r: 0.2, g: 0.4, b: 0.8 }
          }
        ]
      }
    ],
    absoluteBoundingBox: {
      x: 0,
      y: 0,
      width: 120,
      height: 40
    },
    cornerRadius: 8,
    fills: [
      {
        type: "SOLID",
        color: { r: 0.1, g: 0.2, b: 0.6 }
      }
    ]
  }
};

// Test data without authentication but with image URL
const testDataWithoutAuthWithUrl = {
  image: "https://via.placeholder.com/400x300/ff6600/ffffff?text=Anonymous+Component",
  type: "react",
  generateCode: true,
  nodefigma: {
    id: "1:4",
    name: "Anonymous Component",
    type: "FRAME",
    children: [
      {
        id: "1:5",
        name: "Text Element",
        type: "TEXT",
        characters: "Hello World",
        style: {
          fontSize: 18,
          fontWeight: 400,
          fontFamily: "Arial"
        }
      }
    ]
  }
};

// Test data without authentication and base64 image
const testDataWithoutAuth = {
  image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", // 1x1 pixel
  type: "react",
  generateCode: true,
  nodefigma: {
    id: "1:4",
    name: "Anonymous Component",
    type: "FRAME",
    children: [
      {
        id: "1:5",
        name: "Text Element",
        type: "TEXT",
        characters: "Hello World",
        style: {
          fontSize: 18,
          fontWeight: 400,
          fontFamily: "Arial"
        }
      }
    ]
  }
};

// Test data with invalid credentials and image URL
const testDataInvalidAuthWithUrl = {
  image: "https://via.placeholder.com/200x150/cc0000/ffffff?text=Invalid+Auth",
  email: "invalid@example.com",
  password: "wrongpassword",
  type: "react",
  generateCode: true,
  nodefigma: {
    id: "1:6",
    name: "Invalid Auth Component",
    type: "COMPONENT"
  }
};

// Test data with invalid credentials
const testDataInvalidAuth = {
  image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", // 1x1 pixel
  email: "invalid@example.com",
  password: "wrongpassword",
  type: "react",
  generateCode: true,
  nodefigma: {
    id: "1:6",
    name: "Invalid Auth Component",
    type: "COMPONENT"
  }
};

async function testClaudeLogging() {
  console.log('🧪 Testing Claude API logging with optional authentication and image URL support...\n');
  
  const testCases = [
    { name: 'With Valid Authentication + Image URL', data: testDataWithAuthAndUrl },
    { name: 'With Valid Authentication + Base64', data: testDataWithAuth },
    { name: 'Without Authentication + Image URL', data: testDataWithoutAuthWithUrl },
    { name: 'Without Authentication + Base64', data: testDataWithoutAuth },
    { name: 'With Invalid Authentication + Image URL', data: testDataInvalidAuthWithUrl },
    { name: 'With Invalid Authentication + Base64', data: testDataInvalidAuth }
  ];

  for (const testCase of testCases) {
    console.log(`\n${'='.repeat(70)}`);
    console.log(`🧪 Test Case: ${testCase.name}`);
    console.log(`${'='.repeat(70)}`);
    
    try {
      console.log('📡 Sending request to design processing endpoint...');
      const response = await axios.post('http://localhost:3000/api/design/process', testCase.data, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 90000 // 90 second timeout for image URL processing
      });
      
      console.log('\n✅ Test completed successfully!');
      console.log('📊 Response status:', response.status);
      console.log('📊 Response data keys:', Object.keys(response.data));
      
      if (response.data.success) {
        console.log('🎉 Request was successful!');
        console.log('📊 Authentication status:', response.data.authenticationStatus);
        console.log('📊 Code generated:', response.data.codeGenerated);
        console.log('📊 Accuracy level:', response.data.accuracyLevel);
        console.log('📊 Has Figma node data:', response.data.hasFigmaNodeData);
        
        if (response.data.data?.projectData?.generatedCode) {
          console.log('\n📋 Generated code preview:');
          console.log('-'.repeat(50));
          console.log(response.data.data.projectData.generatedCode.substring(0, 300) + '...');
          console.log('-'.repeat(50));
        }
      } else {
        console.log('❌ Request failed:', response.data.message);
      }
      
    } catch (error) {
      console.error('❌ Test failed:', error.message);
      if (error.response) {
        console.error('📊 Error status:', error.response.status);
        console.error('📊 Error data:', error.response.data);
      }
    }
    
    // Wait a bit between tests
    await new Promise(resolve => setTimeout(resolve, 3000));
  }
  
  console.log('\n🎯 All test cases completed!');
  console.log('\n📋 Summary:');
  console.log('- The system now supports both image URLs and base64 data');
  console.log('- Image URLs are automatically converted to base64');
  console.log('- Authentication is completely optional');
  console.log('- Anonymous users can still generate code');
  console.log('- Authentication status is included in the response');
  console.log('- Enhanced logging shows image processing details');
}

// Run the test
testClaudeLogging();

