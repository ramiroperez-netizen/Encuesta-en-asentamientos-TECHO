import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { SurveyForm } from './components/SurveyForm';
import { AnalysisResult } from './components/AnalysisResult';
import { Dashboard } from './components/Dashboard';
import { assessHousingNeed } from './services/geminiService';
import { SurveyData, AppState, GeminiAnalysisResult, SavedSurvey } from './types';
import { Loader2, ShieldCheck, Map, ArrowLeft } from 'lucide-react';
import { TechoIsotype } from './components/TechoLogos';

export default function App() {
  const [appState, setAppState] = useState<AppState>(AppState.Welcome);
  const [analysisResult, setAnalysisResult] = useState<GeminiAnalysisResult | null>(null);
  const [currentSurveyData, setCurrentSurveyData] = useState<SurveyData | null>(null);
  const [savedSurveys, setSavedSurveys] = useState<SavedSurvey[]>([]);
  const [editingSurveyId, setEditingSurveyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Load from LocalStorage
  useEffect(() => {
    const stored = localStorage.getItem('techo_surveys');
    if (stored) {
        try {
            setSavedSurveys(JSON.parse(stored));
        } catch (e) {
            console.error("Failed to parse stored surveys");
        }
    }
  }, []);

  const saveSurveyToHistory = (data: SurveyData, result: GeminiAnalysisResult, existingId: string | null) => {
      let updatedSurveys = [...savedSurveys];
      
      if (existingId) {
          // Update existing survey
          updatedSurveys = updatedSurveys.map(s => 
            s.id === existingId 
                ? { ...s, data: data, analysis: result, timestamp: Date.now() } 
                : s
          );
      } else {
          // Add new survey
           const newSurvey: SavedSurvey = {
              id: crypto.randomUUID(),
              timestamp: Date.now(),
              data: data,
              analysis: result
          };
          updatedSurveys = [newSurvey, ...updatedSurveys];
      }
      
      setSavedSurveys(updatedSurveys);
      localStorage.setItem('techo_surveys', JSON.stringify(updatedSurveys));
  };

  const handleStart = () => {
    setEditingSurveyId(null);
    setCurrentSurveyData(null);
    setAppState(AppState.Form);
  };

  const handleEditSurvey = (survey: SavedSurvey) => {
      setEditingSurveyId(survey.id);
      setCurrentSurveyData(survey.data);
      setAppState(AppState.Form);
  };

  const handleViewReport = (survey: SavedSurvey) => {
      setAnalysisResult(survey.analysis);
      setCurrentSurveyData(survey.data);
      setEditingSurveyId(survey.id);
      setAppState(AppState.Result);
  };

  const handleDashboard = () => {
    setAppState(AppState.Dashboard);
  };

  const handleSurveySubmit = async (data: SurveyData) => {
    setCurrentSurveyData(data);
    setAppState(AppState.Analyzing);
    try {
      const result = await assessHousingNeed(data);
      setAnalysisResult(result);
      
      // Save (create new or update existing)
      saveSurveyToHistory(data, result, editingSurveyId);
      
      setAppState(AppState.Result);
    } catch (error) {
      console.error(error);
      setErrorMsg("Error al analizar los datos. Verifica tu conexión.");
      setAppState(AppState.Error);
    }
  };

  const handleReset = () => {
    setAnalysisResult(null);
    setCurrentSurveyData(null);
    setEditingSurveyId(null);
    setAppState(AppState.Form);
  };
  
  const handleReturnToDashboard = () => {
      setAnalysisResult(null);
      setCurrentSurveyData(null);
      setEditingSurveyId(null);
      setAppState(AppState.Dashboard);
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-techo-dark bg-[#f3f4f6]">
      <Header />

      <main className="flex-grow container mx-auto px-4 py-8 relative">
        {/* Background Accent (Abstract Shape) */}
        <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-blue-50 to-transparent -z-10 opacity-50 pointer-events-none" />

        {/* WELCOME SCREEN */}
        {appState === AppState.Welcome && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center max-w-lg mx-auto animate-in fade-in duration-500">
            <div className="bg-white p-6 rounded-full shadow-xl mb-8 border-4 border-blue-50">
               <TechoIsotype className="w-20 h-20 text-techo-cyan" />
            </div>
            <h2 className="text-4xl font-display font-bold text-techo-blue mb-4 tracking-tight">
              Evaluación de Comunidad
            </h2>
            <p className="text-gray-600 mb-10 text-lg leading-relaxed font-medium">
              Bienvenido/a voluntario/a. Usa esta herramienta para entrevistar familias. 
              Usamos <strong className="text-techo-cyan">Google Maps Grounding</strong> para verificar riesgos ambientales y validar datos en tiempo real.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mb-10">
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center text-left hover:shadow-md transition-shadow">
                    <ShieldCheck className="w-10 h-10 text-techo-cyan mr-4" />
                    <div>
                        <p className="font-bold text-sm text-techo-dark font-display">Vulnerabilidad</p>
                        <p className="text-xs text-gray-500 font-medium">Análisis de materiales</p>
                    </div>
                </div>
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center text-left hover:shadow-md transition-shadow">
                    <Map className="w-10 h-10 text-techo-green mr-4" />
                    <div>
                        <p className="font-bold text-sm text-techo-dark font-display">Análisis de Riesgo</p>
                        <p className="text-xs text-gray-500 font-medium">Escaneo de entorno</p>
                    </div>
                </div>
            </div>

            <div className="flex flex-col space-y-4 w-full md:w-auto">
                <button 
                onClick={handleStart}
                className="px-12 py-4 bg-techo-cyan text-white font-display font-bold text-lg rounded-xl shadow-lg hover:bg-techo-blue transition-all transform hover:-translate-y-1"
                >
                ¡SUMATE A ENCUESTAR!
                </button>
                <button 
                    onClick={handleDashboard}
                    className="px-12 py-3 bg-white text-gray-600 border border-gray-200 font-bold rounded-xl hover:bg-gray-50 transition-colors font-display"
                >
                    Ver Encuestas Anteriores
                </button>
            </div>
          </div>
        )}

        {/* DASHBOARD SCREEN */}
        {appState === AppState.Dashboard && (
            <div className="animate-in slide-in-from-right-8 duration-500">
                <div className="mb-6">
                     <button onClick={() => setAppState(AppState.Welcome)} className="flex items-center text-gray-500 hover:text-techo-cyan font-bold transition-colors">
                        <ArrowLeft className="w-5 h-5 mr-1" /> Volver al Inicio
                     </button>
                </div>
                <Dashboard 
                    surveys={savedSurveys} 
                    onNewSurvey={handleStart}
                    onEditSurvey={handleEditSurvey}
                    onViewReport={handleViewReport}
                />
            </div>
        )}

        {/* FORM SCREEN */}
        {appState === AppState.Form && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-500">
            <SurveyForm 
                initialData={currentSurveyData}
                onSubmit={handleSurveySubmit} 
                onCancel={() => setAppState(AppState.Dashboard)} 
            />
          </div>
        )}

        {/* ANALYZING SCREEN */}
        {appState === AppState.Analyzing && (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center animate-in fade-in duration-700">
            <Loader2 className="w-20 h-20 text-techo-cyan animate-spin mb-8" />
            <h3 className="text-3xl font-display font-bold text-techo-blue mb-3">
                {editingSurveyId ? 'Actualizando Análisis' : 'Analizando Solicitud'}
            </h3>
            <p className="text-gray-500 max-w-md text-lg font-medium">
              Consultando datos de Google Maps para contexto ambiental y procesando indicadores socioeconómicos...
            </p>
            <div className="mt-10 flex space-x-3">
                <span className="w-3 h-3 bg-techo-cyan rounded-full animate-bounce" style={{animationDelay: '0ms'}}></span>
                <span className="w-3 h-3 bg-techo-cyan rounded-full animate-bounce" style={{animationDelay: '150ms'}}></span>
                <span className="w-3 h-3 bg-techo-cyan rounded-full animate-bounce" style={{animationDelay: '300ms'}}></span>
            </div>
          </div>
        )}

        {/* RESULT SCREEN */}
        {appState === AppState.Result && analysisResult && (
          <div className="space-y-6">
             <button onClick={handleReturnToDashboard} className="flex items-center text-gray-500 hover:text-techo-cyan font-bold transition-colors">
                <ArrowLeft className="w-5 h-5 mr-1" /> Volver al Tablero
             </button>
            <AnalysisResult result={analysisResult} onReset={handleReset} surveyData={currentSurveyData} />
          </div>
        )}

        {/* ERROR SCREEN */}
        {appState === AppState.Error && (
          <div className="max-w-md mx-auto bg-red-50 border border-red-200 rounded-3xl p-10 text-center animate-in zoom-in-95 duration-300">
            <h3 className="text-2xl font-display font-bold text-techo-red mb-3">Análisis Fallido</h3>
            <p className="text-gray-700 mb-8 font-medium">{errorMsg}</p>
            <button
              onClick={() => setAppState(AppState.Form)}
              className="px-8 py-3 bg-white border-2 border-techo-red text-techo-red font-bold rounded-xl hover:bg-red-50 transition-colors"
            >
              Intentar de Nuevo
            </button>
          </div>
        )}

      </main>
      
      <footer className="bg-white border-t border-gray-200 py-8 text-center text-xs font-bold text-gray-400 font-display tracking-widest uppercase">
        <p>© {new Date().getFullYear()} Voluntariado TECHO. Powered by Gemini & Google Maps.</p>
      </footer>
    </div>
  );
}