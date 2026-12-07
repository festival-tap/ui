import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { TapListComponent } from './tap-list.component';

describe('TapList', () => {
  let component: TapListComponent;
  let fixture: ComponentFixture<TapListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TapListComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(TapListComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
