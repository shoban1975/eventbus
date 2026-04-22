'use strict';

/**
 * Minimal in-process event bus.
 *
 * Listeners are stored per event name. Order of registration is preserved per
 * event. Errors thrown by individual listeners are caught and recorded on the
 * bus so a single bad listener does not block the rest.
 */
class EventBus {
  constructor() {
    this._listeners = new Map();
    this._errors = [];
  }

  on(event, fn) {
    if (typeof event !== 'string' || event.length === 0) {
      throw new TypeError('event must be a non-empty string');
    }
    if (typeof fn !== 'function') {
      throw new TypeError('listener must be a function');
    }
    let bucket = this._listeners.get(event);
    if (!bucket) {
      bucket = [];
      this._listeners.set(event, bucket);
    }
    bucket.push(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    const bucket = this._listeners.get(event);
    if (!bucket) return false;
    const idx = bucket.indexOf(fn);
    if (idx === -1) return false;
    bucket.splice(idx, 1);
    if (bucket.length === 0) {
      this._listeners.delete(event);
    }
    return true;
  }

  emit(event, ...args) {
    const bucket = this._listeners.get(event);
    if (!bucket || bucket.length === 0) return 0;
    const snapshot = bucket.slice();
    let delivered = 0;
    for (const fn of snapshot) {
      try {
        fn(...args);
        delivered += 1;
      } catch (err) {
        this._errors.push({ event, error: err });
      }
    }
    return delivered;
  }

  listenerCount(event) {
    const bucket = this._listeners.get(event);
    return bucket ? bucket.length : 0;
  }

  drainErrors() {
    const out = this._errors.slice();
    this._errors.length = 0;
    return out;
  }
}

module.exports = { EventBus };
