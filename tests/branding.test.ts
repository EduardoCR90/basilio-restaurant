import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restaurantFavicon, restaurantLogoUrl } from '../src/lib/branding';

const logo = 'https://cdn.sanity.io/images/rest1/production/abcd-256x128.png';
test('uses only Sanity raster assets and resolves the favicon during the build', async () => {
  const calls: string[] = [];
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==', 'base64');
  const result = await restaurantFavicon(logo, async (url) => {
    calls.push(String(url));
    return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } });
  });
  assert.equal(result.type, 'image/png');
  assert.equal(result.href, 'data:image/png;base64,' + png.toString('base64'));
  assert.deepEqual(calls, [logo + '?w=64&h=64&fit=max&fm=png']);
  for (const unsafe of ['https://elsewhere.test/logo.png', logo.replace('.png', '.svg'), logo.replace('https:', 'http:')]) {
    assert.equal(restaurantLogoUrl(unsafe, 360), undefined);
    assert.equal((await restaurantFavicon(unsafe, async () => assert.fail('Unexpected fetch'))).type, 'image/svg+xml');
  }
  assert.equal((await restaurantFavicon(logo, async () => new Response('invalid', {
    headers: { 'content-type': 'image/png' },
  }))).type, 'image/svg+xml');
});

test('social raster uses the same content-addressed asset, with fixed proportions and padding', async () => {
  const { logoSocialImage } = await import('../src/lib/branding');
  assert.equal(logoSocialImage(null), undefined);
  assert.equal(logoSocialImage({url: logo.replace('.png', '.svg'), alt: 'Logo'}), undefined);
  assert.deepEqual(logoSocialImage({url: logo, alt: 'Logo'}), {
    url: logo + '?w=1200&h=630&fit=fillmax&bg=fffaf3&fm=png', alt: 'Logo',
    width: 1200, height: 630, type: 'image/png',
  });
  assert.notEqual(logoSocialImage({url: logo.replace('abcd','beef'), alt:'Logo'})?.url,
    logoSocialImage({url: logo, alt:'Logo'})?.url);
});
