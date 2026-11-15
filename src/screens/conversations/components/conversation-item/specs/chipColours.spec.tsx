import { mixOver } from '../chipColours';

describe('mixOver', () => {
  it('mixes a label colour over the surface into an opaque rgb colour', () => {
    expect(mixOver('#FF0000', '#FFFFFF', 0.5)).toBe('rgb(255, 128, 128)');
    expect(mixOver('#000000', '#FFFFFF', 0)).toBe('rgb(255, 255, 255)');
    expect(mixOver('#465FFF', '#161D2C', 1)).toBe('rgb(70, 95, 255)');
  });

  it('returns null for colours it cannot parse', () => {
    expect(mixOver('red', '#FFFFFF', 0.5)).toBeNull();
    expect(mixOver('#FFF', '#FFFFFF', 0.5)).toBeNull();
  });
});
