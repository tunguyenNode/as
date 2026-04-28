import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Sku } from './sku';

describe('Sku', () => {
  let component: Sku;
  let fixture: ComponentFixture<Sku>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sku],
    }).compileComponents();

    fixture = TestBed.createComponent(Sku);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
