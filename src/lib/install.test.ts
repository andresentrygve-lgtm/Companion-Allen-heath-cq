import { describe, expect, it } from 'vitest';
import { detectPlatform } from './install';

const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/142.0 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0 Mobile Safari/537.36';
const MAC = IPAD;

describe('plattform', () => {
  it('kjenner igjen iPhone med Safari og med andre nettlesere', () => {
    expect(detectPlatform(IPHONE_SAFARI, false)).toBe('ios-safari');
    expect(detectPlatform(IPHONE_CHROME, false)).toBe('ios-annen');
  });
  it('iPad som later som Mac', () => {
    expect(detectPlatform(IPAD, false, 5)).toBe('ios-safari');
    expect(detectPlatform(MAC, false, 0)).toBe('pc');
  });
  it('Android', () => {
    expect(detectPlatform(ANDROID, false)).toBe('android');
  });
  it('allerede installert vinner alltid', () => {
    expect(detectPlatform(IPHONE_SAFARI, true)).toBe('installert');
    expect(detectPlatform(ANDROID, true)).toBe('installert');
  });
});
