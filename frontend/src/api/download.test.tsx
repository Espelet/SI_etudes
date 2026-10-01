import { afterEach, expect, it, vi } from 'vitest';
import { downloadBlob } from './download';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
it.each([false, true])(
  'releases resources even when clicking fails: %s',
  (fails) => {
    vi.useFakeTimers();
    const create = vi.fn(() => 'blob:test');
    const revoke = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(document.body.contains(this)).toBe(true);
        expect(this.download).toBe('études.csv');
        if (fails) throw new Error('download unavailable');
      });
    const blob = new Blob(['csv']);
    if (fails)
      expect(() => downloadBlob(blob, 'études.csv')).toThrow(
        'download unavailable',
      );
    else downloadBlob(blob, 'études.csv');
    expect(create).toHaveBeenCalledWith(blob);
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a[download]')).toBeNull();
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:test');
  },
);
