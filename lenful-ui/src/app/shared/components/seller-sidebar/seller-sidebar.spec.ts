import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { SellerSidebar } from './seller-sidebar';

describe('SellerSidebar', () => {
  let component: SellerSidebar;
  let fixture: ComponentFixture<SellerSidebar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SellerSidebar],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(SellerSidebar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
