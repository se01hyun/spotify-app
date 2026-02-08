'use client'

import { signIn } from 'next-auth/react'

export default function HostCard() {
  const handleLogin = () => {
    signIn('spotify', { callbackUrl: '/profile' })
  }

  return (
    <div
      onClick={handleLogin}
      className="glass-card host-glow group relative cursor-pointer overflow-hidden rounded-2xl p-6 lg:p-8"
    >
      <div className="relative z-10">
        <div className="mb-5 flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1DB954] shadow-[0_0_24px_rgba(29,185,84,0.4)] lg:h-14 lg:w-14">
            <svg className="h-7 w-7 text-black lg:h-8 lg:w-8" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-white lg:text-2xl">호스트로 시작</h2>
            <p className="text-xs text-[#B3B3B3] lg:text-sm">Spotify Premium 필요</p>
          </div>
        </div>
        
        <p className="mb-6 text-sm leading-relaxed text-[#B3B3B3] lg:text-base">
          세션을 만들고 친구들과 함께 음악을 즐기세요
        </p>
        
        <ul className="mb-6 space-y-2 text-sm text-[#B3B3B3]">
          <li className="flex items-center gap-2">
            <svg className="h-5 w-5 text-[#1FDF64]" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            Spotify Premium 필요
          </li>
          <li className="flex items-center gap-2">
            <svg className="h-5 w-5 text-[#1FDF64]" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            재생 제어 가능
          </li>
          <li className="flex items-center gap-2">
            <svg className="h-5 w-5 text-[#1FDF64]" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            세션 관리
          </li>
        </ul>
        
        <div className="btn-spotify-green inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-black lg:text-base">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
          </svg>
          <span>Spotify로 로그인</span>
        </div>
      </div>
    </div>
  )
}
