# 🖼️ Image URL Support Guide

## Overview
The Figma Socket Server now supports **image URLs** in addition to base64 data. The system automatically detects image URLs and converts them to base64 format for processing with Claude API.

## 🚀 What's New

### **Image Input Types Supported:**
1. **🖼️ Image URLs** - Direct links to images (HTTP/HTTPS)
2. **📄 Base64 Data URLs** - Existing `data:image/...` format
3. **🔤 Raw Base64 Strings** - Plain base64 strings (auto-converted)

### **Automatic Detection & Conversion:**
- ✅ **URL Detection** - Automatically detects HTTP/HTTPS image URLs
- ✅ **Download & Convert** - Downloads images and converts to base64
- ✅ **MIME Type Detection** - Automatically determines image format
- ✅ **Error Handling** - Graceful handling of download failures

## 📊 Supported Image Formats

### **URL Extensions Detected:**
- `.jpg` / `.jpeg` → `image/jpeg`
- `.png` → `image/png`
- `.gif` → `image/gif`
- `.webp` → `image/webp`

### **Hostname Patterns Detected:**
- URLs containing `img` in hostname
- URLs containing `cdn` in hostname
- URLs containing `image` in pathname

## 📥 Request Examples

### **1. With Image URL:**
```json
{
  "image": "https://via.placeholder.com/300x200/0066cc/ffffff?text=Test+Button",
  "type": "react",
  "generateCode": true,
  "nodefigma": {
    "id": "1:2",
    "name": "Test Button",
    "type": "COMPONENT"
  }
}
```

### **2. With Base64 Data URL (Existing):**
```json
{
  "image": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "type": "react",
  "generateCode": true,
  "nodefigma": {
    "id": "1:2",
    "name": "Test Button",
    "type": "COMPONENT"
  }
}
```

### **3. With Raw Base64 String:**
```json
{
  "image": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "type": "react",
  "generateCode": true,
  "nodefigma": {
    "id": "1:2",
    "name": "Test Button",
    "type": "COMPONENT"
  }
}
```

## 🔍 Console Logging Examples

### **Image URL Processing:**
```
🖼️ Image input type: URL
📊 Image URL: https://via.placeholder.com/300x200/0066cc/ffffff?text=Test+Button...
🖼️ Detected image URL, converting to base64...
🖼️ Converting image URL to base64: https://via.placeholder.com/300x200/0066cc/ffffff?text=Test+Button
✅ Image downloaded successfully! Download time: 245ms
📊 Image size: 1234 bytes
✅ Image converted to base64 successfully!
📊 MIME type: image/png
📊 Base64 length: 1645 characters
✅ Image URL successfully converted to base64
```

### **Base64 Data URL Processing:**
```
🖼️ Image input type: Base64 data URL
📊 Image data length: 1234 characters
```

### **Raw Base64 String Processing:**
```
🖼️ Image input type: Raw base64 string
📊 Image data length: 567 characters
⚠️ Image data is not a URL or base64 data URL, treating as base64 string
```

## 🛠️ Technical Implementation

### **URL Detection Logic:**
```typescript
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
```

### **Image Download & Conversion:**
```typescript
public async convertImageUrlToBase64(imageUrl: string): Promise<string> {
  // Download image with proper headers
  const response = await axios.get(imageUrl, {
    responseType: 'arraybuffer',
    timeout: 30000,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });

  // Convert to base64
  const buffer = Buffer.from(response.data);
  const base64 = buffer.toString('base64');
  
  // Determine MIME type
  let mimeType = response.headers['content-type'] || 'image/png';
  
  return `data:${mimeType};base64,${base64}`;
}
```

## 🎯 Benefits

### **For Developers:**
- ✅ **Easier Testing** - Use placeholder image URLs for testing
- ✅ **No Base64 Encoding** - Just provide image URLs
- ✅ **Faster Development** - No need to convert images manually
- ✅ **Flexible Input** - Support for multiple image formats

### **For End Users:**
- ✅ **Simple Integration** - Just provide image URLs
- ✅ **No Image Processing** - System handles conversion automatically
- ✅ **Better Performance** - URLs can be cached and optimized
- ✅ **Multiple Sources** - Support for various image hosting services

### **For System:**
- ✅ **Automatic Detection** - No configuration needed
- ✅ **Robust Error Handling** - Graceful failure handling
- ✅ **Performance Monitoring** - Download time tracking
- ✅ **Format Flexibility** - Support for multiple image types

## 📋 API Endpoints Supporting Image URLs

### **1. Design Processing:**
```
POST /api/design/process
```
- ✅ Accepts image URLs
- ✅ Automatic URL-to-base64 conversion
- ✅ Enhanced logging for image processing

### **2. Figma Processing:**
```
POST /api/figma/process
```
- ✅ Accepts image URLs
- ✅ Automatic URL-to-base64 conversion
- ✅ Enhanced logging for image processing

## 🧪 Testing

### **Test with Image URLs:**
```bash
node test-claude-logging.js
```

This will test:
- ✅ Image URL processing
- ✅ Base64 data URL processing
- ✅ Raw base64 string processing
- ✅ Authentication scenarios with different image types

### **Example Image URLs for Testing:**
- `https://via.placeholder.com/300x200/0066cc/ffffff?text=Test+Button`
- `https://via.placeholder.com/400x300/ff6600/ffffff?text=Anonymous+Component`
- `https://via.placeholder.com/200x150/cc0000/ffffff?text=Invalid+Auth`

## ⚠️ Important Notes

### **URL Requirements:**
- ✅ Must be HTTP or HTTPS URLs
- ✅ Must be publicly accessible
- ✅ Should have proper CORS headers
- ✅ Recommended timeout: 30 seconds

### **Image Size Limits:**
- ✅ **Recommended**: < 5MB
- ✅ **Maximum**: 10MB (Claude API limit)
- ✅ **Format**: PNG, JPEG, GIF, WebP

### **Error Handling:**
- ❌ **Network Errors** - Connection timeouts, DNS failures
- ❌ **HTTP Errors** - 404, 403, 500 status codes
- ❌ **Format Errors** - Unsupported image formats
- ❌ **Size Errors** - Images too large

## 🎉 Summary

The system now provides **seamless image URL support**:

- 🖼️ **Automatic URL Detection** - No configuration needed
- 🔄 **Automatic Conversion** - URLs → Base64 automatically
- 📊 **Enhanced Logging** - Detailed processing information
- 🛡️ **Error Handling** - Graceful failure management
- 🚀 **Performance Tracking** - Download time monitoring
- 🎯 **Multiple Formats** - Support for various image types

This makes the API much more user-friendly and easier to integrate with existing systems! 🎯



