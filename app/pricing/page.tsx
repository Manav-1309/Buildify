'use client';

import { useRouter } from 'next/navigation';
import { PricingTable } from '@clerk/nextjs';
import Header from '@/app/_components/Header';

export default function PricingPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 px-6 py-20">
        <div className="max-w-5xl mx-auto">

          <div className="text-center mb-14">
            <h1 className="text-4xl font-bold mb-3 tracking-tight">
              Simple, transparent pricing
            </h1>
            <p className="text-muted-foreground text-base">
              Start free. Upgrade when you need more.
            </p>
          </div>

          <div className="max-w-sm mx-auto">
            <PricingTable
              appearance={{
                elements: {
                  // Outer card wrapper — same look for both plans
                  planCard: {
                    borderRadius: '1rem',
                    border: '1px solid #e5e7eb',
                    background: '#ffffff',
                    boxShadow: 'none',
                    padding: '2rem',
                  },
                  // Plan name
                  planCardTitle: {
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#6b7280',
                  },
                  // Price amount
                  planCardPriceAmount: {
                    fontSize: '2.5rem',
                    fontWeight: '700',
                    color: '#111827',
                    letterSpacing: '-0.025em',
                  },
                  // Price period (/month)
                  planCardPricePeriod: {
                    fontSize: '0.875rem',
                    color: '#6b7280',
                  },
                  // Feature list items
                  planCardFeatureItem: {
                    fontSize: '0.875rem',
                    color: '#374151',
                  },
                  // Subscribe / Upgrade button
                  planCardPrimaryButton: {
                    background: '#111827',
                    color: '#ffffff',
                    borderRadius: '0.75rem',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    padding: '0.625rem 1rem',
                    border: 'none',
                    width: '100%',
                  },
                  // "Switch to free" secondary button
                  planCardSecondaryButton: {
                    background: 'transparent',
                    color: '#374151',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.75rem',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    padding: '0.625rem 1rem',
                    width: '100%',
                  },
                  // Remove any "popular" / highlighted badge styling
                  planCardBadge: {
                    display: 'none',
                  },
                },
              }}
            />
          </div>

          <p className="text-center text-xs text-muted-foreground mt-10">
            Secured by Clerk · Cancel anytime · No hidden fees
          </p>

        </div>
      </main>
    </div>
  );
}
