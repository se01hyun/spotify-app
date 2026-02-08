import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>
}) {
  const params = await searchParams
  const error = params.error
  const callbackUrl = params.callbackUrl || '/profile'

  // 앱이 실제로 사용하는 Spotify Redirect URI (환경 변수 기준)
  const spotifyCallbackUrl = `${process.env.NEXTAUTH_URL || 'http://127.0.0.1:3001'}/api/auth/callback/spotify`

  // Check if user is already authenticated
  const session = await getServerSession(authOptions)

  // Redirect authenticated users to profile
  if (session && !error) {
    redirect(callbackUrl)
  }

  const getErrorMessage = (error: string | undefined) => {
    switch (error) {
      case 'spotify':
        return {
          title: 'Spotify 연동 오류',
          description:
            'Spotify 인증 설정에 문제가 있습니다. 아래 항목을 순서대로 확인해주세요.',
          details: [
            'Dashboard → Redirect URIs에 아래 주소가 **완전히 동일**하게 등록되어 있는지 확인',
            'Client Secret을 재발급했다면 .env.local의 SPOTIFY_CLIENT_SECRET을 새 값으로 수정 후 서버 재시작',
            'Development 모드인 경우 Settings → Users and Access에서 로그인할 Spotify 계정 이메일이 추가되어 있는지 확인',
          ],
        }
      case 'OAuthSignin':
        return {
          title: 'OAuth 시작 오류',
          description: 'OAuth 인증을 시작하는 중 오류가 발생했습니다.',
        }
      case 'OAuthCallback':
        return {
          title: 'OAuth Callback 오류',
          description: 'Spotify에서 돌아오는 중 오류가 발생했습니다.',
        }
      case 'OAuthCreateAccount':
        return {
          title: '계정 생성 오류',
          description: '계정을 생성하는 중 오류가 발생했습니다.',
        }
      case 'EmailCreateAccount':
        return {
          title: '이메일 계정 생성 오류',
          description: '이메일 계정을 생성하는 중 오류가 발생했습니다.',
        }
      case 'Callback':
        return {
          title: 'Callback 오류',
          description: '인증 콜백 처리 중 오류가 발생했습니다.',
        }
      case 'OAuthAccountNotLinked':
        return {
          title: '계정 연결 오류',
          description: '이미 다른 계정과 연결되어 있습니다.',
        }
      case 'SessionRequired':
        return {
          title: '로그인 필요',
          description: '이 페이지에 접근하려면 로그인이 필요합니다.',
        }
      case 'AccessDenied':
        return {
          title: '접근 거부 (AccessDenied)',
          description:
            'Spotify 인증은 성공했지만, 앱 내부 처리(DB 저장 등)에서 실패했습니다. Redirect URI가 아니라 서버/DB 설정 문제일 가능성이 큽니다.',
          details: [
            '터미널(pnpm dev 실행한 창)에서 "[NextAuth signIn]" 로그를 확인하세요.',
            'Supabase: users / accounts 테이블이 있고, supabase-schema.sql·supabase-rls.sql 마이그레이션을 실행했는지 확인하세요.',
            '.env.local의 SUPABASE_SERVICE_ROLE_KEY가 Supabase Dashboard → Settings → API의 service_role 키와 동일한지 확인하세요.',
          ],
        }
      default:
        return error
          ? {
              title: '인증 오류',
              description: '알 수 없는 오류가 발생했습니다.',
            }
          : null
    }
  }

  const errorInfo = getErrorMessage(error)

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#191414] via-[#1a1a1a] to-[#121212] px-6">
      <div className="w-full max-w-md rounded-2xl bg-[#282828] p-8 shadow-xl">
        {/* Spotify Logo */}
        <div className="mb-8 flex justify-center">
          <div className="flex items-center gap-3">
            <svg
              className="h-12 w-12"
              viewBox="0 0 24 24"
              fill="#1DB954"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
            </svg>
            <h1 className="text-2xl font-bold text-white">SpotifySync</h1>
          </div>
        </div>

        {/* Error Message */}
        {errorInfo && (
          <div className="mb-6 rounded-lg bg-red-500/10 border border-red-500/30 p-4">
            <div className="flex items-start gap-3">
              <svg
                className="h-6 w-6 flex-shrink-0 text-red-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
              <div className="flex-1">
                <h3 className="font-semibold text-red-500">
                  {errorInfo.title}
                </h3>
                <p className="mt-1 text-sm text-gray-300">
                  {errorInfo.description}
                </p>
                {error === 'spotify' && (
                  <p className="mt-2 rounded bg-[#191414] p-2 font-mono text-xs text-gray-300 break-all">
                    사용 중인 Redirect URI:<br />
                    <span className="text-[#1DB954]">{spotifyCallbackUrl}</span>
                  </p>
                )}
                {errorInfo.details && (
                  <ul className="mt-2 space-y-1 text-xs text-gray-400">
                    {errorInfo.details.map((detail, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-red-500">•</span>
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Login Button */}
        <Link
          href={`/api/auth/signin/spotify?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="block w-full rounded-full bg-[#1DB954] py-3 text-center font-semibold text-white transition-colors hover:bg-[#1ed760]"
        >
          {error ? '다시 시도' : 'Spotify로 로그인'}
        </Link>

        {/* Back to Home */}
        <Link
          href="/"
          className="mt-4 block text-center text-sm text-gray-400 hover:text-gray-300"
        >
          홈으로 돌아가기
        </Link>

        {/* Debug Info */}
        {error && process.env.NODE_ENV === 'development' && (
          <div className="mt-6 rounded-lg bg-gray-800/50 p-3 text-xs">
            <p className="font-mono text-gray-400">
              Error Code: <span className="text-red-400">{error}</span>
            </p>
            <p className="mt-1 font-mono text-gray-400">
              Callback URL: <span className="text-blue-400">{callbackUrl}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
