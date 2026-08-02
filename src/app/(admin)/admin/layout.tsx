import Link from 'next/link';
import { BrandIcon } from '@/components/ui/BrandMark';

// Placeholder shell — prompt 08 replaces this with the real admin nav.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <header className="bg-navy text-white">
        <div className="container-pc flex items-center gap-3 py-3">
          <BrandIcon className="h-9 w-9 text-white" />
          <Link href="/admin" className="font-sans text-[19px] font-bold text-white">
            Staff
          </Link>
        </div>
      </header>
      <main id="main" className="container-pc flex-1 py-8">
        {children}
      </main>
    </div>
  );
}
