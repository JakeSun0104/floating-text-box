# 悬浮文本框 Floating Text Box

一个始终置顶、半透明的悬浮文本框，适合当提词器、会议备忘或待办提醒。基于 Electron，Windows 可用。

A small always-on-top, semi-transparent text overlay for Windows — handy as a teleprompter, meeting notes or a reminder board. Built with Electron.

## 功能

- 文本框始终浮在其他窗口上面，不占任务栏
- 拖动顶部的小横条移动位置，位置自动记住
- 锁定后鼠标点击会穿过文本框，不挡下面的操作
- 控制面板里可以改文字、字号、宽度、最大高度、背景不透明度
- 文字较长时可以滚动，也可以用快捷键翻页
- 不申请摄像头、麦克风等任何权限

## 安装与运行

需要先装 [Node.js](https://nodejs.org/)。

```bash
npm install
npm start
```

装好依赖后，也可以直接双击 `启动.vbs` 启动，不会弹出命令行窗口。整个文件夹（含 `node_modules`）拷到 U 盘或移动硬盘上也能直接运行。

## 快捷键

| 快捷键 | 作用 |
|---|---|
| `Ctrl+Alt+L` | 锁定 / 解锁位置 |
| `Ctrl+Alt+H` | 隐藏 / 显示文本框 |
| `Ctrl+Alt+↑` / `Ctrl+Alt+↓` | 上下翻页 |
| `Ctrl+Alt+Q` | 退出 |

关闭控制面板也会退出程序。

## 文件说明

| 文件 | 作用 |
|---|---|
| `main.js` | 主进程：窗口、设置保存、快捷键、右键菜单 |
| `preload.js` | 页面和主进程之间的通信 |
| `overlay.html` / `overlay.js` | 悬浮文本框 |
| `control.html` / `control.js` | 控制面板 |

文字和设置保存在程序文件夹里的 `settings.json`，这个文件不会上传到仓库。

## 注意

共享整个屏幕时，文本框会被对方看到；只共享某个窗口时一般看不到。

## 许可证

[MIT](LICENSE)
