export const APK_URL = './StudyFlow.apk'

export function isNativeApp() {
  return typeof window !== 'undefined' && Boolean(window.Capacitor?.isNativePlatform?.())
}

export function isAndroidDevice() {
  if (typeof navigator === 'undefined') return false
  return /android/i.test(navigator.userAgent)
}

export function shouldShowAndroidInstall() {
  return !isNativeApp()
}
