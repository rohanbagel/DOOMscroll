const { withAndroidManifest } = require('@expo/config-plugins');

const serviceName = 'expo.modules.reeltracker.ReelAccessibilityService';

const withAccessibilityService = (config) => {
  return withAndroidManifest(config, (xmlConfig) => {
    const mainApplication = xmlConfig.modResults.manifest.application[0];
    mainApplication.service = (mainApplication.service ?? []).filter(
      (service) => service.$['android:name'] !== serviceName,
    );

    mainApplication.service.push({
      $: {
        'android:name': serviceName,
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
