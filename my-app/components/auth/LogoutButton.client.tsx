import Link from 'next/link'

export default function LogoutButton() {
  return (
    <Link
      href="/api/auth/signout?callbackUrl=/"
      className="rounded-lg bg-[#535353] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#3e3e3e]"
    >
      로그아웃
    </Link>
  )
}
