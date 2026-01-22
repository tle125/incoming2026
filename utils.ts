import { OutstandingItem, ReceivedItem, Status, DashboardMetrics } from './types';
import { v4 as uuidv4 } from 'uuid';

/**
 * Parses Tab-Separated Values (TSV) from Excel paste
 * Robust version: Handles quoted newlines and escaped quotes commonly found in Excel copies.
 */
export const parseTSV = <T>(text: string, columns: string[]): T[] => {
  const result: T[] = [];
  
  // State machine variables
  let currentRow: string[] = [];
  let currentVal = '';
  let insideQuote = false;
  
  // Normalize line endings to avoid platform specific issues
  const raw = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  
  // Helper to process a fully parsed row
  const addRow = (values: string[]) => {
    // Skip empty rows (often caused by trailing newlines)
    if (values.length === 0 || (values.length === 1 && values[0].trim() === '')) return;

    const item: any = { id: uuidv4() };
    
    columns.forEach((col, index) => {
      let value: any = values[index]?.trim() || '';
      
      // Numeric conversion for specific columns
      if (col === 'gr_weight' || col === 'actual_weight') {
        value = parseFloat(value.replace(/,/g, '')) || 0;
      }
      
      item[col] = value;
    });

    // --- Validation Logic ---
    let isValid = false;

    if (columns.includes('material')) {
        // Validation for Outstanding Data
        const hasIdentifier = !!item.material || !!item.short_text || !!item.vendor_account;
        const hasWeight = item.gr_weight > 0;
        isValid = hasIdentifier && hasWeight;
    } else {
        // Validation for Received Data
        const hasIdentifier = !!item.coil || !!item.batch;
        const hasWeight = item.actual_weight > 0 || item.gr_weight > 0;
        isValid = hasIdentifier && hasWeight;
    }

    if (isValid) {
      result.push(item as T);
    }
  };

  // Parsing Loop
  for (let i = 0; i < raw.length; i++) {
    const char = raw[i];
    
    if (insideQuote) {
      if (char === '"') {
        // Look ahead for escaped quote ("")
        if (i + 1 < raw.length && raw[i + 1] === '"') {
          currentVal += '"';
          i++; // Skip the next quote
        } else {
          insideQuote = false; // End of quoted field
        }
      } else {
        currentVal += char;
      }
    } else {
      if (char === '"') {
        insideQuote = true; // Start of quoted field
      } else if (char === '\t') {
        currentRow.push(currentVal);
        currentVal = '';
      } else if (char === '\n') {
        currentRow.push(currentVal);
        addRow(currentRow);
        currentRow = [];
        currentVal = '';
      } else {
        currentVal += char;
      }
    }
  }
  
  // Handle any remaining data after the loop (last row without newline)
  if (currentRow.length > 0 || currentVal !== '') {
    currentRow.push(currentVal);
    addRow(currentRow);
  }

  return result;
};

/**
 * Core Logic: Matches Outstanding with Received items
 */
export const reconcileData = (
  outstanding: OutstandingItem[],
  received: ReceivedItem[]
): { reconciledItems: OutstandingItem[], metrics: DashboardMetrics } => {
  
  let countComplete = 0;
  let countPartial = 0;
  let countPending = 0;
  let totalGR = 0;
  let totalActual = 0;
  
  // Tolerance in KG. If difference is less than this, consider it complete.
  const WEIGHT_TOLERANCE = 50.0; 

  const reconciledItems = outstanding.map((outItem) => {
    // Logic: Match coil + heat (primary) and vendor_account (secondary validation)
    const matches = received.filter(recItem => 
      recItem.coil === outItem.coil && 
      recItem.heat === outItem.heat
      // Strictly enforcing vendor_account check for safety
      && recItem.vendor_account === outItem.vendor_account
    );

    const receivedWeightSum = matches.reduce((sum, item) => sum + item.actual_weight, 0);
    
    let status = Status.PENDING;
    
    // Check with Tolerance
    if (receivedWeightSum >= (outItem.gr_weight - WEIGHT_TOLERANCE)) {
      status = Status.COMPLETE;
    } else if (receivedWeightSum > 0) {
      status = Status.PARTIAL;
    }

    // Update metrics
    totalGR += outItem.gr_weight;
    totalActual += receivedWeightSum;

    if (status === Status.COMPLETE) countComplete++;
    else if (status === Status.PARTIAL) countPartial++;
    else countPending++;

    return {
      ...outItem,
      calculated_received_weight: receivedWeightSum,
      calculated_status: status,
    };
  });

  const weightRemaining = Math.max(0, totalGR - totalActual);

  return {
    reconciledItems,
    metrics: {
      totalGR,
      totalActual,
      weightRemaining,
      countComplete,
      countPartial,
      countPending
    }
  };
};

export const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(num);
};

export const formatWeight = (num: number) => {
  // Convert KG to Ton (divide by 1000)
  const tons = num / 1000;
  // Round up to the nearest integer as requested (ปัดเศษขึ้น)
  const roundedTons = Math.ceil(tons);
  // Show 0 decimal places
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(roundedTons);
};