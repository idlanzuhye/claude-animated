import { Config } from "@remotion/cli/config";
import { existsSync } from "node:fs";

// Cloud containers have a Chromium already and no GPU, so WebGL runs on the CPU (SwiftShader).
const shell = "/opt/pw-browsers/chromium_headless_shell";
if (existsSync(shell)) Config.setBrowserExecutable(shell);
Config.setChromiumOpenGlRenderer("swangle");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setColorSpace("bt709");
Config.setOverwriteOutput(true);
