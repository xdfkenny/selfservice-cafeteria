export type DriverStatus = 'configured' | 'missing-config' | 'disabled'

export interface DriverCheck {
  id: string
  label: string
  kind: 'payment' | 'printer' | 'scanner' | 'camera' | 'audio'
  status: DriverStatus
  message: string
}

function truthy(value: string | undefined): boolean {
  return ['1', 'true', 'yes', 'on'].includes(String(value || '').trim().toLowerCase())
}

function hasValue(value: string | undefined): boolean {
  return Boolean(value && value.trim())
}

export function getDriverChecks(env: NodeJS.ProcessEnv): DriverCheck[] {
  const verifoneEnabled = truthy(env.VERIFONE_POS_ENABLED)
  const verifoneDriver = String(env.VERIFONE_POS_DRIVER || '').trim().toLowerCase()
  const verifoneHasPort = hasValue(env.VERIFONE_POS_PORT) || truthy(env.VERIFONE_POS_AUTOCONNECT)
  const printerEnabled = truthy(env.KIOSK_RECEIPT_PRINTER_ENABLED)
  const printerDriver = String(env.KIOSK_RECEIPT_PRINTER_DRIVER || '').trim().toLowerCase()
  const printerHasTarget = printerDriver === 'mock'
    || hasValue(env.KIOSK_RECEIPT_PRINTER_NAME)
    || hasValue(env.KIOSK_RECEIPT_PRINTER_PORT)
    || hasValue(env.KIOSK_RECEIPT_PRINTER_HOST)
    || hasValue(env.KIOSK_RECEIPT_PRINTER_OUTPUT_PATH)
    || hasValue(env.KIOSK_RECEIPT_PRINTER_COMMAND)

  return [
    {
      id: 'verifone-pos',
      label: 'Verifone POS card terminal',
      kind: 'payment',
      status: !verifoneEnabled
        ? 'disabled'
        : verifoneDriver === 'transbank-pos' && verifoneHasPort
          ? 'configured'
          : 'missing-config',
      message: !verifoneEnabled
        ? 'Disabled. Set VERIFONE_POS_ENABLED=true when the terminal is installed.'
        : verifoneDriver !== 'transbank-pos'
          ? 'Set VERIFONE_POS_DRIVER=transbank-pos for the Verifone/Transbank serial adapter.'
          : verifoneHasPort
            ? 'Configured for server-side EMV/NFC processing. Raw card data never enters the kiosk app.'
            : 'Set VERIFONE_POS_PORT or VERIFONE_POS_AUTOCONNECT=true.',
    },
    {
      id: 'receipt-printer',
      label: '80mm ESC/POS receipt printer',
      kind: 'printer',
      status: !printerEnabled
        ? 'disabled'
        : ['mock', 'file', 'tcp', 'command'].includes(printerDriver) && printerHasTarget
          ? 'configured'
          : 'missing-config',
      message: !printerEnabled
        ? 'Disabled. Enable when a thermal printer is connected.'
        : !['mock', 'file', 'tcp', 'command'].includes(printerDriver)
          ? 'Set KIOSK_RECEIPT_PRINTER_DRIVER to mock, file, tcp, or command.'
          : printerHasTarget
            ? 'Configured. The server can emit ESC/POS receipts through the selected transport.'
            : 'Set a printer target such as KIOSK_RECEIPT_PRINTER_HOST, OUTPUT_PATH, or COMMAND.',
    },
    {
      id: 'qr-scanner',
      label: '2D QR scanner',
      kind: 'scanner',
      status: truthy(env.KIOSK_QR_SCANNER_ENABLED) ? 'configured' : 'disabled',
      message: truthy(env.KIOSK_QR_SCANNER_ENABLED)
        ? 'Enabled. USB HID keyboard mode is preferred for kiosk coupons and loyalty codes.'
        : 'Disabled. Most USB HID scanners work without a native driver.',
    },
    {
      id: 'face-camera',
      label: 'Face recognition camera',
      kind: 'camera',
      status: truthy(env.KIOSK_FACE_CAMERA_ENABLED) ? 'configured' : 'disabled',
      message: truthy(env.KIOSK_FACE_CAMERA_ENABLED)
        ? 'Enabled. The Nuxt app handles opt-in face capture through the browser camera permission.'
        : 'Disabled. Face account flows can still be configured later.',
    },
  ]
}
