import {classics,type Classic} from '../games/clasicos';
import {modes,familyOf,type Mode} from '../games/cuaderno';
import { mentalGames, type MentalId } from '../games/mentalEngine';
import { BookOpen, Grid3X3, LogIn, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { games, type FamilyGameId } from '../games/familyEngine';

export type AppView = 'inicio' | 'sudoku' | 'sopa' | 'puntos' | 'biblioteca' | FamilyGameId | MentalId | Mode | Classic;

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenAuth: () => void;
}

export function TopBar({ activeView, onNavigate, onOpenAuth }: TopBarProps) {
  const { user, signOut } = useAuth();

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate('inicio')}
          aria-label="Ir al inicio de Pasatiempos"
        >
          <span className="brand-mark" aria-hidden="true">
            <Grid3X3 size={18} />
          </span>
          <span>Pasatiempos</span>
        </button>

        <nav className="nav-pills" aria-label="Navegación principal">
          <button
            type="button"
            className={`nav-pill ${activeView === 'inicio' ? 'nav-pill--active' : ''}`}
            onClick={() => onNavigate('inicio')}
          >
            Inicio
          </button>
          <select className="nav-pill" aria-label="Juegos"
            value={['inicio', 'biblioteca'].includes(activeView) ? '' : familyOf(activeView)}
            onChange={event => onNavigate(event.target.value as AppView)}>
            <option value="" disabled>Juegos</option>
            <option value="sudoku">Sudoku</option>
            <option value="sopa">Sopa de letras</option>
            {Object.entries({...modes,...classics}).filter(([id])=>familyOf(id)===id).map(([id,title])=><option key={id} value={id}>{title}</option>)}<option value="puntos">Unir los puntos</option>
            {[...games,...mentalGames].map(game => <option key={game.id} value={game.id}>{game.title}</option>)}
          </select>
          <button
            type="button"
            className={`nav-pill ${activeView === 'biblioteca' ? 'nav-pill--active' : ''}`}
            onClick={() => onNavigate('biblioteca')}
          >
            <BookOpen size={15} />
            Mi biblioteca
          </button>
        </nav>

        <div className="topbar-actions">
          {user ? (
            <>
              <span className="tag" title={user.email}>
                <User size={14} />
                {user.displayName}
              </span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => void signOut()}>
                <LogOut size={15} />
                Salir
              </button>
            </>
          ) : (
            <button type="button" className="btn btn--primary btn--sm" onClick={onOpenAuth}>
              <LogIn size={15} />
              Entrar
            </button>
          )}
        </div>
      </div>
    </header>
  );
}






