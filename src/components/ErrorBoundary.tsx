import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบข้อมูล',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8">
            <div className="flex items-center gap-3 text-red-700 mb-3">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="text-lg font-semibold text-slate-900">
                ไม่สามารถดำเนินการต่อได้
              </h1>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              ระบบตรวจพบข้อผิดพลาดระหว่างการเข้าถึงหรือบันทึกข้อมูลครุภัณฑ์
              กรุณาลองโหลดหน้าใหม่หรือตรวจสอบสิทธิ์การเข้าใช้งานบัญชี Google ของคุณ
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 mb-6 text-xs text-slate-600 font-mono break-all max-h-32 overflow-auto">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              กลับสู่หน้าหลัก
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
