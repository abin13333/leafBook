export type SignatureType = "TYPED" | "DRAWN" | "UPLOADED";
export type SignatureFont = "script" | "serif" | "modern";
export type PaymentMode = "Cash" | "UPI" | "Card" | "Bank" | "Cheque";
export type BookStatus = "ACTIVE" | "COMPLETED" | "ARCHIVED";
export type LeafStatus = "ISSUED" | "VOID";

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
}

export interface BillBook {
  id: string;
  owner_id: string;
  template_id: string;
  title: string;
  org_name: string;
  org_address: string;
  org_phone: string;
  org_logo_url: string | null;
  purpose: string;
  authorized_name: string;
  signature_type: SignatureType;
  signature_text: string | null;
  signature_font: SignatureFont | null;
  signature_url: string | null;
  currency_code: string;
  id_pattern: string;
  start_number: number;
  next_number: number;
  total_leaves: number;
  used_leaves: number;
  total_collected: number;
  invite_code: string;
  status: BookStatus;
  created_at: string;
}

export interface BookMember {
  id: string;
  book_id: string;
  user_id: string;
  role: "OWNER" | "COLLECTOR";
  status: "ACTIVE" | "REVOKED";
  joined_at: string;
  profiles?: Profile;
}

export interface BillLeaf {
  id: string;
  book_id: string;
  sequence_number: number;
  bill_number: string;
  issued_at: string;
  issued_by: string;
  payer_name: string;
  payer_phone: string | null;
  payer_email: string | null;
  amount: number;
  amount_in_words: string;
  payment_mode: PaymentMode;
  payment_ref: string | null;
  notes: string | null;
  status: LeafStatus;
  void_reason: string | null;
  voided_at: string | null;
  verification_token: string;
  profiles?: Profile;
}

export interface PublicReceipt {
  bill_number: string;
  issued_at: string;
  payer_name: string;
  amount: number;
  amount_in_words: string;
  payment_mode: PaymentMode;
  status: LeafStatus;
  void_reason: string | null;
  org_name: string;
  org_address: string;
  org_phone: string;
  purpose: string;
  currency_code: string;
  authorized_name: string;
  template_id: string;
}

export interface TemplateConfig {
  id: string;
  name: string;
  desc: string;
  headerBg: string;
  headerText: string;
  accent: string;
  barBg: string;
  barText: string;
  defaultPurpose: string;
}
