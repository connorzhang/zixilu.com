import { defineConfig } from '@playwright/test';

const e2ePort = Number(process.env.KIDSLAB_E2E_PORT || 4173);
const e2eBaseURL = `http://127.0.0.1:${e2ePort}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // 大型 Three.js 页面和 PWA 离线服务器并发时会争抢软件渲染/端口资源；
  // 本机默认 12 个 worker 会直接耗尽 Chromium 资源而中止测试。保留适度并发，
  // CI 仍串行运行以获得可重复的发布门禁。
  workers: process.env.CI ? 1 : 4,
  reporter: process.env.CI
    ? [
        ['github'],
        ['html', { open: 'never', outputFolder: 'playwright-report' }],
      ]
    : 'list',
  // CI runner 无 GPU，WebGL 课件（three.js）软件渲染更慢，放宽超时。
  // 自建构建机（Docker + SwiftShader，/dev/dri 无法硬件加速）比 GitHub runner 更慢：
  // 单帧软渲染可达数百毫秒，一次点击/一次断言可能被主线程阻塞数十秒。
  timeout: process.env.CI ? 180000 : 30000,
  expect: {
    // 断言轮询同样要覆盖一次被渲染阻塞的窗口，否则会在页面恢复响应前就判定失败
    timeout: process.env.CI ? 20000 : 5000,
  },
  use: {
    baseURL: e2eBaseURL,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: {
      args: process.env.CI
        ? [
            // Chromium 139+ 在无 GPU 环境默认禁用 SwiftShader 软件 WebGL，
            // 缺少该开关时 three.js 课件（plant-lab/magic-cube）初始化挂起导致超时
            '--enable-unsafe-swiftshader',
          ]
        : [],
    },
  },
  webServer: {
    command: `npm run preview -- ${e2ePort}`,
    url: e2eBaseURL,
    // 复用同端口的任意静态服务器可能让测试误连到其他工作区。
    reuseExistingServer: false,
  },
  projects: [
    {
      name: 'desktop',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'mobile',
      use: {
        viewport: { width: 375, height: 667 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
});
