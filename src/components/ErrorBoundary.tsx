import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F6F5F0] dark:bg-[#080D0B] flex items-center justify-center p-6 text-center"
        >
          <div className="max-w-md w-full bg-white dark:bg-[#15201B] border border-[#E5E2D8] dark:border-[#24352D] rounded-2xl p-6 space-y-3 shadow-sm">
            <h2 className="text-lg font-bold text-[#123D30] dark:text-[#D9B96E]">
              تعذر إتمام العملية
            </h2>
            <p className="text-xs text-[#4B5852] dark:text-[#9CB0A6] leading-relaxed">
              حدث خطأ في الاتصال أو الصلاحيات أثناء حفظ البيانات. يرجى إعادة تحميل التطبيق والمحاولة مرة أخرى.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#123D30] dark:bg-[#D9B96E] text-white dark:text-[#0E1512] text-xs font-bold cursor-pointer"
            >
              إعادة تحميل التطبيق
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
