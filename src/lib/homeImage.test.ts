import { describe, expect, it } from 'vitest';
import { defaultHomeImageSize, parseHomeImageSize } from './homeImage';
describe('single home image dimensions', () => {
  it('retains admin-selected width and height', () => { expect(parseHomeImageSize('{"width":360,"height":240}')).toEqual({ width: 360, height: 240 }); });
  it('uses safe defaults for missing or invalid dimensions', () => {
    expect(parseHomeImageSize(null)).toEqual(defaultHomeImageSize);
    expect(parseHomeImageSize('{"width":-1,"height":9999}')).toEqual(defaultHomeImageSize);
  });
});
