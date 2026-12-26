<!-- bip:project:start -->
# Sunrise Sold Out

[简体中文](README.md) · 54 seconds · Three.js / ThreeRT

A solar toy stops on a windowsill. Follow the last patch of sunlight through a cloud deck to an array of 12,961 mirrors and back into a property shoot.

<p align="center">
  <a href="docs/still.jpg"><img src="docs/preview.gif" width="100%" alt="Over the turning array, through the clouds and past a mirror hinge"></a>
</p>

<p align="center">
  <a href="docs/frame-545.jpg"><img src="docs/frame-545.jpg" width="32%" alt="Through the clouds"></a>
  <a href="docs/frame-635.jpg"><img src="docs/frame-635.jpg" width="32%" alt="Past the hinge"></a>
  <a href="docs/frame-740.jpg"><img src="docs/frame-740.jpg" width="32%" alt="The mirror array"></a>
</p>

<p align="center"><sub>ThreeRT · 3840 × 1608 · 24 fps · Click a still to open the 4K frame.</sub></p>

## Watch and modify

Run `npm ci` and `npm run dev` using Node 24. Open the local URL in Chrome with WebGPU. Click to start with sound. Space pauses or resumes. M mutes, Home rewinds and the arrow keys skip three seconds. Keys 1–5 jump to 0 / 11 / 31 / 41 / 48 seconds. Open `?t=31` to hold a shot or `?detail=low` to reduce detail.

3,241 mirrors animate independently. The remaining 9,720 share a distant mesh. Light allocation and volumetric scattering are cinematic approximations. ImageGen provided the four-surface atlas and fictional property billboard. The geometry and cloud helpers adapt MIT code from the author’s Three Body Atlas RT. The original instrumental score and effects were generated with Sound. The pre-mixed soundtrack is included. Separate production stems stay local.

## Second cut

At 26.5 seconds the camera slips past a rising mirror. By 31 seconds the hinge has left the frame and the wave of turning panels reaches the horizon. Moving carriers, cooling fins and service gantries define the scale. Four additional façade and panel textures come from the author’s Three Body Atlas RT.

The offline [shutter pass](src/shutter.js) integrates up to 13 depth-weighted samples along camera motion and resets at each cut. It has no separate object velocities. Playback and still renders skip this pass. Added a local `glass.wav` foley stem. With all stems available, use `node scripts/mix.mjs out/alternate.m4a` to save an alternate mix.

## Render

Set `THREERT_ROOT` to a local [ThreeRT checkout](https://github.com/meshy-dev/ThreeRT/tree/415c3d149534198051d77bb09ddcd3c4f9325cfe) with its npm dependencies, Rust and Xcode command line tools installed. Use `npm run sample -- 11 31 41 48` for selected frames. Run `npm run film`, then `npm run encode` with FFmpeg and libx264 for the complete 1296-frame sequence and audio. The default folders are `out/v2/master/seq` and `out/v2/master/delivery`. Use a fresh `FRAMES` folder for both commands and a new `DEST` for repeat exports.

## Cover cut

After rendering and encoding, run `npm run cover`. This writes three full-resolution stills, 4K and HD cover cuts and a frame manifest to `out/v2/covers`. For a repeat export point `COVERS` at a new directory. Keep the same `FRAMES` and `DEST` values as the master encode.

The opening shows the turning array, a break in the clouds and the close pass at the hinge. Its shots start at zero-based frames 732 / 544 / 633 and last 16, 12 and 8 frames. The first still opens the film. The original video stream follows intact after 1.5 seconds. The audio is re-encoded with a short cue from the same score. Total runtime is 55.5 seconds. See [opening.mjs](scripts/opening.mjs).

Run `node scripts/trilogy.mjs <directory>` with the six covered MP4 files in one folder for the chaptered 4K and HD exports. The separate [comparison viewer](scripts/compare.html) uses cuts without the intro. Copy it beside the second cut, with matching first-cut HD files under `previous/`.

The native Metal Hybrid render runs offline at 3840 × 1608 and 24 fps. Browser lighting and performance vary. See [scene.js](src/scene.js) for animation. Run `npm test` and `npm run build && npm run test:browser` to validate the scene and preview in local Chrome. [MIT](LICENSE) code. No hosted deployment.

欢迎到[造物矩阵](https://zaowujuzhen.com/about)分享你的创作过程。兑换码 **GITHUB** 对应[一个月的会员礼物](https://zaowujuzhen.com/prime?plan=monthly&discount=GITHUB)，每个账号一次，具体以领取页为准。
<!-- bip:project:end -->

<!-- bip:creator:start -->
## 关于作者

你好，我是 **Cell 细胞**。我写代码，也写文章，把好奇心做成作品，探索更自主的工作与生活。

- [个人站 · cellinlab.com](https://cellinlab.com/)：作品、文章与联系入口。
- [造物矩阵](https://zaowujuzhen.com/about)：连接正在创造的人、作品与实践；公开创作记录、会员内容与交流是其中的一部分。
- [X · @cellinlab](https://x.com/cellinlab)：公开探索和开发进展。

扫码加我微信，备注 **GitHub** 就行。点击图片可查看原图。

<table>
  <tr>
    <td align="center" width="33%"><a href="public/wetouch/wechat.webp"><img src="public/wetouch/wechat.webp" alt="Cell 细胞个人微信二维码" width="180"></a><br>个人微信</td>
    <td align="center" width="33%"><a href="public/wetouch/wechat-channels.webp"><img src="public/wetouch/wechat-channels.webp" alt="Cell 细胞视频号二维码" width="180"></a><br>视频号</td>
    <td align="center" width="33%"><a href="public/wetouch/wechat-official.webp"><img src="public/wetouch/wechat-official.webp" alt="Cell 细胞呀微信公众号二维码" width="180"></a><br>公众号 · Cell 细胞呀</td>
  </tr>
</table>

## 赞助

如果这些项目对你有帮助，也欢迎支持我的持续探索。

<table>
  <tr>
    <td align="center" width="50%"><img src="public/sponsor/zfb.webp" alt="支付宝赞助二维码" width="180"><br>支付宝</td>
    <td align="center" width="50%"><img src="public/sponsor/wx.webp" alt="微信赞赏二维码" width="180"><br>微信赞赏</td>
  </tr>
</table>
<!-- bip:creator:end -->

## License

[MIT](LICENSE)。使用模板请保留原许可证中的版权和许可声明。作者介绍、联系与赞助区是可配置内容，不是额外的授权条件。
