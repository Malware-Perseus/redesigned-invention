export interface Profile {
  id: string
  email: string | null
  full_name: string | null
  company_name: string | null
  company_address: string | null
  company_phone: string | null
  company_email: string | null
  company_gst: string | null
  company_logo: string | null
  created_at: string
  updated_at: string
}

export interface Settings {
  id: string
  user_id: string
  app_title: string
  primary_color: string
  secondary_color: string
  invoice_header_text: string | null
  invoice_footer_text: string | null
  invoice_show_logo: boolean
  invoice_accent_color: string | null
  created_at: string
  updated_at: string
}

export interface Client {
  id: string
  user_id: string
  name: string
  address: string | null
  phone: string | null
  email: string | null
  property_type: string
  created_at: string
  updated_at: string
}

export interface RoomService {
  id?: string // Optional ID if tracking back to service def
  name: string
  quantity: number
  quality: string // Changed from QualityLevel to string to support custom names
  cost: number
}

export interface Room {
  id: string
  type: string
  length: number
  breadth: number
  height: number
  services: RoomService[]
  subtotal: number
}

export interface Estimate {
  id: string
  user_id: string
  client_id: string | null
  client_name: string
  client_address: string | null
  client_phone: string | null
  property_type: string
  rooms: Room[]
  total_cost: number
  status: "draft" | "sent" | "approved" | "rejected"
  notes: string | null
  created_at: string
  updated_at: string
}

export interface ServiceOption {
  id: string
  service_id: string
  name: string
  multiplier: number
  price_override?: number
}

export interface UserService {
  id: string
  user_id: string
  name: string
  price_type: "area" | "fixed"
  base_price: number
  unit: string
  category: string | null
  options: ServiceOption[]
}