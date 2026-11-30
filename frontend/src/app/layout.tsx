import type { Metadata } from 'next';
import { AuthProvider } from '@/lib/auth';
import './globals.css';
export const metadata:Metadata={title:{default:'SignSpeak — Every word, every sign',template:'%s | SignSpeak'},description:'Live classroom captions and browser-based demo sign recognition for more accessible learning.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><AuthProvider>{children}</AuthProvider></body></html>}
