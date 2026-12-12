const { test, expect } = require("@playwright/test");

test("fechas anuales usan Bogotá y se bloquean al día siguiente", async () => {
  const esbuild = require("esbuild");
  const result = await esbuild.build({
    entryPoints: ["src/special-dates.js"],
    bundle: true,
    format: "cjs",
    write: false,
  });
  const module = { exports: {} };
  new Function("module", "exports", result.outputFiles[0].text)(module, module.exports);
  const { celebrations, getDateStatus, TIME_ZONE } = module.exports;
  const dates = Object.fromEntries(celebrations.map((item) => [item.id, item]));
  expect(TIME_ZONE).toBe("America/Bogota");
  const october = new Date("2026-10-19T12:00:00-05:00");
  expect(getDateStatus(dates["flores-amarillas"], october).unlocked).toBe(false);
  expect(getDateStatus(dates.cumpleanos, october).unlocked).toBe(false);
  expect(getDateStatus(dates.navidad, october).unlocked).toBe(false);
  expect(getDateStatus(dates["san-valentin"], october).unlocked).toBe(false);
  expect(getDateStatus(dates.navidad, new Date("2026-12-25T04:59:59Z")).unlocked).toBe(false);
  expect(getDateStatus(dates.navidad, new Date("2026-12-25T05:00:00Z")).unlocked).toBe(true);
  expect(getDateStatus(dates.navidad, new Date("2026-12-26T05:00:00Z")).unlocked).toBe(false);
  expect(getDateStatus(dates.navidad, new Date("2027-01-10T12:00:00Z")).unlocked).toBe(false);
  expect(getDateStatus(dates.navidad, new Date("2027-12-25T12:00:00-05:00")).unlocked).toBe(true);
  expect(getDateStatus(dates["flores-amarillas"], new Date("2026-09-21T12:00:00-05:00")).unlocked).toBe(true);
  expect(getDateStatus(dates["flores-amarillas"], new Date("2026-09-22T12:00:00-05:00")).unlocked).toBe(false);
});

// Sirve el sitio estático desde disco bajo un dominio que no es de desarrollo,
// para ver el menú tal como lo ve una visitante (sin vista previa).
async function serveAsVisitor(page) {
  const fs = require("node:fs");
  const path = require("node:path");
  const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };
  await page.route("http://visitante.test/**", (route) => {
    const { pathname } = new URL(route.request().url());
    const file = path.resolve(decodeURIComponent(pathname === "/" ? "/index.html" : pathname).slice(1));
    if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ body: fs.readFileSync(file), contentType: types[path.extname(file)] || "application/octet-stream" });
  });
}

test("la página raíz ofrece el índice y bloquea las celebraciones futuras para visitantes", async ({ page }) => {
  await serveAsVisitor(page);
  await page.clock.install({ time: new Date("2026-10-19T12:00:00-05:00") });
  await page.goto("http://visitante.test/");
  await expect(page.getByRole("heading", { level: 1, name: /Hay recuerdos que todavía me encuentran/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Índice" })).toBeVisible();
  const entries = page.locator("#celebration-list .index-entry");
  await expect(entries).toHaveCount(5);
  // En octubre ninguna fecha está abierta: todas esperan y no ofrecen enlace.
  await expect(entries.filter({ hasText: "Esperando su momento" })).toHaveCount(5);
  await expect(page.locator("#celebration-list a")).toHaveCount(0);
  await expect(page.locator("#celebration-list").getByText("Navidad", { exact: true })).toBeVisible();
  await expect(page.locator("#next-title")).toHaveText("Navidad");
  // Los símbolos de texto se sustituyeron por iconos SVG.
  await expect(page.locator("#celebration-list .entry-icon svg")).toHaveCount(5);
});

test("el día de la fecha la entrada se abre para visitantes", async ({ page }) => {
  await serveAsVisitor(page);
  await page.clock.install({ time: new Date("2026-12-25T12:00:00-05:00") });
  await page.goto("http://visitante.test/");
  const navidad = page.locator(".index-entry", { hasText: "Navidad" });
  await expect(navidad.getByText("Disponible hoy")).toBeVisible();
  await expect(navidad.getByRole("link", { name: /Abrir recuerdo/ })).toHaveAttribute("href", "/navidad");
  await expect(page.locator(".index-entry", { hasText: "Año Nuevo" }).getByText("Esperando su momento", { exact: true })).toBeVisible();
});

test("en desarrollo las fechas futuras siguen marcadas como bloqueadas para visitantes", async ({ page }) => {
  const path = require("node:path");
  const url = require("node:url").pathToFileURL(path.resolve("index.html")).href;
  await page.clock.install({ time: new Date("2026-10-19T12:00:00-05:00") });
  await page.goto(url);
  const entries = page.locator("#celebration-list .index-entry");
  await expect(entries).toHaveCount(5);
  await expect(entries.filter({ hasText: "Bloqueado para visitantes" })).toHaveCount(5);
  await expect(page.getByRole("link", { name: /Ver vista previa/ })).toHaveCount(5);
});
