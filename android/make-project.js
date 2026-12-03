// Makes the Android (Google Play) wrapper for the Shroom Buddies web app, using Google's Bubblewrap.
// Run by .github/workflows/android.yml. To release an update: raise VERSION_CODE (and VERSION_NAME) and push.
const { TwaManifest, TwaGenerator, ConsoleLog } = require('@bubblewrap/core');
const fs = require('fs');
const VERSION_CODE = 1;
const VERSION_NAME = '1.0.0';
const SITE = 'https://longzdalez.github.io/Shroom-Buddies-2/';
(async () => {
  const res = await fetch(SITE + 'manifest.json');
  const wm = await res.json();
  const m = TwaManifest.fromWebManifestJson(new URL(SITE + 'manifest.json'), wm);
  Object.assign(m, {
    packageId: 'com.shroombuddies.app',
    host: 'longzdalez.github.io',
    startUrl: '/Shroom-Buddies-2/',
    fullScopeUrl: new URL(SITE),
    name: 'Shroom Buddies',
    launcherName: 'Shroom Buddies',
    themeColor: '#081226', themeColorDark: '#081226',
    navigationColor: '#081226', navigationColorDark: '#081226',
    navigationDividerColor: '#081226', navigationDividerColorDark: '#081226',
    backgroundColor: '#081226',
    iconUrl: SITE + 'img/icon-v2-512.png',
    maskableIconUrl: SITE + 'img/icon-white-maskable.png',
    appVersionCode: VERSION_CODE,
    appVersionName: VERSION_NAME,
    enableNotifications: false,
    fallbackType: 'customtabs',
    orientation: 'portrait',
    signingKey: { path: './upload.keystore', alias: 'upload' },
    generatorApp: 'bubblewrap-cli',
  });
  const out = __dirname + '/twa';
  fs.mkdirSync(out, { recursive: true });
  await m.saveToFile(out + '/twa-manifest.json');
  await new TwaGenerator().createTwaProject(out, m, new ConsoleLog('twa'));
  console.log('Android project made in', out);
})().catch(e => { console.error(e); process.exit(1); });
