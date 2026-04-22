'use strict';

/**
 * Minimal in-process event bus.
 *
 * Listeners are stored per event name. Order of registration is preserved per
 * event. Errors thrown by individual listeners are caught and recorded on the
 * bus so a single bad listener does not block the rest.
 *
 * Wildcard subscriptions: a subscription whose event name contains `*` is a
 * wildcard subscription. `*` matches one path segment (any chars except `.`).
 * For example `user.*` matches `user.created` and `user.deleted` but NOT
 * `user.created.synced`. To match across segments use `user.**`.
 */
class EventBus {
  constructor() {
    this._listeners = new Map();
    this._wildcardListeners = [];
    this._errors = [];
  }

  on(event, fn) {
    if (typeof event !== 'string' || event.length === 0) {
      throw new TypeError('event must be a non-empty string');
    }
    if (typeof fn !== 'function') {
      throw new TypeError('listener must be a function');
    }
    if (event.indexOf('*') !== -1) {
      const entry = { pattern: event, regex: compilePattern(event), fn };
      this._wildcardListeners.push(entry);
      return () => {
        const i = this._wildcardListeners.indexOf(entry);
        if (i !== -1) this._wildcardListeners.splice(i, 1);
      };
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
    if (event.indexOf('*') !== -1) {
      const i = this._wildcardListeners.findIndex(
        (e) => e.pattern === event && e.fn === fn
      );
      if (i === -1) return false;
      this._wildcardListeners.splice(i, 1);
      return true;
    }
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
    if (event.indexOf('*') !== -1) {
      throw new TypeError('emit() event name must not contain wildcards');
    }
    const exact = this._listeners.get(event);
    const exactSnapshot = exact ? exact.slice() : [];
    const wildcardSnapshot = this._wildcardListeners
      .filter((e) => e.regex.test(event))
      .map((e) => e.fn);
    let delivered = 0;
    for (const fn of exactSnapshot) {
      try { fn(...args); delivered += 1; }
      catch (err) { this._errors.push({ event, error: err }); }
    }
    for (const fn of wildcardSnapshot) {
      try { fn(event, ...args); delivered += 1; }
      catch (err) { this._errors.push({ event, error: err }); }
    }
    return delivered;
  }

  listenerCount(event) {
    if (event.indexOf('*') !== -1) {
      return this._wildcardListeners.filter((e) => e.pattern === event).length;
    }
    const bucket = this._listeners.get(event);
    const exact = bucket ? bucket.length : 0;
    const matching = this._wildcardListeners.filter((e) => e.regex.test(event)).length;
    return exact + matching;
  }

  drainErrors() {
    const out = this._errors.slice();
    this._errors.length = 0;
    return out;
  }
}

function compilePattern(pattern) {
  let regex = '^';
  let i = 0;
  while (i < pattern.length) {
    const ch = pattern[i];
    if (ch === '*' && pattern[i + 1] === '*') {
      regex += '.*';
      i += 2;
    } else if (ch === '*') {
      regex += '[^.]+';
      i += 1;
    } else if (ch === '.') {
      regex += '\\.';
      i += 1;
    } else if (/[a-zA-Z0-9_-]/.test(ch)) {
      regex += ch;
      i += 1;
    } else {
      regex += '\\' + ch;
      i += 1;
    }
  }
  regex += '$';
  return new RegExp(regex);
}

module.exports = { EventBus };
