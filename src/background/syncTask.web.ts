export async function registerBackgroundSync(userId: string) {
  // No-op on web platform
  console.log('[Web] Background sync is not available on web platform');
}

export async function unregisterBackgroundSync() {
  // No-op on web platform
  console.log('[Web] Unregistering background sync (no-op on web)');
}
