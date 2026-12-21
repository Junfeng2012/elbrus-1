# ЭЛЬБРУС-1 安卓工程

本目录是发布版 APK（包名 `su.kombain.app`，版本 `1.0.0`）的完整安卓壳源码。应用页面本体是 `app/src/main/assets/index.html`，与仓库根目录 `kombain-1.html` 保持一致。

## 目录与功能

- `app/src/main/assets/index.html`：单文件应用页面。
- `app/src/main/assets/model-cn/`：离线中文语音模型目录（发布包里内置 `vosk-model-small-cn-0.22`，本仓库因体积未提交）。
- `app/src/main/java/su/kombain/app/`：`MainActivity`（含 `VoiceBridge`/`AndroidVoice` 离线语音桥、摄像头、文件、网络等桥接）、`ApkProvider`、`CameraProvider`、`ScreenShareService`。
- `app/src/main/jni/elbrus_llm.cpp`：本机推理由的 JNI 源文件。
- `app/src/main/AndroidManifest.xml`：权限与组件声明。
- `app/build.gradle`：版本号与依赖配置（当前 `versionCode 2817`，`versionName 1.0.0`）。
- `AutoSwipeService.java`：v5.69 方块光标接管滑动无障碍服务（`dispatchGesture` 自动上滑，悬浮方块光标，检测手动滚动让路 8 秒）。
- `../creator-shell/`：独立游戏 APK 壳工程（`su.kombain.creator`；把生成的单文件游戏 HTML 放入 `creator-shell/src/main/assets/index.html` 即可打包为独立安装包）。
- `keystore.properties`、`keystore/`：签名配置，属于本机私密文件，**不要提交到公开仓库**（已在 `.gitignore` 排除）。

## 离线语音输入说明

`VoiceBridge` 通过 Android `AudioRecord` 直接采集麦克风，并用 APK 内置的 Vosk 模型在本机识别。它不调用系统语音服务、不需要联网、不依赖外部麦克风设备；首次使用时会把 `assets/model-cn` 解包到应用私有目录。需要 `RECORD_AUDIO` 权限，用户拒绝时会明确提示。取消识别不会误报错误。

语音模型、`vosk-android-0.3.47.aar` 和 `jna-5.13.0.aar` 因体积/分发原因不提交到源码仓库（见 `.gitignore`），自行构建前按下面步骤放回。

## 自行构建

需要 JDK 17、Android SDK（`compileSdk 33`、`build-tools 34.0.0`）和 Gradle 8.9。

1. 放入依赖 AAR：
   - Vosk：`com.alphacephei:vosk-android:0.3.47`（Apache-2.0），将 `vosk-android-0.3.47.aar` 放到 `app/libs/`。
   - JNA：`jna-5.13.0.aar`（LGPL-2.1，Vosk 需要），同样放到 `app/libs/`。
   - 这两个 AAR 均可从 Maven Central 按对应坐标获取：`com.alphacephei:vosk-android:0.3.47`、`net.java.dev.jna:jna:5.13.0@aar`。
2. 放入离线模型：下载 Vosk 的 `vosk-model-small-cn-0.22.zip`（Apache-2.0，下载地址见 Vosk 官网模型页），解压后把其中的 `am/`、`conf/`、`graph/`、`ivector/` 等直接放到 `app/src/main/assets/model-cn/`（确保 `model-cn/conf/make-big-lm.sh` 或 `model-cn/am/final.mdl` 这一层存在，不要多套一层目录）。
3. 同步页面：用仓库根目录最新的 `kombain-1.html` 覆盖 `app/src/main/assets/index.html`。
4. 配置签名（任选其一）：
   - 在 `android-app/` 下创建 `keystore/` 和 `keystore.properties`（已被 `.gitignore` 排除），或在构建环境里设置 `ELBRUS_STORE_PASSWORD`、`ELBRUS_KEY_PASSWORD` 并提供 `keystore/su-kombain-release.jks`；字段见 `app/build.gradle` 的 `signingConfigs.release`。
   - 没有自己的签名时，可把 `buildTypes.release.signingConfig` 临时改为 `signingConfigs.debug` 做本地测试，但公开分发请使用自己的密钥并保管好。
5. 构建：
   ```bash
   cd android-app
   gradle assembleRelease
   ```
   产物在 `app/build/outputs/apk/release/`。只保留 `arm64-v8a` ABI，打包配置会自动排除其他架构的 JNA/Vosk 原生库。

## 许可

应用自有代码以 MIT License 发布（见仓库根目录 `LICENSE`）。Vosk 与中文模型为 Apache-2.0；JNA 为 LGPL-2.1。公开仓库不包含任何闭源大语言模型权重。