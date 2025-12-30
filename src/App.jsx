import React, { useState, useEffect, useRef } from 'react';

// -----------------------------------------------------------
// CONFIGURATION: Google Apps Script Web App URL
// -----------------------------------------------------------
const APP_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzk6a2BZA4bpzjHKDuAbhXNkyL8JDelkoRA_o7i2S95G6ar4YS1mWB42HYNfIwOUkD8/exec"; 

// -----------------------------------------------------------
// ASSETS (For Modern UI Landing)
// -----------------------------------------------------------
const LOGO_URL = "https://cdn-icons-png.flaticon.com/512/3406/3406828.png"; 

// ข้อมูลจำลองคำถาม (Fallback Data)
const MOCK_DATA = [
    { id: 1, question: "UX ย่อมาจากคำว่าอะไร?", options: ["User Experience", "User Expansion", "User Example", "Unity Xylophone", "Ultra X-ray"], answer: "User Experience", explanation: "UX คือประสบการณ์ของผู้ใช้งานที่มีต่อระบบ" },
    { id: 2, question: "ข้อใดไม่ใช่หลักการของ Design Thinking?", options: ["Empathize", "Define", "Ideate", "Prototype", "Calculate"], answer: "Calculate", explanation: "Design Thinking ประกอบด้วย Empathize, Define, Ideate, Prototype, Test" },
    { id: 3, question: "สีคู่ตรงข้ามของสีน้ำเงินคือสีอะไร?", options: ["สีแดง", "สีส้ม", "สีเหลือง", "สีม่วง", "สีเขียว"], answer: "สีส้ม", explanation: "ตามวงล้อสี สีคู่ตรงข้ามของน้ำเงินคือส้ม" },
    { id: 4, question: "ฟอนต์ชนิดใดมี 'เชิง' (Serif)?", options: ["Arial", "Helvetica", "Times New Roman", "Sukhumvit", "Kanit"], answer: "Times New Roman", explanation: "Times New Roman เป็นฟอนต์ Serif แบบดั้งเดิม" },
    { id: 5, question: "Grid System มีประโยชน์อย่างไร?", options: ["ทำให้เว็บโหลดเร็ว", "ช่วยจัดระเบียบ layout", "ทำให้สีสวยขึ้น", "ป้องกันไวรัส", "เพิ่ม SEO"], answer: "ช่วยจัดระเบียบ layout", explanation: "Grid System ช่วยให้การจัดวางองค์ประกอบมีความเป็นระเบียบและสมดุล" }
];

// ข้อมูลจำลองคะแนน
const MOCK_SCORES = Array.from({ length: 45 }, (_, i) => ({
    timestamp: new Date().toLocaleString(),
    studentId: `64000${i + 10}`,
    name: `นักศึกษา จำลอง ${i + 1} (Mock)`,
    score: Math.floor(Math.random() * 10),
    totalQuestions: 5
}));

