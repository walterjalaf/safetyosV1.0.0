import { Component, signal, computed, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { LabelComponent } from '../../form/label/label.component';
import { CheckboxComponent } from '../../form/input/checkbox.component';
import { InputFieldComponent } from '../../form/input/input-field.component';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-signup-form',
  imports: [
    LabelComponent,
    CheckboxComponent,
    InputFieldComponent,
    RouterModule,
  ],
  templateUrl: './signup-form.component.html',
  styles: ``
})
export class SignupFormComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  showPassword = false;
  isChecked = false;

  // Signal Forms
  firstName = signal('');
  lastName = signal('');
  email = signal('');
  password = signal('');
  isSubmitting = signal(false);
  serverError = signal('');

  // Computed validations
  firstNameError = computed(() => {
    const val = this.firstName();
    if (!val) return '';
    return val.length >= 2 ? '' : 'First name must be at least 2 characters';
  });

  lastNameError = computed(() => {
    const val = this.lastName();
    if (!val) return '';
    return val.length >= 2 ? '' : 'Last name must be at least 2 characters';
  });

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
      !!this.firstName() &&
      !!this.lastName() &&
      !!this.email() &&
      !!this.password() &&
      !this.firstNameError() &&
      !this.lastNameError() &&
      !this.emailError() &&
      !this.passwordError()
  );

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  onSignUp() {
    if (!this.isFormValid() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.serverError.set('');

    this.authService
      .register({
        firstName: this.firstName(),
        lastName: this.lastName(),
        email: this.email(),
        password: this.password(),
      })
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.router.navigate(['/']);
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.serverError.set(
            err.error?.message ?? 'Registration failed. Please try again.'
          );
        },
      });
  }
}
