import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { UPLOADED_IMAGE_PRESETS } from '../data/initialAssets';
import {
  ASSET_CATEGORIES,
  ASSET_STATUSES,
  FIELD_LIMITS,
  type Asset,
  type AssetCategory,
  type AssetFormValues,
  type AssetStatus,
} from '../types/asset';
import { AssetImage } from './AssetImage';

interface AssetFormModalProps {
  open: boolean;
  editingAsset: Asset | null;
  defaultCategory?: AssetCategory | null;
  onClose: () => void;
  onSubmit: (values: AssetFormValues) => Promise<void>;
}

const DEFAULT_VALUES: AssetFormValues = {
  assetCode: '',
  name: '',
  category: 'นศ.-รด.-ซื้อ-ครุภัณฑ์สำนักงาน',
  brand: '',
  model: '',
  serialNumber: '',
  fiscalYear: '2569',
  location: '',
  custodian: '',
  status: 'พร้อมใช้งาน',
  imageUrl: UPLOADED_IMAGE_PRESETS[0].path,
  specs: '',
  notes: '',
  lastCheckedAt: new Date().toISOString().slice(0, 10),
};

export const AssetFormModal: React.FC<AssetFormModalProps> = ({
  open,
  editingAsset,
  defaultCategory,
  onClose,
  onSubmit,
}) => {
  const [values, setValues] = useState<AssetFormValues>(DEFAULT_VALUES);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (editingAsset) {
      setValues({
        assetCode: editingAsset.assetCode,
        name: editingAsset.name,
        category: editingAsset.category,
        brand: editingAsset.brand,
        model: editingAsset.model,
        serialNumber: editingAsset.serialNumber,
        fiscalYear: editingAsset.fiscalYear,
        location: editingAsset.location,
        custodian: editingAsset.custodian,
        status: editingAsset.status,
        imageUrl: editingAsset.imageUrl,
        specs: editingAsset.specs,
        notes: editingAsset.notes,
        lastCheckedAt: editingAsset.lastCheckedAt,
      });
    } else {
      setValues({
        ...DEFAULT_VALUES,
        category: defaultCategory || DEFAULT_VALUES.category,
        lastCheckedAt: new Date().toISOString().slice(0, 10),
      });
    }
  }, [open, editingAsset, defaultCategory]);

  if (!open) return null;

  const handleChange = <K extends keyof AssetFormValues>(
    field: K,
    val: AssetFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (values.assetCode.trim().length < FIELD_LIMITS.assetCode.min) {
      setErrorMsg('กรุณาระบุรหัสครุภัณฑ์อย่างน้อย 2 ตัวอักษร');
      return;
    }
    if (values.name.trim().length < FIELD_LIMITS.name.min) {
      setErrorMsg('กรุณาระบุชื่อครุภัณฑ์อย่างน้อย 2 ตัวอักษร');
      return;
    }
    if (!FIELD_LIMITS.fiscalYear.pattern.test(values.fiscalYear.trim())) {
      setErrorMsg('ปีงบประมาณต้องเป็นตัวเลข 4 หลัก (เช่น 2569)');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(values);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px] no-print">
      <div
        className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={
          editingAsset ? 'แก้ไขข้อมูลครุภัณฑ์' : 'ลงทะเบียนครุภัณฑ์ใหม่'
        }
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            {editingAsset ? 'แก้ไขข้อมูลครุภัณฑ์' : 'ลงทะเบียนครุภัณฑ์ใหม่'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {errorMsg}
            </div>
          )}

          {/* Uploaded Photo Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-2">
              เลือกรูปถ่ายจากไฟล์ที่อัปโหลด
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3">
              {UPLOADED_IMAGE_PRESETS.map((preset) => {
                const selected = values.imageUrl === preset.path;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleChange('imageUrl', preset.path)}
                    title={preset.label}
                    className={`relative rounded-lg overflow-hidden border transition-all aspect-[4/3] ${
                      selected
                        ? 'border-slate-900 ring-2 ring-slate-900/20'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <AssetImage
                      src={preset.path}
                      alt={preset.label}
                      className="w-full h-full"
                    />
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              maxLength={FIELD_LIMITS.imageUrl.max}
              value={values.imageUrl}
              onChange={(e) => handleChange('imageUrl', e.target.value)}
              placeholder="./assets/aistudio/... หรือ URL รูปภาพ"
              className="w-full h-9 px-3 text-xs font-mono-tabular bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                รหัสครุภัณฑ์ / บาร์โค้ด *
              </label>
              <input
                type="text"
                required
                minLength={FIELD_LIMITS.assetCode.min}
                maxLength={FIELD_LIMITS.assetCode.max}
                value={values.assetCode}
                onChange={(e) => handleChange('assetCode', e.target.value)}
                placeholder="เช่น CU 328026000842-0"
                className="w-full h-9 px-3 text-sm font-mono-tabular bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ปีงบประมาณ (4 หลัก) *
              </label>
              <input
                type="text"
                required
                maxLength={4}
                pattern="^[0-9]{4}$"
                value={values.fiscalYear}
                onChange={(e) => handleChange('fiscalYear', e.target.value)}
                placeholder="2569"
                className="w-full h-9 px-3 text-sm font-mono-tabular bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ชื่อครุภัณฑ์ / รายการ *
            </label>
            <input
              type="text"
              required
              minLength={FIELD_LIMITS.name.min}
              maxLength={FIELD_LIMITS.name.max}
              value={values.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="เช่น รีโมทนำเสนอไร้สาย Logitech R500s"
              className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                หมวดหมู่ *
              </label>
              <select
                value={values.category}
                onChange={(e) =>
                  handleChange('category', e.target.value as AssetCategory)
                }
                className="w-full h-9 px-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              >
                {ASSET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                สถานะ *
              </label>
              <select
                value={values.status}
                onChange={(e) =>
                  handleChange('status', e.target.value as AssetStatus)
                }
                className="w-full h-9 px-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              >
                {ASSET_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ยี่ห้อ *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.brand.max}
                value={values.brand}
                onChange={(e) => handleChange('brand', e.target.value)}
                placeholder="เช่น Brother, JBL"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                รุ่น (Model) *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.model.max}
                value={values.model}
                onChange={(e) => handleChange('model', e.target.value)}
                placeholder="เช่น JV1400, SPC149Z1"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Serial No. *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.serialNumber.max}
                value={values.serialNumber}
                onChange={(e) => handleChange('serialNumber', e.target.value)}
                placeholder="หมายเลขเครื่อง"
                className="w-full h-9 px-3 text-sm font-mono-tabular bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                สถานที่จัดเก็บ *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.location.max}
                value={values.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="อาคาร / ห้อง"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ผู้รับผิดชอบ *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.custodian.max}
                value={values.custodian}
                onChange={(e) => handleChange('custodian', e.target.value)}
                placeholder="ฝ่าย / ชื่อผู้ดูแล"
                className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                วันที่ตรวจนับล่าสุด *
              </label>
              <input
                type="date"
                required
                value={values.lastCheckedAt}
                onChange={(e) => handleChange('lastCheckedAt', e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono-tabular bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              คุณลักษณะเฉพาะ
            </label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.specs.max}
              value={values.specs}
              onChange={(e) => handleChange('specs', e.target.value)}
              placeholder="รายละเอียดสเปก กำลังไฟ อุปกรณ์ประกอบ..."
              className="w-full p-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              หมายเหตุ
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.notes.max}
              value={values.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="สติกเกอร์ QC, เงื่อนไขประกัน, หมายเหตุเพิ่มเติม"
              className="w-full h-9 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting
                ? 'กำลังบันทึก...'
                : editingAsset
                ? 'บันทึกการแก้ไข'
                : 'ลงทะเบียนครุภัณฑ์'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