export default function App() {
    // Game States: login -> loading -> ready -> playing -> finished -> admin -> admin_questions
    const [gameState, setGameState] = useState('login'); 
    const [studentInfo, setStudentInfo] = useState({ name: '', id: '' });
    const [questions, setQuestions] = useState([]);
    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [score, setScore] = useState(0);
    
    // --- Timer States ---
    const [timer, setTimer] = useState(15); 
    const [timeLimit, setTimeLimit] = useState(15); // ค่าเวลาจาก Sheet (Default 15)
    
    const [userAnswers, setUserAnswers] = useState([]); 
    
    // -- Password Protection State --
    const [quizPassword, setQuizPassword] = useState('');
    const [inputPassword, setInputPassword] = useState('');
    const [showPasswordModal, setShowPasswordModal] = useState(false);

    // Admin State
    const [showAdminLogin, setShowAdminLogin] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [showSetPasswordModal, setShowSetPasswordModal] = useState(false); 
    const [showTimeModal, setShowTimeModal] = useState(false); // Time Modal
    const [newQuizPassword, setNewQuizPassword] = useState(''); 
    const [timeLimitInput, setTimeLimitInput] = useState('15'); // Time Input
    const [adminPassword, setAdminPassword] = useState('');
    const [scoreData, setScoreData] = useState([]);
    const [totalQuizQuestions, setTotalQuizQuestions] = useState(0); 
    const [isAdminLoading, setIsAdminLoading] = useState(false);
    const [adminError, setAdminError] = useState(null);

    // Admin Features State
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 15;

    // Submission State
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitStatus, setSubmitStatus] = useState('idle');

    // UI State
    const [showCriteriaModal, setShowCriteriaModal] = useState(false);

    // Feedback State
    const [selectedChoice, setSelectedChoice] = useState(null);
    const [isAnswerProcessed, setIsAnswerProcessed] = useState(false);

    const intervalRef = useRef(null);
    const hasSubmittedRef = useRef(false);
    const fileInputRef = useRef(null); 

    // Style Injection
    useEffect(() => {
        const styleSheet = document.createElement("style");
        styleSheet.innerText = `
            @import url('https://fonts.googleapis.com/css2?family=Kanit:wght@300;400;500;600;700;800&display=swap');
            body { font-family: 'Kanit', sans-serif; background-color: #0f172a; color: white; margin: 0; }
            .glass-panel {
                background: rgba(17, 25, 40, 0.75);
                backdrop-filter: blur(16px) saturate(180%);
                border: 1px solid rgba(255, 255, 255, 0.125);
                box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37);
            }
            .glass-card {
                background: rgba(255, 255, 255, 0.05);
                backdrop-filter: blur(10px);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 1rem;
            }
            .glass-card-light {
                background: rgba(255, 255, 255, 0.1);
                backdrop-filter: blur(10px);
                border: 1px solid rgba(255, 255, 255, 0.2);
            }
            .btn-option { transition: all 0.2s; }
            .btn-option:active { transform: scale(0.98); }
            @keyframes slideIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
            .animate-slide-in { animation: slideIn 0.4s ease-out forwards; }
            .modal-overlay {
                background: rgba(0, 0, 0, 0.6);
                backdrop-filter: blur(4px);
            }
            .custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
            .custom-scrollbar::-webkit-scrollbar-track { background: rgba(0,0,0,0.2); border-radius: 4px; }
            .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 4px; }
            .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.3); }
        `;
        document.head.appendChild(styleSheet);
        return () => document.head.removeChild(styleSheet);
    }, []);

    // Effect for Automatic Submission
    useEffect(() => {
        if (gameState === 'finished' && !hasSubmittedRef.current) {
            submitScoreToSheet();
        }
    }, [gameState]);

    // Clean up timer on unmount
    useEffect(() => {
        return () => clearInterval(intervalRef.current);
    }, []);

    const shuffleArray = (array) => {
        if (!Array.isArray(array)) return [];
        const newArray = [...array];
        for (let i = newArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
        }
        return newArray;
    };

    // --- Data Fetching Logic ---
    const startGame = async () => {
        if (!studentInfo.name || !studentInfo.id) {
            alert("กรุณากรอกชื่อและรหัสนักศึกษาให้ครบถ้วน");
            return;
        }
        setGameState('loading');
        hasSubmittedRef.current = false;
        setSubmitStatus('idle');

        try {
            let data;
            if (APP_SCRIPT_URL && APP_SCRIPT_URL.startsWith('http')) {
                const timestamp = new Date().getTime();
                
                // 1. Fetch Questions
                try {
                    const qRes = await fetch(`${APP_SCRIPT_URL}?action=getQuestions&t=${timestamp}`);
                    const qData = await qRes.json();
                    if (qData && (Array.isArray(qData) || qData.questions)) {
                        data = Array.isArray(qData) ? qData : qData.questions;
                    } else {
                         throw new Error("Invalid data structure");
                    }
                } catch (e) { 
                    console.warn("Fetch Questions Failed", e); 
                    throw e; 
                }

                // 2. Fetch Password
                try {
                    const pRes = await fetch(`${APP_SCRIPT_URL}?action=getPassword&t=${timestamp}`);
                    const pData = await pRes.json();
                    if (pData && pData.password) {
                        setQuizPassword(String(pData.password).trim());
                    } else {
                        setQuizPassword(""); 
                    }
                } catch (e) { 
                    console.warn("Fetch Password Failed", e); 
                    setQuizPassword("");
                }

                // 3. Fetch Time
                try {
                    const tRes = await fetch(`${APP_SCRIPT_URL}?action=getTime&t=${timestamp}`);
                    const tData = await tRes.json();
                    if (tData && tData.time) {
                        const t = parseInt(tData.time);
                        if (!isNaN(t) && t > 0) {
                            setTimeLimit(t);
                            setTimer(t); 
                        }
                    }
                } catch (e) { 
                    console.warn("Fetch Time Failed", e); 
                }

            } else {
                // Mock Mode
                await new Promise(resolve => setTimeout(resolve, 800));
                data = MOCK_DATA;
                setQuizPassword("123456"); 
                setTimeLimit(15);
                setTimer(15);
            }

            if (!data || data.length === 0) throw new Error("No data received");

            const shuffledQuestions = shuffleArray(data);
            setQuestions(shuffledQuestions);
            setScore(0);
            setCurrentQIndex(0);
            setUserAnswers([]);
            setGameState('ready');

        } catch (error) {
            console.error("Error starting game:", error);
            // Fallback to Mock
            const shuffledQuestions = shuffleArray(MOCK_DATA);
            setQuestions(shuffledQuestions);
            setQuizPassword("123456");
            setTimeLimit(15);
            setTimer(15);
            setGameState('ready');
        }
    };

    const fetchScoreData = async () => {
        setIsAdminLoading(true);
        setAdminError(null);
        try {
            const timestamp = new Date().getTime();
            // Fetch Scores
            const scoresResponse = await fetch(`${APP_SCRIPT_URL}?action=getScores&t=${timestamp}`);
            const scoresResult = await scoresResponse.json();
            
            let fetchedScores = [];
            if (Array.isArray(scoresResult)) fetchedScores = scoresResult;
            else if (scoresResult?.scores) fetchedScores = scoresResult.scores;

            // Diagnostic Check
            if (fetchedScores.length > 0 && fetchedScores[0].question) {
                setAdminError("⚠️ ข้อมูลผิดพลาด: ได้รับคำถามแทนคะแนน");
                setScoreData(MOCK_SCORES);
                setTotalQuizQuestions(MOCK_DATA.length);
                return;
            }

            const validScores = fetchedScores.filter(item => item.studentId || item.score);
            setScoreData(validScores.length > 0 ? validScores.reverse() : []);

            // 2. Fetch Questions (Count)
            const qRes = await fetch(`${APP_SCRIPT_URL}?action=getQuestions&t=${timestamp}`);
            const qData = await qRes.json();
            let qList = [];
            if (Array.isArray(qData)) qList = qData;
            else if (qData?.questions) qList = qData.questions;
            setTotalQuizQuestions(qList.length);
            if(qList.length > 0) setQuestions(qList);

            // 3. Fetch Time (To show in dashboard)
            const tRes = await fetch(`${APP_SCRIPT_URL}?action=getTime&t=${timestamp}`);
            const tData = await tRes.json();
            if (tData && tData.time) {
                setTimeLimit(parseInt(tData.time));
                setTimeLimitInput(tData.time);
            }

        } catch (error) {
            console.error("Fetch Error:", error);
            setAdminError("เชื่อมต่อ Google Sheet ไม่สำเร็จ");
            setScoreData(MOCK_SCORES);
            setTotalQuizQuestions(MOCK_DATA.length);
        } finally {
            setIsAdminLoading(false);
        }
    };
    
    const handleViewQuestions = async () => {
        setIsAdminLoading(true);
        try {
            const response = await fetch(`${APP_SCRIPT_URL}?action=getQuestions&t=${new Date().getTime()}`);
            const result = await response.json();
            
            let fetchedData = [];
            if (result.questions) {
                fetchedData = result.questions;
            } else if (Array.isArray(result)) {
                fetchedData = result;
            }
            
            if (fetchedData.length > 0) {
                setQuestions(fetchedData);
                setGameState('admin_questions'); // Switch to Questions View
            } else {
                alert("ไม่พบข้อมูลคำถามในระบบ");
            }
        } catch (error) {
            console.error("Fetch Questions Error:", error);
            alert("ไม่สามารถดึงข้อมูลคำถามได้: " + error.message);
        } finally {
            setIsAdminLoading(false);
        }
    };

    // --- Admin Logic ---
    const handleAdminLoginSubmit = () => {
        if (adminPassword.trim() === "0892962109") {
            setShowAdminLogin(false);
            setAdminPassword("");
            setGameState('admin');
            setTimeout(fetchScoreData, 100); 
        } else {
            alert("รหัสผ่านไม่ถูกต้อง");
        }
    };

    const handleSaveNewPassword = async () => {
        if (!/^\d{6}$/.test(newQuizPassword)) {
            alert("กรุณากรอกรหัสผ่านเป็นตัวเลข 6 หลักเท่านั้น");
            return;
        }

        setIsAdminLoading(true);
        try {
            const params = new URLSearchParams();
            params.append('action', 'setPassword');
            params.append('password', newQuizPassword);

            await fetch(APP_SCRIPT_URL, { method: 'POST', body: params, mode: 'no-cors' });

            alert("✅ บันทึกรหัสผ่านใหม่เรียบร้อยแล้ว");
            setShowSetPasswordModal(false);
            setNewQuizPassword('');
        } catch (error) {
            alert("❌ เกิดข้อผิดพลาด");
        } finally {
            setIsAdminLoading(false);
        }
    };

    const handleSaveTimeLimit = async () => {
        if (!/^\d+$/.test(timeLimitInput) || parseInt(timeLimitInput) < 5) {
            alert("กรุณากรอกเวลาเป็นตัวเลข (อย่างน้อย 5 วินาที)");
            return;
        }

        setIsAdminLoading(true);
        try {
            const params = new URLSearchParams();
            params.append('action', 'saveTime');
            params.append('time', timeLimitInput);

            await fetch(APP_SCRIPT_URL, { method: 'POST', body: params, mode: 'no-cors' });

            alert(`✅ บันทึกเวลา ${timeLimitInput} วินาที เรียบร้อยแล้ว`);
            setShowTimeModal(false);
            setTimeLimit(parseInt(timeLimitInput)); // Update local state immediately
        } catch (error) {
            alert("❌ เกิดข้อผิดพลาดในการบันทึกเวลา");
        } finally {
            setIsAdminLoading(false);
        }
    };

    // --- CSV Import/Export Helper ---
    const parseCSV = (text) => {
        const rows = [];
        let currentRow = [];
        let currentCell = '';
        let inQuotes = false;
        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            const nextChar = text[i + 1];
            if (char === '"') {
                if (inQuotes && nextChar === '"') { currentCell += '"'; i++; } else { inQuotes = !inQuotes; }
            } else if (char === ',' && !inQuotes) {
                currentRow.push(currentCell.trim()); currentCell = '';
            } else if ((char === '\r' || char === '\n') && !inQuotes) {
                if (currentCell || currentRow.length > 0) { currentRow.push(currentCell.trim()); rows.push(currentRow); }
                currentRow = []; currentCell = '';
                if (char === '\r' && nextChar === '\n') i++;
            } else { currentCell += char; }
        }
        if (currentCell || currentRow.length > 0) { currentRow.push(currentCell.trim()); rows.push(currentRow); }
        return rows;
    };

    const handleFileUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;
        setIsAdminLoading(true);
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const text = e.target.result;
                const rows = parseCSV(text);
                if (rows.length > 0 && (rows[0][0].includes("Questions") || rows[0][0].includes("Question"))) rows.shift();
                if (rows.length === 0) { alert("❌ ไม่พบข้อมูล"); setIsAdminLoading(false); return; }

                const toBase64 = (str) => btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (match, p1) => String.fromCharCode('0x' + p1)));
                const formData = new FormData();
                formData.append('action', 'importQuestions');
                formData.append('data', toBase64(JSON.stringify(rows))); 

                await fetch(APP_SCRIPT_URL, { method: 'POST', body: formData, mode: 'no-cors' });
                setScoreData([]); setTotalQuizQuestions(rows.length);
                alert("✅ นำเข้าข้อมูลสำเร็จ!"); setShowImportModal(false);
                if(fileInputRef.current) fileInputRef.current.value = "";
                setTimeout(fetchScoreData, 1000);
            } catch (error) { alert("❌ Error"); } finally { setIsAdminLoading(false); }
        };
        reader.readAsText(file, 'UTF-8');
    };

    const exportScoresCSV = () => {
        if (scoreData.length === 0) return;
        const BOM = "\uFEFF"; 
        const headers = "ลำดับ,วันที่-เวลา,รหัสนักศึกษา,ชื่อ-นามสกุล,คะแนน,จำนวนข้อ\n";
        const rows = scoreData.map((row, index) => {
            return `${index + 1},${row.timestamp},"${row.studentId}",${row.name},${row.score},${row.totalQuestions}`;
        }).join("\n");
        const blob = new Blob([BOM + headers + rows], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `quiz_scores_${new Date().toISOString().slice(0,10)}.csv`;
        link.click();
    };

    const handleExportQuiz = async () => {
        if (isAdminLoading) return;
        setIsAdminLoading(true);
        try {
            const response = await fetch(`${APP_SCRIPT_URL}?action=getQuestions&t=${new Date().getTime()}`);
            const result = await response.json();
            let data = result.questions || result || (questions.length > 0 ? questions : MOCK_DATA);
            
            const BOM = "\uFEFF";
            const headers = "Questions,ตัวเลือกที่ 1,ตัวเลือกที่ 2,ตัวเลือกที่ 3,ตัวเลือกที่ 4,ตัวเลือกที่ 5,คำตอบ,ข้อมูลอธิบายแบบสรุป\n";
            const rows = data.map(q => {
                const escape = (text) => `"${(text || "").toString().replace(/"/g, '""')}"`;
                const opts = Array.isArray(q.options) ? q.options : ["","","","",""];
                return [escape(q.question), escape(opts[0]), escape(opts[1]), escape(opts[2]), escape(opts[3]), escape(opts[4]), escape(q.answer), escape(q.explanation)].join(",");
            }).join("\n");
            
            const blob = new Blob([BOM + headers + rows], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(blob);
            link.download = `quiz_questions_export.csv`;
            link.click();
        } catch (error) { alert("Error Exporting"); } finally { setIsAdminLoading(false); }
    };

    // --- Game Logic ---
    const handleConfirmStart = () => {
        if (quizPassword && quizPassword.length > 0) {
            setInputPassword(''); setShowPasswordModal(true);
        } else {
            setTimer(timeLimit);
            setGameState('playing'); 
            startTimer();
        }
    };

    const handleVerifyPassword = () => {
        if (inputPassword === quizPassword) {
            setShowPasswordModal(false); 
            setTimer(timeLimit); // Reset timer to fetched limit
            setGameState('playing'); 
            startTimer();
        } else {
            alert("รหัสผ่านไม่ถูกต้อง"); setInputPassword('');
        }
    };

    const startTimer = () => {
        clearInterval(intervalRef.current);
        intervalRef.current = setInterval(() => {
            setTimer(prev => {
                if (prev <= 1) { 
                    handleAnswerTimeOut(); 
                    return 0; 
                }
                return prev - 1;
            });
        }, 1000);
    };

    const handleAnswerTimeOut = () => {
        clearInterval(intervalRef.current); 
        handleSelectAnswer(null); 
    };

    const handleSelectAnswer = (selectedOption) => {
        if (isAnswerProcessed) return;
        
        clearInterval(intervalRef.current);
        setIsAnswerProcessed(true);
        setSelectedChoice(selectedOption);

        const currentQ = questions[currentQIndex];
        if (!currentQ) { finishGame(); return; }

        const isCorrect = selectedOption === currentQ.answer;
        
        let points = 0;
        if (isCorrect) {
            // คำนวณคะแนน: ตอบภายใน 10 วินาที ได้ 2 คะแนน
            const timeTaken = timeLimit - timer;
            if (timeTaken <= 10) points = 2; // Fast answer
            else points = 1; // Slow answer
        }

        setScore(prev => prev + points);
        setUserAnswers(prev => [...prev, {
            questionId: currentQ.id, 
            question: currentQ.question, 
            selected: selectedOption, 
            correct: currentQ.answer, 
            explanation: currentQ.explanation, 
            isCorrect, 
            points
        }]);

        setTimeout(() => {
            if (currentQIndex < questions.length - 1) {
                setCurrentQIndex(prev => prev + 1); 
                setIsAnswerProcessed(false); 
                setSelectedChoice(null); 
                setTimer(timeLimit); // Reset timer for next question
                startTimer();
            } else {
                finishGame();
            }
        }, 1500);
    };

    const finishGame = () => { 
        clearInterval(intervalRef.current);
        setGameState('finished'); 
        setIsAnswerProcessed(false); 
    };

    const submitScoreToSheet = async () => {
        if (hasSubmittedRef.current) return;
        hasSubmittedRef.current = true;
        
        setIsSubmitting(true);
        setSubmitStatus('sending');
        try {
            const params = new URLSearchParams();
            params.append('action', 'saveScore');
            params.append('studentId', studentInfo.id);
            params.append('name', studentInfo.name);
            params.append('score', score);
            params.append('totalQuestions', questions.length);
            await fetch(APP_SCRIPT_URL, { method: 'POST', body: params, mode: 'no-cors' });
            setSubmitStatus('success');
        } catch (error) { setSubmitStatus('error'); } finally { setIsSubmitting(false); }
    };

    // --- RENDER SECTIONS ---

    if (gameState === 'login') {
        return (
            <div className="min-h-screen bg-[#0f172a] text-white font-sans relative overflow-hidden flex flex-col lg:flex-row">
                
                {/* Admin Button Top Right */}
                <button 
                    onClick={() => setShowAdminLogin(true)}
                    className="absolute top-6 right-6 z-50 text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-2 opacity-60 hover:opacity-100 bg-slate-800/30 px-3 py-1.5 rounded-full border border-slate-700/50"
                >
                    <span className="text-xs">🔒 Admin</span>
                </button>

                {/* Left Section: Hero */}
                <div className="w-full lg:w-1/2 p-10 lg:p-20 flex flex-col justify-center relative z-10 bg-gradient-to-br from-blue-900/40 via-slate-900 to-slate-900">
                    <div className="absolute top-[-20%] left-[-20%] w-[40rem] h-[40rem] bg-blue-600/20 rounded-full blur-[120px] animate-pulse"></div>
                    
                    <div className="relative animate-slide-in">
                        <div className="inline-block p-4 rounded-3xl bg-blue-600/20 border border-blue-500/30 mb-8 shadow-2xl shadow-blue-500/20 animate-float">
                             <img src={LOGO_URL} alt="Logo" className="w-16 h-16" />
                        </div>
                        <h1 className="text-5xl lg:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white to-blue-300 mb-6 leading-tight">
                            Speed Quiz <br/> Challenge
                        </h1>
                        <p className="text-lg lg:text-xl text-slate-400 mb-10 max-w-lg leading-relaxed font-light">
                            แพลตฟอร์มทดสอบความรู้รูปแบบใหม่ ท้าทายความเร็วและความแม่นยำ พร้อมระบบวิเคราะห์ผลคะแนนทันที
                        </p>

                        <div className="grid grid-cols-2 gap-5 max-w-md">
                             <div className="glass-card p-5 flex items-start gap-4 hover:bg-white/5 transition-colors">
                                 <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center text-2xl">⚡</div>
                                 <div>
                                     <div className="text-white font-bold text-lg">รวดเร็ว</div>
                                     <div className="text-sm text-slate-400 mt-1">แข่งกับเวลาในทุกข้อ</div>
                                 </div>
                             </div>
                             <div className="glass-card p-5 flex items-start gap-4 hover:bg-white/5 transition-colors">
                                 <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center text-2xl">🎯</div>
                                 <div>
                                     <div className="text-white font-bold text-lg">แม่นยำ</div>
                                     <div className="text-sm text-slate-400 mt-1">รู้ผลคะแนนทันที</div>
                                 </div>
                             </div>
                             <div className="glass-card p-5 flex items-start gap-4 hover:bg-white/5 transition-colors">
                                 <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center text-2xl">🏆</div>
                                 <div>
                                     <div className="text-white font-bold text-lg">ท้าทาย</div>
                                     <div className="text-sm text-slate-400 mt-1">ระบบคะแนนพิเศษ</div>
                                 </div>
                             </div>
                             <div className="glass-card p-5 flex items-start gap-4 hover:bg-white/5 transition-colors">
                                 <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center text-2xl">📱</div>
                                 <div>
                                     <div className="text-white font-bold text-lg">สะดวก</div>
                                     <div className="text-sm text-slate-400 mt-1">รองรับทุกอุปกรณ์</div>
                                 </div>
                             </div>
                        </div>
                    </div>
                </div>

                {/* Right Section: Form */}
                <div className="w-full lg:w-1/2 bg-slate-900 flex items-center justify-center p-6 relative">
                     <div className="absolute inset-0 bg-gradient-to-l from-slate-900 via-slate-900/90 to-transparent pointer-events-none lg:block hidden"></div>
                     <div className="absolute bottom-[-10%] right-[-10%] w-[30rem] h-[30rem] bg-purple-600/20 rounded-full blur-[100px] pointer-events-none"></div>

                    <div className="w-full max-w-md relative z-10 animate-slide-in" style={{animationDelay: '0.2s'}}>
                        <div className="glass-panel p-8 md:p-10 rounded-[2rem] border border-slate-700/50 shadow-2xl backdrop-blur-xl">
                            <div className="text-center mb-8">
                                <h2 className="text-3xl font-bold text-white mb-2">ลงชื่อเข้าสอบ</h2>
                                <p className="text-slate-500">กรอกข้อมูลของคุณเพื่อเริ่มต้นการทดสอบ</p>
                            </div>

                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-300 ml-1">ชื่อ-นามสกุล</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">👤</span>
                                        <input 
                                            type="text" 
                                            className="w-full pl-11 pr-4 py-4 bg-slate-800/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                                            placeholder="เช่น สมชาย ใจดี"
                                            value={studentInfo.name}
                                            onChange={e => setStudentInfo({...studentInfo, name: e.target.value})}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-slate-300 ml-1">รหัสนักศึกษา</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">🆔</span>
                                        <input 
                                            type="text" 
                                            className="w-full pl-11 pr-4 py-4 bg-slate-800/50 border border-slate-600 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                                            placeholder="เช่น 64xxxxxx"
                                            value={studentInfo.id}
                                            onChange={e => setStudentInfo({...studentInfo, id: e.target.value})}
                                        />
                                    </div>
                                </div>

                                <button 
                                    onClick={startGame}
                                    className="w-full py-4 mt-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/30 transform transition-all active:scale-[0.98] flex items-center justify-center gap-2 group text-lg"
                                >
                                    <span>เริ่มทำแบบทดสอบ</span>
                                    <span className="group-hover:translate-x-1 transition-transform">➔</span>
                                </button>
                            </div>

                            <div className="mt-8 pt-6 border-t border-slate-700/50 text-center">
                                <p className="text-xs text-slate-500">
                                    Developed by <span className="text-slate-400 font-medium">Aj.Seree Chanah</span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Admin Modal */}
                {showAdminLogin && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-slide-up">
                            <h3 className="text-xl font-bold text-white mb-4">ผู้ดูแลระบบ</h3>
                            <input 
                                type="password" 
                                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white mb-4 focus:border-blue-500 outline-none"
                                placeholder="รหัสผ่าน Admin"
                                value={adminPassword}
                                onChange={(e) => setAdminPassword(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleAdminLoginSubmit()}
                                autoFocus
                            />
                            <div className="flex gap-2">
                                <button onClick={handleAdminLoginSubmit} className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg hover:bg-blue-500 font-medium">เข้าสู่ระบบ</button>
                                <button onClick={() => setShowAdminLogin(false)} className="flex-1 bg-slate-800 text-white py-2.5 rounded-lg hover:bg-slate-700 font-medium">ยกเลิก</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    if (gameState === 'loading') {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-900">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-white text-xl animate-pulse">กำลังเชื่อมต่อฐานข้อมูล...</p>
                </div>
            </div>
        );
    }

    if (gameState === 'ready') {
        const canStart = questions && questions.length > 0;
        return (
            <div className="min-h-screen flex items-center justify-center p-4 bg-slate-900 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-800 to-slate-900">
                <div className="glass-panel p-8 rounded-3xl max-w-lg w-full animate-slide-up relative overflow-hidden">
                    {/* Top Decoration */}
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"></div>

                    <div className="text-center mb-8">
                        <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl shadow-lg shadow-green-500/20">
                            📝
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">เตรียมความพร้อม</h2>
                        <p className="text-slate-400 text-sm">กรุณาตรวจสอบข้อมูลและอ่านกติกาก่อนเริ่ม</p>
                    </div>

                    <div className="bg-slate-800/50 rounded-2xl p-5 mb-6 border border-slate-700/50 space-y-3">
                        <div className="flex justify-between border-b border-slate-700/50 pb-2">
                            <span className="text-slate-400 text-sm">ผู้เข้าสอบ</span>
                            <span className="text-white font-medium text-right">{studentInfo.name}</span>
                        </div>
                        <div className="flex justify-between border-b border-slate-700/50 pb-2">
                            <span className="text-slate-400 text-sm">รหัสนักศึกษา</span>
                            <span className="text-white font-medium text-right">{studentInfo.id}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400 text-sm">จำนวนข้อสอบ</span>
                            <span className="text-green-400 font-bold text-right">{questions.length} ข้อ</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-400 text-sm">เวลาต่อข้อ</span>
                            <span className="text-yellow-400 font-bold text-right">{timeLimit} วินาที</span>
                        </div>
                    </div>

                    <div className="mb-8">
                        <h3 className="text-sm text-slate-300 font-semibold mb-3 uppercase tracking-wider">เกณฑ์การให้คะแนน (ต่อข้อ)</h3>
                        <div className="space-y-2 text-sm">
                            {/* Updated Criteria in Ready Screen */}
                            <div className="flex items-center justify-between p-2 bg-slate-800 rounded">
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                    <span className="text-slate-300">0 - 10 วินาที</span>
                                </div>
                                <span className="font-bold text-green-400">+2 คะแนน</span>
                            </div>
                            <div className="flex items-center justify-between p-2 bg-slate-800 rounded">
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-yellow-500"></span>
                                    <span className="text-slate-300">11+ วินาที</span>
                                </div>
                                <span className="font-bold text-yellow-400">+1 คะแนน</span>
                            </div>
                             <div className="flex items-center justify-between p-2 bg-slate-800 rounded border border-red-500/20">
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-red-500"></span>
                                    <span className="text-slate-300">ตอบผิด/หมดเวลา</span>
                                </div>
                                <span className="font-bold text-red-400">0 คะแนน</span>
                            </div>
                        </div>
                    </div>

                    <button 
                        onClick={handleConfirmStart}
                        disabled={!canStart}
                        className={`w-full text-white text-lg font-bold py-4 rounded-xl shadow-lg transform transition active:scale-95 flex items-center justify-center gap-2 ${
                            canStart ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500' : 'bg-gray-600 cursor-not-allowed'
                        }`}
                    >
                        <span>✨ พร้อมทำข้อสอบ</span>
                    </button>
                </div>

                {/* Password Protection Modal */}
                {showPasswordModal && (
                    <div className="fixed inset-0 modal-overlay flex items-center justify-center z-50 p-4 animate-fade-in">
                        <div className="bg-slate-800 border border-slate-600 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-slide-in">
                            <div className="text-center mb-6">
                                <div className="w-16 h-16 bg-blue-600 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl">
                                    🔑
                                </div>
                                <h3 className="text-xl font-bold text-white mb-2">
                                    กรุณาใส่รหัสผ่าน
                                </h3>
                                <p className="text-slate-400 text-sm">
                                    อาจารย์ผู้สอนแจ้งรหัสผ่านเพื่อเริ่มทำข้อสอบ
                                </p>
                            </div>
                            
                            <div className="space-y-4">
                                <input 
                                    type="text" 
                                    className="w-full bg-slate-900 border border-slate-500 rounded-xl p-4 text-center text-white text-2xl tracking-widest focus:outline-none focus:border-blue-500 font-bold"
                                    placeholder="XXXXXX"
                                    maxLength={6}
                                    value={inputPassword}
                                    onChange={(e) => setInputPassword(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleVerifyPassword()}
                                    autoFocus
                                />
                                <div className="flex gap-2">
                                    <button 
                                        onClick={handleVerifyPassword}
                                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 rounded-xl shadow-lg transition-all"
                                    >
                                        ยืนยัน
                                    </button>
                                </div>
                                <button 
                                    onClick={() => { setShowPasswordModal(false); setInputPassword(''); }}
                                    className="w-full text-slate-500 hover:text-slate-300 text-sm"
                                >
                                    ยกเลิก
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    if (gameState === 'playing') {
        const currentQ = questions[currentQIndex];
        
        // Safeguard: Check if question exists
        if (!currentQ) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-slate-900">
                    <div className="text-white text-xl animate-pulse">กำลังโหลดคำถาม...</div>
                </div>
            );
        }

        return (
            <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-900">
                <div className="w-full max-w-2xl">
                    <div className="flex justify-between items-center mb-6 text-slate-300">
                        <div className="flex items-center gap-2">
                            <span className="bg-slate-700 px-3 py-1 rounded-full text-sm">
                                ข้อที่ {currentQIndex + 1}/{questions.length}
                            </span>
                            <span className="text-sm font-light">{studentInfo.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span>Score:</span>
                            <span className="text-xl font-bold text-yellow-400">{score}</span>
                        </div>
                    </div>

                    <div className="w-full bg-slate-700 h-2 rounded-full mb-8 overflow-hidden">
                        <div 
                            className={`h-full transition-all duration-1000 ${timer < 5 ? 'bg-red-500' : 'bg-blue-500'}`}
                            style={{ width: `${(timer / timeLimit) * 100}%` }}
                        ></div>
                    </div>

                    <div className="glass-panel p-6 sm:p-10 rounded-2xl animate-slide-in relative overflow-hidden">
                        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-8 leading-relaxed">
                            {currentQ.question}
                        </h2>

                        <div className="space-y-3">
                            {currentQ.options.map((option, index) => {
                                let btnClass = "bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200";
                                if (isAnswerProcessed) {
                                    if (option === selectedChoice) {
                                        if (option === currentQ.answer) {
                                            btnClass = "bg-green-600 border-green-500 text-white shadow-[0_0_15px_rgba(34,197,94,0.5)]";
                                        } else {
                                            btnClass = "bg-red-600 border-red-500 text-white";
                                        }
                                    } else {
                                        btnClass = "bg-slate-800 opacity-40 cursor-not-allowed"; 
                                    }
                                }
                                return (
                                    <button
                                        key={index}
                                        onClick={() => handleSelectAnswer(option)}
                                        disabled={isAnswerProcessed}
                                        className={`w-full p-4 rounded-xl text-left border text-lg font-medium btn-option flex justify-between items-center ${btnClass}`}
                                    >
                                        <span>{option}</span>
                                        {isAnswerProcessed && option === selectedChoice && (
                                            <span className="text-xl">
                                                {option === currentQ.answer ? '✓' : '✗'}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (gameState === 'finished') {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-900">
                <div className="glass-panel p-8 rounded-2xl max-w-lg w-full text-center animate-slide-in">
                    <div className="text-6xl mb-4">🎉</div>
                    <h2 className="text-3xl font-bold text-white mb-2">จบเกมแล้ว!</h2>
                    <p className="text-slate-400 mb-6">คุณทำได้ยอดเยี่ยมมาก</p>
                    
                    <div className="bg-slate-800/50 rounded-xl p-6 mb-6 border border-slate-700">
                        <div className="text-sm text-slate-400 uppercase tracking-wider mb-1">คะแนนรวม</div>
                        <div className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">
                            {score}
                        </div>
                    </div>

                    <div className={`mb-6 p-3 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
                        submitStatus === 'success' ? 'bg-green-900/50 text-green-300 border border-green-700' :
                        submitStatus === 'error' ? 'bg-red-900/50 text-red-300 border border-red-700' :
                        'bg-blue-900/50 text-blue-300 border border-blue-700'
                    }`}>
                        {submitStatus === 'sending' && (
                            <>
                                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                                กำลังบันทึกคะแนนอัตโนมัติ...
                            </>
                        )}
                        {submitStatus === 'success' && (
                            <>
                                <span>✅</span> บันทึกคะแนนเรียบร้อยแล้ว
                            </>
                        )}
                        {submitStatus === 'error' && (
                            <>
                                <span>⚠️</span> เกิดข้อผิดพลาดในการบันทึก
                            </>
                        )}
                    </div>

                    <div className="space-y-3">
                        <button 
                            onClick={() => window.location.reload()}
                            className="w-full bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-xl font-medium transition-colors"
                        >
                            เล่นใหม่อีกครั้ง
                        </button>
                    </div>
                    
                    <div className="mt-8 text-left max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                        <h3 className="text-white font-bold mb-3 border-b border-slate-700 pb-2">สรุปผลการตอบ</h3>
                        {userAnswers.map((ans, idx) => (
                            <div key={idx} className="mb-3 text-sm p-4 bg-slate-800/50 rounded-lg border border-slate-700/50">
                                <div className="flex justify-between mb-2">
                                    <span className="text-slate-300 font-medium">ข้อ {idx + 1}</span>
                                    <span className={ans.isCorrect ? "text-green-400 font-bold" : "text-red-400 font-bold"}>
                                        {ans.isCorrect ? `+${ans.points} คะแนน` : "0 คะแนน"}
                                    </span>
                                </div>
                                <div className="text-white mb-2 font-medium">{ans.question}</div>
                                
                                <div className="flex flex-col gap-1 text-xs">
                                    <div className="text-slate-400">
                                        คำตอบของคุณ: <span className={ans.isCorrect ? "text-green-400" : "text-red-400"}>{ans.selected || "หมดเวลา"}</span>
                                    </div>
                                    {!ans.isCorrect && (
                                        <div className="text-green-500">
                                            เฉลย: {ans.correct}
                                        </div>
                                    )}
                                </div>

                                {ans.explanation && (
                                    <div className="mt-3 p-2 bg-slate-700/40 rounded border-l-2 border-yellow-500 text-slate-300 text-xs leading-relaxed">
                                        <span className="text-yellow-500 mr-1">💡</span>
                                        {ans.explanation}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }
    
    // New 'admin_questions' section
    if (gameState === 'admin_questions') {
        return (
            <div className="min-h-screen bg-slate-900 p-4 sm:p-8 text-white">
                 <div className="max-w-7xl mx-auto animate-slide-in">
                    <div className="flex justify-between items-center mb-6 border-b border-slate-700 pb-4">
                         <h1 className="text-2xl font-bold flex items-center gap-2">📝 รายการแบบทดสอบ (เฉลย)</h1>
                         <button onClick={() => setGameState('admin')} className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg">🔙 กลับหน้า Admin</button>
                    </div>

                    <div className="glass-panel rounded-xl overflow-hidden border border-slate-700">
                        <div className="overflow-x-auto custom-scrollbar">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-800 text-slate-300">
                                    <tr>
                                        <th className="p-4 w-16 text-center">ข้อที่</th>
                                        <th className="p-4 w-1/3">คำถาม</th>
                                        <th className="p-4">ตัวเลือก</th>
                                        <th className="p-4 w-1/4">เฉลย / คำอธิบาย</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-700/50">
                                    {questions.map((q, idx) => (
                                        <tr key={idx} className="hover:bg-slate-800/30">
                                            <td className="p-4 text-center align-top">{idx + 1}</td>
                                            <td className="p-4 align-top font-medium text-white">{q.question}</td>
                                            <td className="p-4 align-top text-slate-400">
                                                <ul className="list-disc list-inside">
                                                    {q.options.map((opt, i) => (
                                                        <li key={i} className={`${opt === q.answer ? 'text-green-400 font-bold' : ''}`}>
                                                            {opt}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </td>
                                            <td className="p-4 align-top">
                                                <div className="text-green-400 font-bold mb-1">✅ {q.answer}</div>
                                                <div className="text-xs text-slate-500">{q.explanation}</div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                 </div>
            </div>
        );
    }

    // 5. ADMIN DASHBOARD (Classic Layout)
    if (gameState === 'admin') {
         // --- Admin Calculations ---
        const totalStudents = scoreData.length;
        const avgScore = totalStudents > 0 ? (scoreData.reduce((acc, curr) => acc + parseInt(curr.score || 0), 0) / totalStudents).toFixed(2) : 0;
        const maxScore = totalStudents > 0 ? Math.max(...scoreData.map(s => parseInt(s.score || 0))) : 0;
        
        // Use fetched Time Limit to calc max possible score
        const maxPossibleScore = (totalQuizQuestions > 0 ? totalQuizQuestions : MOCK_DATA.length) * 2;

        // 3. Filter Search
        const filteredData = scoreData.filter(item => 
            (item.name && item.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (item.studentId && item.studentId.toString().includes(searchTerm))
        );

        // 2. Top 10 Scores
        const top10Scores = [...scoreData]
            .sort((a, b) => parseInt(b.score || 0) - parseInt(a.score || 0))
            .slice(0, 10);

        // 1. Pagination Logic
        const totalPages = Math.ceil(filteredData.length / itemsPerPage);
        const startIndex = (currentPage - 1) * itemsPerPage;
        const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage);

        // Change Page Helper
        const changePage = (newPage) => {
            if (newPage >= 1 && newPage <= totalPages) {
                setCurrentPage(newPage);
            }
        };

        return (
            <div className="min-h-screen bg-slate-900 p-4 sm:p-8 text-white relative">
                <div className="max-w-7xl mx-auto animate-slide-in">
                    {/* Header with Compact Button Bar */}
                    <div className="flex flex-col xl:flex-row justify-between items-center mb-8 gap-4 border-b border-slate-700 pb-6">
                        <div className="w-full xl:w-auto text-center xl:text-left">
                            <h1 className="text-3xl font-bold flex items-center justify-center xl:justify-start gap-2">
                                📊 Admin Dashboard
                            </h1>
                            <p className="text-slate-400 text-sm mt-1">จัดการและตรวจสอบผลคะแนนสอบ</p>
                        </div>
                        
                        {/* Combined Button Bar */}
                        <div className="flex flex-wrap justify-center xl:justify-end gap-2 w-full xl:w-auto">
                            <div className="flex flex-wrap justify-center gap-2 p-1.5 bg-slate-800/60 rounded-xl border border-slate-700 backdrop-blur-md">
                                
                                {/* Quiz Actions */}
                                <button 
                                    onClick={() => setShowImportModal(true)} // Open Import Modal
                                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-xs font-medium"
                                    title="นำเข้าข้อสอบ"
                                >
                                    📥 <span className="hidden sm:inline">Import quiz</span>
                                </button>
                                <button 
                                    onClick={handleExportQuiz}
                                    className="bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-xs font-medium"
                                    title="ดาวน์โหลดชุดข้อสอบปัจจุบัน"
                                >
                                    📤 <span className="hidden sm:inline">Export Quiz</span>
                                </button>
                                {/* NEW View Questions Button */}
                                <button 
                                    onClick={handleViewQuestions}
                                    className="bg-teal-600 hover:bg-teal-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-xs font-medium"
                                    title="ดูรายการแบบทดสอบทั้งหมด"
                                >
                                    📝 <span className="hidden sm:inline">แบบทดสอบ</span>
                                </button>

                                <div className="w-px bg-slate-600 mx-1"></div>

                                {/* Score Actions */}
                                <button 
                                    onClick={exportScoresCSV}
                                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-xs font-medium"
                                >
                                    📊 <span className="hidden sm:inline">Export score</span>
                                </button>

                                {/* New Set Password Button */}
                                <button 
                                    onClick={() => setShowSetPasswordModal(true)}
                                    className="bg-orange-600 hover:bg-orange-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-xs font-medium"
                                    title="ตั้งรหัสผ่านเข้าสอบ"
                                >
                                    🔑 <span className="hidden sm:inline">Password</span>
                                </button>

                                {/* New Set Time Button */}
                                <button 
                                    onClick={() => setShowTimeModal(true)}
                                    className="bg-pink-600 hover:bg-pink-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-xs font-medium"
                                    title="ตั้งเวลาทำข้อสอบ"
                                >
                                    ⏱️ Time
                                </button>

                                <button 
                                    onClick={fetchScoreData}
                                    className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-xs font-medium"
                                    title="รีเฟรชข้อมูลล่าสุด"
                                >
                                    {isAdminLoading ? '...' : '🔄' } <span className="hidden sm:inline">Refresh</span>
                                </button>

                                {/* Divider */}
                                <div className="w-px bg-slate-600 mx-1"></div>

                                <button 
                                    onClick={() => setGameState('login')}
                                    className="bg-red-600 hover:bg-red-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all text-xs font-medium"
                                >
                                    🚪 <span className="hidden sm:inline">Logout</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Stats Overview */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        <div className="glass-panel p-6 rounded-xl border-l-4 border-blue-500">
                            <div className="text-slate-400 text-sm mb-1 uppercase tracking-wider">จำนวนผู้เข้าสอบ</div>
                            <div className="text-4xl font-bold text-white">{totalStudents}</div>
                            <div className="text-xs text-slate-500 mt-2">คน</div>
                        </div>
                        {/* New Card: Total Quiz Questions */}
                        <div className="glass-panel p-6 rounded-xl border-l-4 border-purple-500">
                            <div className="text-slate-400 text-sm mb-1 uppercase tracking-wider">จำนวนแบบทดสอบ</div>
                            <div className="text-4xl font-bold text-white">{totalQuizQuestions}</div>
                            <div className="text-xs text-slate-500 mt-2">ข้อ</div>
                        </div>
                        <div className="glass-panel p-6 rounded-xl border-l-4 border-yellow-500">
                            <div className="text-slate-400 text-sm mb-1 uppercase tracking-wider">คะแนนเฉลี่ย</div>
                            <div className="text-4xl font-bold text-white">{avgScore}</div>
                            <div className="text-xs text-slate-500 mt-2">คะแนน</div>
                        </div>
                        <div className="glass-panel p-6 rounded-xl border-l-4 border-green-500">
                            <div className="text-slate-400 text-sm mb-1 uppercase tracking-wider">คะแนนสูงสุด</div>
                            <div className="text-4xl font-bold text-white">{maxScore}</div>
                            <div className="text-xs text-slate-500 mt-2">คะแนน</div>
                        </div>
                    </div>

                    {/* 2. Top 10 Leaderboard Section */}
                    <div className="mb-8">
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-yellow-400">
                            🏆 10 อันดับคะแนนสูงสุด
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                            {top10Scores.map((s, idx) => (
                                <div key={idx} className="bg-slate-800/60 p-3 rounded-lg border border-slate-700 relative overflow-hidden group hover:bg-slate-800 transition-colors">
                                    <div className="absolute top-0 right-0 bg-slate-700 px-2 py-0.5 rounded-bl text-xs text-slate-300">#{idx + 1}</div>
                                    <div className="text-2xl font-bold text-white mb-1">{s.score}</div>
                                    <div className="text-sm font-medium text-slate-300 truncate">{s.name}</div>
                                    <div className="text-xs text-slate-500">{s.studentId}</div>
                                </div>
                            ))}
                            {top10Scores.length === 0 && (
                                <div className="col-span-full text-slate-500 text-center py-4 bg-slate-800/30 rounded-lg">ยังไม่มีข้อมูล</div>
                            )}
                        </div>
                    </div>

                    {/* Main Table Section */}
                    <div className="glass-panel rounded-xl overflow-hidden border border-slate-700 flex flex-col">
                        {/* Search Bar */}
                        <div className="p-4 border-b border-slate-700 bg-slate-800/50 flex flex-col sm:flex-row justify-between items-center gap-4">
                            <h2 className="font-bold text-lg text-white">รายชื่อผู้สอบทั้งหมด</h2>
                            <div className="relative w-full sm:w-64">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
                                <input 
                                    type="text" 
                                    placeholder="ค้นหาชื่อ หรือ รหัสนศ." 
                                    className="w-full bg-slate-900 border border-slate-600 rounded-lg py-2 pl-9 pr-4 text-sm text-white focus:outline-none focus:border-blue-500"
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setCurrentPage(1); // Reset to page 1 on search
                                    }}
                                />
                            </div>
                        </div>

                        {/* Error Message */}
                        {adminError && (
                            <div className="bg-yellow-900/20 text-yellow-200 p-3 text-sm text-center border-b border-yellow-900/30">
                                {adminError}
                            </div>
                        )}

                        <div className="overflow-x-auto custom-scrollbar">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-slate-800 text-slate-300 text-sm uppercase tracking-wider">
                                    <tr>
                                        <th className="p-4 font-medium w-20 text-center">ลำดับ</th>
                                        <th className="p-4 font-medium">รหัสนักศึกษา</th>
                                        <th className="p-4 font-medium">ชื่อ-นามสกุล</th>
                                        <th className="p-4 font-medium text-center">คะแนน</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-700/50 text-sm">
                                    {paginatedData.length > 0 ? (
                                        paginatedData.map((row, index) => {
                                            const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                                            return (
                                                <tr key={index} className="hover:bg-slate-800/30 transition-colors">
                                                    <td className="p-4 text-slate-400 text-center">{globalIndex}</td>
                                                    <td className="p-4 font-mono text-blue-300">{row.studentId}</td>
                                                    <td className="p-4 font-medium text-white">{row.name}</td>
                                                    <td className="p-4 text-center">
                                                        <span className={`px-3 py-1 rounded-full font-bold ${
                                                            // Logic: green if score >= 50% of max possible score
                                                            parseInt(row.score) >= (maxPossibleScore * 0.5) ? 'bg-green-900/50 text-green-300' : 'bg-slate-700 text-slate-300'
                                                        }`}>
                                                            {row.score} / {maxPossibleScore}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    ) : (
                                        <tr>
                                            <td colSpan="4" className="p-12 text-center text-slate-500">
                                                {isAdminLoading ? 'กำลังโหลดข้อมูล...' : 'ไม่พบข้อมูลที่ค้นหา'}
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Controls */}
                        {filteredData.length > 0 && (
                            <div className="p-4 border-t border-slate-700 bg-slate-800/30 flex justify-between items-center">
                                <div className="text-sm text-slate-400">
                                    แสดง {startIndex + 1} ถึง {Math.min(startIndex + itemsPerPage, filteredData.length)} จาก {filteredData.length} รายการ
                                </div>
                                <div className="flex gap-2">
                                    <button 
                                        onClick={() => changePage(currentPage - 1)}
                                        disabled={currentPage === 1}
                                        className="px-3 py-1 rounded bg-slate-700 text-white disabled:opacity-50 hover:bg-slate-600 transition-colors"
                                    >
                                        &lt; ก่อนหน้า
                                    </button>
                                    <div className="px-3 py-1 bg-slate-800 rounded text-slate-300 border border-slate-600">
                                        หน้า {currentPage} / {totalPages}
                                    </div>
                                    <button 
                                        onClick={() => changePage(currentPage + 1)}
                                        disabled={currentPage === totalPages}
                                        className="px-3 py-1 rounded bg-slate-700 text-white disabled:opacity-50 hover:bg-slate-600 transition-colors"
                                    >
                                        ถัดไป &gt;
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Import Modal */}
                {showImportModal && (
                    <div className="fixed inset-0 modal-overlay flex items-center justify-center z-50 p-4 animate-fade-in">
                        <div className="bg-slate-800 border border-slate-600 rounded-2xl p-6 max-w-lg w-full shadow-2xl animate-slide-in">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                    📥 นำเข้าข้อสอบ (CSV)
                                </h3>
                                <button 
                                    onClick={() => setShowImportModal(false)}
                                    className="text-slate-400 hover:text-white"
                                >
                                    ✕
                                </button>
                            </div>
                            
                            <div className="mb-6 bg-slate-700/50 p-4 rounded-xl border border-slate-600">
                                <p className="text-sm text-slate-300 mb-2 font-semibold">รูปแบบไฟล์ CSV ที่รองรับ:</p>
                                <div className="text-xs text-slate-400 font-mono bg-slate-900 p-3 rounded-lg overflow-x-auto whitespace-nowrap">
                                    Questions,ตัวเลือกที่ 1,ตัวเลือกที่ 2,ตัวเลือกที่ 3,ตัวเลือกที่ 4,ตัวเลือกที่ 5,คำตอบ,ข้อมูลอธิบายแบบสรุป
                                </div>
                                <p className="text-xs text-yellow-500 mt-2">
                                    * แนะนำให้บันทึกไฟล์เป็น <strong>CSV UTF-8</strong> เพื่อป้องกันภาษาไทยเพี้ยน
                                    <br/>
                                    * ระบบจะล้างข้อมูลคำถามเดิมทั้งหมดและแทนที่ด้วยข้อมูลใหม่
                                </p>
                            </div>

                            <div className="flex flex-col gap-4">
                                <input 
                                    type="file" 
                                    accept=".csv"
                                    ref={fileInputRef}
                                    className="block w-full text-sm text-slate-300
                                    file:mr-4 file:py-2 file:px-4
                                    file:rounded-full file:border-0
                                    file:text-sm file:font-semibold
                                    file:bg-blue-600 file:text-white
                                    hover:file:bg-blue-500
                                    cursor-pointer"
                                />
                                
                                <div className="flex gap-2 justify-end mt-4">
                                    <button 
                                        onClick={() => setShowImportModal(false)}
                                        className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors"
                                    >
                                        ยกเลิก
                                    </button>
                                    <button 
                                        onClick={() => {
                                            if (fileInputRef.current && fileInputRef.current.files.length > 0) {
                                                handleFileUpload({ target: fileInputRef.current });
                                            } else {
                                                alert("กรุณาเลือกไฟล์ CSV ก่อน");
                                            }
                                        }}
                                        disabled={isAdminLoading}
                                        className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg transition-colors flex items-center gap-2"
                                    >
                                        {isAdminLoading ? 'กำลังอัปโหลด...' : '✅ ยืนยันการนำเข้า'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                 {showSetPasswordModal && (
                    <div className="fixed inset-0 modal-overlay flex items-center justify-center z-50 p-4 animate-fade-in">
                        <div className="bg-slate-800 border border-slate-600 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-slide-in">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                    🔑 ตั้งรหัสผ่าน
                                </h3>
                                <button 
                                    onClick={() => setShowSetPasswordModal(false)}
                                    className="text-slate-400 hover:text-white"
                                >
                                    ✕
                                </button>
                            </div>
                            
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-slate-300 text-sm mb-1">รหัสผ่านใหม่ (ตัวเลข 6 หลัก)</label>
                                    <input 
                                        type="text" 
                                        className="w-full bg-slate-900 border border-slate-500 rounded-lg p-3 text-center text-white text-xl tracking-widest focus:outline-none focus:border-blue-500 font-bold"
                                        placeholder="123456"
                                        maxLength={6}
                                        value={newQuizPassword}
                                        onChange={(e) => {
                                            const val = e.target.value.replace(/\D/g, ''); // Allow only numbers
                                            setNewQuizPassword(val);
                                        }}
                                    />
                                </div>
                                <div className="flex gap-2 justify-end mt-4">
                                    <button 
                                        onClick={() => setShowSetPasswordModal(false)}
                                        className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors"
                                    >
                                        ยกเลิก
                                    </button>
                                    <button 
                                        onClick={handleSaveNewPassword}
                                        disabled={isAdminLoading || newQuizPassword.length !== 6}
                                        className={`px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center gap-2 ${(isAdminLoading || newQuizPassword.length !== 6) ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    >
                                        {isAdminLoading ? 'กำลังบันทึก...' : '✅ บันทึก'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                 {showTimeModal && (
                    <div className="fixed inset-0 modal-overlay flex items-center justify-center z-50 p-4">
                        <div className="bg-slate-800 p-6 rounded-xl border border-slate-600 max-w-sm w-full text-center">
                            <h3 className="text-white font-bold mb-4">Set Time Limit (Sec)</h3>
                            <input type="text" placeholder="15" className="bg-slate-900 border border-slate-500 rounded-lg p-3 text-center text-white text-xl w-full mb-4 outline-none" value={timeLimitInput} onChange={(e) => setTimeLimitInput(e.target.value.replace(/\D/g,''))}/>
                            <div className="flex justify-end gap-2">
                                <button onClick={() => setShowTimeModal(false)} className="text-slate-400 px-4">Cancel</button>
                                <button onClick={handleSaveTimeLimit} className="bg-pink-600 text-white px-4 py-2 rounded-lg">Save</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }
    
    // Loading Fallback
    if (gameState === 'loading') return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">Loading...</div>;

    return null;
}