// Temporary mobile-layout probe: CDP device emulation + overflow measurement.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--remote-debugging-port=9222', '--user-data-dir=/Users/macbookprom116512/Desktop/project 01/coeldms/.chrome-probe', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 1500))

const list = await (await fetch('http://127.0.0.1:9222/json/list')).json()
const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl)
await new Promise((r) => (ws.onopen = r))
let seq = 0
const pending = new Map()
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
}
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })) })

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
await send('Page.enable')

const probe = `(() => {
  const inScroller = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(o.overflowX)) return true } return false }
  const bad = [...document.querySelectorAll('body *')]
    .filter((el) => { const r = el.getBoundingClientRect(); return (r.width > 391 || r.right > 391) && !inScroller(el) && getComputedStyle(el).position !== 'fixed' })
    .slice(0, 14)
    .map((el) => ({ tag: el.tagName, cls: String(el.className).slice(0, 50), w: Math.round(el.getBoundingClientRect().width), right: Math.round(el.getBoundingClientRect().right) }))
  const widths = {}
  for (const sel of ['.shell', '.main-col', '.topbar', '.page', '.stack', '.greet-head', '.banner', '.sidebar']) { const el = document.querySelector(sel); if (el) widths[sel] = Math.round(el.getBoundingClientRect().width) }
  return { scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, widths, bad }
})()`

for (const [name, url] of [['signin', 'http://localhost:5173/signin'], ['dashboard', 'http://localhost:5173/seed-mobile.html']]) {
  await send('Page.navigate', { url })
  await new Promise((r) => setTimeout(r, 2500))
  if (name === 'signin') {
    await send('Runtime.evaluate', { expression: 'localStorage.clear(); sessionStorage.clear(); location.reload()' })
    await new Promise((r) => setTimeout(r, 2500))
  }
  await new Promise((r) => setTimeout(r, 1000))
  const resp = await send('Runtime.evaluate', { expression: probe, returnByValue: true })
  console.log(name, JSON.stringify(resp.result?.result?.value ?? resp, null, 1))
  const shot = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(`/Users/macbookprom116512/Desktop/project 01/cdp-${name}.png`, Buffer.from(shot.result.data, 'base64'))
  if (name === 'dashboard') {
    await send('Runtime.evaluate', { expression: "document.querySelector('.topbar-menu').click()" })
    await new Promise((r) => setTimeout(r, 600))
    const menu = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync('/Users/macbookprom116512/Desktop/project 01/cdp-mobile-menu.png', Buffer.from(menu.result.data, 'base64'))
  }
}
ws.close()
proc.kill()
process.exit(0)