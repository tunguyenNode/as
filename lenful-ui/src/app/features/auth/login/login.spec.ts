import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';

import { LoginComponent } from './login';

declare const vi: any;

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent, ReactiveFormsModule],
      providers: [provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have a form with default credentials', () => {
    expect(component.loginForm.get('email')?.value).toBe('tundfb@gmail.com');
    expect(component.loginForm.get('password')?.value).toBe('b01f67b390');
    expect(component.loginForm.valid).toBe(true);
  });

  it('should navigate to dashboard on valid submit', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    component.onSubmit();
    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard']);
  });

  it('should invalidate form if email is empty', () => {
    component.loginForm.get('email')?.setValue('');
    expect(component.loginForm.get('email')?.invalid).toBe(true);
    expect(component.loginForm.valid).toBe(false);
  });
});
