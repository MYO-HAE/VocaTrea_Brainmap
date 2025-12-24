'use client';

/**
 * Child Login Page
 * 
 * English UI for child authentication with 4-digit PIN pad
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { childLoginSchema, type ChildLoginInput } from '@/types/validation';

export default function ChildLoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pin, setPin] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<ChildLoginInput>({
    resolver: zodResolver(childLoginSchema),
  });

  // PIN pad button handler
  const handlePinPadClick = (digit: string) => {
    if (pin.length < 4) {
      const newPin = pin + digit;
      setPin(newPin);
      setValue('pin', newPin);
    }
  };

  const handlePinClear = () => {
    setPin('');
    setValue('pin', '');
  };

  const handlePinBackspace = () => {
    const newPin = pin.slice(0, -1);
    setPin(newPin);
    setValue('pin', newPin);
  };

  const onSubmit = async (data: ChildLoginInput) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/child-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success) {
        // Store child session info (you may want to use a proper auth state management)
        localStorage.setItem('childId', result.childId);
        localStorage.setItem('childName', result.displayName);
        
        // Redirect to brain map or learning interface
        router.push('/brain-map');
      } else {
        setError(result.message || 'Login failed. Please try again.');
      }
    } catch (err: any) {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="card w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-2">Welcome Back!</h1>
        <p className="text-center text-gray-600 mb-8">Enter your username and PIN</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
              Username
            </label>
            <input
              id="username"
              type="text"
              {...register('username')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder="Enter your username"
            />
            {errors.username && (
              <p className="mt-1 text-sm text-red-600">{errors.username.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              PIN
            </label>
            <input
              type="text"
              value={pin}
              readOnly
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-center text-2xl tracking-widest font-mono mb-3"
              placeholder="----"
              maxLength={4}
            />
            <input type="hidden" {...register('pin')} />

            {/* PIN Pad */}
            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handlePinPadClick(digit.toString())}
                  disabled={isLoading || pin.length >= 4}
                  className="h-16 text-xl font-semibold bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 hover:border-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handlePinClear}
                disabled={isLoading}
                className="h-16 text-sm font-semibold bg-gray-200 border-2 border-gray-300 rounded-lg hover:bg-gray-300 disabled:opacity-50 transition-colors"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handlePinPadClick('0')}
                disabled={isLoading || pin.length >= 4}
                className="h-16 text-xl font-semibold bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 hover:border-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                0
              </button>
              <button
                type="button"
                onClick={handlePinBackspace}
                disabled={isLoading || pin.length === 0}
                className="h-16 text-sm font-semibold bg-gray-200 border-2 border-gray-300 rounded-lg hover:bg-gray-300 disabled:opacity-50 transition-colors"
              >
                ⌫
              </button>
            </div>
            {errors.pin && (
              <p className="mt-2 text-sm text-red-600">{errors.pin.message}</p>
            )}
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || pin.length !== 4}
            className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Forgot PIN?{' '}
            <Link href="/help" className="text-primary hover:underline">
              Ask parent to reset
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

