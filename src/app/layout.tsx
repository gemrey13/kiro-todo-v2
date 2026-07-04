import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navigation } from "@/components/navigation";
import { Toaster } from "@/components/ui/sonner";
import { RecurringExpenseProcessor } from "@/components/recurring-processor";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ExpenseQuest - Gamified Expense Tracker",
  description: "Track your expenses, earn XP, unlock achievements, and level up your financial habits!",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col md:flex-row">
        <Navigation />
        <main className="flex-1 pb-20 md:pb-0 overflow-auto">
          <div className="container mx-auto max-w-6xl p-4 md:p-6">
            {children}
          </div>
        </main>
        <RecurringExpenseProcessor />
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
