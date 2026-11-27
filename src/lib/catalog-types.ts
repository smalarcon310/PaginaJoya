import type { StoreContent } from './store-content'

export type CategoryRow = {
  id: string
  name: string
  slug: string
  description: string
  image_url: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export type ProductRow = {
  id: string
  name: string
  slug: string
  description: string
  price: number
  category_id: string
  image_url: string | null
  availability: 'available' | 'low' | 'sold-out'
  badge: 'new' | 'featured' | 'sale' | 'bestseller' | null
  is_demo: boolean
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export type ShopSettingsRow = {
  id: number
  whatsapp_number: string
  instagram_url: string
  facebook_url: string
  contact_email: string
  contact_city: string
  updated_at: string
}

export type StoreContentRow = {
  id: number
  content: StoreContent
  updated_at: string
}

type Table<Row> = {
  Row: Row
  Insert: Partial<Row>
  Update: Partial<Row>
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      categories: Table<CategoryRow>
      products: Table<ProductRow>
      shop_settings: Table<ShopSettingsRow>
      store_content: Table<StoreContentRow>
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
