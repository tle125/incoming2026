
export enum Status {
  COMPLETE = 'Complete',
  PARTIAL = 'Partial',
  PENDING = 'Pending',
}

export interface OutstandingItem {
  id: string; // Internal ID for React keys
  status: string;
  vendor: string;
  vendor_account: string;
  material: string;
  short_text: string;
  coil: string;
  heat: string;
  gr_weight: number;
  remark_1: string;
  remark_2: string;
  create_date: string;
  create_time: string;
  // Computed fields for display
  calculated_received_weight?: number;
  calculated_status?: Status;
}

export interface Inspector {
  id: string;
  name: string;
  signatureImage: string; // Base64 Data URL
  password?: string; // Optional password for authentication
}

export interface ReceivedItem {
  id: string; // Internal ID
  status: string;
  register: string;
  vendor: string;
  vendor_account: string;
  coil: string;
  batch: string;
  heat: string;
  gr_weight: number;
  actual_weight: number;
  short_text: string;
  incoming_document: string;
  create_date: string;
  create_time: string;
  weight_date: string;
  weight_time: string;
  remark_1: string;
  remark_2: string;
  // Inspection Data Persistence
  inspection_checklist?: InspectionChecklistState;
  inspection_remark?: string;
  inspector_id?: string; // ID referencing an Inspector
}

export interface DashboardMetrics {
  totalGR: number;
  totalActual: number;
  weightRemaining: number;
  countComplete: number;
  countPartial: number;
  countPending: number;
}

export interface AppSettings {
  isoDocumentNumber: string;
  inspectionMethod: string;
  effectiveDateText?: string;
  headerLogoImage?: string; // Base64 Image for Report Header
  adminPassword?: string; // Password to access settings
  // Key = Grade Name (e.g. "SS400"), Value = TIS Number (e.g. "1479-2558")
  tisMappings?: Record<string, string>;
  inspectors?: Inspector[]; 
}

export interface InspectionChecklistState {
  edge: 'damaged' | 'undamaged';
  surface: 'water_stain' | 'rust' | 'no_rust';
  packing: 'damaged' | 'good';
}