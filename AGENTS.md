<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Finscape 功能验收

每次修改网站功能或交互后，按用户要求派一个独立的 finscape_qa 测试 agent 验收。提供本次改动、预期行为和本地预览端口。由测试 agent 在隔离的浏览器会话中操作页面，报告通过项、复现步骤和未验证项。修复失败项后再复测。环境无法派生 agent 时由当前助手执行同样的检查并说明。

- 用本地开发服务运行测试，默认地址为 http://127.0.0.1:3124。必要时用 `pnpm dev --hostname 127.0.0.1 --port 3124` 启动。
- 安装项目依赖后运行 `pnpm qa`。可通过 QA_PORT 和 QA_CHROME 指定本机端口和浏览器路径。测试使用临时浏览器数据，支付只走本地模拟。
- 每次覆盖图库模板、会员月付与年付、游客草稿和本次改动的成功与失败路径。新功能有稳定的验收步骤后加入 scripts/qa.cjs。检查中英文和手机、桌面布局。
- 同时检查 TypeScript、ESLint 和生产构建。向用户报告实际结果。本地验收与正式发布分别执行。
