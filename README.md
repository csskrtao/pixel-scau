# 像素华农 · 五山校区漫游

华南农业大学五山校区的像素风交互地图，纯静态页面，无需构建。

## 在线访问

https://csskrtao.github.io/pixel-scau/

## 本地运行

直接打开 `index.html` 即可，或启动任意静态服务器：

```bash
python -m http.server 8000
```

## 功能

- 自由浏览时可拖动地图，用滚轮或双指缩放，点击小地图定位。
- 用 WASD 移动时，按住 Shift 可加速至 2 倍，松开 Shift 恢复原速。
- 打开地标可搜索“三教”“启林49栋”“华山宿舍区1号楼”等名称。按回车打开第一项，返回列表时保留搜索和分类。
- 在地标详情选择“步行前往”，或在步行模式下点地面。途中可看剩余路程，用方向键、WASD 或摇杆接管。按 Esc 或点路程旁的 × 停止。
- 点击直尺后选两点量直线距离，第三次点击重新选点，按 Esc 退出。另有昼夜切换、全校总览和回到小人位置等功能。

地图数据基于 [© OpenStreetMap 贡献者](https://www.openstreetmap.org/copyright) 和[校方地图](https://www.scau.edu.cn/17991/list.htm)。楼号和出入口有部分估算，步行路线供像素地图漫游使用，请勿用于实际导航。

## 离线打包与回归检查

在项目目录用 PowerShell 执行 `& .\打包.ps1`，即可生成可单独打开的 `像素华农.html`。脚本按 `index.html` 中的引用顺序内联样式和脚本。

本地运行地图无需安装依赖。运行自动检查需要 Python、Playwright 和 Chromium，已有浏览器也可通过环境变量 `CHROMIUM_PATH` 指定可执行文件。

```powershell
python -m pip install playwright
python -m playwright install chromium
python tests/test_campus.py
python tests/test_campus.py --offline
```
