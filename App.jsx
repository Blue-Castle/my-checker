import React, { useState, useRef, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';
import { 
  ShieldCheck, 
  FileUp, 
  AlertTriangle, 
  CheckCircle, 
  RefreshCw, 
  Search, 
  Lock, 
  ClipboardCopy, 
  Info, 
  Zap, 
  FileSearch, 
  Layers, 
  Trash2, 
  Printer, 
  ExternalLink, 
  Copy, 
  Image as ImageIcon, 
  Heart, 
  Sparkles, 
  ShieldAlert, 
  School,
  ScanSearch,
  Home,
  Building2,
  Languages,
  MapPin,
  Globe,
  X,
  Settings2,
  UserCheck,
  Camera,
  BookOpenCheck,
  FileText,
  HelpCircle
} from 'lucide-react';

// Firebase 설정 (환경 변수 제공값 사용)
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'school-checker-app';

const REGIONAL_NEIS_DATA = {
  seoul: { name: "서울특별시교육청", code: "서울", school: "sen.eduptl.kr", evpn: "evpn.sen.go.kr" },
  busan: { name: "부산광역시교육청", code: "부산", school: "pen.eduptl.kr", evpn: "evpn.pen.go.kr" },
  daegu: { name: "대구광역시교육청", code: "대구", school: "dge.eduptl.kr", evpn: "evpn.dge.go.kr" },
  incheon: { name: "인천광역시교육청", code: "인천", school: "ice.eduptl.kr", evpn: "evpn.ice.go.kr" },
  gwangju: { name: "광주광역시교육청", code: "광주", school: "gen.eduptl.kr", evpn: "evpn.gen.go.kr" },
  daejeon: { name: "대전광역시교육청", code: "대전", school: "dje.eduptl.kr", evpn: "evpn.dje.go.kr" },
  ulsan: { name: "울산광역시교육청", code: "울산", school: "use.eduptl.kr", evpn: "evpn.use.go.kr" },
  sejong: { name: "세종특별자치시교육청", code: "세종", school: "sje.eduptl.kr", evpn: "evpn.sje.go.kr" },
  gyeonggi: { name: "경기도교육청", code: "경기", school: "goe.eduptl.kr", evpn: "evpn.goe.go.kr" },
  gangwon: { name: "강원특별자치도교육청", code: "강원", school: "kwe.eduptl.kr", evpn: "evpn.kwe.go.kr" },
  chungbuk: { name: "충청북도교육청", code: "충북", school: "cbe.eduptl.kr", evpn: "evpn.cbe.go.kr" },
  chungnam: { name: "충청남도교육청", code: "충남", school: "cne.eduptl.kr", evpn: "evpn.cne.go.kr" },
  jeonbuk: { name: "전라북도교육청", code: "전북", school: "jbe.eduptl.kr", evpn: "evpn.jbe.go.kr" },
  jeonnam: { name: "전라남도교육청", code: "전남", school: "jne.eduptl.kr", evpn: "evpn.jne.go.kr" },
  gyeongbuk: { name: "경상북도교육청", code: "경북", school: "gbe.eduptl.kr", evpn: "evpn.gbe.go.kr" },
  gyeongnam: { name: "경상남도교육청", code: "경남", school: "gne.eduptl.kr", evpn: "evpn.gne.go.kr" },
  jeju: { name: "제주특별자치도교육청", code: "제주", school: "jje.eduptl.kr", evpn: "evpn.jje.go.kr" }
};

const PDF_JS_URL = '[https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js](https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js)';

const App = () => {
  const [user, setUser] = useState(null);
  const [files, setFiles] = useState([]);
  const [manualData, setManualData] = useState({ name: "", text: "" });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState([]); 
  const [region, setRegion] = useState('seoul');
  const [showRegionModal, setShowRegionModal] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  
  const fileInputRef = useRef(null);
  const manualInputRef = useRef(null);
  const apiKey = ""; 

  useEffect(() => {
    const initApp = async () => {
      const script = document.createElement('script');
      script.src = PDF_JS_URL;
      script.onload = () => {
        window['pdfjs-dist/build/pdf'].GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js`;
      };
      document.head.appendChild(script);

      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initApp();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const loadSavedManual = async () => {
      if (!user) return;
      try {
        const docSnap = await getDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'manual'));
        if (docSnap.exists()) setManualData(docSnap.data());
      } catch (err) {}
    };
    loadSavedManual();
  }, [user]);

  const fetchWithRetry = async (payload, retries = 5, delay = 1000) => {
    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (response.ok) return await response.json();
      } catch (e) {}
      await new Promise(resolve => setTimeout(resolve, delay));
      delay *= 2;
    }
    throw new Error("분석 실패");
  };

  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = (error) => reject(error);
    });
  };

  const extractTextFromPDF = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdfjs = window['pdfjs-dist/build/pdf'];
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      let fullText = "";
      for (let i = 1; i <= Math.min(pdf.numPages, 10); i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        fullText += textContent.items.map(item => item.str).join(" ") + "\n";
      }
      return fullText.trim();
    } catch (err) { return ""; }
  };

  const handleManualUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !user) return;
    const text = await extractTextFromPDF(file);
    const data = { name: file.name, text };
    setManualData(data);
    await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'manual'), data);
  };

  const handleManualDelete = async () => {
    if (!user) return;
    setManualData({ name: "", text: "" });
    await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'manual'));
  };

  const handleDragOver = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length > 0) setFiles(prev => [...prev, ...droppedFiles]);
  };

  const analyzeWithGemini = async (file) => {
    const manualContext = manualData.text;
    const systemPrompt = `당신은 대한민국 교육부 '2025 학교생활기록부 기재요령' 수석 감사관입니다. 
    1. ${manualContext ? "제공된 [기재요령 매뉴얼]을 최우선 기준으로 분석하십시오." : "내장된 2025 기재요령 지식을 바탕으로 분석하십시오."}
    2. 학생 식별 정보: 학년, 반, 번호를 조합하여 반드시 5자리 '학번' 생성 (예: 10701)
    3. 규정 위반, 맞춤법, 띄어쓰기, 교차 검증 정밀 점검.
    4. 위반 정황 필드에는 상세 근거를 적으십시오.
    JSON 응답 형식: { "category": "항목명", "summary": "요약", "reports": [{ "student": "이름", "studentId": "5자리 학번", "status": "정상/위반/의심", "issue": "내용", "suggestion": "교정안" }] }`;

    let parts = [];
    if (manualContext) parts.push({ text: `[참조 매뉴얼]\n${manualContext}\n\n` });
    if (file.type === "application/pdf") {
      const text = await extractTextFromPDF(file);
      parts.push({ text: `[분석데이터]\n파일명: ${file.name}\n내용:\n${text}` });
    } else {
      const base64Data = await fileToBase64(file);
      parts.push({ text: `[분석데이터-이미지]\n파일명: ${file.name}` }, { inlineData: { mimeType: file.type, data: base64Data } });
    }

    const payload = {
      contents: [{ parts }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: { responseMimeType: "application/json" }
    };

    try {
      const result = await fetchWithRetry(payload);
      const contentText = result.candidates[0].content.parts[0].text;
      return { fileName: file.name, isManualReferenced: !!manualContext, ...JSON.parse(contentText) };
    } catch (err) {
      return { fileName: file.name, error: "실패", summary: "분석 과정 오류", category: "미식별" };
    }
  };

  const startBatchAnalysis = async () => {
    if (files.length === 0) return;
    setIsAnalyzing(true);
    setResults([]);
    for (const file of files) {
      const res = await analyzeWithGemini(file);
      setResults(prev => [...prev, res]);
    }
    setIsAnalyzing(false);
  };

  const openNeis = (type) => {
    const data = REGIONAL_NEIS_DATA[region];
    const url = type === 'school' ? `https://${data.school}` : `https://${data.evpn}`;
    window.open(url, '_blank');
  };

  const copyToClipboard = (text) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  };

  return (
    <div className="min-h-screen bg-[#020617] font-sans text-slate-200 tracking-tight flex flex-col">
      <style>{`
        @media print { .no-print { display: none !important; } body { background: white !important; } .print-card { border: 1px solid #ddd !important; page-break-inside: avoid; } th, td { border: 1px solid #ddd; padding: 6px; } }
        .glass { background: rgba(30, 41, 59, 0.7); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.05); }
        .sticky-th { position: sticky; top: -1px; z-index: 10; background: #0f172a; }
        .region-btn.active { background: #4f46e5; color: white; box-shadow: 0 0 10px rgba(79, 70, 229, 0.3); }
        .modal-overlay { background: rgba(0, 0, 0, 0.8); backdrop-filter: blur(8px); }
        .animate-gradient { background-size: 200% 200%; animation: gradientMove 3s ease infinite; }
        @keyframes gradientMove { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
      `}</style>

      {showRegionModal && (
        <div className="fixed inset-0 z-[100] modal-overlay flex items-center justify-center p-4">
          <div className="glass rounded-[2rem] w-full max-w-lg p-8 shadow-3xl border border-white/10">
            <div className="flex items-center justify-between mb-8">
              <h3 className="font-black text-white flex items-center gap-3 text-xl uppercase tracking-tighter"><MapPin size={24} className="text-indigo-400" /> 지역 설정</h3>
              <button onClick={() => setShowRegionModal(false)} className="text-slate-500 hover:text-white"><X size={24} /></button>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {Object.entries(REGIONAL_NEIS_DATA).map(([key, data]) => (
                <button key={key} onClick={() => { setRegion(key); setShowRegionModal(false); }} className={`py-3 rounded-xl text-[12px] font-black transition-all ${region === key ? 'bg-indigo-500 text-white shadow-lg ring-2 ring-indigo-400/50' : 'bg-slate-800/40 text-slate-400 hover:bg-slate-700'}`}>{data.code}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      <nav className="no-print glass sticky top-0 z-50 border-b border-white/5 px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 shrink-0">
          <div className="bg-white p-2 rounded-xl border-2 border-indigo-600 flex flex-col items-center leading-none shadow-md">
            <School size={16} className="text-indigo-600 mb-0.5" />
            <span className="text-indigo-900 font-black text-[9px]">학교</span>
          </div>
          <h1 className="text-lg font-black text-white tracking-tighter uppercase leading-none">안심체커</h1>
        </div>

        <div className="hidden lg:flex items-center gap-3 bg-slate-900/50 px-4 py-2 rounded-2xl border border-white/5">
          <div className="flex items-center gap-1">
            <button onClick={() => manualInputRef.current.click()} className={`px-3 py-1.5 rounded-lg text-[11px] font-black shadow-sm flex items-center gap-1.5 transition-all ${manualData.text ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
              <BookOpenCheck size={14} /> {manualData.text ? "기재요령 로드됨" : "기재요령 저장"}
              <input type="file" ref={manualInputRef} onChange={handleManualUpload} className="hidden" accept=".pdf" />
            </button>
            {manualData.text && <button onClick={handleManualDelete} className="p-1.5 bg-rose-500/20 text-rose-400 rounded-lg hover:bg-rose-500 hover:text-white transition-all shadow-sm"><Trash2 size={14} /></button>}
          </div>
          <div className="w-[1px] h-4 bg-white/10 mx-1"></div>
          <button onClick={() => openNeis('school')} className="px-3 py-1.5 bg-white text-indigo-950 rounded-lg text-[11px] font-black flex items-center gap-1.5 hover:scale-105 transition-all shadow-sm"><Building2 size={12} className="text-indigo-600" /> 학교 접속</button>
          <button onClick={() => openNeis('evpn')} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-[11px] font-black flex items-center gap-1.5 hover:scale-105 transition-all shadow-sm"><Home size={12} /> 집 접속(evpn)</button>
          <div className="w-[1px] h-4 bg-white/10 mx-1"></div>
          <button onClick={() => setShowRegionModal(true)} className="px-3 py-1.5 bg-slate-800 text-indigo-300 rounded-lg text-[11px] font-black flex items-center gap-1.5 hover:bg-slate-700 transition-all"><Settings2 size={12} /> 지역설정</button>
          <span className="text-[10px] font-black text-indigo-400 bg-indigo-400/10 px-2 py-1 rounded-md border border-indigo-400/20">{REGIONAL_NEIS_DATA[region].name}</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 text-[11px] font-black text-slate-400">
             <Layers size={14} className="text-indigo-400" /> 파일: {files.length}
             <div className={`flex items-center gap-1.5 ${isAnalyzing ? 'text-indigo-400' : 'text-green-500'}`}>
               <div className={`w-1.5 h-1.5 rounded-full ${isAnalyzing ? 'bg-indigo-400 animate-pulse' : 'bg-green-500'}`}></div>
               {isAnalyzing ? "분석중" : "준비됨"}
             </div>
          </div>
          {results.length > 0 && <button onClick={() => {setResults([]); setFiles([]);}} className="px-4 py-2 bg-slate-800 text-slate-400 rounded-xl text-[11px] font-black hover:bg-slate-700 transition-all border border-white/5">초기화</button>}
        </div>
      </nav>

      <main className="flex-grow p-6 max-w-[1600px] mx-auto w-full">
        {!isAnalyzing && results.length === 0 ? (
          <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-700">
            <div className="flex flex-col gap-5">
              <div 
                onClick={() => fileInputRef.current.click()} 
                onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
                className={`glass rounded-[3rem] text-center cursor-pointer transition-all shadow-inner flex flex-col items-center justify-center border-2 border-dashed
                  ${isDragging ? 'bg-indigo-500/20 border-indigo-400 scale-[1.01] shadow-2xl' : 'bg-slate-800/40 border-white/5'}
                  ${files.length > 0 ? 'p-16' : 'p-32'}`}
              >
                <input type="file" ref={fileInputRef} onChange={(e) => setFiles(Array.from(e.target.files))} className="hidden" multiple accept="application/pdf, image/*" />
                <div className="flex gap-4 mb-8">
                  <div className={`w-20 h-20 rounded-[2rem] flex items-center justify-center ring-1 ring-white/5 shadow-xl ${isDragging ? 'bg-indigo-500 text-white scale-110' : 'bg-indigo-600/20 text-indigo-400'}`}><FileUp size={48} /></div>
                  <div className={`w-20 h-20 rounded-[2rem] flex items-center justify-center ring-1 ring-white/5 shadow-xl ${isDragging ? 'bg-emerald-500 text-white scale-110' : 'bg-emerald-600/20 text-emerald-400'}`}><Camera size={48} /></div>
                </div>
                <h2 className={`text-4xl font-black tracking-tighter mb-4 ${isDragging ? 'text-indigo-300' : 'text-white'}`}>{isDragging ? '여기에 놓으세요!' : '생활기록부 데이터 업로드'}</h2>
                <p className="text-slate-400 text-lg opacity-80 underline decoration-indigo-500 underline-offset-8 font-bold italic text-center tracking-tight">나이스 PDF나 캡처 이미지(사진)를 여기에 던져주세요.</p>
                {manualData.name && <div className="mt-8 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-[10px] font-black flex items-center gap-2 shadow-sm animate-pulse"><BookOpenCheck size={14} /> 저장된 기재요령 적용됨: {manualData.name}</div>}
                {files.length > 0 && (
                  <div className="mt-10 flex flex-wrap justify-center gap-3 max-w-2xl bg-slate-950/50 p-5 rounded-[2rem] border border-white/10 shadow-inner" onClick={(e) => e.stopPropagation()}>
                    {files.map((f, i) => (
                      <div key={i} className="bg-slate-800 px-4 py-2 rounded-full border border-white/10 text-[11px] font-bold text-slate-300 flex items-center gap-2">
                        <ImageIcon size={12} className="text-indigo-400" />
                        <span className="truncate max-w-[180px]">{f.name}</span>
                        <button onClick={() => setFiles(files.filter((_, idx) => idx !== i))} className="text-rose-400 hover:scale-125 transition-transform"><X size={14}/></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {files.length > 0 && (
                <button onClick={startBatchAnalysis} className="w-full py-7 bg-gradient-to-r from-indigo-500 via-blue-600 to-indigo-500 bg-[length:200%_auto] animate-gradient text-white rounded-[2.5rem] text-2xl font-black shadow-[0_10px_40px_rgba(79,70,229,0.5)] hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-4">
                  <Zap size={32} /> {files.length}개의 파일 점검 시작하기
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 no-print text-justify">
              <div className="glass rounded-[2rem] p-8 border border-emerald-500/20 bg-emerald-500/5 flex flex-col gap-4 shadow-md transition-all hover:bg-emerald-500/10">
                <div className="flex items-center gap-4 text-emerald-400"><ShieldCheck size={32} /><h4 className="font-black text-xl text-white tracking-tight">강력한 개인정보 보호</h4></div>
                <p className="text-sm text-slate-400 leading-relaxed font-bold tracking-tight">이 시스템은 서버 저장소가 없는 <span className="text-emerald-300 uppercase">휘발성 구조</span>입니다. 업로드된 파일과 결과는 브라우저를 닫으면 즉시 파기되니 안심하십시오. (기재요령만 영구 저장)</p>
              </div>
              <div className="glass rounded-[2rem] p-8 border border-amber-500/20 bg-amber-500/5 flex flex-col gap-4 shadow-md transition-all hover:bg-amber-500/10">
                <div className="flex items-center gap-4 text-amber-400"><UserCheck size={32} /><h4 className="font-black text-xl text-white tracking-tight">상호 교차검증 필수</h4></div>
                <p className="text-sm text-slate-400 leading-relaxed font-bold tracking-tight">AI 분석은 실수를 방지하는 <span className="text-amber-300 uppercase">보조 도구</span>입니다. 제안된 수정안을 기재요령 원문과 대조하여 담당 선생님께서 최종 검토해주셔야 합니다.</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between glass px-8 py-5 rounded-[2.5rem] no-print sticky top-[72px] z-40 shadow-2xl ring-1 ring-white/10">
              <div className="flex items-center gap-6">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg ${isAnalyzing ? 'bg-indigo-600 animate-pulse' : 'bg-green-600'}`}>
                  {isAnalyzing ? <RefreshCw className="animate-spin text-white" size={32} /> : <CheckCircle className="text-white" size={36} />}
                </div>
                <div>
                  <h3 className="font-black text-white text-2xl tracking-tighter uppercase">{isAnalyzing ? `데이터 분석 중... (${results.length}/${files.length})` : `최종 분석 리포트 - ${results[0]?.category || '점검 결과'}`}</h3>
                  <p className="text-[11px] text-slate-500 font-black uppercase tracking-[0.4em] mt-1 tracking-widest">Compliance verification report completed</p>
                </div>
              </div>
              {!isAnalyzing && <button onClick={() => window.print()} className="flex items-center gap-2 px-10 py-3 bg-white text-slate-900 rounded-2xl text-[14px] font-black shadow-xl hover:scale-105 transition-all"><Printer size={18}/> 리포트 인쇄</button>}
            </div>

            {results.map((res, idx) => (
              <div key={idx} className="glass rounded-[2.5rem] overflow-hidden shadow-3xl print-card border border-white/5 animate-in slide-in-from-bottom-4 duration-500 mb-10">
                <div className="bg-slate-900/50 px-10 py-5 border-b border-white/5 flex justify-between items-center text-sm font-bold">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-slate-950/50 rounded-xl flex items-center justify-center text-indigo-400 border border-white/5 font-black shadow-inner">{idx + 1}</div>
                    <span className="text-slate-200 flex items-center gap-2"><FileText size={14} className="text-slate-500" /> {res.fileName}</span>
                    <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-3 py-1 rounded-full uppercase ml-2 tracking-widest border border-indigo-500/20">{res.category}</span>
                    {res.isManualReferenced && <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-2 py-1 rounded-full font-black flex items-center gap-1 border border-emerald-500/20 shadow-sm"><BookOpenCheck size={10} /> 저장된 매뉴얼 기반 정밀 분석</span>}
                  </div>
                </div>
                <div className="p-8">
                  <div className="mb-6 p-5 bg-slate-950/40 rounded-2xl border-l-[10px] border-indigo-600 shadow-inner text-center leading-relaxed"><p className="text-base text-slate-300 font-bold italic opacity-90">" {res.summary} "</p></div>
                  <div className="overflow-visible">
                    <table className="w-full text-left border-collapse table-fixed relative">
                      <thead>
                        <tr className="font-black uppercase tracking-wider border-b-2 border-white/10 text-white text-[14px]">
                          <th className="sticky-th pb-4 pl-4 w-[90px] text-center bg-slate-950/80">학번</th>
                          <th className="sticky-th pb-4 w-[110px] bg-slate-950/80">학생 성명</th>
                          <th className="sticky-th pb-4 text-center w-[75px] bg-slate-950/80">판정</th>
                          <th className="sticky-th pb-4 px-6 w-[41%] text-indigo-300 bg-slate-950/80">위반/오류 정황</th>
                          <th className="sticky-th pb-4 pr-4 w-[41%] text-emerald-300 bg-slate-950/80">최종 수정 제안</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {res.reports?.map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-white/[0.02] group align-top transition-colors">
                            <td className="py-4 text-center"><span className="text-[14px] font-black text-slate-300 tracking-widest leading-none">{row.studentId || "-"}</span></td>
                            <td className="py-4 font-black text-white text-[15px] tracking-tight whitespace-nowrap overflow-hidden text-ellipsis">{row.student}</td>
                            <td className="py-4 text-center"><span className={`px-2.5 py-1 rounded-lg text-[9px] font-black border shadow-sm ${row.status === '정상' ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>{row.status}</span></td>
                            <td className="py-4 px-6"><div className="w-full">{row.issue && row.issue !== "없음" && row.issue !== "-" ? (<p className={`text-[13px] font-bold leading-relaxed break-words underline underline-offset-8 decoration-rose-500/20 ${row.issue === '줄바꿈 띄어쓰기 확인' ? 'text-amber-200' : 'text-rose-100'}`}>{row.issue}</p>) : <div className="text-slate-700 font-black tracking-widest text-[9px] opacity-30 tracking-[0.2em]">SAFE & CLEAN</div>}</div></td>
                            <td className="py-4 pr-4 relative">
                              <div className="w-full leading-relaxed">
                                <span className="text-[13px] font-bold text-slate-400 group-hover:text-slate-100 transition-colors break-words">
                                  {row.suggestion && row.suggestion !== "none" && row.suggestion !== "-" ? (
                                    <>
                                      <span className={row.suggestion.includes('영재') ? 'text-indigo-300 underline decoration-indigo-500/40 underline-offset-4' : ''}>{row.suggestion}</span>
                                      <button onClick={() => copyToClipboard(row.suggestion)} className="no-print inline-flex items-center justify-center w-6 h-6 ml-2 text-indigo-400 bg-indigo-500/10 rounded-lg border border-indigo-500/20 hover:bg-indigo-600 hover:text-white transition-all align-middle shadow-md" title="텍스트 복사"><Copy size={12} /></button>
                                    </>
                                  ) : "---"}
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
