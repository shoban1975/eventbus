'use strict';

const { EventBus } = require('../src');

describe('EventBus core', () => {
  test('on/emit delivers to all listeners in registration order', () => {
    const bus = new EventBus();
    const calls = [];
    bus.on('ping', (x) => calls.push(['a', x]));
    bus.on('ping', (x) => calls.push(['b', x]));
    const delivered = bus.emit('ping', 1);
    expect(delivered).toBe(2);
    expect(calls).toEqual([['a', 1], ['b', 1]]);
  });

  test('emit on unknown event delivers zero listeners', () => {
    const bus = new EventBus();
    expect(bus.emit('nope')).toBe(0);
  });

  test('off removes only the named listener', () => {
    const bus = new EventBus();
    const f1 = jest.fn();
    const f2 = jest.fn();
    bus.on('e', f1);
    bus.on('e', f2);
    expect(bus.off('e', f1)).toBe(true);
    bus.emit('e', 'x');
    expect(f1).not.toHaveBeenCalled();
    expect(f2).toHaveBeenCalledWith('x');
  });

  test('off returns false for unknown listener or unknown event', () => {
    const bus = new EventBus();
    expect(bus.off('missing', () => {})).toBe(false);
    bus.on('e', () => {});
    expect(bus.off('e', () => {})).toBe(false);
  });

  test('on returns an unsubscribe function', () => {
    const bus = new EventBus();
    const fn = jest.fn();
    const off = bus.on('e', fn);
    bus.emit('e');
    off();
    bus.emit('e');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test('listener errors are captured in drainErrors', () => {
    const bus = new EventBus();
    bus.on('boom', () => { throw new Error('nope'); });
    bus.on('boom', () => {});
    expect(bus.emit('boom')).toBe(1);
    const errs = bus.drainErrors();
    expect(errs).toHaveLength(1);
    expect(errs[0].event).toBe('boom');
    expect(errs[0].error.message).toBe('nope');
    expect(bus.drainErrors()).toEqual([]);
  });

  test('emit uses a snapshot so listeners added during dispatch do not fire this round', () => {
    const bus = new EventBus();
    const calls = [];
    bus.on('e', () => {
      calls.push('first');
      bus.on('e', () => calls.push('late'));
    });
    bus.emit('e');
    expect(calls).toEqual(['first']);
    bus.emit('e');
    expect(calls).toEqual(['first', 'first', 'late']);
  });

  test('on rejects empty event names and non-function listeners', () => {
    const bus = new EventBus();
    expect(() => bus.on('', () => {})).toThrow(TypeError);
    expect(() => bus.on('e', null)).toThrow(TypeError);
  });

  test('listenerCount tracks active listeners', () => {
    const bus = new EventBus();
    expect(bus.listenerCount('e')).toBe(0);
    const off = bus.on('e', () => {});
    expect(bus.listenerCount('e')).toBe(1);
    off();
    expect(bus.listenerCount('e')).toBe(0);
  });
});
