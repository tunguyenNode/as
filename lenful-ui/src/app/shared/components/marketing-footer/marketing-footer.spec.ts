import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MarketingFooter } from './marketing-footer';

describe('MarketingFooter', () => {
  let component: MarketingFooter;
  let fixture: ComponentFixture<MarketingFooter>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MarketingFooter],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(MarketingFooter);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
