// Adapted from https://github.com/Vendicated/WebpackGrabber/

interface WebpackRequire {
  (id: string | number | symbol): any;
  c: { [id: string]: { exports: any } };
  m: { [id: string]: Function };
  p: string;
  n: () => any;
  s: string | number | symbol;
}

interface WebpackGrabber {
  require: WebpackRequire;
  cache: { [id: string]: { exports: any } };
  modules: { [id: string]: Function };
  entryPoint: string | number | symbol;
  path: string;
  moduleValues(): any[];
  cacheValues(): any[];
  find(filter: (exports: any) => boolean): any;
  findAll(filter: (exports: any) => boolean): any[];
  findByProps(...props: string[]): any;
  findAllByProps(...props: string[]): any[];
  findByDisplayName(displayName: string): any;
  findAllByDisplayName(displayName: string): any[];
  findByName(name: string): any;
  findAllByName(name: string): any[];
  findByCode(...codes: (string | RegExp)[]): any;
  findAllByCode(...codes: (string | RegExp)[]): any[];
  findId(...codes: (string | RegExp)[]): string | null;
  findModuleBySourceCode(...codes: (string | RegExp)[]): any;
  getDefaultExport(): any;
  waitForModuleId(filter: string | RegExp, interval?: number): Promise<any>;
  reloadModule(id: string): any;
  filters: {
    byProps: (...props: string[]) => (m: any) => boolean;
    byDisplayName: (displayName: string) => (m: any) => boolean;
    byName: (name: string) => (m: any) => boolean;
    byCode: (...codes: (string | RegExp)[]) => (m: any) => boolean;
  };
}

const values = (o: object) => (Array.isArray(o) ? o : Object.values(o));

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
    console.log('WebpackPatcher: Detected webpack modules');

    const source = this.toString();
    if (
      source.includes('exports') &&
      (source.includes('false') || source.includes('!1')) &&
      !(Array.isArray(v) && v?.some((m: any) => m.toString().includes('CHROME_WEBSTORE_EXTENSION_ID')))
    ) {
      console.log('WebpackPatcher: Patching webpack require');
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
        waitForModuleId: async function (filter: string, interval = 100) {
          return new Promise((resolve) => {
            const iv = setInterval(() => {
              const mod = this.findId(filter);
              if (mod) {
                clearInterval(iv);
                resolve(mod);
              }
            }, interval);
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

      const id = await grabber.waitForModuleId('isOpenDropDown');
      if (id === null) {
        console.warn('Could not find module to patch');
        // return;
      } else {
        console.log('Patching module', id);
        const origFactory = v[id];

        // delete (this as WebpackRequire).c[id];
        v[id] = function (module, exports, require) {
          console.log('[PATCH] Executing patched module', id);
          origFactory(module, exports, require);
          // patchFn(exports); // modify exports after execution
          const Navbar = exports.A;
          Navbar.prototype.render = function (...args: any[]) {
            console.log('[PATCH] Navbar render called, props:', this.props);
            return 'coucou';
          };
          const origMount = Navbar.prototype.componentDidMount;
          Navbar.prototype.componentDidMount = function (...args: any[]) {
            console.log('[PATCH] Navbar mounted!');
            return origMount.apply(this, args);
          };
        };

        // Reload the module
        const mod = grabber.reloadModule(id);
        console.log('[PATCH] Patched module', id, '->', mod.A.prototype.render);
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
