import React, { useState, useEffect, useRef } from 'react';
import { SkipBack, Play, Pause, SkipForward, Volume2 } from 'lucide-react';

const TRACKS = [
  { id: 1, title: 'Neon Nights', duration: '03:42', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Cyber Runner', duration: '04:15', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'Digital Dreams', duration: '02:58', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3' },
];

const GRID_SIZE = 20;

type Point = { x: number, y: number };

const generateFood = (snake: Point[]): Point => {
  let newFood: Point;
  let isOccupied = true;
  while (isOccupied) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    // eslint-disable-next-line no-loop-func
    isOccupied = snake.some(segment => segment.x === newFood!.x && segment.y === newFood!.y);
  }
  return newFood!;
};

export default function App() {
  // Audio State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Snake State
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]);
  const [direction, setDirection] = useState<Point>({ x: 0, y: -1 });
  const [nextDirection, setNextDirection] = useState<Point>({ x: 0, y: -1 });
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(12450);
  const [isGameActive, setIsGameActive] = useState(false);
  
  const moveIntervalRef = useRef<number | NodeJS.Timeout | null>(null);

  // Audio Logic
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio(TRACKS[currentTrackIndex].url);
      audioRef.current.loop = true;
    } else {
      audioRef.current.src = TRACKS[currentTrackIndex].url;
    }
    
    if (isPlaying) {
      audioRef.current.play().catch(e => console.error("Audio playback failed", e));
    }
    
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio playback failed", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const skipTrack = () => setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);

  // Snake Engine
  const startGame = () => {
    setSnake([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]);
    setDirection({ x: 0, y: -1 });
    setNextDirection({ x: 0, y: -1 });
    setFood(generateFood([{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]));
    
    if (score > highScore) {
      setHighScore(score);
    }
    setScore(0);
    setGameOver(false);
    setIsGameActive(true);
  };

  const stopGame = () => {
    setIsGameActive(false);
    setGameOver(true);
    if (score > highScore) {
      setHighScore(score);
    }
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (direction.y !== 1) setNextDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
          if (direction.y !== -1) setNextDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
          if (direction.x !== 1) setNextDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
          if (direction.x !== -1) setNextDirection({ x: 1, y: 0 });
          break;
        case 'Enter':
        case ' ':
          if (!isGameActive) startGame();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, isGameActive]);

  useEffect(() => {
    if (!isGameActive || gameOver) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const newHead = {
          x: head.x + nextDirection.x,
          y: head.y + nextDirection.y
        };

        // Wall collision
        if (
          newHead.x < 0 || 
          newHead.x >= GRID_SIZE || 
          newHead.y < 0 || 
          newHead.y >= GRID_SIZE
        ) {
          stopGame();
          return prevSnake;
        }

        // Self collision
        if (prevSnake.some((segment, index) => index !== prevSnake.length - 1 && segment.x === newHead.x && segment.y === newHead.y)) {
          stopGame();
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];
        
        // Food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop(); // remove tail
        }

        setDirection(nextDirection);
        return newSnake;
      });
    };

    moveIntervalRef.current = setInterval(moveSnake, 120);

    return () => {
      if (moveIntervalRef.current) clearInterval(moveIntervalRef.current as NodeJS.Timeout);
    };
  }, [nextDirection, food, isGameActive, gameOver]);


  return (
    <div className="w-full h-screen bg-[#050505] flex flex-col p-4 md:p-6 space-y-4 md:space-y-6">
      <header className="flex items-center justify-between glass p-4 md:p-6 rounded-2xl flex-shrink-0">
        <div className="flex items-center space-x-4 md:space-x-6">
          <div className="w-12 h-12 md:w-16 md:h-16 neon-border-magenta rounded-lg flex items-center justify-center bg-black overflow-hidden hide-on-mobile">
            <div className="w-full h-full bg-gradient-to-tr from-purple-900 to-pink-600 opacity-80" />
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight neon-text-cyan uppercase">Neon Nights</h1>
            <p className="text-[10px] md:text-xs text-gray-400 font-mono tracking-widest uppercase">Synthwave AI • 128 BPM</p>
          </div>
        </div>
        <div className="flex items-center space-x-6 md:space-x-12">
          <div className="text-center">
            <p className="text-[10px] text-cyan-400 font-bold uppercase tracking-[0.2em] mb-1">Score</p>
            <p className="text-xl md:text-4xl font-black text-white font-mono">{score.toString().padStart(5, '0')}</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] text-magenta-400 font-bold uppercase tracking-[0.2em] mb-1">High Score</p>
            <p className="text-xl md:text-4xl font-black text-gray-500 font-mono">{Math.max(score, highScore).toString().padStart(5, '0')}</p>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col-reverse md:flex-row gap-4 md:space-x-6 overflow-hidden min-h-0">
        <aside className="w-full md:w-72 flex flex-col space-y-4 flex-shrink-0 overflow-y-auto">
          <div className="glass p-4 rounded-xl flex-1 flex flex-col">
            <h2 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-4">Playlist</h2>
            <div className="space-y-3 flex-1 overflow-y-auto">
              {TRACKS.map((track, idx) => {
                const isActive = idx === currentTrackIndex;
                return (
                  <div 
                    key={track.id} 
                    className={`p-3 rounded-md flex items-center justify-between text-sm cursor-pointer transition-colors ${isActive ? 'bg-cyan-500/10 border-l-2 border-cyan-400 rounded-r-md text-white font-medium' : 'hover:bg-white/5 text-gray-400'}`} 
                    onClick={() => {
                      setCurrentTrackIndex(idx);
                      setIsPlaying(true);
                    }}
                  >
                    <span className="truncate pr-2">{idx + 1}. {track.title}</span>
                    <span className={`text-xs flex-shrink-0 ${isActive ? 'text-cyan-300' : ''}`}>{track.duration}</span>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="glass p-4 rounded-xl h-24 md:h-32 flex flex-col justify-center text-center">
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">System Status</p>
            <p className="text-green-400 text-sm font-mono mt-1 underline decoration-green-400/30">
              {isGameActive && !gameOver ? 'SYNK_ENGINE_ACTIVE' : 'SYNK_ENGINE_READY'}
            </p>
          </div>
        </aside>

        <section 
          className="flex-1 glass rounded-2xl relative grid-pattern flex items-center justify-center border border-cyan-500/20 overflow-hidden cursor-pointer" 
          onClick={!isGameActive || gameOver ? startGame : undefined}
        >
          <div className="relative w-full max-w-[540px] aspect-square border border-white/5 flex flex-wrap content-start bg-black/40">
            <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none text-6xl md:text-9xl font-black text-white select-none">
              SNAKE
            </div>

            {isGameActive && !gameOver ? (
              <div 
                className="absolute inset-0 grid"
                style={{ 
                  gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                  gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
                }}
              >
                {/* Food */}
                <div 
                  className="bg-red-500 rounded-full animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.8)]"
                  style={{ gridColumn: food.x + 1, gridRow: food.y + 1, margin: '2px' }}
                />
                
                {/* Snake */}
                {snake.map((segment, index) => (
                  <div 
                    key={`${index}-${segment.x}-${segment.y}`}
                    className="neon-bg-green rounded-sm m-[1px] relative"
                    style={{ gridColumn: segment.x + 1, gridRow: segment.y + 1 }}
                  >
                    {index === 0 && (
                      <>
                        <div className="absolute top-1 left-1 w-1.5 h-1.5 bg-black/60 rounded-full" />
                        <div className="absolute bottom-1 left-1 w-1.5 h-1.5 bg-black/60 rounded-full" />
                      </>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center z-20 text-center pointer-events-none">
                {gameOver && (
                  <div className="text-magenta-400 font-bold text-2xl mb-4 font-mono select-none">CONNECTION LOST</div>
                )}
                <div className="text-cyan-400 font-bold text-xl uppercase tracking-widest animate-pulse select-none">
                  {gameOver ? '[ RESTART ]' : '[ INITIALIZE ]'}
                </div>
              </div>
            )}
          </div>
          <div className="absolute bottom-4 right-6 text-[10px] text-gray-500 font-mono hidden md:block select-none pointer-events-none">LEVEL 04 // 60FPS</div>
        </section>
      </main>

      <footer className="h-20 md:h-24 glass rounded-2xl flex items-center px-4 md:px-10 justify-between border-t border-white/5 flex-shrink-0">
        <div className="flex items-center space-x-4 w-1/3">
          <div className="h-1 flex-1 bg-white/10 rounded-full overflow-hidden hidden md:block">
            <div className="h-full bg-gradient-to-r from-cyan-400 to-magenta-500" style={{ width: '60%' }} />
          </div>
          <span className="text-[10px] font-mono text-gray-400 hidden md:block">02:14 / {TRACKS[currentTrackIndex].duration}</span>
        </div>
        
        <div className="flex items-center justify-center space-x-6 md:space-x-8 w-1/3 md:w-auto">
          <button className="text-gray-400 hover:text-white transition-colors" onClick={prevTrack}>
            <SkipBack size={24} />
          </button>
          <button 
            className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-white flex items-center justify-center text-black hover:scale-105 transition-transform"
            onClick={togglePlay}
          >
            {isPlaying ? <Pause size={24} className="fill-current" /> : <Play size={24} className="fill-current ml-1" />}
          </button>
          <button className="text-gray-400 hover:text-white transition-colors" onClick={skipTrack}>
            <SkipForward size={24} />
          </button>
        </div>

        <div className="flex items-center justify-end space-x-4 w-1/3">
          <Volume2 size={20} className="text-gray-400 hidden md:block" />
          <div className="w-24 h-1 bg-white/10 rounded-full overflow-hidden hidden md:block">
            <div className="h-full w-4/5 bg-white" />
          </div>
        </div>
      </footer>
    </div>
  );
}

