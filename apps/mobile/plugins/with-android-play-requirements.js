const { withAndroidManifest, withAndroidStyles } = require('expo/config-plugins');

/**
 * Two Google Play Console notices (Dec 2026) that come from what Expo's prebuild writes, not from app code:
 *
 * 1. Orientation lock. app.json keeps `"orientation": "portrait"` for iOS, and Expo copies it to Android's main activity
 *    as `android:screenOrientation`. Android 16 ignores that lock on tablets and foldables and Play flags it, so it is
 *    removed from the Android manifest only: Android follows the device's rotation while iOS stays portrait. ML Kit's
 *    barcode-scanner screen also locks portrait; it comes with the precompiled expo-camera package whatever
 *    `barcodeScannerEnabled` says, and the app never opens it, so the merged manifest drops that lock too.
 * 2. Deprecated edge-to-edge parameters. The generated AppTheme sets `android:statusBarColor` and
 *    `android:navigationBarColor`, which Android 15 deprecates and ignores. React Native already draws edge-to-edge and
 *    makes both bars transparent at runtime on older Android, so the theme items are dropped.
 *
 * The remaining deprecated calls Play reports live inside React Native itself and clear with upstream releases.
 */

const ORIENTATION = 'android:screenOrientation';
const ML_KIT_SCANNER = 'com.google.mlkit.vision.codescanner.internal.GmsBarcodeScanningDelegateActivity';
const DEPRECATED_THEME_ITEMS = ['android:statusBarColor', 'android:navigationBarColor'];

/**
 * Returns the manifest with no `android:screenOrientation` on the main activity, and an entry telling the manifest
 * merger to remove the one ML Kit's scanner activity brings.
 */
function freeOrientation(manifest) {
  manifest.manifest.$ = { ...manifest.manifest.$, 'xmlns:tools': 'http://schemas.android.com/tools' };
  const application = manifest.manifest.application[0];
  const activities = (application.activity ?? []).filter((a) => a.$?.['android:name'] !== ML_KIT_SCANNER);
  for (const activity of activities) {
    if (activity.$?.['android:name'] === '.MainActivity') delete activity.$[ORIENTATION];
  }
  activities.push({ $: { 'android:name': ML_KIT_SCANNER, 'tools:remove': ORIENTATION } });
  application.activity = activities;
  return manifest;
}

/** Returns styles.xml with the deprecated status and navigation bar colours removed from every style. */
function dropDeprecatedBarColors(styles) {
  for (const style of styles.resources.style ?? []) {
    if (style.item) style.item = style.item.filter((item) => !DEPRECATED_THEME_ITEMS.includes(item.$?.name));
  }
  return styles;
}

const withAndroidPlayRequirements = (config) => {
  config = withAndroidManifest(config, (c) => {
    c.modResults = freeOrientation(c.modResults);
    return c;
  });
  return withAndroidStyles(config, (c) => {
    c.modResults = dropDeprecatedBarColors(c.modResults);
    return c;
  });
};

module.exports = withAndroidPlayRequirements;
module.exports.freeOrientation = freeOrientation;
module.exports.dropDeprecatedBarColors = dropDeprecatedBarColors;
