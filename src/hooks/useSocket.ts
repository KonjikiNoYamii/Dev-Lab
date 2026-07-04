import { useEffect, useRef } from 'react'
import { io, type Socket } from 'socket.io-client'

const SOCKET_URL = '' // empty = same origin

let globalSocket: Socket | null = null

function getSocket() {
  if (!globalSocket) {
    globalSocket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: false,
    })
  }
  return globalSocket
}

type CandidateEvent =
  | { event: 'candidate:new'; data: { id: string; name: string; email: string; status: string; score: number; maxScore: number; focusLossCount: number } }
  | { event: 'candidate:status'; data: { id: string; status: string; name: string; email: string } }
  | { event: 'candidate:completed'; data: { id: string; status: string; score: number; maxScore: number; focusLossCount: number; name: string; email: string } }
  | { event: 'candidate:tab-lost'; data: { id: string; focusLossCount: number } }

export function useSocketCampaign(
  campaignId: string | null,
  onCandidateEvent: (event: CandidateEvent) => void,
) {
  const cbRef = useRef(onCandidateEvent)
  cbRef.current = onCandidateEvent
  const joinedRef = useRef(false)

  useEffect(() => {
    if (!campaignId) return
    const socket = getSocket()
    if (!socket.connected) socket.connect()

    const handler = (event: string, data: any) => {
      cbRef.current({ event, data } as CandidateEvent)
    }
    socket.on('candidate:new', (d: any) => handler('candidate:new', d))
    socket.on('candidate:status', (d: any) => handler('candidate:status', d))
    socket.on('candidate:completed', (d: any) => handler('candidate:completed', d))
    socket.on('candidate:tab-lost', (d: any) => handler('candidate:tab-lost', d))

    if (!joinedRef.current) {
      socket.emit('join-campaign', campaignId)
      joinedRef.current = true
    }

    return () => {
      if (joinedRef.current) {
        socket.emit('leave-campaign', campaignId)
        joinedRef.current = false
      }
      socket.off('candidate:new')
      socket.off('candidate:status')
      socket.off('candidate:completed')
      socket.off('candidate:tab-lost')
    }
  }, [campaignId])
}
