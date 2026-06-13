import { useState } from 'react'
import './index.css'
import HomeScreen from './screens/HomeScreen'
import SlidingTiles from './games/SlidingTiles'
import WordPuzzle from './games/WordPuzzle'
import LogicGrid from './games/LogicGrid'
import Spatial from './games/Spatial'
import Match3 from './games/Match3'

const GAMES = {
  home: HomeScreen,
  sliding: SlidingTiles,
  word: WordPuzzle,
  logic: LogicGrid,
  spatial: Spatial,
  match3: Match3,
}

export default function App() {
  const [screen, setScreen] = useState('home')
  const Screen = GAMES[screen] ?? HomeScreen
  return <Screen onBack={() => setScreen('home')} onPlay={setScreen} />
}
