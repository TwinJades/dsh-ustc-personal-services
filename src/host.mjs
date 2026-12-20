import { readFileSync } from 'node:fs';
import { createPortalRouteHandler } from './http.mjs';
import { createPortalService } from './portal.mjs';

const PACKAGE_VERSION = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8')
).version;

export const inject = [];

export function apply(ctx) {
  const service = createPortalService();
  let campusRegistration = null;

  ctx.provide('ustcPersonalServices', {
    status: () => service.status(),
    snapshot: () => service.snapshotView(),
    queryForAi: (args) => service.queryForAi(args)
  });

  ctx.inject(['ustcCampusExt'], (scope) => {
    const ext = scope.ustcCampusExt;
    if (!ext || typeof ext.registerPlugin !== 'function') return undefined;
    const registration = ext.registerPlugin({
      id: 'dsh-ustc-personal-services',
      name: '个人门户（只读导入）',
      version: PACKAGE_VERSION,
      api: '^1',
      description: '本地手动导入并只读查看个人门户的消息、待办与申请；默认关闭、仅内存，AI 读取需本人单独授权。',
      repository: 'https://github.com/TwinJades/dsh-ustc-personal-services'
    }, (api) => {
      const account = api.account ?? ext.account;
      const cleanups = [];
      for (const method of ['onInvalidated', 'onBeforeReplace']) {
        if (typeof account?.[method] !== 'function') continue;
        try {
          const off = account[method](() => {
            service.reset();
          });
          if (typeof off === 'function') cleanups.push(off);
        } catch {
          /* isolate optional lifecycle listener failures */
        }
      }
      if (typeof api.onDispose === 'function') {
        for (const off of cleanups) api.onDispose(off);
      }
    });
    if (registration) campusRegistration = registration;
    return () => {
      if (campusRegistration === registration) campusRegistration = null;
      service.reset();
      try {
        registration?.dispose?.();
      } catch {
        /* ignore plugin disposal errors */
      }
    };
  });

  ctx.inject(['connection'], (scope) => scope.connection.fetch.register({
    path: '/api/ustc-personal-services',
    methods: ['POST'],
    requestBody: 'streaming',
    fetch: createPortalRouteHandler({ service })
  }));

  ctx.effect(() => () => {
    service.reset();
  });
}
