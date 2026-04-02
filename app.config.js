const appJson = require('./app.json');

module.exports = ({ config }) => {
  const baseExpoConfig = appJson.expo || {};
  const isDevBuild = process.env.NODE_ENV !== 'production';

  return {
    ...config,
    ...baseExpoConfig,
    android: {
      ...(baseExpoConfig.android || {}),
      usesCleartextTraffic: isDevBuild,
    },
  };
};
