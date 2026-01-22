import React, { createContext, useState, useContext, ReactNode } from 'react';

type Language = 'en' | 'th';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Menu & App
    "app_title": "Coil Reconcile Pro",
    "menu_reconciliation": "Reconciliation",
    "menu_datatables": "Data Tables",
    "menu_shiftanalysis": "Shift Analysis",
    "paste_data": "Paste Data",
    "clear_data": "Clear Data",
    
    // Dashboard
    "total_outstanding": "Total Announced",
    "total_received": "Total Received (Actual)",
    "weight_remaining": "Remaining Balance",
    "coils_total": "coils total",
    "coils_received": "coils received",
    "coils_incomplete": "coils incomplete",
    "fulfilled": "fulfilled",
    "percent_total": "of Total",
    "percent_remaining": "Remaining",
    "status_distribution": "Status Distribution",

    // Outstanding Breakdown
    "breakdown_title": "Outstanding Balance Breakdown (Pending Only)",
    "view_product_type": "By Product Type",
    "view_transport_type": "By Transport Type",
    "cat_black_coil": "Black Coil",
    "cat_galvanized": "Galvanized",
    "cat_checkered": "Checkered",
    "cat_other": "Others",
    "trans_ship": "Ship",
    "trans_truck": "Truck",
    "grand_total": "TOTAL",
    
    // New Breakdown Table Columns
    "col_product_type": "Product Type",
    "col_transport_type": "Transport Type",
    "col_coil_count": "COIL Count",
    "col_weight_ton": "Weight (Ton)",

    // Status
    "status_complete": "Complete",
    "status_partial": "Partial",
    "status_pending": "Pending",

    // Shift Analysis
    "operational_day": "Operational Day",
    "select_date": "Select Operational Date",
    "all_dates": "All Dates",
    "day_shift": "Day Shift",
    "night_shift": "Night Shift",
    "unclassified": "Unclassified Time",
    "vendor_summary": "Vendor Summary",
    "daily_vendor_breakdown": "Daily Vendor Breakdown",
    "showing_received_stats": "Showing received stats for today & overall outstanding balance",
    "shift_item_details": "Shift Item Details for",
    "card_car_count": "Car Count",
    "summary_total_day": "Total Day Shift Received",
    "summary_total_night": "Total Night Shift Received",
    
    // Shift Names
    "shift_morning": "1. Morning (08:00-13:00)",
    "shift_afternoon": "2. Afternoon (13:01-17:00)",
    "shift_evening": "3. Evening OT (17:01-20:00)",
    "shift_latenight": "1. Late Night (20:01-01:00)",
    "shift_postmidnight": "2. Post Midnight (01:01-05:00)",
    "shift_earlymorning": "3. Early Morning (05:01-07:59)",
    "shift_unknown": "Unknown",
    
    // Table Headers (General)
    "col_status": "Status",
    "col_vendor": "Vendor",
    "col_vendor_account": "Vendor Account",
    "col_material": "Material",
    "col_short_text": "Short Text",
    "col_coil": "Coil",
    "col_heat": "Heat",
    "col_batch": "Batch",
    "col_register": "Register",
    "col_gr_weight": "GR Weight",
    "col_actual_weight": "Actual Weight",
    "col_create_date": "Create Date",
    "col_create_time": "Create Time",
    "col_weight_date": "Weight Date",
    "col_weight_time": "Weight Time",
    "col_remark": "Remark",
    
    // Table Headers (Complex Breakdown)
    "th_total_plan": "Total Plan (All)",
    "th_received_total": "Total Received",
    "th_received_today": "Received (Today)",
    "th_outstanding_total": "Outstanding (Total)",
    "th_morning": "Morning",
    "th_afternoon": "Afternoon",
    "th_evening": "Evening",
    "th_latenight": "Late Night",
    "th_postmid": "Post Mid.",
    "th_earlymorn": "Early Morn.",
    "th_wgt": "Wgt",
    "row_total": "TOTAL",

    // DataGrid
    "search_placeholder": "Search...",
    "click_row": "Click row for details",
    "no_data": "No Data",
    
    // Vendor Summary Widget
    "vendor_outstanding_summary": "Vendor Outstanding Summary",
    "remaining_coils": "Remaining Coils",
    "weight_rem_ton": "Weight Rem. (Ton)",

    // Detail Modal & Reports
    "btn_print_report": "Print Inspection Report",
    "btn_back_to_details": "Back to Details",
    "report_title": "INCOMING INSPECTION RAW MATERIALS",
    "report_inspector": "Inspector",

    // Auth
    "login_select_user": "Select User",
    "login_password": "Password",
    "login_btn": "Login",
    "login_error_password": "Incorrect password. Please try again.",
    "login_configure": "Configure Inspectors",
    "login_welcome": "Welcome Back",

    // Admin Lock
    "admin_lock_title": "Admin Access Required",
    "admin_lock_desc": "Please enter the master password to access settings.",
    "admin_enter_password": "Enter Admin Password",
    "admin_unlock": "Unlock Settings",
    "admin_wrong_password": "Incorrect admin password.",
    "admin_change_password": "Change Admin Password",
    "admin_new_password": "New Admin Password"
  },
  th: {
    // Menu & App
    "app_title": "Coil Reconcile Pro",
    "menu_reconciliation": "ภาพรวม (Reconciliation)",
    "menu_datatables": "ตารางข้อมูล (Tables)",
    "menu_shiftanalysis": "วิเคราะห์กะ (Shift Analysis)",
    "paste_data": "วางข้อมูล (Paste)",
    "clear_data": "ล้างข้อมูล",

    // Dashboard
    "total_outstanding": "ยอดแจ้งเข้า",
    "total_received": "ยอดรับจริง (Actual)",
    "weight_remaining": "ยอดค้างรับ",
    "coils_total": "ม้วน ทั้งหมด",
    "coils_received": "ม้วน รับแล้ว",
    "coils_incomplete": "ม้วน ค้างส่ง",
    "fulfilled": "รับเข้าแล้ว",
    "percent_total": "ของทั้งหมด",
    "percent_remaining": "คงเหลือ",
    "status_distribution": "สัดส่วนสถานะงาน",

    // Outstanding Breakdown
    "breakdown_title": "สรุปยอดค้างรับ แยกตามหมวดหมู่ (เฉพาะสถานะรอดำเนินการ)",
    "view_product_type": "แยกตามประเภทม้วน",
    "view_transport_type": "แยกตามการขนส่ง",
    "cat_black_coil": "ม้วนดำ",
    "cat_galvanized": "ม้วนสังกะสี",
    "cat_checkered": "ม้วนลาย",
    "cat_other": "อื่นๆ",
    "trans_ship": "ทางเรือ",
    "trans_truck": "ทางรถ",
    "grand_total": "TOTAL",

    // New Breakdown Table Columns
    "col_product_type": "ประเภทม้วน",
    "col_transport_type": "ประเภทขนส่ง",
    "col_coil_count": "จำนวนCOIL",
    "col_weight_ton": "น้ำหนัก(ตัน)",

    // Status
    "status_complete": "ครบถ้วน",
    "status_partial": "บางส่วน",
    "status_pending": "รอดำเนินการ",

    // Shift Analysis
    "operational_day": "วันดำเนินงาน (Operational Day)",
    "select_date": "เลือกวันที่:",
    "all_dates": "ทุกวัน",
    "day_shift": "กะเช้า (Day Shift)",
    "night_shift": "กะดึก (Night Shift)",
    "unclassified": "ระบุเวลาไม่ได้",
    "vendor_summary": "สรุปยอด Vendor",
    "daily_vendor_breakdown": "สรุปยอดราย Vendor ประจำวัน",
    "showing_received_stats": "แสดงยอดรับเข้าวันนี้ และ ยอดค้างส่งรวมทั้งหมด",
    "shift_item_details": "รายละเอียดรายการของกะประจำวันที่",
    "card_car_count": "จำนวนรถ",
    "summary_total_day": "สรุปยอดรับเข้า กะเช้า (Total Day)",
    "summary_total_night": "สรุปยอดรับเข้า กะดึก (Total Night)",

    // Shift Names (Updated)
    "shift_morning": "1. กะเช้า (08:00-12:00)",
    "shift_afternoon": "2. กะเช้า (13:00-17:00)",
    "shift_evening": "3. กะเช้า OT (17:30-20:00)",
    "shift_latenight": "1. กะดึก (20:00-00:00)",
    "shift_postmidnight": "2. กะดึก (01:00-05:00)",
    "shift_earlymorning": "3. กะดึก (05:30-08:00)",
    "shift_unknown": "ไม่ทราบช่วงเวลา",

    // Table Headers (General)
    "col_status": "สถานะ",
    "col_vendor": "ผู้ขาย",
    "col_vendor_account": "บัญชีผู้ขาย",
    "col_material": "รหัสวัสดุ",
    "col_short_text": "รายละเอียด",
    "col_coil": "Coil (ม้วน)",
    "col_heat": "Heat",
    "col_batch": "Batch",
    "col_register": "ทะเบียนรถ",
    "col_gr_weight": "น้ำหนัก GR",
    "col_actual_weight": "น้ำหนักจริง",
    "col_create_date": "วันที่สร้าง",
    "col_create_time": "เวลาสร้าง",
    "col_weight_date": "วันที่ชั่ง",
    "col_weight_time": "เวลาชั่ง",
    "col_remark": "หมายเหตุ",

    // Table Headers (Complex Breakdown)
    "th_total_plan": "รายการแจ้งเข้า",
    "th_received_total": "รายการรับเข้าแล้ว",
    "th_received_today": "รับเข้า (วันนี้)",
    "th_outstanding_total": "รายการค้างรับ",
    "th_morning": "กะเช้า (08:00-13:00)",
    "th_afternoon": "กะเช้า (13:00-17:00)",
    "th_evening": "กะเช้า (17:30-20:00)",
    "th_latenight": "กะดึก (20:00-01:00)",
    "th_postmid": "กะดึก (01:00-05:00)",
    "th_earlymorn": "กะดึก (05:30-08:00)",
    "th_wgt": "นน.",
    "row_total": "รวมทั้งหมด",

    // DataGrid
    "search_placeholder": "ค้นหา...",
    "click_row": "คลิกแถวเพื่อดูรายละเอียด",
    "no_data": "ไม่มีข้อมูล",

    // Vendor Summary Widget
    "vendor_outstanding_summary": "สรุปยอดค้างส่งราย Vendor",
    "remaining_coils": "Remaining Coils",
    "weight_rem_ton": "Weight Rem. (Ton)",

    // Detail Modal & Reports
    "btn_print_report": "พิมพ์ใบรายงานตรวจสอบ",
    "btn_back_to_details": "กลับไปหน้ารายละเอียด",
    "report_title": "ใบรายงานการตรวจสอบรับเข้า",
    "report_inspector": "ผู้ตรวจสอบ",

    // Auth
    "login_select_user": "เลือกผู้ใช้งาน",
    "login_password": "รหัสผ่าน",
    "login_btn": "เข้าสู่ระบบ",
    "login_error_password": "รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่",
    "login_configure": "ตั้งค่าผู้ใช้งาน",
    "login_welcome": "ยินดีต้อนรับ",

    // Admin Lock
    "admin_lock_title": "จำกัดสิทธิ์ผู้ดูแลระบบ",
    "admin_lock_desc": "กรุณากรอกรหัสผ่าน Master เพื่อเข้าสู่การตั้งค่า",
    "admin_enter_password": "รหัสผ่าน Admin",
    "admin_unlock": "ปลดล็อค",
    "admin_wrong_password": "รหัสผ่านไม่ถูกต้อง",
    "admin_change_password": "เปลี่ยนรหัสผ่าน Admin",
    "admin_new_password": "รหัสผ่าน Admin ใหม่"
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('th'); // Default to Thai

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};