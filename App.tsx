
import React, { useState } from 'react';
import { MASTER_DATA } from './data';
import { Question } from './types';

const PARTS = [
  { id: 1, name: "Part 1", title: "Multiple Choice Gap-fill", description: "Choose the correct word from four options to fill in the blanks.", prefix: "1." },
  { id: 2, name: "Part 2", title: "Open Cloze", description: "Fill in each blank with a single appropriate word. No options provided.", prefix: "2." },
  { id: 3, name: "Part 3", title: "Word Formation", description: "Use the base word in brackets to form a word that fits the gap.", prefix: "3." },
  { id: 4, name: "Part 4", title: "Multiple Choice Reading", description: "Answer comprehension questions based on the text.", prefix: "4." },
  { id: 5, name: "Part 5", title: "Matching", description: "Match the statements to the correct sections of the text.", prefix: "5." },
];

type ViewState = 'home' | 'part-list' | 'practice';

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('home');
  const [activePartId, setActivePartId] = useState<number | null>(null);
  const [currentIdx, setCurrentIdx] = useState<number | null>(null);
  const [userAnswers, setUserAnswers] = useState<{ [key: string]: string }>({});
  const [showResults, setShowResults] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showAnswers, setShowAnswers] = useState<{ [key: string]: boolean }>({});

  const currentPractice = currentIdx !== null ? MASTER_DATA[currentIdx] : null;
  const currentPart = activePartId !== null ? PARTS.find(p => p.id === activePartId) : null;

  const navigateToHome = () => {
    setView('home');
    setActivePartId(null);
    setCurrentIdx(null);
    setShowResults(false);
    setShowModal(false);
  };

  const navigateToPart = (partId: number) => {
    setActivePartId(partId);
    setView('part-list');
    setShowResults(false);
    setShowModal(false);
  };

  const startPractice = (practiceId: string) => {
    const idx = MASTER_DATA.findIndex(p => p.practiceId === practiceId);
    setCurrentIdx(idx);
    setView('practice');
    setShowResults(false);
    setShowModal(false);
  };

  const handleAnswerChange = (qNum: number, value: string) => {
    if (!currentPractice || showResults) return;
    setUserAnswers((prev) => ({
      ...prev,
      [`${currentPractice.practiceId}-${qNum}`]: value,
    }));
  };

  const handleCheckResults = () => {
    setShowResults(true);
    setShowModal(true);
  };

  const handleRetry = () => {
    if (!currentPractice) return;
    const prefix = `${currentPractice.practiceId}-`;
    setUserAnswers(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(key => {
        if (key.startsWith(prefix)) delete next[key];
      });
      return next;
    });
    setShowResults(false);
    setShowModal(false);
  };

  const toggleAnswers = () => {
    if (!currentPractice) return;
    setShowAnswers(prev => ({
      ...prev,
      [currentPractice.practiceId]: !prev[currentPractice.practiceId]
    }));
  };

  const getScore = () => {
    if (!currentPractice) return 0;
    return currentPractice.questions.reduce((acc, q) => {
      const userAnswer = (userAnswers[`${currentPractice.practiceId}-${q.number}`] || '').trim().toLowerCase();
      const correctAnswers = q.answer.toLowerCase().split('/').map(a => a.trim());
      return acc + (correctAnswers.includes(userAnswer) ? 1 : 0);
    }, 0);
  };

  const renderPassageWithGaps = () => {
    if (!currentPractice || !currentPractice.passage) return null;
    const parts = currentPractice.passage.split(/(\(\d+\)\s*[_]+|_?\(\d+\)_?|_________+|__+)/);
    let gapCounter = 0;

    return (
      <div className="bg-[#1e1e1e] p-8 md:p-12 rounded-3xl border border-gray-800 mb-12 leading-relaxed text-lg text-gray-200 shadow-xl">
        {parts.map((part, idx) => {
          const markerMatch = part.match(/\((\d+)\)/);
          const isGapMarker = markerMatch || /(___+|——+)/.test(part);
          if (isGapMarker) {
            let qNum = markerMatch ? parseInt(markerMatch[1]) : 0;
            if (part.includes('(0)')) return <span key={idx} className="font-bold italic text-blue-400 bg-blue-900/30 px-2 rounded mx-1">{part}</span>;
            if (qNum === 0) {
              gapCounter = gapCounter || (currentPractice.questions[0]?.number - 1);
              gapCounter++;
              qNum = gapCounter;
            }
            const question = currentPractice.questions.find(q => q.number === qNum);
            if (!question) return <span key={idx} className="mx-1 text-gray-600">{part}</span>;
            const userAnswer = (userAnswers[`${currentPractice.practiceId}-${question.number}`] || '').trim().toLowerCase();
            const isCorrect = question.answer.toLowerCase().split('/').map(a => a.trim()).includes(userAnswer);
            const isUnanswered = userAnswer === '';

            if (currentPractice.type === 'mcq') {
              return (
                <span key={idx} className="inline-flex flex-col items-center align-middle mx-1 group/gap">
                  <span className="flex items-center">
                    <span className="font-bold text-blue-500 mr-1">({question.number})</span>
                    <select
                      value={userAnswer.toUpperCase()}
                      onChange={(e) => handleAnswerChange(question.number, e.target.value.toLowerCase())}
                      disabled={showResults}
                      className={`px-3 py-1 min-w-[80px] max-w-[220px] border-b-2 bg-[#2a2a2a] rounded-lg outline-none text-left font-black cursor-pointer transition-all appearance-none ${
                        showResults 
                          ? (isCorrect ? 'border-emerald-500 text-emerald-400' : 'border-rose-500 text-rose-400') 
                          : 'border-blue-500/40 text-white hover:border-blue-500 hover:bg-[#333333]'
                      }`}
                    >
                      <option value="" className="bg-[#1e1e1e] text-gray-500">...</option>
                      {Object.keys(question.options || {}).sort().map(k => (
                        <option key={k} value={k.toUpperCase()} className="bg-[#1e1e1e] text-white py-2">
                          {k}. {question.options?.[k]}
                        </option>
                      ))}
                    </select>
                    {showResults && isCorrect && <span className="text-emerald-500 ml-1">✓</span>}
                  </span>
                  {showResults && !isCorrect && (
                    <span className="text-[10px] font-black text-emerald-500 mt-1 uppercase whitespace-nowrap bg-emerald-950/20 px-2 py-0.5 rounded border border-emerald-900/30">
                      Đáp án đúng: {question.answer}. {question.options?.[question.answer.toUpperCase()]}
                    </span>
                  )}
                </span>
              );
            }
            return (
              <span key={idx} className="inline-flex flex-col items-center align-middle mx-1">
                <span className="flex items-center">
                  <span className="font-bold text-blue-500 mr-1">({question.number})</span>
                  <input
                    type="text"
                    value={userAnswers[`${currentPractice.practiceId}-${question.number}`] || ''}
                    onChange={(e) => handleAnswerChange(question.number, e.target.value)}
                    disabled={showResults}
                    className={`px-3 py-1 w-32 border bg-[#2a2a2a] rounded-lg text-center font-bold transition-all outline-none ${
                      showResults ? (isCorrect ? 'border-emerald-500 text-emerald-400' : isUnanswered ? 'border-amber-500' : 'border-rose-500 text-rose-400') : 'border-gray-700 focus:border-blue-500'
                    }`}
                  />
                  {currentPractice.type === 'word-formation' && question.clue && <span className="ml-1 text-[10px] font-black text-gray-500 uppercase">({question.clue})</span>}
                </span>
                {showResults && !isCorrect && <span className="text-[10px] font-black text-emerald-400 mt-1">{question.answer}</span>}
              </span>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </div>
    );
  };

  const renderStandAloneQuestion = (q: Question) => {
    if (!currentPractice) return null;
    const userAnswer = (userAnswers[`${currentPractice.practiceId}-${q.number}`] || '').trim().toLowerCase();
    const isCorrect = userAnswer === q.answer.toLowerCase();

    if (currentPractice.type === 'mcq') {
      return (
        <div key={q.number} className="mb-6 p-6 bg-[#1e1e1e] rounded-2xl border border-gray-800">
          <p className="font-bold text-lg mb-4 text-gray-100 flex items-start">
            <span className="bg-blue-600 text-white w-8 h-8 rounded-lg flex items-center justify-center mr-4 flex-shrink-0 text-sm">{q.number}</span>
            {q.text}
          </p>
          <div className="grid grid-cols-1 gap-3 ml-12">
            {Object.entries(q.options || {}).map(([key, value]) => (
              <label key={key} className={`flex items-start p-4 border rounded-xl cursor-pointer transition-all ${userAnswer === key.toLowerCase() ? (showResults ? (isCorrect ? 'bg-emerald-900/10 border-emerald-500' : 'bg-rose-900/10 border-rose-500') : 'bg-blue-900/10 border-blue-500') : 'bg-[#252525] border-transparent hover:border-gray-700'}`}>
                <input type="radio" name={`q-${q.number}`} className="mt-1 mr-4 w-5 h-5 accent-blue-500" value={key.toLowerCase()} checked={userAnswer === key.toLowerCase()} onChange={(e) => handleAnswerChange(q.number, e.target.value)} disabled={showResults} />
                <div className="flex-1 text-gray-300"><span className="font-black text-blue-500 mr-2">{key}.</span> {value}</div>
              </label>
            ))}
          </div>
          {showResults && !isCorrect && <div className="mt-4 ml-12 text-emerald-400 font-bold text-sm">Correct Answer: {q.answer.toUpperCase()}</div>}
        </div>
      );
    }

    if (currentPractice.type === 'matching') {
      return (
        <div key={q.number} className="flex flex-col md:flex-row items-center justify-between mb-4 p-5 bg-[#1e1e1e] rounded-xl border border-gray-800">
          <p className="flex-1 text-gray-300 mr-6 mb-3 md:mb-0"><span className="font-black text-blue-500 mr-2">{q.number}.</span> {q.text}</p>
          <div className="flex items-center space-x-3 w-full md:w-auto">
            <select value={userAnswer.toUpperCase()} onChange={(e) => handleAnswerChange(q.number, e.target.value)} disabled={showResults} className={`w-full md:w-32 p-3 font-bold bg-[#2a2a2a] border rounded-xl appearance-none outline-none ${showResults ? (isCorrect ? 'border-emerald-500 text-emerald-400' : 'border-rose-500 text-rose-400') : 'border-gray-700 focus:border-blue-500'}`}>
              <option value="">Select...</option>
              {q.sections?.map(sec => <option key={sec} value={sec}>Section {sec}</option>)}
            </select>
            {showResults && !isCorrect && <span className="text-xs font-black text-emerald-400 bg-emerald-900/20 px-3 py-2 rounded-lg">{q.answer}</span>}
          </div>
        </div>
      );
    }
    return null;
  };

  const renderHome = () => (
    <div className="min-h-screen bg-[#121212] flex flex-col font-sans">
      <header className="py-20 text-center border-b border-gray-900">
        <h1 className="text-6xl font-black text-white mb-4 tracking-tighter">Practice Master</h1>
        <p className="text-xl text-gray-500 font-medium tracking-wide">Structured English Reading Assessment System</p>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto p-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {PARTS.map((part) => (
            <div key={part.id} className="bg-[#1e1e1e] p-10 rounded-[2.5rem] border border-gray-800 hover:border-blue-600 transition-all flex flex-col h-full shadow-2xl group relative overflow-hidden">
               <div className="absolute top-0 right-0 p-8 text-gray-800 font-black text-8xl opacity-10 select-none">{part.id}</div>
               <div className="w-16 h-16 bg-blue-600/10 rounded-2xl flex items-center justify-center text-blue-500 font-black text-2xl mb-8 group-hover:bg-blue-600 group-hover:text-white transition-all">{part.id}</div>
               <h3 className="text-2xl font-black text-white mb-2 z-10">{part.name}</h3>
               <h4 className="text-xs font-black text-blue-500 uppercase mb-6 tracking-[0.2em] z-10">{part.title}</h4>
               <p className="text-gray-400 font-medium leading-relaxed mb-10 flex-1 z-10">{part.description}</p>
               <button onClick={() => navigateToPart(part.id)} className="w-full py-4 bg-gray-800 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-blue-600 transition-all active:scale-95 shadow-lg">Start Exercises</button>
            </div>
          ))}
        </div>
      </main>
      <footer className="p-12 text-center text-gray-600 font-bold border-t border-gray-900">Compiled by Thanh Tài</footer>
    </div>
  );

  const renderPartList = () => {
    const partPractices = MASTER_DATA.filter(p => p.practiceId.startsWith(currentPart?.prefix || ""));
    return (
      <div className="min-h-screen bg-[#121212] flex flex-col">
        <nav className="p-6 border-b border-gray-900 flex items-center bg-[#121212]/80 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-5xl w-full mx-auto flex items-center text-[10px] font-black uppercase tracking-widest text-gray-500">
            <button onClick={navigateToHome} className="hover:text-white">Home</button>
            <span className="mx-4">/</span>
            <span className="text-white">{currentPart?.name}</span>
          </div>
        </nav>
        <main className="flex-1 max-w-5xl w-full mx-auto p-12">
          <header className="mb-16">
            <h1 className="text-5xl font-black text-white mb-4">{currentPart?.title}</h1>
            <p className="text-xl text-gray-500 font-medium">{currentPart?.description}</p>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {partPractices.map((p) => (
              <button key={p.practiceId} onClick={() => startPractice(p.practiceId)} className="bg-[#1e1e1e] p-10 rounded-3xl border border-gray-800 hover:border-blue-600 transition-all text-left flex items-center justify-between group shadow-lg">
                <div>
                  <div className="text-[10px] font-black text-blue-500 uppercase tracking-widest mb-3">Practice {p.practiceId}</div>
                  <h3 className="text-xl font-extrabold text-gray-200">{p.title}</h3>
                </div>
                <div className="w-12 h-12 bg-gray-800 rounded-2xl flex items-center justify-center text-gray-500 group-hover:bg-blue-600 group-hover:text-white transition-all">→</div>
              </button>
            ))}
          </div>
        </main>
      </div>
    );
  };

  const renderPractice = () => {
    if (!currentPractice) return null;
    const score = getScore();
    const total = currentPractice.questions.length;
    const isAnsVisible = showAnswers[currentPractice.practiceId];
    return (
      <div className="min-h-screen bg-[#121212] flex flex-col pb-32">
        <nav className="p-6 border-b border-gray-900 sticky top-0 z-50 bg-[#121212]/80 backdrop-blur-md">
          <div className="max-w-5xl w-full mx-auto flex items-center text-[10px] font-black uppercase tracking-widest text-gray-500">
            <button onClick={navigateToHome} className="hover:text-white">Home</button>
            <span className="mx-4">/</span>
            <button onClick={() => navigateToPart(activePartId!)} className="hover:text-white">{currentPart?.name}</button>
            <span className="mx-4">/</span>
            <span className="text-white">Practice {currentPractice.practiceId}</span>
          </div>
        </nav>
        <main className="flex-1 max-w-4xl w-full mx-auto p-8 md:p-16">
          <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div>
              <div className="text-[10px] font-black text-blue-500 uppercase tracking-[0.3em] mb-4">Practice {currentPractice.practiceId}</div>
              <h2 className="text-5xl font-black text-white leading-tight">{currentPractice.title}</h2>
            </div>
            {(activePartId === 2 || activePartId === 3) && (
               <button onClick={toggleAnswers} className={`px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${isAnsVisible ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 border border-gray-700 hover:border-blue-500 hover:text-white'}`}>
                 {isAnsVisible ? 'Ẩn đáp án' : 'Hiện đáp án'}
               </button>
             )}
          </div>

          {currentPractice.passage && renderPassageWithGaps()}

          {showResults && activePartId === 1 && (
            <div className="bg-[#1e1e1e] border-2 border-emerald-500/30 rounded-3xl p-10 mb-12 text-center shadow-2xl">
              <div className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-4">Practice Complete</div>
              <div className="text-3xl font-black text-white">Kết quả: <span className="text-emerald-400">{score}/{total}</span></div>
            </div>
          )}

          {isAnsVisible && (activePartId === 2 || activePartId === 3) && (
            <div className="bg-[#1e1e1e] border border-blue-900/30 rounded-3xl p-10 mb-12 shadow-xl">
              <h3 className="text-xs font-black text-blue-500 uppercase tracking-[0.2em] mb-8 border-b border-gray-800 pb-4">ĐÁP ÁN CHÍNH THỨC</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {currentPractice.questions.map(q => (
                  <div key={q.number} className="flex items-center p-4 bg-[#252525] rounded-xl border border-gray-800">
                    <span className="w-8 h-8 flex items-center justify-center bg-blue-600/20 text-blue-400 rounded-lg text-xs font-black mr-4">{q.number}</span>
                    <span className="font-bold text-gray-200 uppercase">{q.answer}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-6">{currentPractice.questions.map(q => !currentPractice.passage && renderStandAloneQuestion(q))}</div>
        </main>

        <div className="fixed bottom-0 left-0 right-0 bg-[#1e1e1e]/90 backdrop-blur-xl border-t border-gray-800 p-8 z-40">
           <div className="max-w-4xl mx-auto flex items-center justify-between">
              <button onClick={() => navigateToPart(activePartId!)} className="px-8 py-4 bg-gray-800 text-gray-300 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-gray-700 transition-colors">Back</button>
              <div className="flex space-x-4">
                {showResults && <button onClick={handleRetry} className="px-8 py-4 bg-amber-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-amber-700 transition-all shadow-lg active:scale-95">Làm lại</button>}
                <button onClick={handleCheckResults} disabled={showResults} className={`px-12 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl active:scale-95 ${showResults ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
                  {showResults ? "Completed" : "Check Results"}
                </button>
              </div>
           </div>
        </div>

        {showModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-[60] flex items-center justify-center p-6" onClick={() => setShowModal(false)}>
            <div className="bg-[#1e1e1e] rounded-[3rem] p-16 max-w-lg w-full text-center border border-gray-800 shadow-2xl scale-in-center" onClick={e => e.stopPropagation()}>
              <div className="mb-10 inline-flex items-center justify-center w-32 h-32 rounded-full bg-blue-600/10 text-blue-500 ring-[12px] ring-blue-600/5">
                 <span className="text-6xl font-black">{score}</span>
                 <span className="text-2xl text-gray-600 mx-1">/</span>
                 <span className="text-2xl text-gray-600">{total}</span>
              </div>
              <h3 className="text-4xl font-black text-white mb-6">Results</h3>
              <p className="text-gray-400 font-medium mb-12 text-lg">{score === total ? "Excellent! A perfect score." : "Keep it up! Review your answers below."}</p>
              <div className="flex flex-col space-y-4">
                <button onClick={() => setShowModal(false)} className="w-full py-5 bg-blue-600 text-white rounded-3xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl">Review Answers</button>
                <button onClick={handleRetry} className="w-full py-5 bg-amber-600 text-white rounded-3xl font-black text-xs uppercase tracking-widest hover:bg-amber-700 transition-all">Làm lại</button>
                <button onClick={() => navigateToPart(activePartId!)} className="w-full py-5 bg-gray-800 text-gray-300 rounded-3xl font-black text-xs uppercase tracking-widest hover:bg-gray-700 transition-all">Next Practice</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return view === 'home' ? renderHome() : view === 'part-list' ? renderPartList() : renderPractice();
};

export default App;
