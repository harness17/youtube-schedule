// npm run dev -- --remoteDebuggingPort 9222 で起動した YouTom の画面を CDP で操作する検証用スクリプト。
// Playwright MCP やブラウザ拡張は Electron のウィンドウに接続できないため、Node 標準の WebSocket で直接つなぐ。
//
//   node scripts/cdp.mjs eval "<式>"        画面内で JS を評価し、結果を JSON で表示（await 可）
//   node scripts/cdp.mjs shot <出力.png>     スクリーンショットを保存
//   node scripts/cdp.mjs size <幅> <高さ>    表示サイズを一時的に変更（幅別の確認用）
//   node scripts/cdp.mjs clear              size の変更を解除
//   node scripts/cdp.mjs console [秒] [reload]  指定秒数（既定 5）の間に出た error / warning とページ例外を表示
//                                           （reload を付けると再読み込みして起動時から拾う。error があれば終了コード 1）
//
// 接続先ポートは環境変数 CDP_PORT で変えられる（既定 9222）。
import { writeFileSync } from 'node:fs'

const port = process.env.CDP_PORT ?? '9222'
const [cmd, ...args] = process.argv.slice(2)

// アプリが途中で終了すると CDP の応答が返らず待ち続けるため、一定時間で打ち切る
const waitSeconds = cmd === 'console' ? Number(args[0] ?? 5) : 0
setTimeout(
  () => {
    console.error('CDP の応答がありません。アプリが終了していないか確認してください')
    process.exit(1)
  },
  (waitSeconds + 30) * 1000
).unref()

const targets = await fetch(`http://127.0.0.1:${port}/json`)
  .then((res) => res.json())
  .catch(() => {
    console.error(
      `127.0.0.1:${port} に接続できません。npm run dev -- --remoteDebuggingPort ${port} で起動してください`
    )
    process.exit(1)
  })
const page = targets.find((t) => t.type === 'page' && !t.url.startsWith('devtools'))
if (!page) {
  console.error('page が見つかりません。--remoteDebuggingPort 付きで起動しているか確認してください')
  process.exit(1)
}

const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve, reject) => {
  ws.onopen = resolve
  ws.onerror = reject
})

let seq = 0
const pending = new Map()
const events = []
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data)
  if (msg.id && pending.has(msg.id)) pending.get(msg.id)(msg)
  else if (msg.method) events.push(msg)
}
const send = (method, params = {}) =>
  new Promise((resolve) => {
    const id = ++seq
    pending.set(id, resolve)
    ws.send(JSON.stringify({ id, method, params }))
  })

if (cmd === 'eval') {
  const res = await send('Runtime.evaluate', {
    expression: args[0],
    awaitPromise: true,
    returnByValue: true
  })
  if (res.result?.exceptionDetails) {
    console.error('EXCEPTION', res.result.exceptionDetails.exception?.description)
    process.exitCode = 1
  } else {
    console.log(JSON.stringify(res.result?.result?.value, null, 2))
  }
} else if (cmd === 'shot') {
  const res = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(args[0], Buffer.from(res.result.data, 'base64'))
  console.log('saved', args[0])
} else if (cmd === 'size') {
  await send('Emulation.setDeviceMetricsOverride', {
    width: Number(args[0]),
    height: Number(args[1]),
    deviceScaleFactor: 1,
    mobile: false
  })
  console.log(`size ${args[0]}x${args[1]}`)
} else if (cmd === 'clear') {
  await send('Emulation.clearDeviceMetricsOverride')
  console.log('size cleared')
} else if (cmd === 'console') {
  const seconds = Number(args[0] ?? 5)
  await send('Runtime.enable')
  await send('Log.enable')
  // Runtime.enable は有効化より前のコンソール出力を返さないため、起動時の出力は reload で取り直す
  if (args[1] === 'reload') await send('Page.reload')
  await new Promise((resolve) => setTimeout(resolve, seconds * 1000))
  const lines = []
  let hasError = false
  for (const { method, params } of events) {
    if (method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(params.type)) {
      const text = params.args.map((a) => a.value ?? a.description ?? '').join(' ')
      lines.push(`[${params.type}] ${text}`)
      if (params.type === 'error') hasError = true
    } else if (method === 'Runtime.exceptionThrown') {
      const d = params.exceptionDetails
      lines.push(`[exception] ${d.exception?.description ?? d.text}`)
      hasError = true
    } else if (method === 'Log.entryAdded' && ['error', 'warning'].includes(params.entry.level)) {
      lines.push(`[log-${params.entry.level}] ${params.entry.text}`)
      if (params.entry.level === 'error') hasError = true
    }
  }
  console.log(lines.length ? lines.join('\n') : 'error / warning なし')
  if (hasError) process.exitCode = 1
} else {
  console.error('使い方: node scripts/cdp.mjs eval|shot|size|clear|console ...')
  process.exitCode = 1
}
ws.close()
