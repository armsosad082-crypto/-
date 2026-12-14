import type { Asset, InspectionLog } from '../types/asset';

export interface UploadedImagePreset {
  id: string;
  label: string;
  path: string;
  codeHint: string;
}

export const UPLOADED_IMAGE_PRESETS: UploadedImagePreset[] = [
  {
    id: 'logitech-r500s',
    label: 'รีโมทนำเสนอไร้สาย Logitech R500s',
    path: './assets/aistudio/IMG20251113160215_09df880c.jpg',
    codeHint: 'CU 328026000842-0',
  },
  {
    id: 'led-par-301',
    label: 'ไฟเวที LED Par 18x10W (ตัวที่ 1)',
    path: './assets/aistudio/IMG20251211151127_c0f7284f.jpg',
    codeHint: 'CU 328025000301-0',
  },
  {
    id: 'led-par-303',
    label: 'ไฟเวที LED Par 18x10W (ตัวที่ 2)',
    path: './assets/aistudio/IMG20251211151601_f8a385a0.jpg',
    codeHint: 'CU 328025000303-0',
  },
  {
    id: 'jbl-wireless-mic',
    label: 'ไมค์ลอยคู่ JBL Wireless',
    path: './assets/aistudio/IMG20251211145545_263e8515.jpg',
    codeHint: 'CU 328025000295-0',
  },
  {
    id: 'puramun-dispenser',
    label: 'ตู้ทำน้ำร้อน-น้ำเย็น PURAMUN',
    path: './assets/aistudio/________________-____-________________-328029000032__1__57b2443f.jpg',
    codeHint: 'CU 328029000032',
  },
  {
    id: 'brother-jv1400',
    label: 'จักรเย็บผ้า Brother JV1400',
    path: './assets/aistudio/LINE_20260820_113308_baf6a9d1.jpg',
    codeHint: 'Brother JV1400',
  },
];

