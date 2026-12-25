import type { Metadata } from 'next';
import { RegisterForm } from './register-form';

export const metadata: Metadata = {
  title: 'Initial setup',
  description: 'Create the first administrator account for CloudOps Manager.',
};

export default function RegisterPage() {
  return <RegisterForm />;
}
