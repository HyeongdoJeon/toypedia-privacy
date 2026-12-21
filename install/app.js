(function (root) {
  'use strict';

  var IOS_URL = 'https://apps.apple.com/kr/app/toypedia/id6833524579';
  var ANDROID_URL = 'https://play.google.com/store/apps/details?id=com.hyeongdojeon.toypedia';
  var ALLOWED = /^[A-Za-z0-9._~-]{1,100}$/;

  function clean(value) {
    return value && ALLOWED.test(value) ? value : '';
  }

  function buildLinks(search) {
    var params = new URLSearchParams(search || '');
    var source = clean(params.get('utm_source'));
    var medium = clean(params.get('utm_medium'));
    var campaign = clean(params.get('utm_campaign'));
    var iosCampaign = clean(params.get('ct')) || campaign;
    var providerToken = clean(params.get('pt'));
    var androidReferrer = new URLSearchParams();
    var ios = new URL(IOS_URL);
    var android = new URL(ANDROID_URL);

    if (source) androidReferrer.set('utm_source', source);
    if (medium) androidReferrer.set('utm_medium', medium);
    if (campaign) androidReferrer.set('utm_campaign', campaign);
    if (androidReferrer.toString()) android.searchParams.set('referrer', androidReferrer.toString());

    // App Store Connect campaign attribution requires both the provider token (pt)
    // and campaign token (ct). If pt is absent, do not claim iOS attribution.
    if (providerToken && iosCampaign) {
      ios.searchParams.set('pt', providerToken);
      ios.searchParams.set('ct', iosCampaign);
      ios.searchParams.set('mt', '8');
    }

    return { ios: ios.toString(), android: android.toString() };
  }

  function platform(userAgent) {
    var ua = userAgent || '';
    if (/iPad|iPhone|iPod/i.test(ua)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'other';
  }

  function shouldRedirect(params) {
    return params.get('preview') !== '1';
  }

  var api = { buildLinks: buildLinks, platform: platform, shouldRedirect: shouldRedirect };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (!root || !root.document) return;

  // Keep previously shared installation links working without forwarding social click IDs.
  function installPage(search) {
    var input = new URLSearchParams(search || '');
    var channel = input.get('utm_source');
    var path = channel === 'instagram' || channel === 'threads' ? '/' + channel : '/';
    var page = new URL(path, 'https://toypedia.expo.app');
    ['utm_source', 'utm_medium', 'utm_campaign', 'pt', 'ct'].forEach(function (key) {
      var value = clean(input.get(key));
      if (path !== '/' && (key === 'utm_source' ||
          (key === 'utm_medium' && value === 'social') ||
          (key === 'utm_campaign' && value === 'ios_launch'))) return;
      if (value) page.searchParams.set(key, value);
    });
    if (input.get('preview') === '1') page.searchParams.set('preview', '1');
    return page.href;
  }

  if (root.location.hostname === 'hyeongdojeon.github.io' &&
      /^\/toypedia-privacy\/install(?:\/index\.html|\/)?$/.test(root.location.pathname)) {
    root.location.replace(installPage(root.location.search));
    return;
  }

  var links = buildLinks(root.location.search);
  var kind = platform(root.navigator.userAgent);
  var params = new URLSearchParams(root.location.search);
  var iosLink = root.document.getElementById('ios-link');
  var androidLink = root.document.getElementById('android-link');
  var status = root.document.getElementById('status');
  iosLink.href = links.ios;
  androidLink.href = links.android;

  if (kind === 'ios') status.textContent = 'App Store로 이동합니다…';
  else if (kind === 'android') status.textContent = 'Google Play로 이동합니다…';
  else status.textContent = '사용할 기기의 스토어를 선택해 주세요.';

  if (kind !== 'other' && shouldRedirect(params)) {
    root.setTimeout(function () { root.location.replace(links[kind]); }, 350);
  }
}(typeof window !== 'undefined' ? window : null));

