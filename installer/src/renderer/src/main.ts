import './styles.css'
import type { KioskBridge } from '../../preload'

type Snapshot = Awaited<ReturnType<KioskBridge['getStatus']>>

declare global {
  interface Window {
    kiosk: KioskBridge
  }
}

const el = {
  message: document.querySelector<HTMLParagraphElement>('#message')!,
  state: document.querySelector<HTMLDivElement>('#state')!,
  appRoot: document.querySelector<HTMLElement>('#appRoot')!,
  dataRoot: document.querySelector<HTMLElement>('#dataRoot')!,
  launchUrl: document.querySelector<HTMLElement>('#launchUrl')!,
  drivers: document.querySelector<HTMLDivElement>('#drivers')!,
  logs: document.querySelector<HTMLPreElement>('#logs')!,
  start: document.querySelector<HTMLButtonElement>('#start')!,
  stop: document.querySelector<HTMLButtonElement>('#stop')!,
  restart: document.querySelector<HTMLButtonElement>('#restart')!,
  open: document.querySelector<HTMLButtonElement>('#open')!,
  refresh: document.querySelector<HTMLButtonElement>('#refresh')!,
}

function setBusy(isBusy: boolean): void {
  for (const button of [el.start, el.stop, el.restart, el.open, el.refresh]) {
    button.disabled = isBusy
  }
}

function render(snapshot: Snapshot): void {
  if (!snapshot) return
  el.message.textContent = snapshot.message
  el.state.textContent = snapshot.state
  el.state.className = `state state--${snapshot.state}`
  el.appRoot.textContent = snapshot.layout.appRoot
  el.dataRoot.textContent = snapshot.layout.dataRoot
  el.launchUrl.textContent = snapshot.layout.launchUrl
  el.logs.textContent = snapshot.logs.join('\n')
  el.logs.scrollTop = el.logs.scrollHeight

  el.drivers.replaceChildren(...snapshot.driverChecks.map((check) => {
    const row = document.createElement('div')
    row.className = `driver driver--${check.status}`
    const title = document.createElement('strong')
    title.textContent = check.label
    const status = document.createElement('span')
    status.textContent = check.status.replace('-', ' ')
    const message = document.createElement('p')
    message.textContent = check.message
    row.append(title, status, message)
    return row
  }))
}

async function run(action: () => Promise<Snapshot | void>): Promise<void> {
  setBusy(true)
  try {
    const snapshot = await action()
    if (snapshot) render(snapshot)
  } catch (error) {
    el.message.textContent = error instanceof Error ? error.message : String(error)
  } finally {
    setBusy(false)
  }
}

el.start.addEventListener('click', () => run(() => window.kiosk.start()))
el.stop.addEventListener('click', () => run(async () => window.kiosk.stop()))
el.restart.addEventListener('click', () => run(() => window.kiosk.restart()))
el.open.addEventListener('click', () => run(async () => window.kiosk.open()))
el.refresh.addEventListener('click', () => run(() => window.kiosk.refresh()))
window.kiosk.onStatus(render)
run(() => window.kiosk.getStatus())
