import React, { Component, ErrorInfo, ReactNode } from "react";

interface FileUploadErrorBoundaryProps {
  children: ReactNode;
  fallbackMessage?: string;
}

interface FileUploadErrorBoundaryState {
  hasError: boolean;
}

class FileUploadErrorBoundary extends Component<
  FileUploadErrorBoundaryProps,
  FileUploadErrorBoundaryState
> {
  constructor(props: FileUploadErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): FileUploadErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("FileUploadErrorBoundary caught an error:", error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "1rem", textAlign: "center" }}>
          <p>{this.props.fallbackMessage || "Something went wrong"}</p>
          <button type="button" onClick={this.handleRetry}>
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default FileUploadErrorBoundary;
