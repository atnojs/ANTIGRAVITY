import {ClassicBoard} from './games/ClassicBoard';
import {classics,type Classic} from './games/clasicos';
function isClassic(s:unknown):s is Classic{return typeof s==='string' && Object.hasOwnProperty.call(classics,s)}
import {Cuaderno} from './games/CuadernoGame';
import {modes,familyOf,sudokuOptions,crosswordOptions,type Mode} from './games/cuaderno';
function isSheet(s:unknown):s is Mode{return typeof s==='string' && Object.hasOwnProperty.call(modes,s)}
import {Hangman} from './games/Hangman';
import { Victory } from './components/Victory';
import { Crossword } from './games/Crossword';
import { MentalGame } from './games/MentalGame';
import { isMental } from './games/mentalEngine';
import { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { TopBar, type AppView } from './components/TopBar';
import { AuthModal } from './components/AuthModal';
import { PrintModal } from './components/PrintModal';
import { ToastStack, type ToastItem } from './components/Toast';
import { HomePage } from './pages/HomePage';
import { LibraryPage, type LibraryTab } from './pages/LibraryPage';
import { SudokuGame } from './games/sudoku/SudokuGame';
import { WordSearchGame } from './games/wordsearch/WordSearchGame';
import { DotsGame } from './games/dots/DotsGame';
import { FamilyGame } from './games/FamilyGame';
import { isFamilyGame } from './games/familyEngine';
import type {
  DotDrawing,
  LibraryItem,
  PrintJob,
  SavedGame,
  SudokuState,
  WordSearchState,
} from './types/game';

function readUrlState(): { view: AppView; tab: LibraryTab } {
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
  const rawTab = params.get('tab');

  const view: AppView =
    rawView === 'sudoku' ||
    rawView === 'sopa' ||
    rawView === 'puntos' ||
    rawView === 'biblioteca' ||
    isClassic(rawView) || isSheet(rawView) || isMental(rawView) || isFamilyGame(rawView)
      ? rawView
      : 'inicio';

  const tab: LibraryTab =
    rawTab === 'guardados' || rawTab === 'historial' ? rawTab : 'en-curso';

  return { view, tab };
}

function writeUrlState(view: AppView, tab: LibraryTab) {
  const url = new URL(window.location.href);
  if (view === 'inicio') {
    url.searchParams.delete('view');
    url.searchParams.delete('tab');
  } else {
    url.searchParams.set('view', view);
    if (view === 'biblioteca') {
      url.searchParams.set('tab', tab);
    } else {
      url.searchParams.delete('tab');
    }
  }
  window.history.replaceState({}, '', url.toString());
}

function AppShell() {
  const initial = readUrlState();
  const [view, setView] = useState<AppView>(initial.view);
  const [libraryTab, setLibraryTab] = useState<LibraryTab>(initial.tab);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [printJob, setPrintJob] = useState<PrintJob | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Handoffs desde Inicio / Biblioteca
  const [resumeTarget, setResumeTarget] = useState<SavedGame | null>(null);
  const [libraryTarget, setLibraryTarget] = useState<LibraryItem | null>(null);

  const notify = useCallback(
    (message: string, variant: 'info' | 'success' | 'error' = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const navigate = useCallback(
    (nextView: AppView) => {
      setView(nextView);
      writeUrlState(nextView, libraryTab);
    },
    [libraryTab]
  );

  const changeTab = useCallback(
    (nextTab: LibraryTab) => {
      setLibraryTab(nextTab);
      writeUrlState('biblioteca', nextTab);
    },
    []
  );

  useEffect(() => {
    function onPopState() {
      const s = readUrlState();
      setView(s.view);
      setLibraryTab(s.tab);
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function handleResumeGame(saved: SavedGame) {
    setLibraryTarget(null);
    setResumeTarget(saved);
    navigate(saved.gameType);
  }

  function handlePlayLibraryItem(item: LibraryItem) {
    setResumeTarget(null);
    setLibraryTarget(item);
    navigate(item.gameType);
  }

  return (
    <>
      <div className="app-shell">
        <TopBar
          activeView={view}
          onNavigate={(next) => {
            setResumeTarget(null);
            setLibraryTarget(null);
            navigate(next);
          }}
          onOpenAuth={() => setAuthModalOpen(true)}
        />

        <main className="main-wrap">
          {view!=='inicio' && <nav className="row-gap" aria-label="Controles del juego"><button className="btn" onClick={()=>navigate('inicio')}>Volver al inicio</button>
          {['sudoku','crucigrama'].includes(familyOf(view)) && <label>Modalidad de {familyOf(view)} <select value={view} onChange={e=>navigate(e.target.value as AppView)}>{Object.entries(familyOf(view)==='sudoku'?sudokuOptions:crosswordOptions).map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label>}</nav>}
          {view === 'inicio' && (
            <HomePage
              onNavigate={navigate}
              onResumeGame={handleResumeGame}
              onOpenAuth={() => setAuthModalOpen(true)}
              onNotify={notify}
            />
          )}

          {view === 'sudoku' && (
            <SudokuGame
              initialSavedGame={resumeTarget?.gameType === 'sudoku' ? resumeTarget : null}
              initialLibraryPayload={
                libraryTarget?.gameType === 'sudoku'
                  ? (libraryTarget.payload as SudokuState)
                  : null
              }
              initialLibraryTitle={
                libraryTarget?.gameType === 'sudoku' ? libraryTarget.title : null
              }
              onOpenPrint={setPrintJob}
              onNotify={notify}
              onRequireAuth={() => {
                notify('Inicia sesión para guardar partidas en tu cuenta.', 'info');
                setAuthModalOpen(true);
              }}
            />
          )}

          {view === 'sopa' && (
            <WordSearchGame
              initialSavedGame={resumeTarget?.gameType === 'sopa' ? resumeTarget : null}
              initialLibraryPayload={
                libraryTarget?.gameType === 'sopa'
                  ? (libraryTarget.payload as WordSearchState)
                  : null
              }
              initialLibraryTitle={
                libraryTarget?.gameType === 'sopa' ? libraryTarget.title : null
              }
              onOpenPrint={setPrintJob}
              onNotify={notify}
              onRequireAuth={() => {
                notify('Inicia sesión para guardar sopas en tu cuenta.', 'info');
                setAuthModalOpen(true);
              }}
            />
          )}

          {view === 'puntos' && (
            <DotsGame
              initialSavedGame={resumeTarget?.gameType === 'puntos' ? resumeTarget : null}
              initialLibraryPayload={
                libraryTarget?.gameType === 'puntos'
                  ? (libraryTarget.payload as DotDrawing)
                  : null
              }
              onOpenPrint={setPrintJob}
              onNotify={notify}
              onRequireAuth={() => {
                notify('Inicia sesión para guardar dibujos y progreso.', 'info');
                setAuthModalOpen(true);
              }}
            />
          )}

          {isClassic(view) && <ClassicBoard key={view} id={view}/>}
          {isSheet(view) && <Cuaderno key={view} mode={view}/>}
          {view==="ahorcado" && <Hangman />}
          {view==="crucigrama" && <Crossword />}
          {isMental(view) && view!=="crucigrama" && view!=="ahorcado" && <MentalGame key={view} id={view} />}
          {isFamilyGame(view) && <FamilyGame key={view} game={view} onBack={() => navigate('inicio')} onPrint={setPrintJob} />}

          {view === 'biblioteca' && (
            <LibraryPage
              activeTab={libraryTab}
              onChangeTab={changeTab}
              onResumeGame={handleResumeGame}
              onPlayLibraryItem={handlePlayLibraryItem}
              onOpenPrint={setPrintJob}
              onOpenAuth={() => setAuthModalOpen(true)}
              onNotify={notify}
            />
          )}
        </main>

        <footer className="footer-bar">
          <span>Pliego — Pasatiempos para jugar o imprimir en A4.</span>
          <span>Compatible con Hostinger + Supabase gratuito.</span>
        </footer>
      </div>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(msg) => notify(msg, 'success')}
      />

      <PrintModal job={printJob} onClose={() => setPrintJob(null)} />

      <Victory />
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}







