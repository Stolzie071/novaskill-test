import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from '@playwright/test'

await mkdir('artifacts', { recursive: true })
const reportUrl = process.env.REPORT_URL || 'http://127.0.0.1:5188/'
const screenshotPrefix = process.env.REPORT_URL ? 'published' : 'novaskill'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  for (const viewport of [{ width: 1440, height: 1000 }, { width: 360, height: 900 }]) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const response = await page.goto(reportUrl, { waitUntil: 'networkidle' })
    assert.equal(response?.status(), 200)
    assert.equal(await page.locator('main > section').count(), 6)
    assert.equal(await page.locator('.kpi-grid strong').first().textContent(), '176')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `horizontal overflow at ${viewport.width}px`)
    await page.screenshot({ path: `artifacts/${screenshotPrefix}-${viewport.width}.png`, fullPage: true })

    await page.getByRole('button', { name: 'Июнь', exact: true }).click()
    assert.equal(await page.locator('.kpi-grid strong').first().textContent(), '92')
    await page.getByRole('button', { name: 'Горячие', exact: true }).click()
    assert.match(await page.locator('.funnel-row strong').last().textContent(), /^43/)
    await page.locator('#managers').focus()
    await page.keyboard.press('Home')
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight')
    assert.match(await page.locator('.status').textContent(), /Дефицит/)
    await page.keyboard.press('ArrowRight')
    assert.match(await page.locator('.status').textContent(), /Баланс/)
    await page.keyboard.press('ArrowRight')
    assert.match(await page.locator('.status').textContent(), /Резерв/)
    await page.getByRole('button', { name: 'Показать рекомендацию', exact: false }).first().click()
    await page.locator('#recommendation-body').waitFor({ state: 'visible' })
    await page.getByRole('button', { name: 'Свернуть рекомендацию', exact: false }).click()
    assert.equal(await page.locator('#recommendation-body').count(), 0)
    assert.deepEqual(errors, [])
    console.log(`PASS ${viewport.width}px: six sections, no overflow, month/funnel, staffing thresholds, recommendation, no JS errors`)
    await page.close()
  }
} finally {
  await browser.close()
}
