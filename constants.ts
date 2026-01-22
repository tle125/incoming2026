import { OutstandingItem, ReceivedItem } from './types';

// Column Headers for Mapping/Validation
export const OUTSTANDING_COLUMNS = [
  'status', 'vendor', 'vendor_account', 'material', 'short_text', 
  'coil', 'heat', 'gr_weight', 'remark_1', 'remark_2', 'create_date', 'create_time'
];

export const RECEIVED_COLUMNS = [
  'status', 'register', 'vendor', 'vendor_account', 'coil', 'batch', 'heat', 
  'gr_weight', 'actual_weight', 'short_text', 'incoming_document', 
  'create_date', 'create_time', 'weight_date', 'weight_time', 'remark_1', 'remark_2'
];
