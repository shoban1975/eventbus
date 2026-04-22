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

### Wildcard subscriptions

`*` matches one path segment (any chars except `.`). `**` matches across
segments. Wildcard listeners receive the resolved event name as the first
argument before the payload.

```js
bus.on('user.*', (event, payload) => {
  console.log('user activity:', event, payload);
});

bus.on('audit.**', (event, payload) => {
  console.log('audit:', event, payload);
});
```

For each `emit(event, ...args)`, exact listeners run first in registration
order, then wildcard listeners run in registration order.

## API

### `new EventBus()`

Creates an empty bus.

### `bus.on(event, fn) -> off`

Subscribe `fn` to `event`. Returns an unsubscribe function. If `event` contains
`*` it is treated as a wildcard pattern.

### `bus.off(event, fn) -> boolean`

Remove `fn` from `event`. Returns `true` if a listener was removed.

### `bus.emit(event, ...args) -> number`

Synchronously dispatch to all listeners. Throws if `event` contains `*`.
Returns the number of listeners that ran without throwing.

### `bus.listenerCount(event) -> number`

Number of currently registered listeners for `event`, including matching
wildcard subscriptions.

### `bus.drainErrors() -> Array<{event, error}>`

Drain the buffered errors raised by listeners since the last drain.

## License

MIT
