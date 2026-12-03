// jest setup — runs before each test file
jest.mock('react-native/Libraries/EventEmitter/NativeEventEmitter');

jest.mock('@op-engineering/op-sqlite', () => ({
  open: jest.fn(() => ({
    execute: jest.fn(async () => ({ rows: [], rowsAffected: 0 })),
  })),
}));

jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  const api = {
    getItem: jest.fn(key => Promise.resolve(store.get(key) ?? null)),
    setItem: jest.fn((key, value) => {
      store.set(key, value);
      return Promise.resolve();
    }),
    removeItem: jest.fn(key => {
      store.delete(key);
      return Promise.resolve();
    }),
    clear: jest.fn(() => {
      store.clear();
      return Promise.resolve();
    }),
    multiSet: jest.fn(entries => {
      for (const [k, v] of entries) {
        store.set(k, v);
      }
      return Promise.resolve();
    }),
    multiGet: jest.fn(keys =>
      Promise.resolve(keys.map(k => [k, store.get(k) ?? null])),
    ),
    multiRemove: jest.fn(keys => {
      for (const k of keys) {
        store.delete(k);
      }
      return Promise.resolve();
    }),
  };
  return {
    __esModule: true,
    default: api,
    ...api,
  };
});

// react-native-reanimated v3 ships its own mock; require it explicitly so
// tests don't trip on the animation API surface.
require('react-native-reanimated').setUpTests?.();

// Silence noisy warnings from RN's AsyncStorage in the test environment.
jest.spyOn(console, 'warn').mockImplementation(() => {});