export const INITIAL_UPLOADED_ASSETS: Asset[] = [
  {
    id: 'asset_cu_328026000842_0',
    assetCode: 'CU 328026000842-0',
    name: 'รีโมทนำเสนอไร้สาย (Wireless Presentation Remote)',
    category: 'นศ.-รด.-ซื้อ-ครุภัณฑ์โฆษณาและเผยแพร่',
    brand: 'Logitech',
    model: 'R500s Laser Presentation Remote',
    serialNumber: '074800070',
    fiscalYear: '2569',
    location: 'ห้องประชุมหลัก / คลังโสตทัศนูปกรณ์',
    custodian: 'ฝ่ายโสตทัศนูปกรณ์และสื่อการสอน',
    status: 'พร้อมใช้งาน',
    imageUrl: './assets/aistudio/IMG20251113160215_09df880c.jpg',
    specs:
      'รีโมทนำเสนอไร้สายพร้อมเลเซอร์พอยน์เตอร์ เชื่อมต่อได้ทั้ง Bluetooth Low Energy และตัวรับสัญญาณ USB ระยะควบคุมสูงสุด 20 เมตร ปุ่มควบคุมสไลด์ 3 ปุ่มใช้งานง่าย',
    notes: 'ติดสติกเกอร์ครุภัณฑ์ CU 328026000842-0 ปีงบประมาณ 2569 พร้อมกล่องบรรจุภัณฑ์แท้',
    lastCheckedAt: '2026-08-20',
    ownerId: 'local-preview',
    isSeedPreview: true,
  },
  {
    id: 'asset_cu_328025000301_0',
    assetCode: 'CU 328025000301-0',
    name: 'ไฟ LED Par 18x10W (RGBW 4in1) — ชุดที่ 1',
    category: 'นศ.-รด.-ซื้อ-ครุภัณฑ์โฆษณาและเผยแพร่',
    brand: 'SPC',
    model: 'SPC149Z1',
    serialNumber: '8149Z1YH5201205',
    fiscalYear: '2569',
    location: 'ห้องควบคุมแสงเสียง / หอประชุม',
    custodian: 'งานเทคนิคเวทีและโสตทัศนูปกรณ์',
    status: 'พร้อมใช้งาน',
    imageUrl: './assets/aistudio/IMG20251211151127_c0f7284f.jpg',
    specs:
      'โคมไฟเวที LED Par 18x10W (RGBW 4in1) กำลังไฟรวม 180W รองรับไฟ AC100-240V 50-60Hz มาพร้อมขาแขวนโครงทรัสคู่และสายไฟ AC ในตัว',
    notes: 'มีสติกเกอร์ QC nightC และบาร์โค้ด CU 328025000301-0 ปี 2569',
    lastCheckedAt: '2026-08-20',
    ownerId: 'local-preview',
    isSeedPreview: true,
  },
  {
    id: 'asset_cu_328025000303_0',
    assetCode: 'CU 328025000303-0',
    name: 'ไฟ LED Par 18x10W (RGBW 4in1) — ชุดที่ 2',
    category: 'นศ.-รด.-ซื้อ-ครุภัณฑ์โฆษณาและเผยแพร่',
    brand: 'SPC',
    model: 'SPC149Z1',
    serialNumber: '8149Z1YH5201206',
    fiscalYear: '2569',
    location: 'ห้องควบคุมแสงเสียง / หอประชุม',
    custodian: 'งานเทคนิคเวทีและโสตทัศนูปกรณ์',
    status: 'พร้อมใช้งาน',
    imageUrl: './assets/aistudio/IMG20251211151601_f8a385a0.jpg',
    specs:
      'โคมไฟเวที LED Par 18x10W (RGBW 4in1) กำลังไฟรวม 180W รองรับไฟ AC100-240V 50-60Hz ตัวเครื่องอะลูมิเนียมสีดำพร้อมพัดลมระบายความร้อน',
    notes: 'มีสติกเกอร์รับประกัน tSun (26/27/28) และบาร์โค้ด CU 328025000303-0 ปี 2569',
    lastCheckedAt: '2026-08-20',
    ownerId: 'local-preview',
    isSeedPreview: true,
  },
  {
    id: 'asset_cu_328025000295_0',
    assetCode: 'CU 328025000295-0',
    name: 'ไมโครโฟนไร้สายแบบคู่ (ไมค์ลอยคู่ JBL)',
    category: 'นศ.-รด.-ซื้อ-ครุภัณฑ์โฆษณาและเผยแพร่',
    brand: 'JBL',
    model: 'Wireless Two-Microphone System',
    serialNumber: 'BTD003-20160449',
    fiscalYear: '2569',
    location: 'ห้องโสตทัศนูปกรณ์ / ห้องอบรมสัมมนา',
    custodian: 'ฝ่ายโสตทัศนูปกรณ์และสื่อการสอน',
    status: 'พร้อมใช้งาน',
    imageUrl: './assets/aistudio/IMG20251211145545_263e8515.jpg',
    specs:
      'ชุดไมโครโฟนไร้สายมือถือจำนวน 2 ตัว พร้อมตัวรับสัญญาณไร้สาย JBL (ปลั๊ก 6.35 มม.) ปุ่มเปิด-ปิดด้านหน้า มีตัวระบุรหัส Class A',
    notes: 'ติดสติกเกอร์บาร์โค้ด CU 328025000295-0 ปี 2569 ครบทั้ง 2 ด้าม',
    lastCheckedAt: '2026-08-20',
    ownerId: 'local-preview',
    isSeedPreview: true,
  },
  {
    id: 'asset_cu_328029000032',
    assetCode: 'CU 328029000032',
    name: 'ตู้ทำน้ำร้อน-น้ำเย็นสแตนเลสแบบตั้งพื้น',
    category: 'นศ.-รด.-ซื้อ-ครุภัณฑ์งานบ้านงานครัว',
    brand: 'PURAMUN',
    model: 'Standing 3-Temp Water Dispenser',
    serialNumber: 'PM-328029000032',
    fiscalYear: '2569',
    location: 'โถงพักผ่อนบุคลากร ชั้น 1',
    custodian: 'งานอาคารสถานที่และพัสดุ',
    status: 'พร้อมใช้งาน',
    imageUrl: './assets/aistudio/________________-____-________________-328029000032__1__57b2443f.jpg',
    specs:
      'ตู้กดน้ำดื่มแบบตั้งพื้น จ่ายน้ำ 3 อุณหภูมิ (น้ำร้อน / น้ำธรรมดา / น้ำเย็น) หน้าปัดแสดงผลดิจิทัลพร้อมปุ่มล็อกป้องกันน้ำร้อนลวก ถังเก็บน้ำซ่อนด้านล่าง',
    notes: 'รหัสครุภัณฑ์อ้างอิง 328029000032 ติดตั้งในพื้นที่ส่วนกลางพร้อมใช้งานปกติ',
    lastCheckedAt: '2026-08-20',
    ownerId: 'local-preview',
    isSeedPreview: true,
  },
  {
    id: 'asset_brother_jv1400_01',
    assetCode: 'CU 328029000104-0',
    name: 'จักรเย็บผ้าไฟฟ้ากระเป๋าหิ้ว Brother JV1400',
    category: 'นศ.-รด.-ซื้อ-ครุภัณฑ์อุปกรณ์ห้องปฏิบัติการ',
    brand: 'Brother',
    model: 'JV1400',
    serialNumber: 'JV1400-100Y-01',
    fiscalYear: '2569',
    location: 'ห้องปฏิบัติการออกแบบและตัดเย็บ',
    custodian: 'ฝ่ายปฏิบัติการและวัสดุฝึก',
    status: 'พร้อมใช้งาน',
    imageUrl: './assets/aistudio/LINE_20260820_113308_baf6a9d1.jpg',
    specs:
      'จักรเย็บผ้าไฟฟ้า 14 ลายตะเข็บ ระบบกระสวยหงาย (Top Load Bobbin) ทำรังดุม 4 ขั้นตอน แขนอิสระสำหรับเย็บขากางเกงและแขนเสื้อ พร้อมไฟส่องสว่าง LED และอุปกรณ์เสริมครบชุด',
    notes: 'ตรวจรับพัสดุใหม่พร้อมชุดอุปกรณ์เสริมในกล่องและแผ่น DVD คู่มือการใช้งาน',
    lastCheckedAt: '2026-08-20',
    ownerId: 'local-preview',
    isSeedPreview: true,
  },
];

