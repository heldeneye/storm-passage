import { createRoom, trackPlayers, type RelayRoom } from '@controller-plus/sdk/relay-host'
import { dashboard, PhoneInput, type Phase, type Action } from './phone-input.ts'

export function phoneHelm(sail: () => void) {
  const dialog = document.querySelector<HTMLDialogElement>('#phone-dialog')!
  const status = document.getElementById('phone-status')!
  const connect = document.querySelector<HTMLButtonElement>('#phone-connect')!
  const close = document.querySelector<HTMLButtonElement>('#phone-close')!
  const qr = document.querySelector<HTMLImageElement>('#phone-qr')!
  const code = document.getElementById('phone-code')!
  const start = document.getElementById('phone-start')!
  const settings = document.getElementById('phone-settings')!
  const input = new PhoneInput()
  let announce = (_message: string) => {}
  let phase: Phase = 'ready'
  let act: (action: Action) => void = () => sail()
  let room: RelayRoom | undefined
  let waiting = false
  let seat: string | undefined
  let pending: AbortController | undefined
  let unsubscribe: (() => void)[] = []

  function display(message: string, label: string, command: string, dismiss: string) {
    waiting = false
    status.textContent = message
    settings.textContent = start.textContent = label
    connect.textContent = command
    connect.hidden = !command
    close.textContent = dismiss
    qr.hidden = true
    qr.removeAttribute('src')
    code.textContent = ''
  }

  function stop(failed = false) {
    if (room && !dialog.open) announce(failed ? 'Phone offline · Retry in Settings' : 'Phone disconnected')
    pending?.abort()
    pending = undefined
    input.clear()
    seat = undefined
    for (const off of unsubscribe) off()
    unsubscribe = []
    const previous = room
    room = undefined
    display(
      (failed ? 'Connection ended. You can still sail locally. ' : '') +
      'Connect to Controller+ (controller.plus) to relay phone input and pairing details over the internet. Anyone with the invitation can take the helm. No account or app needed.',
      failed ? 'Phone offline · Retry' : 'Use phone as helm',
      failed ? 'Retry' : 'Connect', 'Cancel',
    )
    try { previous?.close() } catch { /* Local controls are already released. */ }
  }

  function invite(active: RelayRoom) {
    const alternative = active.joinCode ? ' or enter the code at controller.plus' : ''
    display('Scan with your phone camera' + alternative + '. Keep this invitation private.',
      'Pair phone', '', 'Cancel')
    waiting = true
    code.textContent = active.joinCode ?? ''
    const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(active.qrSVG)
    qr.src = src
    qr.decode().then(() => {
      if (qr.src === src) qr.hidden = false
    }).catch(() => {
      if (qr.src === src && !active.joinCode) stop(true)
    })
  }

  function refresh() {
    if (!room || !seat) return
    try {
      room.view(seat, dashboard(phase))
    } catch {
      stop(true)
    }
  }

  function attach(active: RelayRoom) {
    room = active
    const players = trackPlayers(active, {
      changed(all) {
        // The one relay seat remains reserved during a temporary loss.
        const player = all.values().next().value
        if (('online' in all && !all.online) || (player && !player.connected)) {
          if (seat && !dialog.open) announce('P1 · Phone reconnecting · Local controls available')
          seat = undefined
          input.clear()
          display('Return on the same phone to resume P1. Local controls still work.',
            'P1 · Phone reconnecting', 'Disconnect', 'Close')
        } else if (player) {
          if (seat === player.id) return
          if (!dialog.open) announce('P1 · Phone paired')
          seat = player.id
          display('Paired. The left stick steers and controls speed. Drag the right stick to look or tap it to reset. Local controls stay available.',
            'P1 · Phone paired', 'Disconnect', 'Done')
          refresh()
        } else {
          seat = undefined
          input.clear()
          invite(active)
        }
      },
    })
    unsubscribe = [
      () => players.close(),
      active.on('event', ({ playerId, event }) => {
        if (playerId !== seat) return
        if (event === 'controller-leave') {
          stop()
        } else if (!document.hidden && phase !== 'sailing' && event === 'helm.' + phase) {
          dialog.close()
          act('start')
        }
      }),
      active.on('input', ({ playerId, input: state, recovered }) => {
        if (seat !== playerId || document.hidden) return
        const action = input.read(state, phase, recovered)
        if (action) {
          if (action === 'start') dialog.close()
          act(action)
        }
      }),
      active.on('reconnect', ({ playerId }) => {
        if (seat === playerId) input.clear()
      }),
      active.on('connection', ({ state }) => {
        if (state === 'disconnected' || state === 'moved') stop(true)
      }),
    ]
  }

  connect.onclick = async () => {
    if (room) {
      stop()
      dialog.close()
      return
    }
    const attempt = new AbortController()
    pending = attempt
    display('Connecting to Controller+…', 'Connecting…', '', 'Cancel')
    close.focus()
    try {
      const active = await createRoom({
        game: { id: 'storm-passage', name: 'Storm Passage' },
        maxPlayers: 1, localControllers: false, peer: false,
        relay: 'https://controller.plus',
        fetchImpl: (url, init) => fetch(url, {
          ...init, referrerPolicy: 'no-referrer', credentials: 'omit', redirect: 'error',
          signal: init?.signal ? AbortSignal.any([init.signal, attempt.signal]) : attempt.signal,
        }),
      })
      if (attempt.signal.aborted) return active.close()
      pending = undefined
      attach(active)
    } catch {
      if (!attempt.signal.aborted) stop(true)
    }
  }
  const dismiss = () => {
    if (pending || waiting) stop()
    dialog.close()
  }
  close.onclick = dismiss
  dialog.oncancel = dismiss
  start.onclick = settings.onclick = () => dialog.showModal()
  settings.hidden = false
  window.addEventListener('pagehide', () => stop())
  document.addEventListener('visibilitychange', () => input.clear())
  stop()
  return {
    input,
    stop,
    get paired() { return Boolean(seat) },
    bind(handler: (action: Action) => void, notice: (text: string) => void) {
      act = handler
      announce = notice
    },
    setPhase(next: Phase) {
      phase = next
      input.clear()
      refresh()
    },
  }
}

export type PhoneHelm = ReturnType<typeof phoneHelm>
