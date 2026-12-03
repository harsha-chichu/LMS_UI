// Renders scene.html frame by frame in headless Chromium.
//   node render.js stills <out dir> <t1> <t2> ...   one PNG per time
//   node render.js frames <out dir> [fps] [duration] every frame, 0000.png …
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

(async () => {
  // stills/frames: <mode> <out dir> ...; pipe: <mode> <fps> <duration> <poster t> (no out dir)
  const args = process.argv.slice(2);
  const mode = args[0];
  const outDir = mode === "pipe" ? null : args[1];
  const rest = mode === "pipe" ? args.slice(1) : args.slice(2);
  if (outDir) fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 675 }, deviceScaleFactor: 1.6 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("file://" + path.resolve(__dirname, "scene.html"));
  await page.evaluate(async () => {
    await document.fonts.load('600 60px "Inter Tight"');
    await document.fonts.load('500 16px "Inter Tight"');
    await document.fonts.load('400 14px "Inter Tight"');
    await document.fonts.ready;
  });
  const fontOk = await page.evaluate(() => document.fonts.check('600 60px "Inter Tight"'));
  if (!fontOk) throw new Error("Inter Tight did not load");

  const shoot = async (t, file) => {
    await page.evaluate((t) => window.render(t), t);
    await page.screenshot({ path: path.join(outDir, file), type: "png" });
  };

  if (mode === "stills") {
    for (const t of rest.map(Number)) await shoot(t, `t${t.toFixed(3)}.png`);
  } else if (mode === "pipe") {
    // PNG frames to stdout for ffmpeg; frame 0 is the poster (replaced, not added).
    const [fps, duration, posterT] = rest.map(Number);
    const n = Math.round(fps * duration);
    for (let i = 0; i < n; i++) {
      await page.evaluate((t) => window.render(t), i === 0 ? posterT : i / fps);
      const buf = await page.screenshot({ type: "png" });
      if (!process.stdout.write(buf)) await new Promise((r) => process.stdout.once("drain", r));
      if (i % 60 === 0) process.stderr.write(`frame ${i}/${n}\n`);
    }
  } else {
    const fps = Number(rest[0] || 30);
    const duration = Number(rest[1] || 22);
    const n = Math.round(fps * duration);
    for (let i = 0; i < n; i++) {
      await shoot(i / fps, `${String(i).padStart(4, "0")}.png`);
      if (i % 60 === 0) process.stdout.write(`frame ${i}/${n}\n`);
    }
  }
  if (errors.length) console.error("page errors:", errors);
  await browser.close();
})();
