import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import LogoutButton from '@/components/auth/LogoutButton'
import { HostProfile } from '@/components/profile/HostProfile'
import { DeviceSelector } from '@/components/profile/DeviceSelector'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export default async function ProfilePage() {
  const session = await getServerSession(authOptions)

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-spotify-black via-[#1a1a1a] to-[#121212] py-8 px-4">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-spotify-white">호스트 프로필</h1>
          <LogoutButton />
        </div>

        {/* Session Management Card */}
        <Card glassmorphism neon>
          <CardHeader>
            <CardTitle>세션 관리</CardTitle>
            <CardDescription>
              게스트들과 음악을 공유하는 세션을 만들고 관리하세요
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/session">
              <Button variant="primary" size="lg" className="w-full">
                세션 만들기
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Profile Section */}
        <div className="rounded-2xl bg-spotify-dark-gray/50 p-8 backdrop-blur-md border border-spotify-gray/20">
          <HostProfile />
        </div>

        {/* Devices Section */}
        <DeviceSelector />
      </div>
    </div>
  )
}
