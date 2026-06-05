export interface BubuDesktopBridge {
  platform: string
  getWorkspaceValue<T = unknown>(key: string): Promise<T | undefined>
  setWorkspaceValue(key: string, value: unknown): Promise<boolean>
  openCoursewareFile(): Promise<{ filePath: string; fileName: string; ext: string; size: number } | null>
  openMediaFile(mediaType: 'image' | 'audio' | 'video'): Promise<{ filePath: string; fileName: string; ext: string; size: number } | null>
  readFileBytes(filePath: string): Promise<Uint8Array | ArrayBuffer | { data: number[] }>
  officeToPdf(filePath: string): Promise<{ pdfPath: string; bytes: Uint8Array | ArrayBuffer | { data: number[] } }>
  saveClassSnapshot(defaultName?: string): Promise<{ filePath: string } | null>
  exportCoursewareFile(defaultName?: string): Promise<{ filePath: string } | null>
  printCurrentWindow(): Promise<boolean>
  getOfficeIntegrationStatus(): Promise<{
    status: string
    boundary: string
    supportedNow: string[]
  }>
  debugCapture(name?: string): Promise<string | null>
}

declare global {
  interface Window {
    bubuDesktop?: BubuDesktopBridge
  }
}

export {}
