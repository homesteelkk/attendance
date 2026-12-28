/**
 * Config.gs
 * ศูนย์รวมชื่อชีต ค่าตั้งต้น และการอ่าน Script Properties
 * ออกแบบให้รองรับ Cloudflare Worker ในอนาคตผ่าน INTERNAL_PROXY_SECRET (ถ้ายังไม่ใช้ปล่อยว่างไว้)
 */

const SHEETS = {
  EMPLOYEES: 'Employees',
  ATTENDANCE_DAILY: 'Attendance_Daily',
  LEAVE: 'Leave',
  OT: 'OT',
  MISSED_SCAN: 'Missed_Scan',
  AUDIT_LOG: 'Audit_Log',
  PAYROLL_PERIOD: 'Payroll_Period',
  SETTINGS: 'Settings',
  HOLIDAYS: 'Holidays',
  FRAME_FINDING: 'Frame_Finding',
  SITE_MEASURE: 'Site_Measure',
  COMMISSION_MONTHLY: 'Commission_Monthly',
  PAYROLL_MONTHLY_LOG: 'Payroll_Monthly_Log',
  ACCOUNTING_MONTHLY: 'Accounting_Monthly',
  PVD_LEDGER: 'PVD_Ledger',
  YTD_LEDGER: 'YTD_Ledger'
};

const TIMEZONE = 'Asia/Bangkok';

const LEAVE_TYPES = ['ลาป่วย', 'ลากิจ', 'ลาพักร้อน', 'ลาอบรม'];

const DEFAULT_SETTINGS = {
  WORK_START_TIME: '08:00',
  WORK_END_TIME: '17:00',
  LUNCH_MINUTES: '60',
  WORK_HOURS_PER_DAY: '8',
  GRACE_LATE_MINUTES: '5',
  SHORT_WORK_THRESHOLD_HOURS: '4',
  PERSONAL_LEAVE_LIMIT_DAYS: '3',
  PERSONAL_ADVANCE_HOURS: '8',
  VACATION_LEAVE_LIMIT_DAYS: '6',
  SICK_LEAVE_LIMIT_DAYS: '30',
  SICK_NO_CERT_MONTHLY_DAYS: '1',
  COUNT_WORKING_DAYS_ONLY: 'TRUE',
  AUTO_ABSENT_LINE_NOTIFY: 'FALSE'
};

let _MEM_CFG = null;

/**
 * ดึงค่า Config จาก Script Properties (memoized ต่อ 1 request)
 * (เก็บความลับทั้งหมดใน Script Properties ห้าม hardcode ลงโค้ด)
 */
function getAppConfig() {
  if (_MEM_CFG) return _MEM_CFG;
  const all = PropertiesService.getScriptProperties().getProperties();
  _MEM_CFG = {
    SHEET_ID: all.SHEET_ID || '',
    PAYROLL_SHEET_ID: all.PAYROLL_SHEET_ID || '',
    DRIVE_FOLDER_ID: all.DRIVE_FOLDER_ID || '',
    LINE_CHANNEL_ID: all.LINE_CHANNEL_ID || '',
    LINE_CHANNEL_ACCESS_TOKEN: all.LINE_CHANNEL_ACCESS_TOKEN || '',
    API_SECRET: all.API_SECRET || '',
    ADMIN_SECRET: all.ADMIN_SECRET || '',
    INTERNAL_PROXY_SECRET: all.INTERNAL_PROXY_SECRET || '',
    LIFF_URL: all.LIFF_URL || ''
  };
  return _MEM_CFG;
}
