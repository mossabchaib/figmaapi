// test-with-url.js
// Test script demonstrating supported image input formats

const axios = require('axios');

async function testWithImageURL() {
  console.log('🧪 Testing with image URL...\n');
  
  const testData = {
    image: "https://via.placeholder.com/300x200/0066cc/ffffff?text=Test+Button",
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
          }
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
  
  try {
    console.log('📡 Sending request to design processing endpoint...');
    console.log(`📊 Image URL: ${testData.image}`);
    console.log(`📊 Project type: ${testData.type}`);
    console.log(`📊 Has Figma node data: ${!!testData.nodefigma}`);
    
    const response = await axios.post('http://localhost:3000/api/design/process', testData, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 90000 // 90 second timeout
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
  
  console.log('\n📋 Supported Image Input Formats:');
  console.log('='.repeat(50));
  console.log('1. 🖼️ Image URLs:');
  console.log('   "image": "https://example.com/image.png"');
  console.log('');
  console.log('2. 📄 Base64 Data URLs:');
  console.log('   "image": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="');
  console.log('');
  console.log('3. 🔤 Raw Base64 Strings:');
  console.log('   "image": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="');
  console.log('');
  console.log('❌ File paths are NOT supported');
  console.log('   "image": "C:/path/to/image.png" ❌');
  console.log('='.repeat(50));
  
  console.log('\n✅ Test completed!');
}

// Run the test
testWithImageURL();
