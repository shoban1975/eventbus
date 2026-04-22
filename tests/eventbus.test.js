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

describe('EventBus wildcards', () => {
  test('single-segment wildcard matches one segment only', () => {
    const bus = new EventBus();
    const seen = [];
    bus.on('user.*', (event) => seen.push(event));
    bus.emit('user.created');
    bus.emit('user.deleted');
    bus.emit('user.created.synced');
    bus.emit('order.placed');
    expect(seen).toEqual(['user.created', 'user.deleted']);
  });

  test('double-star wildcard matches across segments', () => {
    const bus = new EventBus();
    const seen = [];
    bus.on('user.**', (event) => seen.push(event));
    bus.emit('user.created');
    bus.emit('user.profile.updated');
    bus.emit('order.placed');
    expect(seen).toEqual(['user.created', 'user.profile.updated']);
  });

  test('wildcard listener receives event name as first argument before payload', () => {
    const bus = new EventBus();
    const calls = [];
    bus.on('user.*', (event, payload) => calls.push([event, payload]));
    bus.emit('user.created', { id: 1 });
    expect(calls).toEqual([['user.created', { id: 1 }]]);
  });

  test('wildcard does not match exact-only event', () => {
    const bus = new EventBus();
    const exact = jest.fn();
    const wild = jest.fn();
    bus.on('user.created', exact);
    bus.on('user.*', wild);
    bus.emit('user.created', { id: 1 });
    expect(exact).toHaveBeenCalledWith({ id: 1 });
    expect(wild).toHaveBeenCalledWith('user.created', { id: 1 });
  });

  test('wildcard listener invocation order is exact-then-wildcard', () => {
    const bus = new EventBus();
    const calls = [];
    bus.on('user.created', () => calls.push('exact'));
    bus.on('user.*', () => calls.push('wild'));
    bus.emit('user.created');
    expect(calls).toEqual(['exact', 'wild']);
  });

  test('emit with wildcard event name throws', () => {
    const bus = new EventBus();
    expect(() => bus.emit('user.*')).toThrow(TypeError);
  });

  test('off on wildcard pattern removes only that subscription', () => {
    const bus = new EventBus();
    const a = jest.fn();
    const b = jest.fn();
    bus.on('user.*', a);
    bus.on('user.*', b);
    expect(bus.off('user.*', a)).toBe(true);
    bus.emit('user.created');
    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalled();
  });

  test('listenerCount on a concrete event includes matching wildcards', () => {
    const bus = new EventBus();
    bus.on('user.created', () => {});
    bus.on('user.*', () => {});
    bus.on('order.*', () => {});
    expect(bus.listenerCount('user.created')).toBe(2);
  });
});
