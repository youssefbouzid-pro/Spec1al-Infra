import type { Metadata } from 'next';
import { RegisterForm } from './register-form';

export const metadata: Metadata = {
  title: 'Initial setup',
  description: 'Create the first administrator account for Spec1al-Infra.',
};

export default function RegisterPage() {
  return <RegisterForm />;
}
