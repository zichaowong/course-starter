Goal：生成个人主页首屏与项目区；首屏显示“准时到站”、

“正在学习 AI 协作开发。”；项目区显示“学习笔记：记录课程练习”。

Context：沿用上页合成问答；“查看项目”跳到本页项目区，项目卡不跳转。

Constraints：React + TypeScript + Vite；示例写入范围为根目录 index.html、

package.json、package-lock.json、vite.config.ts、tsconfig\*.json、src/。

依赖版本按已核验工具链；不改 setup-check/，不加账号、后端或发布。

先复述并列计划，等人确认；缺材料、版本未核验或需越界时先停。

Done when：文字逐项一致，按钮跳转正确；npm run build 成功；

无明显控制台错误，git diff 输出和新增文件内容均无越界改动，正式产物无环境页与私人资料。

