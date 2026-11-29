import type { LocationStockItem, StockItem } from '../types'
import {
  getLocationStock as apiGetLocationStock,
  getStock as apiGetStock,
  updateStockDelta as apiUpdateStockDelta,
  setStockQuantity as apiSetStockQuantity,
} from './api'
import {
  cacheLocationStock,
  getCachedLocationStock,
  cacheGlobalStock,
  getCachedGlobalStock,
  queueOp,
} from './offlineStore'

export async function getLocationStock(location: string) {
  if (!navigator.onLine) {
    const cached = await getCachedLocationStock(location)
    return { data: cached ?? [] as LocationStockItem[] }
  }
  const result = await apiGetLocationStock(location)
  await cacheLocationStock(location, result.data as LocationStockItem[])
  return result
}

export async function getStock() {
  if (!navigator.onLine) {
    const cached = await getCachedGlobalStock()
    return { data: cached ?? [] as StockItem[] }
  }
  const result = await apiGetStock()
  await cacheGlobalStock(result.data as StockItem[])
  return result
}

export async function updateStockDelta(name: string, location: string, delta: number) {
  if (!navigator.onLine) {
    await queueOp({ type: 'delta', name, location, value: delta, timestamp: Date.now() })
    return { data: null }
  }
  return apiUpdateStockDelta(name, location, delta)
}

export async function setStockQuantity(name: string, location: string, quantity: number) {
  if (!navigator.onLine) {
    await queueOp({ type: 'set', name, location, value: quantity, timestamp: Date.now() })
    return { data: null }
  }
  return apiSetStockQuantity(name, location, quantity)
}
