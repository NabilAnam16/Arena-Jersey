import Link from "next/link";
import { ShieldCheck, Truck, CreditCard } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <img
                src="/images/arena-jersey-logo.jpg"
                alt="Logo Arena Jersey"
                className="h-11 w-11 rounded-xl object-cover ring-1 ring-amber-400/30"
              />
              <div>
                <h3 className="text-lg font-extrabold text-white">
                  ARENA JERSEY
                </h3>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
                  Original Jersey Store
                </p>
              </div>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Toko jersey bola original terpercaya di Indonesia. Menyediakan
              jersey resmi Timnas Indonesia, Liga Inggris, La Liga, Serie A, dan
              Liga 1 Indonesia dengan jaminan keaslian 100%.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1.5 ring-1 ring-slate-800">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Original BNWT
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1.5 ring-1 ring-slate-800">
                <CreditCard className="h-4 w-4 text-emerald-400" />
                QRIS, VA & E-Wallet
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1.5 ring-1 ring-slate-800">
                <Truck className="h-4 w-4 text-emerald-400" />
                JNE, J&T, SiCepat, AnterAja
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">
              Belanja
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/katalog" className="hover:text-emerald-400">
                  Semua Jersey
                </Link>
              </li>
              <li>
                <Link
                  href="/katalog?klub=Timnas+Indonesia"
                  className="hover:text-emerald-400"
                >
                  Timnas Indonesia
                </Link>
              </li>
              <li>
                <Link href="/keranjang" className="hover:text-emerald-400">
                  Keranjang Belanja
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">
              Layanan Pelanggan
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/lacak" className="hover:text-emerald-400">
                  Cek Resi & Lacak Pesanan
                </Link>
              </li>
              <li>
                <Link href="/pesanan-saya" className="hover:text-emerald-400">
                  Pesanan Saya
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} Arena Jersey. Seluruh hak cipta
          dilindungi.
        </div>
      </div>
    </footer>
  );
}
