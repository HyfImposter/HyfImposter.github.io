# 卖火柴的小女孩

安徒生童话《卖火柴的小女孩》的互动绘本。台灯下翻开一本旧书，纸做的街道立起来，走进去，陪她走过除夕夜。

**打开就能看：** https://hyfimposter.github.io/match-girl/

## 怎么看

- 选“听故事”或“自己读”，按画面下方的提示轻点、按住或划动。
- 第一次打开大约下载 11 MB，建议用 Wi-Fi，并打开声音。
- 需要支持 WebGL 2 的浏览器。
- 故事里有三处可以帮她。帮不帮，结局都和原著一样，但你帮过的事会留下痕迹。
- 设备开启“减弱动态效果”时，可以选择不移动镜头的版本。

结局保留了原著中小女孩的死亡，适合 7 岁以上；年纪小的孩子建议由大人陪着看。

## 说明

- 故事改写自安徒生 1845 年的原作，原作已进入公有领域。书中文字为重新改写。
- **朗读由 AI 合成**（MiniMax 语音），不是真人录音。音效由浏览器实时合成。
- 代码和画面在 AI（Claude）协助下制作。

## 第三方组件

- [three.js](https://threejs.org/)，MIT 许可证，见 [vendor/three-LICENSE.txt](vendor/three-LICENSE.txt)
- 思源宋体（Noto Serif SC）字体子集，SIL 开源字体许可证 1.1，见 [vendor/NotoSerifSC-OFL.txt](vendor/NotoSerifSC-OFL.txt)

## 在自己电脑上运行

在这个文件夹里启动任意静态服务器，例如：

```bash
python3 -m http.server 8000
```

然后打开 http://localhost:8000 。直接双击 index.html 打不开，浏览器会拦截文件读取。
