export interface User {
  username: string
  is_admin: boolean
  token: string
}

export interface StockItem {
  name: string
  category: string
  cave: number
  cuisine: number
  total: number
}

export interface LocationStockItem {
  name: string
  category: string
  quantity: number
  reorder_threshold: number
  warning_threshold: number
}

export interface Item {
  name: string
  category: string
  reorder_threshold: number
  warning_threshold: number
}

export interface ReorderItem {
  name: string
  category: string
  cave: number
  cuisine: number
  total: number
  reorder_threshold: number
}

export type Location = 'Cave' | 'Cuisine'
export type View = 'tout' | 'cave' | 'cuisine'
