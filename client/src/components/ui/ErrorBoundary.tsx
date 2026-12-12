import { Component, ErrorInfo, ReactNode } from "react";
import { ShieldAlert, RefreshCw } from "lucide-react";
import { Button } from "./Button";

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || "An unexpected workstation execution error occurred.",
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    if (process.env.NODE_ENV === "development") {
      // Diagnostic logging in development mode only
      console.error("[Life Link Clinical Error Boundary Caught]", error, errorInfo);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          aria-live="assertive"
          className="p-8 max-w-xl mx-auto my-12 rounded-lg border border-arterial-crimson/40 bg-chamber text-primary-text space-y-4 font-mono text-xs select-none"
        >
          <div className="flex items-center gap-2 text-arterial-crimson font-bold text-sm">
            <ShieldAlert className="w-5 h-5" />
            <span>{this.props.fallbackTitle || "WORKSTATION EXECUTION ANOMALY"}</span>
          </div>
          <p className="font-body text-secondary-text text-sm leading-relaxed">
            {this.props.fallbackMessage ||
              "The clinical workstation encountered a render boundary fault. Diagnostic recovery telemetry has been initiated."}
          </p>
          <div className="pt-2 flex gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={this.handleReset}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Reset Workstation View
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
