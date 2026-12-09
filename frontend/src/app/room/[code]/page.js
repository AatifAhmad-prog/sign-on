'use client';
import { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Check, Copy, Hand, Mic, MicOff, Radio, Sparkles, Users, Wifi, WifiOff } from 'lucide-react';
import Protected from '@/components/Protected';
import AppHeader from '@/components/AppHeader';
import CaptionBoard from '@/components/CaptionBoard';
import { useSpeechCaptions } from '@/hooks/useSpeechCaptions';
import { useRoom } from '@/hooks/useRoom';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
function TeacherRoom({ code }) {
    const { socket, connected, count, interim, segments, room, error } = useRoom(code);
    const [lang, setLang] = useState('en-IN');
    const [copied, setCopied] = useState(false);
    const [ending, setEnding] = useState(false);
    const [localError, setLocalError] = useState('');
    const router = useRouter();
    const onFinal = useCallback((text) => { socket?.emit('caption:final', { id: crypto.randomUUID(), text }); }, [socket]);
    const onInterim = useCallback((text) => { socket?.emit('caption:interim', { text }); }, [socket]);
    const speech = useSpeechCaptions(onFinal, onInterim, lang);
    useEffect(() => { if (!connected && speech.active)
        speech.stop(); }, [connected, speech.active, speech.stop]);
    const signs = segments.filter(segment => segment.kind === 'sign').slice(-5).reverse();
    async function endClass() {
        if (!confirm('End this classroom? Students can still review saved captions.'))
            return;
        setEnding(true);
        speech.stop();
        try {
            await api(`/api/rooms/${code}/end`, { method: 'POST' });
            router.push('/dashboard');
        }
        catch (cause) {
            setLocalError(cause instanceof Error ? cause.message : 'Unable to end classroom');
        }
        finally {
            setEnding(false);
        }
    }
    async function copy() {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    }
    return <><AppHeader /><main className="workspace wrap classroom-workspace">
    <section className="classroom-hero">
      <div>
        <Link href="/dashboard" className="back-link"><ArrowLeft size={16}/> Back to classrooms</Link>
        <span className="room-kicker"><BookOpen size={15}/> TEACHER DESK</span>
        <h1>{room?.title || 'Your classroom'}</h1>
        <p>Your live lesson space. Speak naturally while captions keep every student in the conversation.</p>
      </div>
      <div className="room-top-actions">
        <span className={connected ? 'connection-state' : 'connection-state offline'}>{connected ? <Wifi size={15}/> : <WifiOff size={15}/>} {connected ? 'Classroom connected' : 'Reconnecting'}</span>
        <button onClick={copy} className="btn btn-outline">{copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? 'Code copied' : `Room ${code}`}</button>
        <button className="btn btn-danger" disabled={ending || room?.status === 'ended'} onClick={endClass}>End class</button>
      </div>
    </section>
    <div className="room-stats classroom-stats">
      <span><Users size={17}/> <b>{count}</b> students in the room</span>
      <span><Radio size={17}/> {room?.status === 'ended' ? 'Class ended' : speech.active ? 'Lesson is live' : 'Ready when you are'}</span>
      <span><Sparkles size={17}/> Captions: <select value={lang} disabled={speech.active} onChange={event => setLang(event.target.value)} aria-label="Caption language"><option value="en-IN">English (India)</option><option value="hi-IN">Hindi</option><option value="en-US">English (US)</option></select></span>
    </div>
    <div className="class-grid">
      <section className="class-primary classroom-stage">
        <div className="stage-heading"><div><span className={speech.active ? 'live-indicator' : 'live-indicator quiet'}/><span>{speech.active ? 'LIVE LESSON' : 'CAPTION BOARD'}</span></div><small>{speech.active ? 'Students can read along in real time' : 'Start captions when you begin teaching'}</small></div>
        <CaptionBoard segments={segments} interim={interim}/>
        <div className="mic-toolbar"><span className="mic-info"><Mic size={20}/><span><strong>{speech.active ? 'Captions are listening' : 'Ready to begin the lesson'}</strong><small>Speech stays in your browser and is shared as readable captions.</small></span></span><button className={speech.active ? 'btn btn-danger' : 'btn btn-primary'} onClick={speech.active ? speech.stop : speech.start} disabled={!connected || room?.status === 'ended' || !speech.supported}>{speech.active ? <><MicOff size={18}/> Pause captions</> : <><Mic size={18}/> Start captions</>}</button></div>
        {(speech.error || error || localError) && <p className="form-error" role="alert">{speech.error || error || localError}</p>}
      </section>
      <aside className="class-side">
        <section className="side-card student-pulse-card"><div className="side-card-head"><span><Hand size={20}/> Student pulse</span><span className="mini-tag">{signs.length} new</span></div><p className="side-card-intro">Student sign requests appear here without interrupting the lesson.</p>{signs.length ? signs.map(sign => <div key={sign.id} className="sign-entry"><span className="sign-entry-icon"><Hand size={20}/></span><span><strong>{sign.text}</strong><small>Student sign · {new Date(sign.createdAt).toLocaleTimeString()}</small></span></div>) : <p className="side-empty">No requests yet. Student messages will appear here during the lesson.</p>}</section>
        <section className="side-card tip-card classroom-invite"><span className="room-kicker"><Users size={14}/> INVITE STUDENTS</span><strong>Bring the class in</strong><p>Share room code <b>{code}</b>, or copy the student link.</p><button className="text-link" onClick={() => navigator.clipboard.writeText(`${location.origin}/room/${code}/watch`)}>Copy student link <Copy size={15}/></button></section>
      </aside>
    </div>
  </main></>;
}
export default function TeacherRoomPage({ params }) {
    const { code } = use(params);
    return <Protected role="teacher"><TeacherRoom code={code.toUpperCase()}/></Protected>;
}
