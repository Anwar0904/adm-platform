import { AsyncLocalStorage } from "node:async_hooks";

const runtime = globalThis as typeof globalThis & {
    AsyncLocalStorage?: typeof AsyncLocalStorage;
};

runtime.AsyncLocalStorage ??= AsyncLocalStorage;
