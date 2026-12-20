import {
  CapacitorBarcodeScanner,
  CapacitorBarcodeScannerAndroidScanningLibrary,
  CapacitorBarcodeScannerCameraDirection,
  CapacitorBarcodeScannerScanOrientation,
  CapacitorBarcodeScannerTypeHintALLOption,
} from '@capacitor/barcode-scanner';

export async function scanBarcode(): Promise<string | null> {
  try {
    const result = await CapacitorBarcodeScanner.scanBarcode({
      // Scan all formats (or use CapacitorBarcodeScannerTypeHint.QR_CODE, EAN_13, etc.)
      hint: CapacitorBarcodeScannerTypeHintALLOption.ALL,
      scanInstructions: 'Align the barcode within the frame',
      cameraDirection: CapacitorBarcodeScannerCameraDirection.BACK,
      scanOrientation: CapacitorBarcodeScannerScanOrientation.PORTRAIT,
      android: {
        // MLKIT or ZXING (ZXING supports additional formats like MAXICODE and RSS)
        scanningLibrary: CapacitorBarcodeScannerAndroidScanningLibrary.MLKIT,
      },
      web: {
        showCameraSelection: true,
        scannerFPS: 30,
      },
    });

    return result.ScanResult;
  } catch (error) {
    console.error('Scan canceled or failed:', error);
    return null;
  }
}
