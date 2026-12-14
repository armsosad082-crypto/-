import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Cloud,
  Download,
  ExternalLink,
  LayoutGrid,
  LogIn,
  LogOut,
  Plus,
  Search,
  Table as TableIcon,
  UploadCloud,
} from 'lucide-react';
import { AssetDetailDrawer } from './components/AssetDetailDrawer';
import { AssetFormModal } from './components/AssetFormModal';
import { AssetImage } from './components/AssetImage';
import { useAssetRegistry } from './components/FirebaseProvider';
import { StatusText } from './components/StatusText';
import {
  ASSET_CATEGORIES,
  ASSET_STATUSES,
  type Asset,
  type AssetCategory,
  type AssetFormValues,
  type AssetStatus,
} from './types/asset';

type ActiveTab = 'gallery' | 'table' | 'audit' | 'summary';

function exportAssetsToCsv(assets: Asset[]) {
  const headers = [
    'รหัสครุภัณฑ์',
    'ชื่อครุภัณฑ์',
    'หมวดหมู่',
    'ยี่ห้อ',
    'รุ่น',
    'Serial Number',
    'ปีงบประมาณ',
    'สถานที่จัดเก็บ',
    'ผู้รับผิดชอบ',
    'สถานะ',
    'วันที่ตรวจนับล่าสุด',
    'คุณลักษณะเฉพาะ',
    'หมายเหตุ',
  ];

  const escapeCell = (val: string) =>
    `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = assets.map((a) =>
    [
      a.assetCode,
      a.name,
      a.category,
      a.brand,
      a.model,
      a.serialNumber,
      a.fiscalYear,
      a.location,
      a.custodian,
      a.status,
      a.lastCheckedAt,
      a.specs,
      a.notes,
    ]
      .map(escapeCell)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCell).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ทะเบียนครุภัณฑ์_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function App() {
  const {
    user,
    authReady,
    isSyncing,
    syncError,
    assets,
    isCloudMode,
    hasCloudSeeded,
    signInWithGoogle,
    signOutUser,
    seedInitialAssets,
    createAsset,
    updateAsset,
    quickUpdateStatus,
  } = useAssetRegistry();

  const [activeTab, setActiveTab] = useState<ActiveTab>('gallery');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ทั้งหมด' | AssetCategory>('ทั้งหมด');
  const [selectedStatus, setSelectedStatus] = useState<'ทั้งหมด' | AssetStatus>('ทั้งหมด');
  const [selectedFiscalYear, setSelectedFiscalYear] = useState<'ทั้งหมด' | string>('ทั้งหมด');
  const [selectedCustodian, setSelectedCustodian] = useState<'ทั้งหมด' | string>('ทั้งหมด');

  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [defaultFormCategory, setDefaultFormCategory] = useState<AssetCategory | null>(null);
  const [summaryQuery, setSummaryQuery] = useState('');
  const [summaryOnlyPopulated, setSummaryOnlyPopulated] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const selectedAsset = useMemo(
    () => assets.find((a) => a.id === selectedAssetId) || null,
    [assets, selectedAssetId]
  );

  const fiscalYearOptions = useMemo(() => {
    const years = Array.from(
      new Set(assets.map((a) => a.fiscalYear).filter(Boolean))
    );
    return years.sort((a, b) => b.localeCompare(a));
  }, [assets]);

  const custodianOptions = useMemo(() => {
    const units = Array.from(
      new Set(assets.map((a) => a.custodian).filter(Boolean))
    );
    return units.sort((a, b) => a.localeCompare(b, 'th'));
  }, [assets]);

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((item) => {
      if (selectedCategory !== 'ทั้งหมด' && item.category !== selectedCategory) {
        return false;
      }
      if (selectedStatus !== 'ทั้งหมด' && item.status !== selectedStatus) {
        return false;
      }
      if (selectedFiscalYear !== 'ทั้งหมด' && item.fiscalYear !== selectedFiscalYear) {
        return false;
      }
      if (selectedCustodian !== 'ทั้งหมด' && item.custodian !== selectedCustodian) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        item.assetCode,
        item.name,
        item.brand,
        item.model,
        item.serialNumber,
        item.location,
        item.custodian,
        item.fiscalYear,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [
    assets,
    searchQuery,
    selectedCategory,
    selectedStatus,
    selectedFiscalYear,
    selectedCustodian,
  ]);

  const metrics = useMemo(() => {
    const total = assets.length;
    const ready = assets.filter((a) => a.status === 'พร้อมใช้งาน').length;
    const attention = assets.filter(
      (a) =>
        a.status === 'กำลังถูกยืม' ||
        a.status === 'อยู่ระหว่างซ่อมบำรุง' ||
        a.status === 'ชำรุด / รอจำหน่าย'
    ).length;
    const categoriesCount = new Set(assets.map((a) => a.category)).size;
    return { total, ready, attention, categoriesCount };
  }, [assets]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; ready: number; locations: Set<string> }>();
    for (const cat of ASSET_CATEGORIES) {
      map.set(cat, { count: 0, ready: 0, locations: new Set<string>() });
    }
    for (const item of assets) {
      const prev = map.get(item.category) || {
        count: 0,
        ready: 0,
        locations: new Set<string>(),
      };
      prev.count += 1;
      if (item.status === 'พร้อมใช้งาน') prev.ready += 1;
      prev.locations.add(item.location);
      map.set(item.category, prev);
    }
    return Array.from(map.entries()).map(([category, info], index) => ({
      index: index + 1,
      category,
      count: info.count,
      ready: info.ready,
      locations: Array.from(info.locations),
    }));
  }, [assets]);

  const filteredCategoryBreakdown = useMemo(() => {
    const q = summaryQuery.trim().toLowerCase();
    return categoryBreakdown.filter((row) => {
      if (summaryOnlyPopulated && row.count === 0) return false;
      if (!q) return true;
      return row.category.toLowerCase().includes(q);
    });
  }, [categoryBreakdown, summaryQuery, summaryOnlyPopulated]);

  const handleOpenCreate = (presetCategory?: AssetCategory) => {
    setEditingAsset(null);
    setDefaultFormCategory(presetCategory || null);
    setFormOpen(true);
  };

  const handleOpenEdit = (asset: Asset) => {
    setEditingAsset(asset);
    setDefaultFormCategory(null);
    setFormOpen(true);
  };

  const handleFormSubmit = async (values: AssetFormValues) => {
    if (editingAsset) {
      await updateAsset(editingAsset.id, values);
    } else {
      const createdId = await createAsset(values);
      setSelectedAssetId(createdId);
    }
  };

  const handleSeedCloud = async () => {
    setSeeding(true);
    try {
      await seedInitialAssets();
    } finally {
      setSeeding(false);
    }
  };

  const navItems: Array<{ key: ActiveTab; label: string }> = [
    { key: 'gallery', label: 'รูปภาพครุภัณฑ์' },
    { key: 'table', label: 'ทะเบียนครุภัณฑ์' },
    { key: 'audit', label: 'ตรวจนับครุภัณฑ์ประจำปี' },
    { key: 'summary', label: 'หมวดหมู่ครุภัณฑ์' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className="flex items-center gap-3 text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left min-w-0"
          >
            <img
              src="./assets/aistudio/1797231819817_d05eaffa.jpg"
              alt="โลโก้คณะนิเทศศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย"
              referrerPolicy="no-referrer"
              className="h-8 sm:h-9 w-auto object-contain shrink-0"
            />
            <span className="hidden sm:block h-5 w-px bg-slate-200 shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[180px] sm:max-w-none">
              ระบบฐานข้อมูลครุภัณฑ์ คณะนิเทศศาสตร์
            </span>
          </button>

          <nav
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
            aria-label="เมนูหลัก"
          >
            {navItems.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-slate-900 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleOpenCreate()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              เพิ่มครุภัณฑ์
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Tab Strip */}
        <div className="lg:hidden border-t border-slate-100 px-4 flex items-center gap-4 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`py-2.5 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 no-print">
        {/* Page Heading + Cloud Sync Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">
              คลังข้อมูลพัสดุและครุภัณฑ์ประจำหน่วยงาน · ปีงบประมาณ 2569
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
              ทะเบียนรวบรวมข้อมูลครุภัณฑ์และภาพถ่ายจริง
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {authReady && isCloudMode ? (
              <>
                {!hasCloudSeeded && (
                  <button
                    type="button"
                    onClick={handleSeedCloud}
                    disabled={seeding}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-900 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    {seeding
                      ? 'กำลังนำเข้า...'
                      : 'นำเข้าชุดภาพถ่าย 6 รายการเข้าคลาวด์'}
                  </button>
                )}
                <div className="inline-flex items-center gap-2 px-3 py-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg">
                  <Cloud className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span className="truncate max-w-[180px]">{user?.email}</span>
                </div>
                <button
                  type="button"
                  onClick={signOutUser}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  ออกจากระบบ
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                เข้าสู่ระบบ Google เพื่อซิงก์คลาวด์
              </button>
            )}

            <button
              type="button"
              onClick={() => exportAssetsToCsv(filteredAssets)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              ส่งออก CSV
            </button>
          </div>
        </div>

        {syncError && (
          <div className="p-3.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl">
            {syncError}
          </div>
        )}

        {/* 4-Column Summary Strip */}
        <section
          className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 divide-x-0 sm:divide-x divide-slate-200"
          aria-label="สรุปสถานะครุภัณฑ์"
        >
          <div className="p-5">
            <div className="text-xs text-slate-500 mb-1">ครุภัณฑ์ทั้งหมด</div>
            <div className="text-2xl font-semibold text-slate-900 tabular-nums">
              {metrics.total} รายการ
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs text-slate-500 mb-1">พร้อมใช้งาน</div>
            <div className="text-2xl font-semibold text-emerald-700 tabular-nums">
              {metrics.ready} รายการ
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs text-slate-500 mb-1">
              กำลังยืม / ซ่อมบำรุง / ชำรุด
            </div>
            <div className="text-2xl font-semibold text-slate-900 tabular-nums">
              {metrics.attention} รายการ
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs text-slate-500 mb-1">หมวดหมู่ที่มีรายการ</div>
            <div className="text-2xl font-semibold text-slate-900 tabular-nums">
              {metrics.categoriesCount} / {ASSET_CATEGORIES.length} หมวด
            </div>
          </div>
        </section>

        {/* Filter & Search Toolbar */}
        {(activeTab === 'gallery' || activeTab === 'table') && (
          <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-col xl:flex-row xl:items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหารหัสครุภัณฑ์ (เช่น CU 328026...), ชื่ออุปกรณ์, ยี่ห้อ, รุ่น, Serial หรือสถานที่..."
                  className="w-full h-10 pl-9 pr-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-900"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  aria-label="กรองตามปีงบประมาณ"
                  value={selectedFiscalYear}
                  onChange={(e) => setSelectedFiscalYear(e.target.value)}
                  className="h-10 px-3 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-slate-900 font-mono-tabular"
                >
                  <option value="ทั้งหมด">ปีงบประมาณ: ทั้งหมด</option>
                  {fiscalYearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      ปีงบประมาณ {yr}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="กรองตามหน่วยงาน"
                  value={selectedCustodian}
                  onChange={(e) => setSelectedCustodian(e.target.value)}
                  className="h-10 px-3 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-slate-900 max-w-[220px]"
                >
                  <option value="ทั้งหมด">หน่วยงาน: ทั้งหมด</option>
                  {custodianOptions.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="กรองตามสถานะ"
                  value={selectedStatus}
                  onChange={(e) =>
                    setSelectedStatus(
                      e.target.value as 'ทั้งหมด' | AssetStatus
                    )
                  }
                  className="h-10 px-3 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-slate-900"
                >
                  <option value="ทั้งหมด">สถานะ: ทั้งหมด</option>
                  {ASSET_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <div
                  className="flex items-center p-1 bg-slate-100 rounded-lg"
                  role="group"
                  aria-label="รูปแบบการแสดงผล"
                >
                  <button
                    type="button"
                    onClick={() => setActiveTab('gallery')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      activeTab === 'gallery'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    การ์ดภาพ
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('table')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      activeTab === 'table'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <TableIcon className="w-3.5 h-3.5" />
                    ตาราง
                  </button>
                </div>
              </div>
            </div>

            {/* Category Segmented Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategory('ทั้งหมด')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === 'ทั้งหมด'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                ทั้งหมด ({assets.length})
              </button>
              {ASSET_CATEGORIES.map((cat) => {
                const count = assets.filter((a) => a.category === cat).length;
                if (count === 0) return null;
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Loading State */}
        {isSyncing && assets.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-100" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-32 bg-slate-100 rounded" />
                  <div className="h-4 w-48 bg-slate-100 rounded" />
                  <div className="h-3 w-40 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredAssets.length === 0 &&
          (activeTab === 'gallery' || activeTab === 'table') ? (
          /* Empty State */
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              ไม่พบครุภัณฑ์ที่ตรงกับเงื่อนไขการค้นหา
            </h2>
            <p className="text-sm text-slate-500 mb-5">
              ลองล้างตัวกรองหรือลงทะเบียนครุภัณฑ์รายการใหม่เข้าสู่คลังข้อมูล
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('ทั้งหมด');
                  setSelectedStatus('ทั้งหมด');
                  setSelectedFiscalYear('ทั้งหมด');
                  setSelectedCustodian('ทั้งหมด');
                }}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                ล้างตัวกรอง
              </button>
              <button
                type="button"
                onClick={() => handleOpenCreate()}
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                เพิ่มครุภัณฑ์ใหม่
              </button>
            </div>
          </div>
        ) : null}

        {/* VIEW 1: VISUAL PHOTO GALLERY */}
        {activeTab === 'gallery' && filteredAssets.length > 0 && (
          <section
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
            aria-label="รายการภาพถ่ายครุภัณฑ์"
          >
            {filteredAssets.map((item) => (
              <article
                key={item.id}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setSelectedAssetId(item.id)}
                  className="text-left flex-1 flex flex-col focus:outline-none"
                >
                  <div className="aspect-[4/3] w-full bg-slate-100 border-b border-slate-100 overflow-hidden">
                    <AssetImage
                      src={item.imageUrl}
                      alt={`${item.name} (${item.assetCode})`}
                      className="w-full h-full"
                      imgClassName="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-mono-tabular mb-1.5">
                        <span>{item.assetCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>ปี {item.fiscalYear}</span>
                      </div>

                      <h2 className="text-base font-semibold text-slate-900 leading-snug line-clamp-2 mb-1.5">
                        {item.name}
                      </h2>

                      <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
                        <span>{item.brand}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.model}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                      <StatusText status={item.status} />
                      <span className="text-xs text-slate-500 truncate max-w-[160px]">
                        {item.location}
                      </span>
                    </div>
                  </div>
                </button>
              </article>
            ))}
          </section>
        )}

        {/* VIEW 2: HIGH-DENSITY DATA TABLE */}
        {activeTab === 'table' && filteredAssets.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 w-16">รูป</th>
                    <th className="py-3 px-4">รหัสครุภัณฑ์</th>
                    <th className="py-3 px-4">รายการครุภัณฑ์</th>
                    <th className="py-3 px-4">หมวดหมู่</th>
                    <th className="py-3 px-4">ยี่ห้อ / รุ่น</th>
                    <th className="py-3 px-4">สถานที่จัดเก็บ</th>
                    <th className="py-3 px-4">สถานะ</th>
                    <th className="py-3 px-4 text-right">ตรวจนับล่าสุด</th>
                    <th className="py-3 px-4 text-right">รายละเอียด</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredAssets.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedAssetId(item.id)}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <div className="w-12 h-9 rounded-md overflow-hidden border border-slate-200 bg-slate-100">
                          <AssetImage
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-full h-full"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono-tabular text-xs font-medium text-slate-900 whitespace-nowrap">
                        {item.assetCode}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900 max-w-[240px] truncate">
                        {item.name}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {item.brand} {item.model}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 max-w-[180px] truncate">
                        {item.location}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusText status={item.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                        {item.lastCheckedAt}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAssetId(item.id);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-950 whitespace-nowrap"
                        >
                          เปิดดู
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* VIEW 3: ANNUAL AUDIT CHECKLIST */}
        {activeTab === 'audit' && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  รายการตรวจนับครุภัณฑ์ประจำปี 2569
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  กดยืนยันตรวจนับเพื่ออัปเดตวันที่ตรวจล่าสุดและบันทึกประวัติการตรวจสอบ
                </p>
              </div>
              <div className="text-xs font-mono-tabular text-slate-600">
                ทั้งหมด {assets.length} รายการ
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {assets.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-12 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                      <AssetImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-mono-tabular">
                        <span>{item.assetCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>S/N {item.serialNumber}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedAssetId(item.id)}
                        className="text-sm font-semibold text-slate-900 hover:underline truncate block max-w-full text-left"
                      >
                        {item.name}
                      </button>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-0.5">
                        <span>{item.location}</span>
                        <span aria-hidden="true">·</span>
                        <span>ตรวจล่าสุด {item.lastCheckedAt}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <StatusText status={item.status} />
                    <button
                      type="button"
                      onClick={() =>
                        quickUpdateStatus(
                          item,
                          'พร้อมใช้งาน',
                          'ยืนยันตรวจนับประจำปี สภาพพร้อมใช้งาน'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
                    >
                      <CheckSquare className="w-3.5 h-3.5 text-emerald-700" />
                      ยืนยันตรวจนับ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* VIEW 4: CATEGORY & LOCATION SUMMARY */}
        {activeTab === 'summary' && (
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  หมวดครุภัณฑ์ทั้งหมด ({ASSET_CATEGORIES.length} หมวด)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  บัญชีรหัสหมวดครุภัณฑ์และสินทรัพย์ คณะนิเทศศาสตร์ · มีรายการลงทะเบียนแล้ว{' '}
                  {metrics.categoriesCount} หมวด
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={summaryQuery}
                    onChange={(e) => setSummaryQuery(e.target.value)}
                    placeholder="ค้นหาชื่อหมวดครุภัณฑ์..."
                    className="w-full sm:w-64 h-9 pl-9 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-900"
                  />
                </div>

                <div className="flex items-center p-1 bg-slate-100 rounded-lg shrink-0">
                  <button
                    type="button"
                    onClick={() => setSummaryOnlyPopulated(false)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      !summaryOnlyPopulated
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ทั้งหมด ({ASSET_CATEGORIES.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryOnlyPopulated(true)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      summaryOnlyPopulated
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ที่มีรายการ ({metrics.categoriesCount})
                  </button>
                </div>
              </div>
            </div>

            {filteredCategoryBreakdown.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                ไม่พบหมวดครุภัณฑ์ที่ตรงกับคำค้นหา
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4 w-16">ลำดับ</th>
                      <th className="py-3 px-4">รหัส / ชื่อหมวดครุภัณฑ์</th>
                      <th className="py-3 px-4 text-right">จำนวนทั้งหมด</th>
                      <th className="py-3 px-4 text-right">พร้อมใช้งาน</th>
                      <th className="py-3 px-4">สถานที่จัดเก็บ</th>
                      <th className="py-3 px-4 text-right">ดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredCategoryBreakdown.map((group) => (
                      <tr
                        key={group.category}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono-tabular text-xs text-slate-500">
                          {String(group.index).padStart(2, '0')}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {group.category}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-xs font-semibold text-slate-900">
                          {group.count}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono-tabular text-xs text-emerald-700">
                          {group.ready}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-500 max-w-[260px] truncate">
                          {group.locations.length > 0
                            ? group.locations.join(', ')
                            : '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            {group.count > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCategory(group.category as AssetCategory);
                                  setActiveTab('gallery');
                                }}
                                className="text-xs font-medium text-slate-900 hover:underline"
                              >
                                ดูรายการ →
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenCreate(group.category)}
                              className="text-xs font-medium text-slate-600 hover:text-slate-900"
                            >
                              + เพิ่มรายการ
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>ระบบฐานข้อมูลครุภัณฑ์ คณะนิเทศศาสตร์</span>
          <span className="font-mono-tabular">
            แสดงผลข้อมูลครุภัณฑ์ {assets.length} รายการ · ปีงบประมาณ 2569
          </span>
        </div>
      </footer>

      <AssetDetailDrawer
        asset={selectedAsset}
        onClose={() => setSelectedAssetId(null)}
        onEdit={(asset) => {
          setSelectedAssetId(null);
          handleOpenEdit(asset);
        }}
      />

      <AssetFormModal
        open={formOpen}
        editingAsset={editingAsset}
        defaultCategory={defaultFormCategory}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />
    </div>
  );
}

export default App;
