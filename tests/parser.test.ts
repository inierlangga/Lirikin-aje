import { describe, it, expect } from 'vitest';
import { parseLRC, parsePlainLyrics } from '../src/main/lyrics/parser';

describe('parseLRC', () => {
  it('should parse normal timestamps', () => {
    const lrc = '[00:12.50]Hello world\n[00:16.20]This is another line';
    const result = parseLRC(lrc);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ time: 12500, text: 'Hello world' });
    expect(result[1]).toEqual({ time: 16200, text: 'This is another line' });
  });

  it('should handle timestamps with different decimal digits', () => {
    const lrc = '[01:05.2]Two hundred ms\n[02:10.25]Two fifty ms\n[03:15.256]Two fifty six ms';
    const result = parseLRC(lrc);
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ time: 65200, text: 'Two hundred ms' });
    expect(result[1]).toEqual({ time: 130250, text: 'Two fifty ms' });
    expect(result[2]).toEqual({ time: 195256, text: 'Two fifty six ms' });
  });

  it('should handle timestamps without milliseconds', () => {
    const lrc = '[00:30]No milliseconds';
    const result = parseLRC(lrc);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ time: 30000, text: 'No milliseconds' });
  });

  it('should handle multiple timestamps on a single line', () => {
    const lrc = '[00:12.50][00:24.10]Repeated line';
    const result = parseLRC(lrc);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ time: 12500, text: 'Repeated line' });
    expect(result[1]).toEqual({ time: 24100, text: 'Repeated line' });
  });

  it('should ignore metadata tags', () => {
    const lrc = '[ar:Queen]\n[ti:Bohemian Rhapsody]\n[al:A Night at the Opera]\n[by:Someone]\n[00:12.50]Is this the real life';
    const result = parseLRC(lrc);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ time: 12500, text: 'Is this the real life' });
  });

  it('should skip empty text lines', () => {
    const lrc = '[00:12.50]  \n[00:16.20]Valid line';
    const result = parseLRC(lrc);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ time: 16200, text: 'Valid line' });
  });

  it('should sort by timestamp ascending', () => {
    const lrc = '[00:20.00]Third\n[00:05.00]First\n[00:12.00]Second';
    const result = parseLRC(lrc);
    expect(result).toHaveLength(3);
    expect(result[0]!.text).toBe('First');
    expect(result[1]!.text).toBe('Second');
    expect(result[2]!.text).toBe('Third');
  });

  it('should handle malformed lines gracefully', () => {
    const lrc = 'This has no timestamp\n[invalid]Bad format\n[00:10.00]Valid line';
    const result = parseLRC(lrc);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ time: 10000, text: 'Valid line' });
  });

  it('should handle empty input', () => {
    const result = parseLRC('');
    expect(result).toHaveLength(0);
  });

  it('should handle single digit minutes', () => {
    const lrc = '[5:30.00]Five minutes thirty seconds';
    const result = parseLRC(lrc);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({ time: 330000, text: 'Five minutes thirty seconds' });
  });

  it('should strip extra whitespace from text', () => {
    const lrc = '[00:10.00]  Hello world  ';
    const result = parseLRC(lrc);
    expect(result[0]!.text).toBe('Hello world');
  });
});

describe('parsePlainLyrics', () => {
  it('should parse plain text into sequential lines', () => {
    const plain = 'First line\nSecond line\nThird line';
    const result = parsePlainLyrics(plain);
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ time: 0, text: 'First line' });
    expect(result[1]).toEqual({ time: 1, text: 'Second line' });
    expect(result[2]).toEqual({ time: 2, text: 'Third line' });
  });

  it('should skip empty lines', () => {
    const plain = 'First line\n\n\nSecond line';
    const result = parsePlainLyrics(plain);
    expect(result).toHaveLength(2);
  });
});
