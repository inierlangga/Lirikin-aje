import { describe, it, expect } from 'vitest';
import { findCurrentLyric } from '../src/main/sync/lyricSync';
import type { LyricLine } from '../src/shared/types';

const testLyrics: LyricLine[] = [
  { time: 10000, text: 'First' },
  { time: 14000, text: 'Second' },
  { time: 18000, text: 'Third' },
];

describe('findCurrentLyric', () => {
  it('should return null current when progress is before first lyric', () => {
    const result = findCurrentLyric(9000, testLyrics);
    expect(result.current).toBeNull();
    expect(result.previous).toBeNull();
    expect(result.next).toEqual({ time: 10000, text: 'First' });
    expect(result.currentIndex).toBe(-1);
  });

  it('should return first lyric at exact start time', () => {
    const result = findCurrentLyric(10000, testLyrics);
    expect(result.current).toEqual({ time: 10000, text: 'First' });
    expect(result.previous).toBeNull();
    expect(result.next).toEqual({ time: 14000, text: 'Second' });
    expect(result.currentIndex).toBe(0);
  });

  it('should return first lyric between first and second', () => {
    const result = findCurrentLyric(12000, testLyrics);
    expect(result.current).toEqual({ time: 10000, text: 'First' });
    expect(result.previous).toBeNull();
    expect(result.next).toEqual({ time: 14000, text: 'Second' });
  });

  it('should return second lyric at exact start time', () => {
    const result = findCurrentLyric(14000, testLyrics);
    expect(result.current).toEqual({ time: 14000, text: 'Second' });
    expect(result.previous).toEqual({ time: 10000, text: 'First' });
    expect(result.next).toEqual({ time: 18000, text: 'Third' });
  });

  it('should return second lyric between second and third', () => {
    const result = findCurrentLyric(15000, testLyrics);
    expect(result.current).toEqual({ time: 14000, text: 'Second' });
    expect(result.previous).toEqual({ time: 10000, text: 'First' });
    expect(result.next).toEqual({ time: 18000, text: 'Third' });
  });

  it('should return third lyric at exact start time', () => {
    const result = findCurrentLyric(18000, testLyrics);
    expect(result.current).toEqual({ time: 18000, text: 'Third' });
    expect(result.previous).toEqual({ time: 14000, text: 'Second' });
    expect(result.next).toBeNull();
  });

  it('should return last lyric when progress is after last lyric', () => {
    const result = findCurrentLyric(20000, testLyrics);
    expect(result.current).toEqual({ time: 18000, text: 'Third' });
    expect(result.previous).toEqual({ time: 14000, text: 'Second' });
    expect(result.next).toBeNull();
  });

  it('should handle empty lyrics array', () => {
    const result = findCurrentLyric(5000, []);
    expect(result.current).toBeNull();
    expect(result.previous).toBeNull();
    expect(result.next).toBeNull();
    expect(result.currentIndex).toBe(-1);
  });

  it('should handle single lyric', () => {
    const single: LyricLine[] = [{ time: 5000, text: 'Only line' }];
    
    const before = findCurrentLyric(3000, single);
    expect(before.current).toBeNull();
    expect(before.next).toEqual({ time: 5000, text: 'Only line' });

    const after = findCurrentLyric(5000, single);
    expect(after.current).toEqual({ time: 5000, text: 'Only line' });
    expect(after.previous).toBeNull();
    expect(after.next).toBeNull();
  });

  it('should handle unsorted lyrics', () => {
    const unsorted: LyricLine[] = [
      { time: 18000, text: 'Third' },
      { time: 10000, text: 'First' },
      { time: 14000, text: 'Second' },
    ];
    const result = findCurrentLyric(15000, unsorted);
    expect(result.current?.text).toBe('Second');
  });

  it('should handle duplicate timestamps', () => {
    const dupes: LyricLine[] = [
      { time: 10000, text: 'Line A' },
      { time: 10000, text: 'Line B' },
      { time: 14000, text: 'Line C' },
    ];
    const result = findCurrentLyric(10000, dupes);
    // Should return one of the lines at time 10000
    expect(result.current?.time).toBe(10000);
    expect(result.currentIndex).toBeGreaterThanOrEqual(0);
  });

  it('should apply offset correctly', () => {
    // With +500ms offset, at progress 9500 the adjusted time is 10000
    const result = findCurrentLyric(9500, testLyrics, 500);
    expect(result.current).toEqual({ time: 10000, text: 'First' });
  });

  it('should apply negative offset correctly', () => {
    // With -500ms offset, at progress 10000 the adjusted time is 9500 (before first lyric)
    const result = findCurrentLyric(10000, testLyrics, -500);
    expect(result.current).toBeNull();
    expect(result.next).toEqual({ time: 10000, text: 'First' });
  });
});
