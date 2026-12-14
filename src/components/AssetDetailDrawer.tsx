import React, { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  Maximize2,
  Pencil,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import {
  ASSET_STATUSES,
  FIELD_LIMITS,
  LOG_ACTIONS,
  type Asset,
  type AssetStatus,
  type InspectionLog,
  type LogAction,
} from '../types/asset';
import { AssetImage } from './AssetImage';
import { BarcodeSvg } from './BarcodeSvg';
import { StatusText } from './StatusText';
import { useAssetRegistry } from './FirebaseProvider';

interface AssetDetailDrawerProps {
  asset: Asset | null;
  onClose: () => void;
  onEdit: (asset: Asset) => void;
}

export const AssetDetailDrawer: React.FC<AssetDetailDrawerProps> = ({
  asset,
  onClose,
  onEdit,
}) => {
  const { subscribeAssetLogs, addInspectionLog, deleteAsset } =
    useAssetRegistry();

  const [logs, setLogs] = useState<InspectionLog[]>([]);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [logAction, setLogAction] = useState<LogAction>('ตรวจนับประจำปี');
  const [logStatus, setLogStatus] = useState<AssetStatus>('พร้อมใช้งาน');
  const [logNote, setLogNote] = useState('');
  const [submittingLog, setSubmittingLog] = useState(false);

  useEffect(() => {
    if (!asset) return;
    setLogStatus(asset.status);
    setConfirmDelete(false);
    setZoomOpen(false);
    const unsub = subscribeAssetLogs(asset.id, setLogs);
    return unsub;
  }, [asset, subscribeAssetLogs]);

  useEffect(() => {
    if (!asset) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomOpen) setZoomOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [asset, zoomOpen, onClose]);

  if (!asset) return null;

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = logNote.trim();
    if (!trimmed) return;
    setSubmittingLog(true);
    try {
      await addInspectionLog(asset, logAction, trimmed, logStatus);
      setLogNote('');
    } finally {
      setSubmittingLog(false);
    }
  };

  const handleDelete = async () => {
    await deleteAsset(asset.id);
    onClose();
  };

  const handlePrintTag = () => {
    window.print();
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] no-print"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-white border-l border-slate-200 flex flex-col overflow-hidden print:static print:border-0 print:max-w-none print:overflow-visible"
        role="dialog"
        aria-modal="true"
        aria-label={`รายละเอียดครุภัณฑ์ ${asset.name}`}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-200 no-print">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono-tabular">
              <span>{asset.assetCode}</span>
              <span aria-hidden="true">·</span>
              <span>ปีงบประมาณ {asset.fiscalYear}</span>
            </div>
            <h2 className="text-base font-semibold text-slate-900 truncate mt-0.5">
              {asset.name}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(asset)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              แก้ไข
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="ปิดหน้าต่างรายละเอียด"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Photo Viewer */}
          <div className="no-print">
            <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-50 aspect-[16/10]">
              <AssetImage
                src={asset.imageUrl}
                alt={`${asset.name} (${asset.assetCode})`}
                className="w-full h-full"
                imgClassName="w-full h-full object-contain bg-slate-100"
              />
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/95 text-slate-800 border border-slate-200 rounded-lg hover:bg-white transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                ขยายภาพถ่าย
              </button>
            </div>
          </div>

          {/* Printable Barcode Sticker */}
          <section className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
            <div className="flex items-center justify-between gap-4 mb-3 no-print">
              <h3 className="text-xs font-semibold text-slate-700">
                ป้ายรหัสครุภัณฑ์สำหรับพิมพ์ติดอุปกรณ์
              </h3>
              <button
                type="button"
                onClick={handlePrintTag}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                พิมพ์ป้ายครุภัณฑ์
              </button>
            </div>

            <div className="bg-white border border-slate-300 rounded-lg p-4 max-w-sm">
              <div className="flex items-center justify-between text-xs font-mono-tabular text-slate-900 mb-1.5">
                <span className="font-semibold">{asset.assetCode}</span>
                <span>ปี {asset.fiscalYear}</span>
              </div>
              <BarcodeSvg code={asset.assetCode} />
              <div className="mt-1.5 text-xs font-medium text-slate-800 truncate">
                {asset.name}
              </div>
              <div className="text-[11px] text-slate-500 font-mono-tabular truncate">
                S/N: {asset.serialNumber} · {asset.brand} {asset.model}
              </div>
            </div>
          </section>

          {/* Specification Sheet */}
          <section className="no-print">
            <h3 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-200 mb-4">
              ข้อมูลจำเพาะทางทะเบียน
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500 mb-1">สถานะปัจจุบัน</dt>
                <dd>
                  <StatusText status={asset.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 mb-1">หมวดหมู่ครุภัณฑ์</dt>
                <dd className="font-medium text-slate-900">{asset.category}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 mb-1">ยี่ห้อ / รุ่น</dt>
                <dd className="font-medium text-slate-900">
                  {asset.brand} · {asset.model}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 mb-1">
                  หมายเลขเครื่อง (Serial No.)
                </dt>
                <dd className="font-mono-tabular text-slate-900">
                  {asset.serialNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 mb-1">สถานที่จัดเก็บ / ห้อง</dt>
                <dd className="font-medium text-slate-900">{asset.location}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 mb-1">
                  หน่วยงาน / ผู้รับผิดชอบ
                </dt>
                <dd className="font-medium text-slate-900">{asset.custodian}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 mb-1">
                  วันที่ตรวจนับล่าสุด
                </dt>
                <dd className="font-mono-tabular text-slate-900">
                  {asset.lastCheckedAt}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 mb-1">ปีงบประมาณ</dt>
                <dd className="font-mono-tabular text-slate-900">
                  {asset.fiscalYear}
                </dd>
              </div>
            </dl>

            <div className="mt-5 pt-4 border-t border-slate-100 space-y-3 text-sm">
              <div>
                <div className="text-xs text-slate-500 mb-1">คุณลักษณะเฉพาะ</div>
                <p className="text-slate-700 leading-relaxed">
                  {asset.specs || '—'}
                </p>
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">
                  หมายเหตุ / สติกเกอร์รับประกัน
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {asset.notes || '—'}
                </p>
              </div>
            </div>
          </section>

          {/* Inspection Log Form + History */}
          <section className="no-print">
            <h3 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-200 mb-4 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-slate-600" />
              บันทึกการตรวจนับและซ่อมบำรุง
            </h3>

            <form
              onSubmit={handleLogSubmit}
              className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3 mb-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ประเภทการบันทึก
                  </label>
                  <select
                    value={logAction}
                    onChange={(e) => setLogAction(e.target.value as LogAction)}
                    className="w-full h-9 px-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                  >
                    {LOG_ACTIONS.map((act) => (
                      <option key={act} value={act}>
                        {act}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    อัปเดตสถานะหลังตรวจ
                  </label>
                  <select
                    value={logStatus}
                    onChange={(e) =>
                      setLogStatus(e.target.value as AssetStatus)
                    }
                    className="w-full h-9 px-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-slate-900"
                  >
                    {ASSET_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  รายละเอียดการตรวจนับ / หมายเหตุ
                </label>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.logNote.max}
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="เช่น ตรวจนับสภาพปกติ สายไฟและบาร์โค้ดครบถ้วน"
                  className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingLog || !logNote.trim()}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  {submittingLog ? 'กำลังบันทึก...' : 'บันทึกรายการตรวจนับ'}
                </button>
              </div>
            </form>

            {logs.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                ยังไม่มีประวัติการตรวจนับเพิ่มเติมสำหรับครุภัณฑ์รายการนี้
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                {logs.map((log) => (
                  <li key={log.id} className="p-3.5 text-sm">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-medium text-slate-800">
                        {log.action}
                      </span>
                      <span className="font-mono-tabular">
                        {log.createdAtLabel}
                      </span>
                    </div>
                    <p className="text-slate-700 text-xs leading-relaxed">
                      {log.note}
                    </p>
                    <div className="text-[11px] text-slate-400 mt-1">
                      ผู้บันทึก: {log.inspectorName}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Danger Zone */}
          <section className="pt-4 border-t border-slate-200 no-print">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800"
              >
                <Trash2 className="w-3.5 h-3.5" />
                ลบรายการครุภัณฑ์นี้
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <span className="text-xs text-red-800 font-medium">
                  ยืนยันการลบข้อมูลครุภัณฑ์ {asset.assetCode} ใช่หรือไม่?
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="px-3 py-1 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800"
                  >
                    ยืนยันการลบ
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </aside>

      {/* Fullscreen Image Lightbox */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/90 flex items-center justify-center p-4 no-print"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            className="absolute top-4 right-4 p-2.5 text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            aria-label="ปิดภาพขยาย"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-5xl max-h-[90vh] w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={asset.imageUrl}
              alt={asset.name}
              referrerPolicy="no-referrer"
              className="max-h-[82vh] w-auto object-contain rounded-lg"
            />
            <p className="mt-3 text-sm text-slate-200 font-mono-tabular">
              {asset.assetCode} · {asset.name}
            </p>
          </div>
        </div>
      )}
    </>
  );
};
