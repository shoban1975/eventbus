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

## API

### `new EventBus()`

Creates an empty bus.

### `bus.on(event, fn) -> off`

Subscribe `fn` to `event`. Returns an unsubscribe function.

### `bus.off(event, fn) -> boolean`

Remove `fn` from `event`. Returns `true` if a listener was removed.

### `bus.emit(event, ...args) -> number`

Synchronously dispatch to all listeners. Returns the number of listeners that
ran without throwing.

### `bus.listenerCount(event) -> number`

Number of currently registered listeners for `event`.

### `bus.drainErrors() -> Array<{event, error}>`

Drain the buffered errors raised by listeners since the last drain.

## License

MIT
