import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import path from "path";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const git = (args) => {
    try {
        return execSync(`git ${args}`, { stdio: ["ignore", "pipe", "ignore"] })
            .toString()
            .trim();
    } catch {
        return "unknown"; // no git available, e.g. a source tarball
    }
};

//the app's version. package.json is the one place it is set: the desktop app
//reads it from there too (see tauri.conf.json)
const { version } = JSON.parse(
    readFileSync(path.resolve(__dirname, "package.json"), "utf8"),
);

// https://vite.dev/config/
export default defineConfig({
    plugins: [react()],
    define: {
        __APP_VERSION__: JSON.stringify(version),
        //the commit it was built from: the latest tag, commits since and
        //whether there were uncommitted changes
        __GIT_VERSION__: JSON.stringify(
            git("describe --tags --always --dirty"),
        ),
        __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
    },
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "src"),
        },
    },
    server: {
        host: "127.0.0.1",
        watch: {
            ignored: ["**/src-tauri/**"],
        },
    },
});
