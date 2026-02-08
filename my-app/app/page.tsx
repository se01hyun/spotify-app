import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import HostCard from '@/components/HostCard'

export default async function Home() {
  const session = await getServerSession(authOptions)

  if (session) {
    redirect('/profile')
  }

  return (
    <>
      {/* Mesh Gradient Background */}
      <div className="mesh-bg" />

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 sm:px-6 py-12">
        <main className="w-full max-w-5xl">
          {/* Header */}
          <header className="mb-12 text-center lg:mb-16">
            {/* Spotify Logo */}
            <div className="mb-6 flex justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1DB954] shadow-[0_0_40px_rgba(29,185,84,0.4)] lg:h-20 lg:w-20">
                <svg
                  className="h-10 w-10 text-black lg:h-12 lg:w-12"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
                </svg>
              </div>
            </div>
            
            {/* Title */}
            <h1 className="mb-4 text-4xl font-bold tracking-tight text-white drop-shadow-[0_2px_20px_rgba(255,255,255,0.1)] sm:text-5xl lg:text-6xl">
              SpotifySync
            </h1>
            
            {/* Subtitle */}
            <p className="mb-4 text-lg font-medium text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)] sm:text-xl lg:text-2xl">
              드라이브, 파티, 여행에서 모두가 함께 음악을 즐기세요
            </p>
            
            {/* Description */}
            <p className="mx-auto max-w-lg text-sm text-[#B3B3B3] sm:text-base">
              실시간으로 큐를 공유하고, 누구나 쉽게 참여할 수 있는 음악 세션을 만들어보세요.
            </p>
          </header>

          {/* Options Grid */}
          <section className="mb-16 grid gap-6 md:grid-cols-2 lg:mb-20 lg:gap-8">
            {/* Host Card */}
            <HostCard />

            {/* Guest Card */}
            <Link
              href="/guest"
              className="glass-card guest-glow group relative overflow-hidden rounded-2xl p-6 lg:p-8"
            >
              <div className="relative z-10">
                <div className="mb-5 flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#A259FF] shadow-[0_0_24px_rgba(162,89,255,0.4)] lg:h-14 lg:w-14">
                    <svg className="h-7 w-7 text-white lg:h-8 lg:w-8" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white lg:text-2xl">게스트로 참여</h2>
                    <p className="text-xs text-[#B3B3B3] lg:text-sm">로그인 불필요</p>
                  </div>
                </div>
                
                <p className="mb-6 text-sm leading-relaxed text-[#B3B3B3] lg:text-base">
                  세션 코드로 호스트와 함께 음악을 즐기세요
                </p>
                
                <ul className="mb-6 space-y-2 text-sm text-[#B3B3B3]">
                  <li className="flex items-center gap-2">
                    <svg className="h-5 w-5 text-[#A259FF]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    로그인 불필요
                  </li>
                  <li className="flex items-center gap-2">
                    <svg className="h-5 w-5 text-[#A259FF]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    실시간 재생 확인
                  </li>
                  <li className="flex items-center gap-2">
                    <svg className="h-5 w-5 text-[#A259FF]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    호스트와 함께 감상
                  </li>
                </ul>
                
                <div className="btn-purple-pink inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white lg:text-base">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                    <circle cx="9" cy="7" r="4"/>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                  </svg>
                  <span>세션 참여하기</span>
                </div>
              </div>
            </Link>
          </section>

          {/* Feature Section */}
          <section className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-5">
            {/* Feature 1 */}
            <div className="feature-card glass-card cursor-pointer rounded-2xl p-5 text-center lg:p-6">
              <div className="icon-green mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl shadow-[0_0_20px_rgba(29,185,84,0.1)] lg:h-14 lg:w-14">
                <svg className="h-6 w-6 text-[#1DB954] lg:h-7 lg:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                </svg>
              </div>
              <h3 className="mb-1.5 text-sm font-semibold text-white lg:text-base">실시간 동기화</h3>
              <p className="text-xs leading-relaxed text-[#B3B3B3]">모든 참가자가 실시간으로 큐를 확인하고 음악을 추가할 수 있어요</p>
            </div>

            {/* Feature 2 */}
            <div className="feature-card glass-card cursor-pointer rounded-2xl p-5 text-center lg:p-6">
              <div className="icon-blue mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.1)] lg:h-14 lg:w-14">
                <svg className="h-6 w-6 text-blue-500 lg:h-7 lg:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
                  <line x1="12" y1="18" x2="12.01" y2="18"/>
                </svg>
              </div>
              <h3 className="mb-1.5 text-sm font-semibold text-white lg:text-base">간편한 참여</h3>
              <p className="text-xs leading-relaxed text-[#B3B3B3]">QR코드나 링크로 간단하게 세션에 참여하세요</p>
            </div>

            {/* Feature 3 */}
            <div className="feature-card glass-card cursor-pointer rounded-2xl p-5 text-center lg:p-6">
              <div className="icon-purple mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl shadow-[0_0_20px_rgba(162,89,255,0.1)] lg:h-14 lg:w-14">
                <svg className="h-6 w-6 text-[#A259FF] lg:h-7 lg:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 18V5l12-2v13"/>
                  <circle cx="6" cy="18" r="3"/>
                  <circle cx="18" cy="16" r="3"/>
                </svg>
              </div>
              <h3 className="mb-1.5 text-sm font-semibold text-white lg:text-base">Spotify 연동</h3>
              <p className="text-xs leading-relaxed text-[#B3B3B3]">Spotify의 모든 음악을 검색하고 바로 재생하세요</p>
            </div>

            {/* Feature 4 */}
            <div className="feature-card glass-card cursor-pointer rounded-2xl p-5 text-center lg:p-6">
              <div className="icon-pink mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl shadow-[0_0_20px_rgba(255,107,157,0.1)] lg:h-14 lg:w-14">
                <svg className="h-6 w-6 text-pink-400 lg:h-7 lg:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15V6"/>
                  <path d="M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/>
                  <path d="M12 12H3"/>
                  <path d="M16 6H3"/>
                  <path d="M12 18H3"/>
                </svg>
              </div>
              <h3 className="mb-1.5 text-sm font-semibold text-white lg:text-base">My Sync Playlists</h3>
              <p className="text-xs leading-relaxed text-[#B3B3B3]">함께 만든 플레이리스트를 저장하고 관리하세요</p>
            </div>
          </section>
        </main>
      </div>
    </>
  )
}
