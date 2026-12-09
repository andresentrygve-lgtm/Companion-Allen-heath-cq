import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';
import { CHANGELOG, changesSince, compareVersions } from './changelog';

describe('versjoner', () => {
  it('sammenligner tall, ikke tekst', () => {
    expect(compareVersions('0.10.0', '0.9.0')).toBeGreaterThan(0);
    expect(compareVersions('1.0', '1.0.0')).toBe(0);
    expect(compareVersions('0.1.0', '0.2.0')).toBeLessThan(0);
  });
  it('viser bare det som er nytt siden sist', () => {
    expect(changesSince('0.1.0', '0.2.0').map((c) => c.version)).toEqual(['0.2.0']);
    expect(changesSince('0.2.0', '0.2.0')).toEqual([]);
  });
  it('nyeste oppføring stemmer med versjonen i package.json', () => {
    expect(CHANGELOG[0].version).toBe(pkg.version);
  });
});
