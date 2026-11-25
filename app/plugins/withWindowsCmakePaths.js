const { withAppBuildGradle } = require('@expo/config-plugins');

const pathArgument = '-DCMAKE_OBJECT_PATH_MAX=250';
const pathArgumentPattern = /-DCMAKE_OBJECT_PATH_MAX=\d+/;

module.exports = (config) => withAppBuildGradle(config, (config) => {
  const gradle = config.modResults;
  if (gradle.language !== 'groovy') {
    return config;
  }
  if (pathArgumentPattern.test(gradle.contents)) {
    gradle.contents = gradle.contents.replace(pathArgumentPattern, pathArgument);
  } else {
    gradle.contents += `
// Keep generated React Native C++ object paths within Ninja's Windows limit.
if (System.getProperty('os.name').startsWith('Windows')) {
    android.defaultConfig.externalNativeBuild.cmake.arguments '${pathArgument}'
}
`;
  }
  return config;
});
