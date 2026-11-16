
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "catalog_entries": {
                  Row: {
                    "category": string | null,"colors": (string)[],"created_at": string,"description": string,"id": string,"image_hash": string | null,"image_url": string,"kind": string,"position": number,"product_url": string | null,"source": string,"store_id": string,"swimwear": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"colors"?: (string)[],"created_at"?: string,"description"?: string,"id"?: string,"image_hash"?: string | null,"image_url": string,"kind": string,"position"?: number,"product_url"?: string | null,"source": string,"store_id": string,"swimwear"?: boolean
                  }
                  Update: {
                    "category"?: string | null,"colors"?: (string)[],"created_at"?: string,"description"?: string,"id"?: string,"image_hash"?: string | null,"image_url"?: string,"kind"?: string,"position"?: number,"product_url"?: string | null,"source"?: string,"store_id"?: string,"swimwear"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "catalog_entries_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                },"favorites": {
                  Row: {
                    "created_at": string,"store_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"store_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"store_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "favorites_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                },"invites": {
                  Row: {
                    "created_at": string,"email": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"role"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"role"?: string
                  }
                  Relationships: [
                    
                  ]
                },"looks": {
                  Row: {
                    "cost_usd": number | null,"created_at": string,"duration_ms": number,"entry_ids": (string)[],"error": string | null,"id": string,"image_path": string | null,"model": string,"provider": string,"status": string,"store_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cost_usd"?: number | null,"created_at"?: string,"duration_ms": number,"entry_ids": (string)[],"error"?: string | null,"id"?: string,"image_path"?: string | null,"model": string,"provider": string,"status": string,"store_id": string,"user_id": string
                  }
                  Update: {
                    "cost_usd"?: number | null,"created_at"?: string,"duration_ms"?: number,"entry_ids"?: (string)[],"error"?: string | null,"id"?: string,"image_path"?: string | null,"model"?: string,"provider"?: string,"status"?: string,"store_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "looks_store_id_fkey"
      columns: ["store_id"]
isOneToOne: false
      referencedRelation: "stores"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "base_photo_minor": boolean,"base_photo_path": string | null,"created_at": string,"email": string,"id": string,"model_settings": NonNullable<Json>,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "base_photo_minor"?: boolean,"base_photo_path"?: string | null,"created_at"?: string,"email": string,"id": string,"model_settings"?: NonNullable<Json>,"role"?: string
                  }
                  Update: {
                    "base_photo_minor"?: boolean,"base_photo_path"?: string | null,"created_at"?: string,"email"?: string,"id"?: string,"model_settings"?: NonNullable<Json>,"role"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stores": {
                  Row: {
                    "area": string,"created_at": string,"id": string,"lat": number,"lng": number,"maps_url": string | null,"name": string,"place_id": string,"thumbnail_url": string | null,"vibe_tags": (string)[],"website": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area": string,"created_at"?: string,"id"?: string,"lat": number,"lng": number,"maps_url"?: string | null,"name": string,"place_id": string,"thumbnail_url"?: string | null,"vibe_tags"?: (string)[],"website": string
                  }
                  Update: {
                    "area"?: string,"created_at"?: string,"id"?: string,"lat"?: number,"lng"?: number,"maps_url"?: string | null,"name"?: string,"place_id"?: string,"thumbnail_url"?: string | null,"vibe_tags"?: (string)[],"website"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
