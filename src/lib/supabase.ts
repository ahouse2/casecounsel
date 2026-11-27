import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase env vars not set. Using mock client for development.')
}

export const supabase = createClient(supabaseUrl || 'http://localhost:54321', supabaseAnonKey || 'mock-key')

// Types for our database
export type Case = {
  id: string
  user_id: string
  title: string
  practice_area: 'family' | 'personal_injury' | 'employment' | 'contract'
  status: 'active' | 'archived' | 'closed'
  created_at: string
  updated_at: string
  metadata: Record<string, any>
}

export type Event = {
  id: string
  case_id: string
  user_id: string
  title: string
  description: string | null
  event_date: string
  event_time: string | null
  labels: string[]
  source_document_id: string | null
  highlight_refs: any[]
  created_at: string
  updated_at: string
}

export type Document = {
  id: string
  case_id: string
  user_id: string
  filename: string
  file_path: string
  file_size: number
  mime_type: string
  page_count: number | null
  ocr_text: string | null
  embedding: number[] | null
  created_at: string
}

export type Highlight = {
  id: string
  document_id: string
  event_id: string
  page_number: number
  rect: { x: number; y: number; width: number; height: number }
  text: string | null
  color: string
  created_at: string
}

export type Exhibit = {
  id: string
  case_id: string
  document_id: string
  exhibit_number: string
  exhibit_label: string | null
  stamped_at: string
  stamped_by: string
  page_range: string | null
  created_at: string
}