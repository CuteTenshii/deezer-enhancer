import { Patch, WebpackExports, WebpackFactory, WebpackGrabber, WebpackRequire } from '../types/webpack';

// Adapted from https://github.com/Vendicated/WebpackGrabber/

const values = (o: object) => (Array.isArray(o) ? o : Object.values(o));
const patches: Patch[] = [];

function extractPrivateCache(wreq) {
  let cache = null;
  const sym = Symbol('wpgrabber.extract');

  Object.defineProperty(Object.prototype, sym, {
    get() {
      cache = this;
      return { exports: {} };
    },
    set() { },
    configurable: true,
  });

  wreq(sym);
  delete Object.prototype[sym];
  if (cache) delete cache[sym];

  return cache;
}

Object.defineProperty(Function.prototype, 'm', {
  async set(v: any) {
    const source = this.toString();
    if (
      source.includes('exports') &&
      (source.includes('false') || source.includes('!1')) &&
      !(Array.isArray(v) && v?.some((m: any) => m.toString().includes('CHROME_WEBSTORE_EXTENSION_ID')))
    ) {
      const grabber: WebpackGrabber = {
        require: this,
        get cache() {
          this.require.c ??= extractPrivateCache(this.require);
          return this.require.c;
        },
        get modules() {
          return this.require.m;
        },
        get entryPoint() {
          return this.require.s;
        },
        get path() {
          return this.require.p;
        },
        get getDefaultExport() {
          return this.require.n;
        },
        moduleValues() {
          return values(this.modules);
        },
        cacheValues() {
          return values(this.cache);
        },
        find(filter: (exports: any) => boolean) {
          const vals = this.cacheValues();
          for (const { exports } of vals) {
            if (exports && filter(exports)) return exports;
            if (exports?.default && filter(exports.default)) return exports.default;
            if (typeof exports === 'object' && exports !== globalThis) {
              for (const key in exports) {
                if (key.length > 3 || !exports[key]) continue;
                if (filter(exports[key])) return exports[key];
              }
            }
          }
          return null;
        },
        findAll(filter: (exports: any) => boolean) {
          const results: any[] = [];
          const vals = this.cacheValues();
          for (const { exports } of vals) {
            if (exports && filter(exports)) results.push(exports);
            else if (exports?.default && filter(exports.default)) results.push(exports.default);
            if (typeof exports === 'object' && exports !== globalThis) {
              for (const key in exports) {
                if (key.length > 3 || !exports[key]) continue;
                if (filter(exports[key])) {
                  results.push(exports[key]);
                  break;
                }
              }
            }
          }
          return results;
        },
        filters: {
          byProps: (...props: string[]) => (m: any) => props.every(p => m[p] !== void 0),
          byDisplayName: (displayName: string) => (m: any) => m.displayName === displayName,
          byName: (name: string) => (m: any) => m.name === name,
          byCode: (...codes: (string | RegExp)[]) => (m: any) => {
            if (typeof m !== 'function') return false;
            const code = Function.prototype.toString.call(m);
            return codes.every(c => {
              if (typeof c === 'string') return code.includes(c);
              if (c instanceof RegExp) {
                const matches = c.test(code);
                c.lastIndex = 0;
                return matches;
              }
              throw new Error('findByCode: Expected one or more RegExp or string, got ' + typeof c);
            });
          },
        },
        findByProps(...props: string[]) {
          return this.find(this.filters.byProps(...props));
        },
        findAllByProps(...props: string[]) {
          return this.findAll(this.filters.byProps(...props));
        },
        findByDisplayName(displayName: string) {
          return this.find(this.filters.byDisplayName(displayName));
        },
        findAllByDisplayName(displayName: string) {
          return this.findAll(this.filters.byDisplayName(displayName));
        },
        findByName(name: string) {
          return this.find(this.filters.byName(name));
        },
        findAllByName(name: string) {
          return this.findAll(this.filters.byName(name));
        },
        findByCode(...codes: (string | RegExp)[]) {
          return this.find(this.filters.byCode(...codes));
        },
        findAllByCode(...codes: (string | RegExp)[]) {
          return this.findAll(this.filters.byCode(...codes));
        },
        findId(...codes: (string | RegExp)[]) {
          const filter = this.filters.byCode(...codes);
          for (const id in this.modules) {
            if (filter(this.modules[id])) return id;
          }
          return null;
        },
        findModuleBySourceCode(...codes: (string | RegExp)[]) {
          const id = this.findId(...codes);
          return id && this.require(id);
        },
        waitForModuleId: async function (...codes: (string | RegExp)[]) {
          return new Promise((resolve) => {
            let rounds = 0;
            const iv = setInterval(() => {
              rounds++;
              if (rounds > 100) {
                clearInterval(iv);
                resolve(null);
                return;
              }
              const mod = this.findId(...codes);
              if (mod) {
                clearInterval(iv);
                resolve(mod);
              }
            }, 100);
          });
        },
        reloadModule(id: string) {
          delete this.cache[id];
          delete this.require.c[id];
          return this.require(id);
        },
      };

      // @ts-expect-error types
      delete (Function.prototype as WebpackRequire).m;
      (this as WebpackRequire).m = v;

      for (const p of patches) {
        const id = await grabber.waitForModuleId(...(Array.isArray(p.id) ? p.id : [p.id]));
        if (id === null) {
          console.warn('[Webpack Patcher] Could not find module to patch:', p.id);
        } else {
          console.log('[Webpack Patcher] Patching module', id, `(${typeof p.id === 'string' ? p.id : p.id.join(', ')})`);
          const origFactory = v[id];

          v[id] = function (module, exports, require) {
            origFactory(module, exports, require);
            p.patchFn(exports); // modify exports after execution
          } as WebpackFactory;

          // Reload the module
          grabber.reloadModule(id);
          console.log('[Webpack Patcher] Patched module', id);
        }
      }
    } else {
      Object.defineProperty(this, 'm', {
        value: v,
        configurable: true,
        writable: true,
        enumerable: true,
      });
    }
  },
  configurable: true,
});

// Adds a custom patch to a Webpack module
export function addWebpackPatch(id: (string|string[]), patchFn: (exports: WebpackExports) => void) {
  console.log('[Webpack Patcher] Adding webpack patch for', id);
  patches.push({ id, patchFn });
}
