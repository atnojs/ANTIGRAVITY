import {useRef} from 'react';
import {useAuth} from '../context/AuthContext';
import {celebrate} from '../components/Victory';
import {addGameHistory} from './storage';
import {labelGameType} from './format';
import type {HistoryGameType} from '../types/game';

export function useRoundHistory(gameType:HistoryGameType, difficulty:string){
  const {user}=useAuth();
  const round=useRef({started:Date.now(),recorded:false});
  function resetHistory(){round.current={started:Date.now(),recorded:false}}
  function finishRound(){
    celebrate();
    const current=round.current;
    if(!user || current.recorded)return;
    current.recorded=true;
    void addGameHistory({userId:user.id,gameType,title:labelGameType(gameType),difficulty,
      durationSeconds:(Date.now()-current.started)/1000}).catch(()=>{
        current.recorded=false;
        window.alert('No se pudo guardar esta partida en el historial.');
      });
  }
  return {finishRound,resetHistory};
}
