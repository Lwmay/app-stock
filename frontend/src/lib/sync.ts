import { updateStockDelta, setStockQuantity } from './api'
import { getPendingOps, clearPendingOps } from './offlineStore'

export async function syncPendingOps(): Promise<number> {
  const ops = await getPendingOps()
  if (ops.length === 0) return 0

  for (const op of ops) {
    if (op.type === 'delta') {
      await updateStockDelta(op.name, op.location, op.value)
    } else {
      await setStockQuantity(op.name, op.location, op.value)
    }
  }

  await clearPendingOps()
  return ops.length
}
