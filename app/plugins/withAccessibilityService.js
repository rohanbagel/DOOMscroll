const { withAndroidManifest, withStringsXml } = require('@expo/config-plugins');

const withAccessibilityService = (config) => {
  // 1. Add description string
  config = withStringsXml(config, (xmlConfig) => {
    xmlConfig.modResults.resources.string = xmlConfig.modResults.resources.string || [];
    xmlConfig.modResults.resources.string.push({
      $: { name: 'accessibility_service_description' },
      _: 'Tracks Instagram Reels scroll count for Doomscroll Tracker.',
    });
    return xmlConfig;
  });

  // 2. Add service to AndroidManifest.xml
  return withAndroidManifest(config, (xmlConfig) => {
    const mainApplication = xmlConfig.modResults.manifest.application[0];
    mainApplication.service = mainApplication.service || [];

    mainApplication.service.push({
      $: {
        'android:name': 'expo.modules.reeltracker.ReelAccessibilityService',
        'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE',
        'android:exported': 'true',
      },
      'intent-filter': [
        {
          action: [
            {
              $: {
                'android:name': 'android.accessibilityservice.AccessibilityService',
              },
            },
          ],
        },
      ],
      'meta-data': [
        {
          $: {
            'android:name': 'android.accessibilityservice',
            'android:resource': '@xml/accessibility_service_config',
          },
        },
      ],
    });

    return xmlConfig;
  });
};

module.exports = withAccessibilityService;
