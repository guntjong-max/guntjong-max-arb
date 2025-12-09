
import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { AccountPanel } from './components/AccountPanel';
import { Configuration } from './components/Configuration';
import { Monitoring } from './components/Monitoring';
import { Logs } from './components/Logs';
import { 
  SystemHealth, 
  ConnectionStatus, 
  BetConfig, 
  LiveOpp, 
  BetHistory, 
  LogEntry 
} from './types';

// DUMMY DATA GENERATORS
const generateRandomId = () => Math.random().toString(36).substr(2, 9);
const getTime = () => new Date().toLocaleTimeString('en-GB', { hour12: false });

// INITIAL DUMMY DATA FOR DEMONSTRATION
const INITIAL_SCANNER_DATA: LiveOpp[] = [
  { id: 's1', match: 'Man City vs Liverpool', league: 'EPL', market: 'HT HDP', line: '0.0', oddsA: 2.10, oddsB: 1.98, profit: 4.25, time: '19:30:15' },
  { id: 's2', match: 'Real Madrid vs Barcelona', league: 'La Liga', market: 'FT O/U', line: '3.5', oddsA: 1.85, oddsB: 2.30, profit: 3.10, time: '19:31:00' },
  { id: 's3', match: 'Lakers vs Warriors', league: 'NBA', market: 'HT HDP', line: '-4.5', oddsA: 1.95, oddsB: 1.95, profit: 1.5, time: '19:32:45' }
];

const INITIAL_HISTORY_DATA: BetHistory[] = [
  { id: 'h1', time: '19:25:10', match: 'Chelsea vs Arsenal', market: 'HT HDP', line: '0.25', pick: 'Home', odds: 0.98, stake: 200, status: 'ACCEPTED', site: 'nova88/saba', profit: 196 },
  { id: 'h2', time: '19:15:00', match: 'Juventus vs Milan', market: 'FT O/U', line: '2.5', pick: 'Over', odds: 1.05, stake: 150, status: 'REJECTED', site: 'qq188/s bet' },
  { id: 'h3', time: '19:00:30', match: 'PSG vs Lyon', market: 'FT HDP', line: '-1.5', pick: 'Away', odds: 0.88, stake: 500, status: 'ACCEPTED', site: 'cmd368', profit: 440 }
];

