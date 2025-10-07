export interface WebpackRequire {
  (id: string | number | symbol): any;
  c: { [id: string]: { exports: WebpackExports } };
  m: WebpackModuleMap;
  p: string;
  n: () => any;
  s: string | number | symbol;
}

export interface WebpackExports {
  [key: string]: any;
}
type WebpackFactory = (module: WebpackModule, exports: WebpackExports, require: WebpackRequire) => void;
type WebpackModuleMap = { [id: string]: WebpackFactory };

export interface WebpackModule {
  id: string;
  loaded: boolean;
  exports: WebpackExports;
}

export interface WebpackGrabber {
  require: WebpackRequire;
  cache: { [id: string]: { exports: WebpackExports } };
  modules: { [id: string]: WebpackFactory };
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
  waitForModuleId(...codes: (string | RegExp)[]): Promise<any>;
  reloadModule(id: string): any;
  filters: {
    byProps: (...props: string[]) => (m: any) => boolean;
    byDisplayName: (displayName: string) => (m: any) => boolean;
    byName: (name: string) => (m: any) => boolean;
    byCode: (...codes: (string | RegExp)[]) => (m: any) => boolean;
  };
}

export interface Patch {
  id: string|string[];
  patchFn: (exports: any) => void;
}
