import { cpSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Keep the on-device pose runtime available to both dev and offline builds.
cpSync("node_modules/@mediapipe/tasks-vision/wasm", "public/wasm", {
  recursive: true,
});

export default defineConfig({ base: "./", plugins: [react()] });
