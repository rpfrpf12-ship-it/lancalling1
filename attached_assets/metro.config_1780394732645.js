// Powered by OnSpace.AI
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Support for react-native-webrtc
config.resolver.assetExts.push('mp3', 'wav', 'ogg', 'aac');

// تعطيل Hermes مؤقتاً لحل مشكلة البناء
config.transformer = {
  ...config.transformer,
  minifierConfig: {
    mangle: false,
    compress: false,
  },
};

// تجاوز مشكلة hermesc
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'hermes-engine' || moduleName.includes('hermes')) {
    return { filePath: null, type: 'empty' };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;