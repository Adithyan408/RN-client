import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-100 overflow-x-clip">
      <Navbar />
      <div className="flex-1 min-w-0">{children}</div>
      <Footer />
    </div>
  );
}
