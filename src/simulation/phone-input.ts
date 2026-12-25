import type { ControllerInput, PlayerView } from '@controller-plus/sdk/relay-host'
import { column, keys, lcd, surface } from '@controller-plus/sdk/surface'
import type { Chase } from './camera.ts'

export type Phase = 'ready' | 'sailing' | 'paused'
export type Action = 'start' | 'encounters' | 'reset'

export function dashboard(phase: Phase): PlayerView {
  const playerLabel = 'P1 Phone'
  const playerColor = '#75e6db'
  if (phase !== 'sailing') {
    const label = phase === 'ready' ? 'Set sail' : 'Resume'
    const event = 'helm.' + phase
    const menu = surface({
      id: 'helm/' + phase,
      accent: playerColor,
      turn: { you: true, name: playerLabel, color: playerColor },
      root: column([
        lcd({ title: 'Storm Passage', text: playerLabel, sub: label, size: 120 }),
        keys([{ id: phase, label, event, color: playerColor }], { shape: 'paddle' }),
      ]),
    })
    return {
      ...menu,
      legacy: { kind: 'choices', title: 'Storm Passage', text: playerLabel,
        choices: [{ id: phase, label, event }] },
    }
  }
  return {
    kind: 'gamepad', title: 'Storm Passage', modes: ['gamepad'],
    playerLabel, playerColor,
    completeControls: true,
    parts: { left: 'stick', right: 'buttons-2-over-stick', shoulders: 'none' },
    captions: {
      'stick.left': 'STEER / SPEED', 'stick.right': 'LOOK',
      'face.south': 'ZOOM OUT', 'face.east': 'ZOOM IN',
      'menu.select': 'ENCOUNTERS', 'menu.start': 'PAUSE',
    },
    instruments: { lcd: ['STORM PASSAGE', 'P1 PHONE', 'TAP LOOK TO RESET'] },
  }
}

// Controller+ already shapes the sticks. Keep the touch helm's unit circle
// and sign convention, including neutral Y for automatic cruise.
export class PhoneInput {
  turn = 0
  thrust = 0
  private lookX = 0
  private lookY = 0
  private zoom = 0
  private buttons: number[] = []

  clear() {
    this.turn = this.thrust = this.lookX = this.lookY = this.zoom = 0
    this.buttons = []
  }

  read({ axes, buttons }: ControllerInput, phase: Phase, recovered = false): Action | undefined {
    if (phase !== 'sailing') {
      this.clear()
      return
    }
    const pressed = (i: number) => !recovered && buttons[i] > 0.5 && !(this.buttons[i] > 0.5)
    let action: Action | undefined
    if (pressed(9)) action = 'start'
    else if (pressed(8)) action = 'encounters'
    else if (pressed(11)) action = 'reset'
    this.buttons = buttons.slice()
    const [x, y, dx, dy] = axes
    const scale = Math.max(1, Math.hypot(x, y))
    this.turn = x / scale
    this.thrust = -y / scale
    this.lookX = dx
    this.lookY = dy
    this.zoom = buttons[0] - buttons[1]
    return action
  }

  look(camera: Chase, dt: number) {
    if (this.lookX || this.lookY) camera.pan(this.lookX * 410 * dt, this.lookY * 320 * dt)
    if (this.zoom) camera.zoom(this.zoom * dt)
    return Boolean(this.zoom)
  }
}
