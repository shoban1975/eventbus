# eventbus

Tiny in-process event bus for Node.js. Zero dependencies.

## Install

```
npm install
```

## Usage

```js
const { EventBus } = require('eventbus');

const bus = new EventBus();

const off = bus.on('user.created', (user) => {
  console.log('welcome', user.name);
});

bus.emit('user.created', { name: 'Ada' });

off();
```

### One-shot subscriptions

`bus.once(event, fn)` invokes `fn` at most once and then auto-unsubscribes
before any later `emit` for the same event runs.

```js
bus.once('boot', () => console.log('app started'));
bus.emit('boot');
bus.emit('boot');
```

Persistent listeners registered with `on()` always run before one-shot
listeners registered with `once()` for the same event in the same `emit` call.

### Hit counts

`bus.hits(event)` returns the number of times that event has been emitted
(regardless of listener count). `bus.resetHits()` clears all counters.

## API

### `new EventBus()`

Creates an empty bus.

### `bus.on(event, fn) -> off`

Subscribe `fn` to `event`. Returns an unsubscribe function.

### `bus.once(event, fn) -> off`

Subscribe `fn` to fire at most one time. Returns an unsubscribe function.

### `bus.off(event, fn) -> boolean`

Remove `fn` from `event` (works for both `on` and `once` registrations).
Returns `true` if a listener was removed.

### `bus.emit(event, ...args) -> number`

Synchronously dispatch to all listeners. Returns the number of listeners that
ran without throwing.

### `bus.listenerCount(event) -> number`

Number of currently registered listeners for `event` (counts both `on` and
`once` registrations).

### `bus.hits(event) -> number`

Number of times `event` has been emitted since construction or last
`resetHits()`.

### `bus.resetHits()`

Clear all per-event hit counters.

### `bus.drainErrors() -> Array<{event, error}>`

Drain the buffered errors raised by listeners since the last drain.

## License

MIT
