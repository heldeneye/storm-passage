import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NEUTRAL } from '@controller-plus/sdk/relay-host'
import { Chase } from '../src/simulation/camera.ts'
import { PhoneInput, dashboard } from '../src/simulation/phone-input.ts'
import { Vessel } from '../src/simulation/vessel.ts'

function sail(x, y) {
  const vessel = new Vessel()
  const input = new PhoneInput()
  const sea = { height: () => 0 }
  input.read({ ...NEUTRAL(), axes: [x, y, 0, 0] }, 'sailing')
  for (let i = 0; i < 180; i++) vessel.step(1 / 60, sea, input)
  return vessel
}

test('The phone steers the simulated hull, preserves neutral cruise and can reverse', () => {
  const cruise = sail(0, 0)
  const ahead = sail(0, -1)
  const reverse = sail(0, 1)
  assert.ok(ahead.speed > cruise.speed && cruise.speed > 0)
  assert.ok(reverse.speed < 0)
  assert.ok(sail(0.6, -0.8).heading > sail(0.25, -0.8).heading)
  assert.ok(sail(-0.6, -0.8).heading < 0)
})

test('Steering, throttle, look and zoom work together and release together', () => {
  const phone = new PhoneInput()
  const camera = new Chase()
  const frame = NEUTRAL()
  frame.axes = [1, -1, 0.5, -0.2]
  frame.buttons[1] = 1
  const initial = camera.zoomRatio
  phone.read(frame, 'sailing')
  assert.ok(Math.abs(Math.hypot(phone.turn, phone.thrust) - 1) < 1e-6)
  assert.ok(phone.turn > 0 && phone.thrust > 0)
  phone.look(camera, 0.05)
  assert.ok(camera.zoomRatio > initial && camera.yaw < 0.623 && camera.tilt < 0.093)
  const { zoomRatio, yaw, tilt } = camera
  phone.clear()
  phone.look(camera, 0.05)
  assert.deepEqual([phone.turn, phone.thrust, camera.zoomRatio, camera.yaw, camera.tilt],
    [0, 0, zoomRatio, yaw, tilt])
})

test('Holding or recovering a button cannot repeat a toggle', () => {
  const phone = new PhoneInput()
  for (const [index, action] of [[8, 'encounters'], [9, 'start'], [11, 'reset']]) {
    const frame = NEUTRAL()
    frame.buttons[index] = 1
    assert.equal(phone.read(frame, 'sailing'), action)
    assert.equal(phone.read(frame, 'sailing'), undefined)
    phone.clear()
    assert.equal(phone.read(frame, 'sailing', true), undefined)
    phone.read(NEUTRAL(), 'sailing')
  }
})

test('Only the sailing view accepts axes and pause, with a consistent P1 identity', () => {
  const phone = new PhoneInput()
  const frame = NEUTRAL()
  frame.axes[0] = frame.buttons[9] = 1
  const play = dashboard('sailing')
  assert.equal(play.playerLabel, 'P1 Phone')
  assert.equal(play.parts.right, 'buttons-2-over-stick')
  for (const phase of ['ready', 'paused']) {
    const menu = dashboard(phase)
    assert.equal(menu.surface.turn.name, play.playerLabel)
    assert.equal(menu.surface.turn.color, play.playerColor)
    assert.equal(menu.legacy.choices[0].event, 'helm.' + phase)
    phone.read(frame, 'sailing')
    assert.equal(phone.read(frame, phase), undefined)
    assert.equal(phone.turn, 0)
  }
})
