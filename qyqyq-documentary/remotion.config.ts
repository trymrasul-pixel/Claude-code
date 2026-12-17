import { Config } from '@remotion/cli/config';
// No GPU in the render host: ANGLE on SwiftShader gives deterministic WebGL2 for shaders + three.js
Config.setChromiumOpenGlRenderer('swangle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(94);
Config.setConcurrency(4);
Config.setCodec('h264');
Config.setCrf(17);
Config.setPixelFormat('yuv420p');
Config.setBrowserExecutable('/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell');
