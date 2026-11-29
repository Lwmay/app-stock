import { openDB, type IDBPDatabase } from 'idb'
import type { LocationStockItem, StockItem } from '../types'

interface PendingOp {
  id?: number
  type: 'delta' | 'set'
  name: string
  location: string
  value: number
  timestamp: number
}

interface StockDB {
  stock_cache: {
    key: string
    value: LocationStockItem[] | StockItem[]
  }
  pending_ops: {
    key: number
    value: PendingOp
    indexes: { by_timestamp: number }
  }
}

let dbPromise: Promise<IDBPDatabase<StockDB>> | null = null

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<StockDB>('app-stock-offline', 1, {
      upgrade(db) {
        db.createObjectStore('stock_cache')
        const ops = db.createObjectStore('pending_ops', { keyPath: 'id', autoIncrement: true })
        ops.createIndex('by_timestamp', 'timestamp')
      },
    })
  }
  return dbPromise
}

export async function cacheLocationStock(location: string, data: LocationStockItem[]) {
  const db = await getDB()
  await db.put('stock_cache', data, `location_${location}`)
}

export async function getCachedLocationStock(location: string): Promise<LocationStockItem[] | null> {
  const db = await getDB()
  return (db.get('stock_cache', `location_${location}`) as Promise<LocationStockItem[] | null>)
}

export async function cacheGlobalStock(data: StockItem[]) {
  const db = await getDB()
  await db.put('stock_cache', data, 'global')
}

export async function getCachedGlobalStock(): Promise<StockItem[] | null> {
  const db = await getDB()
  return (db.get('stock_cache', 'global') as Promise<StockItem[] | null>)
}

export async function queueOp(op: Omit<PendingOp, 'id'>) {
  const db = await getDB()
  await db.add('pending_ops', op)
  // Also update local cache optimistically
  await applyOpToCache(op)
}

async function applyOpToCache(op: Omit<PendingOp, 'id'>) {
  const db = await getDB()
  const cached = await db.get('stock_cache', `location_${op.location}`) as LocationStockItem[] | undefined
  if (!cached) return
  const updated = cached.map((item) => {
    if (item.name !== op.name) return item
    const newQty = op.type === 'delta'
      ? Math.max(0, item.quantity + op.value)
      : Math.max(0, op.value)
    return { ...item, quantity: newQty }
  })
  await db.put('stock_cache', updated, `location_${op.location}`)
}

export async function getPendingOps(): Promise<PendingOp[]> {
  const db = await getDB()
  return db.getAllFromIndex('pending_ops', 'by_timestamp')
}

export async function clearPendingOps() {
  const db = await getDB()
  await db.clear('pending_ops')
}

export async function getPendingCount(): Promise<number> {
  const db = await getDB()
  return db.count('pending_ops')
}
