import { useCallback, useEffect, useRef, useState } from 'react'
import type { RepairJob, RoverState } from './drive'

const config: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }
const pack = (value: RTCSessionDescription | null) => value ? btoa(JSON.stringify(value.toJSON())) : ''
function unpack(token: string, type: RTCSdpType) {
  const value: unknown = JSON.parse(atob(token.trim()))
  if (!value || typeof value !== 'object' || !('type' in value) || value.type !== type || !('sdp' in value) || typeof value.sdp !== 'string') throw Error('That connection code is invalid.')
  return { type, sdp: value.sdp }
}
function gather(peer: RTCPeerConnection) {
  if (peer.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise<void>(resolve => {
    function finish() { window.clearTimeout(timer); peer.removeEventListener('icegatheringstatechange', change); resolve() }
    function change() { if (peer.iceGatheringState === 'complete') finish() }
    const timer = window.setTimeout(finish, 3800)
    peer.addEventListener('icegatheringstatechange', change)
  })
}

type Snapshot = { type: 'state'; rig: RoverState; driving: boolean; passengers: number[] }
type Peer = { connection: RTCPeerConnection; channel?: RTCDataChannel; riding: boolean }

export function useCrewLink(onState: (snapshot: Snapshot, seat: number) => void, onGuests: (seats: number[]) => void, onRepair: (job: RepairJob) => void, onDisconnect: () => void) {
  const host = useRef(new Map<number, Peer>())
  const guest = useRef<Peer | null>(null)
  const callbacks = useRef({ onState, onGuests, onRepair, onDisconnect })
  useEffect(() => { callbacks.current = { onState, onGuests, onRepair, onDisconnect } }, [onState,onGuests,onRepair,onDisconnect])
  const [connected, setConnected] = useState(false)
  const [role, setRole] = useState<'host' | 'guest' | null>(null)

  function announce() { callbacks.current.onGuests([...host.current.entries()].filter(([, peer]) => peer.riding).map(([slot]) => slot)) }
  function reset() {
    for (const { connection } of host.current.values()) connection.close()
    host.current.clear()
    const leaving = guest.current
    guest.current = null
    if (leaving) { leaving.connection.close(); callbacks.current.onDisconnect() }
    announce(); setRole(null); setConnected(false)
  }
  useEffect(() => {
    const hosted = host.current
    return () => { for (const { connection } of hosted.values()) connection.close(); hosted.clear(); guest.current?.connection.close() }
  }, [])

  async function invite(seat: number) {
    if (guest.current) throw Error('Leave the current crew connection first.')
    host.current.get(seat)?.connection.close()
    const connection = new RTCPeerConnection(config)
    const channel = connection.createDataChannel('rover')
    const peer: Peer = { connection, channel, riding: false }
    host.current.set(seat,peer)
    setRole('host')
    channel.onopen = () => { peer.riding = true; announce(); setConnected(true) }
    channel.onclose = () => {
      if (host.current.get(seat) !== peer) return
      host.current.delete(seat); announce();setConnected([...host.current.values()].some(item=>item.channel?.readyState==='open'))
    }
    channel.onmessage = event => {
      try {
        const message = JSON.parse(event.data)
        if (message?.type === 'seat' && typeof message.riding === 'boolean') { peer.riding = message.riding; announce() }
        if (message?.type === 'repair' && peer.riding && ['wires','fuse','coolant','tire'].includes(message.job)) callbacks.current.onRepair(message.job)
      } catch { /* Ignore malformed peer messages. */ }
    }
    await connection.setLocalDescription(await connection.createOffer())
    await gather(connection)
    return pack(connection.localDescription)
  }

  async function connect(token: string) {
    if (host.current.size) throw Error('Close hosted connections before joining another rover.')
    const offer=unpack(token,'offer')
    guest.current?.connection.close()
    const connection=new RTCPeerConnection(config)
    const peer: Peer = { connection, riding: true }
    guest.current=peer
    setRole('guest')
    connection.ondatachannel = event => {
      const channel=event.channel;peer.channel=channel
      channel.onopen=()=>setConnected(true)
      channel.onclose=()=>{if(guest.current===peer){setConnected(false);callbacks.current.onDisconnect()}}
      channel.onmessage=message=>{
        try {
          const data=JSON.parse(message.data)
          if(data?.type==='state' && Number.isInteger(data.seat) && data.seat>=1 && data.seat<=4 && data.rig && ['x','y','z','yaw','speed','health','warm','direction','pitch','roll','shake','dust','crash'].every(key=>Number.isFinite(data.rig[key])) && Array.isArray(data.passengers) && data.passengers.every((seat: unknown)=>typeof seat==='number'&&Number.isInteger(seat)&&seat>=1&&seat<=4)) callbacks.current.onState(data,data.seat)
        } catch { /* Invalid updates are discarded. */ }
      }
    }
    await connection.setRemoteDescription(offer)
    await connection.setLocalDescription(await connection.createAnswer())
    await gather(connection)
    return pack(connection.localDescription)
  }

  async function accept(seat: number, token: string) {
    const peer=host.current.get(seat)
    if(!peer) throw Error('Create an invite for this seat first.')
    await peer.connection.setRemoteDescription(unpack(token,'answer'))
  }

  const send = useCallback((snapshot: Snapshot) => {
    for (const [seat,{channel}] of host.current) if(channel?.readyState==='open' && channel.bufferedAmount<65536) channel.send(JSON.stringify({...snapshot,seat}))
  }, [])
  const tell = useCallback((message: {type:'seat';riding:boolean}|{type:'repair';job:RepairJob}) => {
    const channel=guest.current?.channel
    if(channel?.readyState==='open') channel.send(JSON.stringify(message))
  }, [])
  return { invite, connect, accept, send, tell, reset, role, connected }
}
