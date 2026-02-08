/**
 * SessionReport Component
 * Feature: Session Report
 * 
 * Displays comprehensive session statistics
 */

'use client'

import { useSessionReport, formatDuration } from '@/hooks/useSessionReport'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'

interface SessionReportProps {
  sessionId: string
}

export function SessionReport({ sessionId }: SessionReportProps) {
  const { data: report, isLoading, error } = useSessionReport(sessionId)

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="animate-pulse">
          <div className="h-32 bg-spotify-gray/20 rounded-lg mb-4" />
          <div className="h-24 bg-spotify-gray/20 rounded-lg mb-4" />
          <div className="h-24 bg-spotify-gray/20 rounded-lg" />
        </div>
      </div>
    )
  }

  if (error || !report) {
    return (
      <div className="text-center py-8">
        <p className="text-red-500">리포트를 불러오는 데 실패했습니다</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-spotify-white mb-2">
          🎉 세션 리포트
        </h2>
        <p className="text-spotify-gray">
          {report.hostNickname}님의 세션 - {report.sessionCode}
        </p>
      </div>

      {/* Key Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-spotify-dark-gray/50 border-spotify-green/30">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-spotify-green">
                {report.totalSongs}
              </p>
              <p className="text-sm text-spotify-gray mt-1">총 곡 수</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-spotify-dark-gray/50 border-spotify-green/30">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-spotify-green">
                {report.totalParticipants}
              </p>
              <p className="text-sm text-spotify-gray mt-1">참여자</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-spotify-dark-gray/50 border-spotify-green/30">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-spotify-green">
                {formatDuration(report.duration)}
              </p>
              <p className="text-sm text-spotify-gray mt-1">세션 시간</p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-spotify-dark-gray/50 border-spotify-green/30">
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-spotify-green">
                {formatDuration(report.totalPlaytime)}
              </p>
              <p className="text-sm text-spotify-gray mt-1">총 재생 시간</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top DJ */}
      {report.topDJ && (
        <Card className="bg-gradient-to-br from-spotify-green/20 to-spotify-green/5 border-spotify-green/50">
          <CardHeader>
            <CardTitle className="text-spotify-white flex items-center gap-2">
              <span className="text-2xl">🏆</span>
              오늘의 DJ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-spotify-green">
                  {report.topDJ.nickname}
                </p>
                <p className="text-sm text-spotify-gray mt-1">
                  가장 많은 곡을 추가했습니다!
                </p>
              </div>
              <div className="text-right">
                <p className="text-4xl font-bold text-spotify-green">
                  {report.topDJ.songCount}
                </p>
                <p className="text-sm text-spotify-gray">곡</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Participants Ranking */}
      <Card className="bg-spotify-dark-gray/50 border-white/10">
        <CardHeader>
          <CardTitle className="text-spotify-white">참여자 순위</CardTitle>
          <CardDescription>곡 추가 개수 순</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {report.participants
              .sort((a, b) => b.songCount - a.songCount)
              .map((participant, index) => (
                <div
                  key={participant.id}
                  className="flex items-center justify-between py-2 px-3 rounded-lg bg-spotify-gray/10 hover:bg-spotify-gray/20 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold text-spotify-gray w-6">
                      #{index + 1}
                    </span>
                    <span className="text-spotify-white font-medium">
                      {participant.nickname}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-spotify-green font-bold">
                      {participant.songCount}
                    </span>
                    <span className="text-sm text-spotify-gray">곡</span>
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Song List */}
      <Card className="bg-spotify-dark-gray/50 border-white/10">
        <CardHeader>
          <CardTitle className="text-spotify-white">재생된 곡 목록</CardTitle>
          <CardDescription>
            총 {report.songs.length}곡
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {report.songs.map((song, index) => (
              <div
                key={song.id}
                className="flex items-center gap-3 py-2 px-3 rounded-lg bg-spotify-gray/10 hover:bg-spotify-gray/20 transition-colors"
              >
                <span className="text-sm text-spotify-gray w-8">
                  {index + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-spotify-white font-medium truncate">
                    {song.trackName}
                  </p>
                  <p className="text-sm text-spotify-gray truncate">
                    {song.artistName} · {song.addedBy}
                  </p>
                </div>
                <span className="text-xs text-spotify-gray">
                  {formatDuration(song.duration)}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
