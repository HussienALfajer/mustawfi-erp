// S0-c on the server: a bill that was reported as saved survives a power cut at any moment, and a
// bill that was cut off is there completely or not at all.
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { test } from 'node:test'
import type { PostedBill } from '../src/posting.ts'
import { names, openOffice, type Device } from './office.ts'

test('S0-c: power cuts while two devices are saving', async (t) => {
  const office = await openOffice()
  t.after(() => office.close())
  const { ahmad, item } = names(office)
  const saved: PostedBill[] = []
  let cutOff = 0

  let stopped = false
  const keepSelling = async (device: Device) => {
    while (!stopped) {
      const last = saved.findLast((b) => b.bill.device === device.number)
      // Every second bill corrects the one before it, so that whole and partial work can be told apart.
      const corrects = last && !last.bill.corrects ? { billId: last.bill.id, reason: '' } : null
      const bill = device.draft({ customerId: ahmad, lines: [[item, '1', '500'], [item, '2', '3.25']], corrects })
      // As a device does: the same bill is sent until there is an answer.
      for (;;) {
        const answer = await device.sendBill(bill)
        if (answer.status === 200) {
          saved.push(answer.body)
          break
        }
        assert.equal(answer.status, 500, JSON.stringify(answer.body))
        cutOff++
        await wait(20)
      }
    }
  }
  const sellers = [keepSelling(await office.signIn('rami')), keepSelling(await office.signIn('salma'))]
  for (let cut = 0; cut < 6; cut++) {
    await wait(150 + cut * 37)
    await office.database.crash()
  }
  stopped = true
  await Promise.all(sellers)
  assert.ok(cutOff > 0, 'at least one bill must have been cut off')
  assert.ok(saved.length > 20)

  const { bills } = await (await office.signIn('rami')).books()
  assert.equal(bills.length, saved.length, 'nothing lost, doubled or left half done')
  const now = new Map(bills.map((b) => [b.bill.id, b]))
  const corrected = new Map(bills.filter((b) => b.bill.corrects).map((b) => [b.bill.corrects!.billId, b.bill.id]))
  for (const bill of saved) {
    const { reversal, ...inBooks } = now.get(bill.bill.id)!
    assert.deepEqual({ ...inBooks, reversal: null }, { ...bill, reversal: null })
    assert.equal(reversal?.replacementId, corrected.get(bill.bill.id))
    assert.equal(reversal?.entry.length, reversal ? bill.result.entry.length : undefined)
  }
})
