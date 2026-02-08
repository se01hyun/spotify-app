import Link from 'next/link'

export default async function ErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams
  const errorMessage = params.error || 'Unknown error'

  const getErrorDisplay = (error: string) => {
    switch (error) {
      case 'Configuration':
        return {
          title: '설정 오류',
          description: 'OAuth 설정에 문제가 있습니다. 관리자에게 문의하세요.',
        }
      case 'AccessDenied':
        return {
          title: '접근 거부',
          description: 'Spotify 로그인이 거부되었습니다.',
        }
      case 'Verification':
        return {
          title: '인증 오류',
          description: '계정 인증에 실패했습니다.',
        }
      default:
        return {
          title: '인증 오류',
          description: '로그인 중 문제가 발생했습니다. 다시 시도해주세요.',
        }
    }
  }

  const { title, description } = getErrorDisplay(errorMessage)

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#191414] via-[#1a1a1a] to-[#121212] px-6">
      <div className="w-full max-w-md rounded-2xl bg-[#282828] p-8 shadow-xl">
        {/* Error Icon */}
        <div className="mb-6 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/20">
            <svg
              className="h-8 w-8 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
        </div>

        {/* Error Message */}
        <h1 className="mb-4 text-center text-2xl font-bold text-white">
          {title}
        </h1>
        <p className="mb-8 text-center text-gray-400">{description}</p>

        {/* Action Button */}
        <Link
          href="/"
          className="block w-full rounded-full bg-[#1DB954] py-3 text-center font-semibold text-white transition-colors hover:bg-[#1ed760]"
        >
          홈으로 돌아가기
        </Link>

        {/* Error Code */}
        <div className="mt-4 text-center text-xs text-gray-500">
          Error Code: {errorMessage}
        </div>
      </div>
    </div>
  )
}
