import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight, LayoutDashboard } from 'lucide-react';
import {
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from '@clerk/nextjs';

const menuOptions = [
  { name: 'Pricing', path: '/pricing' },
  { name: 'Contact us', path: '/contact-us' },
];

function Header() {
  return (
    <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-background">
      <Link href="/" className="flex gap-2 items-center">
        <Image src="/logo.svg" alt="logo" width={32} height={32} unoptimized />
        <span className="font-bold text-lg tracking-tight">Buildify</span>
      </Link>

      <div className="flex gap-1">
        {menuOptions.map((menu) => (
          <Button key={menu.path} variant="ghost">
            <Link href={menu.path}>{menu.name}</Link>
          </Button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <Show when="signed-out">
          <SignInButton mode="modal" fallbackRedirectUrl="/">
            <button className="text-sm font-medium px-4 h-9 rounded-lg hover:bg-gray-100 transition-colors">
              Login
            </button>
          </SignInButton>
          <SignUpButton mode="modal" fallbackRedirectUrl="/">
            <button className="flex items-center gap-1.5 bg-gray-900 text-white rounded-lg px-4 h-9 text-sm font-medium hover:bg-gray-800 transition-colors">
              Get Started <ArrowRight className="h-4 w-4" />
            </button>
          </SignUpButton>
        </Show>
        <Show when="signed-in">
          <Link href="/workplace">
            <button className="flex items-center gap-1.5 bg-gray-900 text-white rounded-lg px-4 h-9 text-sm font-medium hover:bg-gray-800 transition-colors">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </button>
          </Link>
          <UserButton />
        </Show>
      </div>
    </div>
  );
}

export default Header;
