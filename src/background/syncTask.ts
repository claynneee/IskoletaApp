import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import { syncLast24Hours } from '@features/sync/syncController';
import { storageService } from '@services/storageService';

const SYNC_TASK = 'health-sync-task';

TaskManager.defineTask(SYNC_TASK, async () => {
  try {
    // Retrieve user session from storage
    const session = await storageService.getUserSession();
    if (!session?.userId) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    const userId = session.userId;
    const userType = session.userType || 'student';

    await syncLast24Hours(userId, userType);
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (err) {
    console.error('[BackgroundSync] Error:', err);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerBackgroundSync(userId: string, userType: string = 'student') {
  // Note: TaskManager.defineTask already defines the task above
  // BackgroundFetch.registerTaskAsync registers it with the system
  if (!(await TaskManager.isTaskRegisteredAsync(SYNC_TASK))) {
    await BackgroundFetch.registerTaskAsync(SYNC_TASK, {
      minimumInterval: 6 * 60 * 60, // 6 hours
      stopOnTerminate: false,
      startOnBoot: true
    });
  }
  // Note: Task data (userId, userType) would need to be stored in AsyncStorage
  // and retrieved in the task handler, as expo-background-fetch doesn't support
  // passing custom data directly to the task
}

export async function unregisterBackgroundSync() {
  if (await TaskManager.isTaskRegisteredAsync(SYNC_TASK)) {
    await BackgroundFetch.unregisterTaskAsync(SYNC_TASK);
  }
}
