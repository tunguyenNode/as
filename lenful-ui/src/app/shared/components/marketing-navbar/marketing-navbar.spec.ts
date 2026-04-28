import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MarketingNavbar } from './marketing-navbar';

describe('MarketingNavbar', () => {
  let component: MarketingNavbar;
  let fixture: ComponentFixture<MarketingNavbar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MarketingNavbar],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(MarketingNavbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
