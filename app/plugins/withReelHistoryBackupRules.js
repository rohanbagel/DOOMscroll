const { AndroidConfig, withAndroidManifest } = require('@expo/config-plugins');

module.exports = (config) => withAndroidManifest(config, (mod) => {
  const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
  application.$['android:fullBackupContent'] = '@xml/doomscroll_backup_rules';
  application.$['android:dataExtractionRules'] = '@xml/doomscroll_data_extraction_rules';
  return mod;
});