const App: React.FC = () => {
  // --- STATE ---
  
  // 1. Status
  const [health, setHealth] = useState<SystemHealth>({
    engineApi: ConnectionStatus.CONNECTED,
    database: ConnectionStatus.CONNECTED,
    redis: ConnectionStatus.CONNECTED,
    worker: ConnectionStatus.STANDBY
  });

  // 2. Account State (Dual Accounts)
  const [account1, setAccount1] = useState({ isRunning: false, ping: 45, balance: 5000.00 });
  const [account2, setAccount2] = useState({ isRunning: false, ping: 38, balance: 10420.50 });
  
  // 3. Config
  const [config, setConfig] = useState<BetConfig>({
    tier1: 500,
    tier2: 200,
    tier3: 50,
    minProfit: 3,
    maxProfit: 10,
    maxMinuteHT: 35,
    maxMinuteFT: 85,
    matchFilter: 'PREMATCH',
    markets: {
      ftHdp: true,
      ftOu: true,
      ft1x2: false,
      htHdp: true,
      htOu: true,
      ht1x2: false,
    }
  });

  // 4. Monitoring Data
  const [scannerData, setScannerData] = useState<LiveOpp[]>(INITIAL_SCANNER_DATA);
  const [historyData, setHistoryData] = useState<BetHistory[]>(INITIAL_HISTORY_DATA);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  // --- EFFECT: SIMULATION LOOP ---
  useEffect(() => {
    const addLog = (level: LogEntry['level'], message: string) => {
      setLogs(prev => [...prev.slice(-99), {
        id: generateRandomId(),
        timestamp: getTime(),
        level,
        message
      }]);
    };

    // Initial log
    if (logs.length === 0) {
      addLog('INFO', 'System initialized. Waiting for command.');
      addLog('INFO', 'Loaded 3 cached opportunities from database.');
    }

    const interval = setInterval(() => {
      // Simulate Ping Fluctuations
      setAccount1(prev => ({ ...prev, ping: Math.max(20, prev.ping + Math.floor(Math.random() * 10 - 5)) }));
      setAccount2(prev => ({ ...prev, ping: Math.max(20, prev.ping + Math.floor(Math.random() * 10 - 5)) }));

      // Simulate random connection glitches
      if (Math.random() > 0.98) {
        setHealth(prev => ({ ...prev, redis: ConnectionStatus.ERROR }));
        addLog('ERROR', 'Redis connection timed out');
        setTimeout(() => {
            setHealth(prev => ({ ...prev, redis: ConnectionStatus.CONNECTED }));
            addLog('SUCCESS', 'Redis connection restored');
        }, 2000);
      }

      const isAnyBotRunning = account1.isRunning || account2.isRunning;

      // Only simulate finding bets if at least one bot is running
      if (isAnyBotRunning) {
        // Toggle Worker Status
        const isProcessing = Math.random() > 0.5;
        setHealth(prev => ({ ...prev, worker: isProcessing ? ConnectionStatus.PROCESSING : ConnectionStatus.STANDBY }));

        // 30% chance to find a scanner opportunity
        if (Math.random() > 0.7) {
            const teams = ["Man Utd vs Liverpool", "Real Madrid vs Barca", "PSG vs Lyon", "Milan vs Inter", "Ajax vs PSV", "Porto vs Benfica"];
            const leagues = ["EPL", "La Liga", "Ligue 1", "Serie A", "Eredivisie", "Liga NOS"];
            const markets = ["HT HDP", "FT HDP", "HT O/U", "FT O/U"];
            const idx = Math.floor(Math.random() * teams.length);
            const mIdx = Math.floor(Math.random() * markets.length);
            
            const newOpp: LiveOpp = {
                id: generateRandomId(),
                time: getTime(),
                match: teams[idx],
                league: leagues[idx],
                market: markets[mIdx],
                line: (Math.random() * 2).toFixed(2),
                oddsA: 0.90 + Math.random() * 0.2,
                oddsB: 0.90 + Math.random() * 0.2,
                profit: 3 + Math.random() * 5
            };
            setScannerData(prev => [newOpp, ...prev.slice(0, 9)]);
            addLog('INFO', `Scanner found: ${newOpp.match} [${newOpp.profit.toFixed(2)}%]`);

            // 30% chance to execute a bet from this opp
            if (Math.random() > 0.7) {
                const stake = config.tier2;
                const profitAmt = stake * (newOpp.profit / 100);
                
                // Randomly assign to an active account
                const isAcc1 = account1.isRunning && (!account2.isRunning || Math.random() > 0.5);
                const site = isAcc1 ? 'nova88/saba' : 'afb/sport';
                const odds = newOpp.oddsA - 1;

                const newBet: BetHistory = {
                    id: generateRandomId(),
                    time: getTime(),
                    match: newOpp.match,
                    market: newOpp.market,
                    line: newOpp.line,
                    pick: Math.random() > 0.5 ? 'Home' : 'Away',
                    odds: odds,
                    stake: stake,
                    status: 'RUNNING', // Start as running
                    site: site
                };
                
                setHistoryData(prev => [newBet, ...prev.slice(0, 19)]);
                addLog('WARN', `Placing bet on ${site}: ${newOpp.match}...`);
                
                // Simulate result after 2 seconds
                setTimeout(() => {
                    const success = Math.random() > 0.2; // 80% success rate
                    setHistoryData(prev => prev.map(b => b.id === newBet.id ? { 
                        ...b, 
                        status: success ? 'ACCEPTED' : 'REJECTED',
                        profit: success ? (stake * odds) : undefined
                    } : b));
                    
                    if (success) {
                        const winAmount = stake * odds;
                        if (isAcc1) {
                            setAccount1(prev => ({ ...prev, balance: prev.balance + winAmount }));
                        } else {
                            setAccount2(prev => ({ ...prev, balance: prev.balance + winAmount }));
                        }
                        addLog('SUCCESS', `Bet ACCEPTED: ${newOpp.match}. Profit: $${winAmount.toFixed(2)}`);
                    } else {
                        addLog('ERROR', `Bet REJECTED: ${newOpp.match} - Odds changed`);
                    }
                }, 2000);
            }
        }
      } else {
          setHealth(prev => ({ ...prev, worker: ConnectionStatus.STANDBY }));
      }

    }, 1500);

    return () => clearInterval(interval);
  }, [account1.isRunning, account2.isRunning, config, logs.length]);

  const toggleAccount1 = useCallback(() => {
    setAccount1(prev => {
        const newState = !prev.isRunning;
        setLogs(prevLogs => [...prevLogs, {
            id: generateRandomId(),
            timestamp: getTime(),
            level: newState ? 'SUCCESS' : 'WARN',
            message: newState ? '*** ACCOUNT 1 STARTED ***' : '*** ACCOUNT 1 STOPPED ***'
        }]);
        return { ...prev, isRunning: newState };
    });
  }, []);

  const toggleAccount2 = useCallback(() => {
    setAccount2(prev => {
        const newState = !prev.isRunning;
        setLogs(prevLogs => [...prevLogs, {
            id: generateRandomId(),
            timestamp: getTime(),
            level: newState ? 'SUCCESS' : 'WARN',
            message: newState ? '*** ACCOUNT 2 STARTED ***' : '*** ACCOUNT 2 STOPPED ***'
        }]);
        return { ...prev, isRunning: newState };
    });
  }, []);

  return (
    <div className="min-h-screen bg-gray-950 text-slate-200 font-sans pb-8">
      
      <Header health={health} totalBalance={account1.balance + account2.balance} />

      <main className="max-w-7xl mx-auto p-4 space-y-4">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          
          {/* Left Column: Accounts & Config (3 cols) */}
          <div className="lg:col-span-3 space-y-4 flex flex-col">
            {/* Account Panel 1 */}
            <AccountPanel 
              label="Account A (Soft)" 
              initialSportsbook="nova88/saba"
              balance={account1.balance}
              isConnected={true} 
              isRunning={account1.isRunning} 
              ping={account1.ping}
              onToggleBot={toggleAccount1}
            />
             {/* Account Panel 2 */}
            <AccountPanel 
              label="Account B (Sharp)" 
              initialSportsbook="qq188/s bet"
              balance={account2.balance}
              isConnected={true} 
              isRunning={account2.isRunning} 
              ping={account2.ping}
              onToggleBot={toggleAccount2}
            />
            
            <div className="flex-1">
                <Configuration config={config} onChange={setConfig} />
            </div>
          </div>

          {/* Right Column: Monitoring & Logs (9 cols) */}
          <div className="lg:col-span-9 space-y-4 flex flex-col">
            <div className="flex-1">
                <Monitoring 
                    scannerData={scannerData} 
                    historyData={historyData}
                    initialBalance={15420.50}
                    currentBalance={account1.balance + account2.balance}
                />
            </div>
            <div className="h-64">
                <Logs logs={logs} />
            </div>
          </div>

        </div>

      </main>
    </div>
  );
};

export default App;
