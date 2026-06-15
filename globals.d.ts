declare function appRequire(modulePath: string): any;

declare namespace NodeJS {
  interface Global {
    appRequire: (modulePath: string) => any;
    isMainWorker: () => boolean;
  }
}

declare var angular: ng.IAngularStatic;
declare var $: any;
declare var gapi: any;
declare function gapiInit(): void;
