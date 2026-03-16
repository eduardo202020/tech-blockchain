import type { Metadata } from "next";
import Link from "next/link";
import { Web3Provider } from "@/providers/Web3Provider";
import { WalletButton } from "@/components/ui/wallet-button";
import "./globals.css";

export const metadata: Metadata = {
  title: "Credenciales Verificables",
  description: "Frontend base del proyecto de credenciales verificables",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased">
        <Web3Provider>
          <div className="min-h-screen w-full flex flex-col bg-gradient-to-br from-[#181c2a] via-[#232946] to-[#1e2a36] text-zinc-100">
            <header className="sticky top-0 z-30 w-full bg-[#181c2a]/90 backdrop-blur shadow-lg">
              <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-8 py-5">
                <Link href="/" className="text-2xl font-extrabold tracking-tight text-white hover:opacity-80 transition">
                  Credenciales <span className="text-blue-400">UNI</span>
                </Link>
                <nav className="flex items-center gap-8 text-base font-medium">
                  <Link href="/mis-credenciales" className="text-zinc-200 hover:text-blue-400 transition">
                    Mis credenciales
                  </Link>
                  <Link href="/verificar" className="text-zinc-200 hover:text-emerald-300 transition">
                    Verificar
                  </Link>
                  <Link href="/admin/credenciales" className="text-zinc-200 hover:text-white transition">
                    Admin
                  </Link>
                  <WalletButton />
                </nav>
              </div>
            </header>

            <main className="flex-1 mx-auto w-full max-w-5xl px-6 py-8">{children}</main>
            <footer className="w-full bg-[#181c2a]/90 text-zinc-300 text-sm py-4 flex items-center justify-center shadow-inner">
              <span>
                © {new Date().getFullYear()} Credenciales UNI. Demo para Blockchain UNI. Desarrollado por el equipo TechLab-OTI.
              </span>
            </footer>
          </div>
        </Web3Provider>
      </body>
    </html>
  );
}
