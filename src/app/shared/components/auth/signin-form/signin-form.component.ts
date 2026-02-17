import { Component, signal, computed, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { LabelComponent } from '../../form/label/label.component';
import { CheckboxComponent } from '../../form/input/checkbox.component';
import { ButtonComponent } from '../../ui/button/button.component';
import { InputFieldComponent } from '../../form/input/input-field.component';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-signin-form',
  imports: [
    LabelComponent,
    CheckboxComponent,
    ButtonComponent,
    InputFieldComponent,
    RouterModule,
  ],
  templateUrl: './signin-form.component.html',
  styles: ``
})
export class SigninFormComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  showPassword = false;
  isChecked = false;

  // Signal Forms
  email = signal('');
  password = signal('');
  isSubmitting = signal(false);
  serverError = signal('');

  // Computed validations
  emailError = computed(() => {
    const val = this.email();
    if (!val) return '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(val) ? '' : 'Enter a valid email address';
  });

  passwordError = computed(() => {
    const val = this.password();
    if (!val) return '';
    return val.length >= 6 ? '' : 'Password must be at least 6 characters';
  });

  isFormValid = computed(
    () =>
      !!this.email() &&
      !!this.password() &&
      !this.emailError() &&
      !this.passwordError()
  );

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  onSignIn() {
    if (!this.isFormValid() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.serverError.set('');

    this.authService
      .login({ email: this.email(), password: this.password() })
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.router.navigate(['/']);
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.serverError.set(
            err.error?.message ?? 'Login failed. Please try again.'
          );
        },
      });
  }
}
