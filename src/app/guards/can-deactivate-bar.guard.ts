import { CanDeactivateFn } from '@angular/router';
import { inject } from '@angular/core';
import { OpenTapTrackerService } from '../core/services/open-tap-tracker.service';
import { CloseAllTapsService } from '../core/services/close-all-taps.service';
import { ConfirmModalService } from '../shared/confirm-modal/confirm-modal.service';

export const canDeactivateBar: CanDeactivateFn<unknown> = async () => {
  const tracker = inject(OpenTapTrackerService);
  const closer = inject(CloseAllTapsService);
  const modal = inject(ConfirmModalService);

  if (tracker.hasOpenTaps()) {
    const confirmed = await modal.open({
      title: 'Leave bar?',
      message: 'You have open taps. Close them before leaving?',
      confirmButtonText: 'Close & Leave',
      cancelButtonText: 'Stay'
    });
    if (confirmed) {
      const openTapIds = tracker.getOpenTapIds();
      await closer.closeAllTaps(openTapIds);
    }
    return confirmed;
  }
  return true;
};
