import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

async function waitFor(action, description) {
  for (let i = 0; i < 100; i++) {
    const value = await action();
    if (value) return value;
    await delay(200);
  }
  throw new Error("Timed out waiting for " + description);
}

export async function verifySongInBrowser(executable, scratch, origin, song) {
  const profile = resolve(scratch, "browser");
  const browser = spawn(executable, [
    "--headless", "--disable-gpu", "--no-first-run", "--remote-debugging-port=0",
    `--user-data-dir=${profile}`, "about:blank",
  ], { stdio: "ignore", windowsHide: true });
  const closed = once(browser, "close");
  void closed.catch(() => {});
  let socket;
  try {
    const port = await waitFor(async () => {
      const address = await readFile(resolve(profile, "DevToolsActivePort"), "utf8").catch(() => "");
      return address.trim().split("\n")[0];
    }, "the browser debugging port");
    const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    socket = new WebSocket(pages.find((page) => page.type === "page").webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", reject, { once: true });
    });
    const pending = new Map();
    let id = 0;
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    });
    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const requestId = ++id;
        pending.set(requestId, { resolve, reject });
        socket.send(JSON.stringify({ id: requestId, method, params }));
      });
    }
    async function evaluate(expression) {
      const result = await send("Runtime.evaluate", { expression, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
      return result.result.value;
    }

    await send("Page.navigate", { url: origin + "/analysis" });
    await waitFor(() => evaluate("!!document.querySelector('input[type=file]')"), "the upload form");
    assert.equal(await evaluate("document.querySelectorAll('.topbar .health').length"), 0);
    assert.equal(await evaluate("!!document.querySelector('.song-upload-form select')"), false);
    assert.equal(await evaluate("document.querySelector('.song-upload-form button[type=submit]').disabled"), true);
    const { root } = await send("DOM.getDocument");
    const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector: "input[type=file]" });
    await send("DOM.setFileInputFiles", { files: [song], nodeId });
    await waitFor(() => evaluate("!!document.querySelector('audio') && document.querySelector('audio').readyState > 0"), "the MP3 player");
    assert.equal(await evaluate("document.querySelector('.song-upload-form button[type=submit]').disabled"), true);
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
    assert.equal(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), true);
    await evaluate("document.querySelector('nav a[href=\"/history\"]').click()");
    await waitFor(() => evaluate("location.pathname === '/history' && document.querySelector('main').innerText.includes('Need to create')"), "history placeholder");
    console.log("Browser verified MP3 preview, disabled analysis, narrow layout and the history placeholder.");
  } finally {
    socket?.close();
    browser.kill();
    await closed.catch(() => {});
  }
}
