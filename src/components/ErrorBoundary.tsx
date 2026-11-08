import React from 'react';

interface Props {
  children: React.ReactNode;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  info: React.ErrorInfo | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
    this.setState({ info: errorInfo });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, info: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0B0D12] p-4" role="alert">
          <div className="bg-[#151A24] rounded-3xl border border-[#2A3344] shadow-2xl p-8 max-w-md w-full text-center">
            <div className="text-red-400 mb-4 text-5xl">⚠️</div>
            <h2 className="text-2xl font-extrabold text-[#F3F6FC] mb-2">Terjadi Kesalahan</h2>
            <p className="text-sm text-[#A5B0C3] mb-6">
              Halaman mengalami error dan tidak dapat ditampilkan. Silakan coba lagi.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={this.handleRetry}
                className="px-5 py-2.5 bg-[#3B82F6] text-white rounded-xl hover:bg-[#2563EB] text-sm font-semibold transition-colors shadow-lg shadow-blue-900/20"
              >
                Coba Lagi
              </button>
              <button
                onClick={() => window.location.href = '/login'}
                className="px-5 py-2.5 bg-[#10141D] text-[#A5B0C3] border border-[#2A3344] rounded-xl hover:bg-[#1B2230] hover:text-[#F3F6FC] text-sm font-medium transition-colors"
              >
                Kembali ke Login
              </button>
            </div>
            <p className="mt-4 text-xs text-[#6B7B8C]">Jika masalah berlanjut, coba muat ulang halaman.</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
