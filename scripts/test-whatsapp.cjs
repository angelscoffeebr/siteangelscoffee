const { chromium } = require('playwright')

const pages = [
  '/',
  '/flores',
  '/buque',
  '/presentes',
  '/cafeteria-uruacu',
  '/cardapio',
  '/delivery-uruacu',
  '/eventos',
]
const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:4173'

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  })
  const results = []

  for (const path of pages) {
    const page = await browser.newPage()
    await page.goto(`${baseUrl}${path}`, { waitUntil: 'networkidle' })
    const links = await page.locator('a[href*="wa.me"]').evaluateAll((anchors) =>
      anchors.map((anchor) => ({
        text: anchor.textContent.trim(),
        href: anchor.href,
        message: anchor.dataset.whatsappMessage,
        intent: anchor.dataset.whatsappIntent,
      })),
    )
    const valid = links.every((link) => {
      const message = new URL(link.href).searchParams.get('text') || ''
      return message.startsWith('Olá, vim pelo site e gostaria de ')
        && message.endsWith('.')
        && Boolean(link.intent)
    })

    let tracking = null
    if (['/flores', '/buque', '/presentes'].includes(path) && links.length) {
      await page.evaluate(() => {
        document.addEventListener('click', (event) => {
          if (event.target.closest('a[href*="wa.me"]')) event.preventDefault()
        }, true)
      })
      await page.locator('a[href*="wa.me"]').first().click()
      tracking = await page.evaluate(() => window.dataLayer
        .filter((value) => value && value[0] === 'event')
        .slice(-3)
        .map((value) => ({ event: value[1], params: value[2] })))
    }

    results.push({
      page: path,
      count: links.length,
      valid,
      samples: links.slice(0, 2),
      tracking,
    })
    await page.close()
  }

  await browser.close()
  const output = process.env.TEST_SUMMARY
    ? {
        baseUrl,
        totalLinks: results.reduce((sum, result) => sum + result.count, 0),
        pages: results.map((result) => ({
          page: result.page,
          count: result.count,
          valid: result.valid,
          trackingEvents: result.tracking && result.tracking.map((item) => item.event),
        })),
      }
    : results
  console.log(JSON.stringify(output, null, 2))
  if (results.some((result) => !result.valid || result.count === 0)) process.exitCode = 2
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
