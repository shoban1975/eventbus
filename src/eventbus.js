'use strict';

/**
 * Minimal in-process event bus.
 *
 * Listeners are stored per event name. Order of registration is preserved per
 * event. Errors thrown by individual listeners are caught and recorded on the
 * bus so a single bad listener does not block the rest.
 *
 * One-shot subscriptions: `bus.once(event, fn)` invokes `fn` at most once and
 * then auto-unsubscribes before any later `emit` for the same event runs.
 *
 * Per-event hit counts: `bus.hits(event)` returns the number of times that
 * event has been emitted (regardless of listener count). Reset with
 * `bus.resetHits()`.
 */
class EventBus {
  constructor() {
    this._listeners = new Map();
    this._onceListeners = new Map();
    this._errors = [];
    this._hits = new Map();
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

  once(event, fn) {
    if (typeof event !== 'string' || event.length === 0) {
      throw new TypeError('event must be a non-empty string');
    }
    if (typeof fn !== 'function') {
      throw new TypeError('listener must be a function');
    }
    let bucket = this._onceListeners.get(event);
    if (!bucket) {
      bucket = [];
      this._onceListeners.set(event, bucket);
    }
    bucket.push(fn);
    return () => {
      const cur = this._onceListeners.get(event);
      if (!cur) return;
      const i = cur.indexOf(fn);
      if (i !== -1) cur.splice(i, 1);
      if (cur.length === 0) this._onceListeners.delete(event);
    };
  }

  off(event, fn) {
    let removed = false;
    const bucket = this._listeners.get(event);
    if (bucket) {
      const idx = bucket.indexOf(fn);
      if (idx !== -1) {
        bucket.splice(idx, 1);
        if (bucket.length === 0) this._listeners.delete(event);
        removed = true;
      }
    }
    const onceBucket = this._onceListeners.get(event);
    if (onceBucket) {
      const idx = onceBucket.indexOf(fn);
      if (idx !== -1) {
        onceBucket.splice(idx, 1);
        if (onceBucket.length === 0) this._onceListeners.delete(event);
        removed = true;
      }
    }
    return removed;
  }

  emit(event, ...args) {
    this._hits.set(event, (this._hits.get(event) || 0) + 1);
    const persistent = this._listeners.get(event);
    const persistentSnapshot = persistent ? persistent.slice() : [];
    const onceBucket = this._onceListeners.get(event);
    const onceSnapshot = onceBucket ? onceBucket.slice() : [];
    if (onceBucket) this._onceListeners.delete(event);
    let delivered = 0;
    for (const fn of persistentSnapshot) {
      try { fn(...args); delivered += 1; }
      catch (err) { this._errors.push({ event, error: err }); }
    }
    for (const fn of onceSnapshot) {
      try { fn(...args); delivered += 1; }
      catch (err) { this._errors.push({ event, error: err }); }
    }
    return delivered;
  }

  listenerCount(event) {
    const persistent = this._listeners.get(event);
    const once = this._onceListeners.get(event);
    return (persistent ? persistent.length : 0) + (once ? once.length : 0);
  }

  hits(event) {
    return this._hits.get(event) || 0;
  }

  resetHits() {
    this._hits.clear();
  }

  drainErrors() {
    const out = this._errors.slice();
    this._errors.length = 0;
    return out;
  }
}

module.exports = { EventBus };
