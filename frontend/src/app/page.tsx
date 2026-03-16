
import Link from "next/link";
import ModelViewer3D from "@/components/ModelViewer3D";
import { BlockchainStatus } from "@/components/ui/blockchain-status";

export default function Home() {
  return (
    <div className="relative min-h-screen w-full bg-gradient-to-br from-[#181c2a] via-[#232946] to-[#1e2a36] flex flex-col items-center font-sans overflow-hidden">
      {/* Modelo 3D como fondo */}
      <div className="pointer-events-none absolute left-0 right-0 top-1/4 z-0 flex items-center justify-center" style={{ transform: 'translateY(80px)' }}>
        <div className="w-[900px] h-[900px] animate-horizontal-move" style={{ transform: 'rotate(-15deg)' }}>
          <ModelViewer3D />
        </div>
      </div>
      {/* Contenido principal */}
      <div className="relative z-10 w-full max-w-3xl flex flex-col items-center pt-16 pb-8 px-2 sm:px-0">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white mb-2 drop-shadow-lg text-center">Credenciales verificables <span className="text-blue-400">UNI</span></h1>
        <p className="text-lg text-zinc-200 font-medium text-center mb-4">Demo visual: gestión y verificación de constancias digitales.<br />Sin conexión real a blockchain ni backend.</p>

        <section className="grid gap-8 md:grid-cols-3 w-full mt-2">
          <div className="rounded-2xl bg-white/10 backdrop-blur-md shadow-2xl hover:shadow-blue-400/30 transition p-8 flex flex-col items-center border border-white/10">
            <h2 className="text-lg font-bold mb-2 text-white">Mis credenciales</h2>
            <p className="mb-6 text-sm text-zinc-200 text-center">Consulta tus constancias y credenciales digitales emitidas por la institución.</p>
            <Link
              href="/mis-credenciales"
              className="rounded-xl bg-gradient-to-r from-blue-500 to-blue-400 px-5 py-2 text-white font-bold shadow-lg hover:from-blue-600 hover:to-blue-500 transition w-full text-center"
            >
              Ir a Mis credenciales
            </Link>
          </div>
          <div className="rounded-2xl bg-white/10 backdrop-blur-md shadow-2xl hover:shadow-emerald-400/30 transition p-8 flex flex-col items-center border border-white/10">
            <h2 className="text-lg font-bold mb-2 text-white">Verificar</h2>
            <p className="mb-6 text-sm text-zinc-200 text-center">Verifica la validez y estado de cualquier credencial usando su ID.</p>
            <Link
              href="/verificar"
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 px-5 py-2 text-white font-bold shadow-lg hover:from-emerald-600 hover:to-emerald-500 transition w-full text-center"
            >
              Ir a Verificar
            </Link>
          </div>
          <div className="rounded-2xl bg-white/10 backdrop-blur-md shadow-2xl hover:shadow-zinc-400/30 transition p-8 flex flex-col items-center border border-white/10">
            <h2 className="text-lg font-bold mb-2 text-white">Panel administrativo</h2>
            <p className="mb-6 text-sm text-zinc-200 text-center">Emite o revoca credenciales como usuario autorizado de la institución.</p>
            <Link
              href="/admin/credenciales"
              className="rounded-xl bg-gradient-to-r from-zinc-800 to-zinc-600 px-5 py-2 text-white font-bold shadow-lg hover:from-zinc-900 hover:to-zinc-700 transition w-full text-center"
            >
              Ir a Admin
            </Link>
          </div>
        </section>

        {/* Estado del Blockchain */}
        <section className="w-full mt-8">
          <BlockchainStatus />
        </section>
      </div>
    </div>
  );
}