export const INITIAL_PREVIEW_LOGS: Record<string, InspectionLog[]> = {
  asset_cu_328026000842_0: [
    {
      id: 'log_1',
      assetId: 'asset_cu_328026000842_0',
      action: 'ลงทะเบียนครุภัณฑ์',
      note: 'บันทึกภาพถ่ายและติดสติกเกอร์บาร์โค้ด CU 328026000842-0 ประจำปีงบประมาณ 2569',
      inspectorName: 'เจ้าหน้าที่พัสดุ',
      inspectorId: 'local-preview',
      createdAtLabel: '2026-08-20',
    },
  ],
  asset_cu_328025000301_0: [
    {
      id: 'log_2',
      assetId: 'asset_cu_328025000301_0',
      action: 'ตรวจนับประจำปี',
      note: 'ทดสอบเปิดไฟ RGBW ครบทุกสีและตรวจสอบสายไฟ AC สภาพสมบูรณ์',
      inspectorName: 'เจ้าหน้าที่โสตทัศนูปกรณ์',
      inspectorId: 'local-preview',
      createdAtLabel: '2026-08-20',
    },
  ],
  asset_cu_328025000303_0: [
    {
      id: 'log_3',
      assetId: 'asset_cu_328025000303_0',
      action: 'ตรวจนับประจำปี',
      note: 'ตรวจสอบสติกเกอร์ประกัน tSun และหมายเลขเครื่อง 8149Z1YH5201206 ตรงตามทะเบียน',
      inspectorName: 'เจ้าหน้าที่โสตทัศนูปกรณ์',
      inspectorId: 'local-preview',
      createdAtLabel: '2026-08-20',
    },
  ],
  asset_cu_328025000295_0: [
    {
      id: 'log_4',
      assetId: 'asset_cu_328025000295_0',
      action: 'ตรวจนับประจำปี',
      note: 'ตรวจสอบไมค์ลอยคู่ JBL และตัวรับสัญญาณ พร้อมสติกเกอร์ครุภัณฑ์ทั้ง 2 ด้าม',
      inspectorName: 'เจ้าหน้าที่โสตทัศนูปกรณ์',
      inspectorId: 'local-preview',
      createdAtLabel: '2026-08-20',
    },
  ],
  asset_cu_328029000032: [
    {
      id: 'log_5',
      assetId: 'asset_cu_328029000032',
      action: 'ตรวจนับประจำปี',
      note: 'ตรวจสอบระบบทำความร้อน-ความเย็นและปุ่มนิรภัย ทำงานปกติ',
      inspectorName: 'งานอาคารสถานที่',
      inspectorId: 'local-preview',
      createdAtLabel: '2026-08-20',
    },
  ],
  asset_brother_jv1400_01: [
    {
      id: 'log_6',
      assetId: 'asset_brother_jv1400_01',
      action: 'ลงทะเบียนครุภัณฑ์',
      note: 'ตรวจรับจักรเย็บผ้า Brother JV1400 พร้อมกล่องอุปกรณ์เสริมและแผ่น DVD คู่มือ',
      inspectorName: 'เจ้าหน้าที่พัสดุ',
      inspectorId: 'local-preview',
      createdAtLabel: '2026-08-20',
    },
  ],
};
