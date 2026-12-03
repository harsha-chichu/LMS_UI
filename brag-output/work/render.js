// Renders scene.html frame by frame in headless Chromium, landscape or vertical.
//   node render.js stills <landscape|vertical> <out dir> <t1> <t2> ...   one PNG per time
//   node render.js pipe   <landscape|vertical> <fps> <duration> <poster t> PNG frames to stdout; frame 0 is the poster
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

const SIZES = { landscape: { width: 1200, height: 675 }, vertical: { width: 675, height: 1200 } };

(async () => {
  const [mode, format, ...rest] = process.argv.slice(2);
  if (!SIZES[format]) throw new Error(`format must be landscape or vertical, got ${format}`);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: SIZES[format], deviceScaleFactor: 1.6 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("file://" + path.resolve(__dirname, "scene.html"));
  await page.evaluate(async (vertical) => {
    document.documentElement.classList.toggle("vertical", vertical);
    await document.fonts.load('600 60px "Inter Tight"');
    await document.fonts.load('500 16px "Inter Tight"');
    await document.fonts.load('400 14px "Inter Tight"');
    await document.fonts.ready;
  }, format === "vertical");
  if (!(await page.evaluate(() => document.fonts.check('600 60px "Inter Tight"')))) throw new Error("Inter Tight did not load");

  const draw = (t) => page.evaluate((t) => window.render(t), t);

  if (mode === "stills") {
    const [outDir, ...times] = rest;
    fs.mkdirSync(outDir, { recursive: true });
    for (const t of times.map(Number)) {
      await draw(t);
      await page.screenshot({ path: path.join(outDir, `${format[0]}${t.toFixed(3).padStart(7, "0")}.png`), type: "png" });
    }
  } else if (mode === "pipe") {
    const [fps, duration, posterT] = rest.map(Number);
    const n = Math.round(fps * duration);
    for (let i = 0; i < n; i++) {
      await draw(i === 0 ? posterT : i / fps);
      const buf = await page.screenshot({ type: "png" });
      if (!process.stdout.write(buf)) await new Promise((r) => process.stdout.once("drain", r));
      if (i % 150 === 0) process.stderr.write(`${format} frame ${i}/${n}\n`);
    }
  } else {
    throw new Error(`unknown mode ${mode}`);
  }
  if (errors.length) console.error("page errors:", errors);
  await browser.close();
})();
