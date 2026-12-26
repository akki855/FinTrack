import { LuMoon, LuSun, LuWallet } from 'react-icons/lu';
import { useTheme } from '../../context/useTheme';
import preview from '../../assets/images/Card2.png';

export default function AuthLayout({ children }) {
  const { theme, toggleTheme } = useTheme();
  const dark = theme === 'dark';

  return (
    <main className="theme-bg theme-text grid min-h-dvh lg:grid-cols-[55%_45%]">
      <section className="flex min-w-0 flex-col px-5 py-4 sm:px-10">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-xl font-bold">
            <span className="rounded-xl bg-violet-700 p-2.5 text-white">
              <LuWallet size={22} />
            </span>
            <span>Fin<span className={dark ? 'text-violet-300' : 'text-violet-700'}>Track</span></span>
          </div>
          <button type="button" onClick={toggleTheme}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="theme-card rounded-xl border p-3 hover:shadow-md focus-visible:outline-violet-500">
            {dark ? <LuSun size={20} /> : <LuMoon size={20} />}
          </button>
        </header>
        <div className="flex flex-1 items-center justify-center py-5">
          <div className="w-full max-w-md">{children}</div>
        </div>
        <footer className="theme-muted text-center text-xs">
          © {new Date().getFullYear()} FinTrack
        </footer>
      </section>
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-violet-700 via-purple-800 to-indigo-950 text-white lg:block">
        <div className="absolute inset-0 flex flex-col justify-center gap-6 p-[4vw]">
          <div>
            <h2 className="text-3xl font-bold leading-tight xl:text-5xl">
              See where your<br />money goes.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-violet-100">
              Compare income and expenses, spot spending patterns and download your reports.
            </p>
          </div>
          <img src={preview} alt="FinTrack transaction preview"
            className="min-h-0 max-h-[45dvh] max-w-full self-center rounded-2xl object-contain shadow-xl" />
        </div>
      </aside>
    </main>
  );
}
