# sncf-app

SNCF 军团服务 App 的外壳。手机和电脑通用，用浏览器打开网站的 App 地址即可安装，不经过应用商店。

这个仓库只有外壳：标题栏、标签、「全部功能」和「我的」页面、安装说明、图标和离线缓存。功能页面、登录和数据都由网站提供，不在这里。仓库里的演示页面和账号都是假的。

## 本地运行

需要 Node.js 22.18+ 和 pnpm 11。

```bash
pnpm install
pnpm dev        # 打开 http://localhost:5176/app/
pnpm test
pnpm typecheck
pnpm build
```

## 结构

```
src/      外壳；src/host.ts 是网站要实现的接口
build/    Vite 配置：清单、service worker、旧浏览器兼容
demo/     假的网站，让外壳能单独运行
public/   图标
```

网站用自己的模块代替 `demo/host.ts`，再调用 `build/config.ts` 的 `appConfig()` 构建。

## 约定

- 外壳不写任何服务器接口地址，也不保存数据。需要数据的部分都放在网站一侧。
- Service worker 只缓存 App 自己的程序文件。权限每次都由服务器核实，所以离线时看不到内容。
- 支持 2020 年起的浏览器：Chrome / Edge 85、Firefox 79、Safari 14.1。
