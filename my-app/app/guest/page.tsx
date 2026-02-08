/**
 * Guest Join Page
 * Feature: 002-session-guest
 */

import Link from 'next/link'
import { JoinSessionForm } from '@/components/guest/JoinSessionForm'

export default function GuestPage() {
  return (
    <div className="min-h-screen bg-spotify-black flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Back Button */}
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-spotify-gray hover:text-spotify-white transition-colors"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span>뒤로 가기</span>
        </Link>

        {/* Join Form */}
        <JoinSessionForm />

        {/* Help Section */}
        <div className="mt-6 text-center">
          <p className="text-sm text-spotify-gray">
            세션 코드가 없나요?{' '}
            <Link href="/login" className="text-spotify-green hover:underline">
              호스트로 시작하기
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
