import { AuthProvider } from '@/lib/auth';
import './globals.css';
export const metadata = { title: { default: 'SignSpeak — Every word, every sign', template: '%s | SignSpeak' }, description: 'Live classroom captions and browser-based demo sign recognition for more accessible learning.' };
export default function RootLayout({ children }) { return <html lang="en"><body><AuthProvider>{children}</AuthProvider></body></html>; }
