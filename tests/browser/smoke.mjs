import assert from "node:assert/strict";
import { Builder, By, until } from "selenium-webdriver";

const appiumServerUrl = process.env.APPIUM_SERVER_URL;
const isMobile = process.env.MOBILE_WEB === "true";
const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:4173";
const capabilities = appiumServerUrl
  ? {
      browserName: "chrome",
      platformName: "linux",
      "appium:automationName": "Chromium",
      "appium:executable": process.env.CHROMEDRIVER_PATH,
      "goog:chromeOptions": {
        binary: process.env.CHROME_BINARY_PATH,
        args: ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage"],
        mobileEmulation: {
          deviceMetrics: { width: 390, height: 844, pixelRatio: 1 },
        },
      },
    }
  : {
      browserName: "chrome",
      "goog:chromeOptions": {
        args: ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage"],
        ...(isMobile && {
          mobileEmulation: {
            deviceMetrics: { width: 390, height: 844, pixelRatio: 1 },
          },
        }),
      },
    };

const builder = new Builder().forBrowser("chrome").withCapabilities(capabilities);
if (appiumServerUrl) {
  builder.usingServer(appiumServerUrl);
}

const driver = await builder.build();

try {
  await driver.manage().setTimeouts({ pageLoad: 60_000, script: 10_000 });
  await driver.get(baseUrl);

  const heading = await driver.wait(until.elementLocated(By.css("main h1")), 30_000);
  await driver.wait(until.elementIsVisible(heading), 10_000);

  assert.match(await driver.getTitle(), /Papertwin/i);
  assert.match(await heading.getText(), /Turn research papers into/i);

  const uploadLink = await driver.findElement(By.linkText("Upload paper"));
  assert.match(await uploadLink.getAttribute("href"), /\/app\/?$/);

  const viewport = await driver.executeScript(
    "return { width: window.innerWidth, viewport: document.querySelector('meta[name=\"viewport\"]')?.content }",
  );
  assert.ok(viewport.viewport?.includes("width=device-width"), "responsive viewport is configured");
  if (appiumServerUrl) {
    assert.ok(viewport.width <= 480, `mobile viewport should be narrow, got ${viewport.width}px`);
  }

  console.log(`Browser smoke test passed at ${baseUrl} (${viewport.width}px viewport).`);
} finally {
  await driver.quit();
}
