import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Wrench,
} from 'lucide-react';
import type { AssetStatus } from '../types/asset';

interface StatusTextProps {
  status: AssetStatus;
}

export const StatusText: React.FC<StatusTextProps> = ({ status }) => {
  switch (status) {
    case 'พร้อมใช้งาน':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{status}</span>
        </span>
      );
    case 'กำลังถูกยืม':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{status}</span>
        </span>
      );
    case 'อยู่ระหว่างซ่อมบำรุง':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
          <Wrench className="w-3.5 h-3.5 shrink-0" />
          <span>{status}</span>
        </span>
      );
    case 'ชำรุด / รอจำหน่าย':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{status}</span>
        </span>
      );
  }
};
