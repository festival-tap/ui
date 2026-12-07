import { Injectable, ApplicationRef, createComponent, EnvironmentInjector } from '@angular/core';
import { ConfirmModalComponent } from './confirm-modal.component';

@Injectable({
  providedIn: 'root'
})
export class ConfirmModalService {
  private modalComponent: ConfirmModalComponent | null = null;

  constructor(private appRef: ApplicationRef, private injector: EnvironmentInjector) {}

  async open(options: {
    title?: string;
    message: string;
    confirmButtonText?: string;
    cancelButtonText?: string;
  }): Promise<boolean> {
    // If a modal is already open, close it first (should not happen)
    if (this.modalComponent) {
      this.modalComponent.cancel();
      this.modalComponent = null;
    }

    // Dynamically create the modal component
    const componentRef = createComponent(ConfirmModalComponent, {
      environmentInjector: this.injector,
    });

    // Set inputs
    componentRef.instance.title = options.title || 'Confirm';
    componentRef.instance.message = options.message;
    componentRef.instance.confirmButtonText = options.confirmButtonText || 'OK';
    componentRef.instance.cancelButtonText = options.cancelButtonText || 'Cancel';

    // Attach to DOM
    document.body.appendChild(componentRef.location.nativeElement);
    this.appRef.attachView(componentRef.hostView);

    this.modalComponent = componentRef.instance;

    const result = await componentRef.instance.show();

    // Clean up
    componentRef.destroy();
    this.modalComponent = null;

    return result;
  }
}
