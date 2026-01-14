
import React from 'react';
import ReactMarkdown from 'react-markdown';
import { GeminiAnalysisResult, SurveyData } from '../types';
import { Map, ExternalLink, CheckCircle2, Info, ThermometerSun, CloudRain, Wind, FileDown, User, MapPin, Calendar, Phone, Users, Home } from 'lucide-react';
import { TechoIsotype } from './TechoLogos';

interface AnalysisResultProps {
  result: GeminiAnalysisResult;
  onReset: () => void;
  surveyData?: SurveyData | null; // Pass survey data to render the header details
}

export const AnalysisResult: React.FC<AnalysisResultProps> = ({ result, onReset, surveyData }) => {
  
  // Helper to categorize urgency based on score
  const getUrgencyDetails = (score: number) => {
    if (score >= 4.0) return { color: 'bg-techo-red', textColor: 'text-techo-red', bgLight: 'bg-red-50', label: 'PRIORIDAD CRÍTICA' };
    if (score >= 3.0) return { color: 'bg-techo-yellow', textColor: 'text-yellow-700', bgLight: 'bg-yellow-50', label: 'PRIORIDAD ALTA' };
    if (score >= 2.0) return { color: 'bg-techo-blue', textColor: 'text-techo-blue', bgLight: 'bg-blue-50', label: 'PRIORIDAD MEDIA' };
    return { color: 'bg-techo-green', textColor: 'text-techo-green', bgLight: 'bg-green-50', label: 'PRIORIDAD BAJA' };
  };

  const urgency = getUrgencyDetails(result.score || 0);

  // Try to find age of applicant (first member or matching name)
  const getApplicantAge = () => {
    if (!surveyData?.familyMembers) return "N/A";
    // Assuming first member is applicant if no better match logic
    const applicant = surveyData.familyMembers[0]; 
    return applicant ? `${applicant.age} años` : "N/A";
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 font-sans print:p-0 print:max-w-none print:space-y-4">
      
      {/* Action Bar (Hidden in Print) */}
      <div className="flex justify-end print:hidden">
          <button 
            onClick={handlePrint}
            className="flex items-center text-sm font-bold text-white bg-techo-blue hover:bg-techo-cyan transition-colors px-6 py-3 rounded-xl shadow-lg transform hover:-translate-y-0.5"
          >
              <FileDown className="w-5 h-5 mr-2" />
              Descargar Reporte PDF
          </button>
      </div>

      {/* --- REPORT HEADER (FICHA TÉCNICA) --- */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden print:border-2 print:border-gray-800 print:shadow-none print:rounded-none">
        
        {/* Top Banner */}
        <div className="bg-techo-blue text-white p-6 print:p-4 flex justify-between items-center print:bg-techo-blue print:text-white">
            <div className="flex items-center">
                 {/* Isologo (Icon Only) in a white box */}
                 <div className="bg-white p-2 rounded-lg mr-4 flex items-center justify-center shadow-sm h-12 w-12">
                    <TechoIsotype className="text-techo-blue w-full h-full" />
                 </div>
                 
                 <div>
                     <h1 className="text-xl font-display font-bold uppercase tracking-wider">Ficha de Evaluación Social</h1>
                     <p className="text-xs opacity-80 font-mono">ID REF: {Date.now().toString().slice(-8)}</p>
                 </div>
            </div>
            <div className="text-right">
                <p className="text-sm font-bold">{new Date().toLocaleDateString()}</p>
                <p className="text-xs opacity-80">Reporte Generado por Gemini AI</p>
            </div>
        </div>

        {/* Applicant Details Grid */}
        <div className="p-6 bg-gray-50 border-b border-gray-200 print:bg-gray-50 print:p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* 1. Applicant ID & Photo */}
                <div className="col-span-1 flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-gray-200 shadow-sm print:border-gray-300">
                    {surveyData?.idPhoto ? (
                        <div className="relative w-32 h-32 mb-3">
                             <img 
                                src={surveyData.idPhoto} 
                                alt="ID Document" 
                                className="w-full h-full object-cover rounded-lg border-2 border-gray-100 shadow-inner" 
                             />
                             <div className="absolute -bottom-2 -right-2 bg-techo-green text-white p-1 rounded-full shadow-sm">
                                <CheckCircle2 className="w-4 h-4" />
                             </div>
                        </div>
                    ) : (
                        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-3 text-gray-300">
                            <User className="w-10 h-10" />
                        </div>
                    )}
                    <h3 className="font-bold text-gray-800 text-center text-lg leading-tight">{surveyData?.applicantName || 'Desconocido'}</h3>
                    <span className="text-xs text-gray-500 font-mono mt-1">SOLICITANTE PRINCIPAL</span>
                </div>

                {/* 2. Key Data Points */}
                <div className="col-span-1 md:col-span-2 grid grid-cols-2 gap-4">
                    
                    {/* Location Box */}
                    <div className="col-span-2 bg-white p-3 rounded-lg border border-gray-200 flex items-start">
                        <MapPin className="w-5 h-5 text-techo-red mr-3 mt-1" />
                        <div>
                            <span className="text-xs font-bold text-gray-400 uppercase">Ubicación Detectada</span>
                            <p className="text-gray-800 font-bold text-lg leading-tight">
                                {result.locationPlace ? result.locationPlace : (
                                    surveyData?.location ? `${surveyData.location.lat.toFixed(4)}, ${surveyData.location.lng.toFixed(4)}` : "No GPS Data"
                                )}
                            </p>
                            <p className="text-xs text-gray-500">Coordenadas de entrevista</p>
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-center">
                        <Calendar className="w-8 h-8 text-techo-cyan bg-blue-50 p-1.5 rounded-lg mr-3" />
                        <div>
                            <span className="text-xs font-bold text-gray-400 uppercase">Edad</span>
                            <p className="font-bold text-gray-800">{getApplicantAge()}</p>
                        </div>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-center">
                        <Phone className="w-8 h-8 text-techo-cyan bg-blue-50 p-1.5 rounded-lg mr-3" />
                        <div>
                            <span className="text-xs font-bold text-gray-400 uppercase">Contacto</span>
                            <p className="font-bold text-gray-800">{surveyData?.phoneNumber || "N/A"}</p>
                        </div>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-center">
                        <Users className="w-8 h-8 text-techo-purple bg-purple-50 p-1.5 rounded-lg mr-3" />
                        <div>
                            <span className="text-xs font-bold text-gray-400 uppercase">Familia</span>
                            <p className="font-bold text-gray-800">{surveyData?.familySize || 1} Miembros</p>
                        </div>
                    </div>

                    <div className="bg-white p-3 rounded-lg border border-gray-200 flex items-center">
                         <Home className="w-8 h-8 text-techo-yellow bg-yellow-50 p-1.5 rounded-lg mr-3" />
                         <div>
                            <span className="text-xs font-bold text-gray-400 uppercase">Ingresos</span>
                            <p className="font-bold text-gray-800 text-sm truncate">{surveyData?.income || "N/A"}</p>
                        </div>
                    </div>

                </div>
            </div>
        </div>

        {/* Priority Banner */}
        <div className={`px-6 py-4 flex items-center justify-between border-b border-gray-200 print:px-4 ${urgency.bgLight}`}>
             <div>
                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">VEREDICTO IA</span>
                <h2 className={`text-2xl font-display font-bold ${urgency.textColor} print:text-black`}>
                    {urgency.label} ({result.score?.toFixed(1)})
                </h2>
             </div>
             <div className="flex space-x-2 print:hidden">
                <ThermometerSun className="w-5 h-5 text-gray-400" />
                <CloudRain className="w-5 h-5 text-gray-400" />
                <Wind className="w-5 h-5 text-gray-400" />
             </div>
        </div>

        {/* --- MAIN CONTENT (MARKDOWN) --- */}
        <div className="p-8 print:p-6 print:text-sm">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4 flex items-center border-b pb-2">
                <Info className="w-4 h-4 mr-2" />
                Detalle del Análisis
            </h3>
            <div className="prose prose-blue prose-p:text-gray-700 prose-headings:font-display prose-headings:text-techo-dark max-w-none leading-relaxed text-justify">
               <ReactMarkdown 
                components={{
                    h3: ({node, ...props}) => <h3 className="text-lg font-bold text-techo-blue mt-6 mb-2 flex items-center print:text-black print:mt-4" {...props} />,
                    ul: ({node, ...props}) => <ul className="list-disc pl-5 space-y-1 my-2 text-gray-700 print:text-black" {...props} />,
                    strong: ({node, ...props}) => <strong className="font-bold text-techo-dark" {...props} />,
                    p: ({node, ...props}) => {
                        // Hide the raw location line if it was parsed, or style it distinctly
                        const text = String(props.children);
                        if (text.includes("UBICACIÓN DETECTADA:") || text.includes("PUNTAJE:")) return null;
                        return <p className="mb-3" {...props} />
                    }
                }}
               >
                    {result.text}
                </ReactMarkdown>
            </div>
        </div>

        {/* --- EVIDENCE GALLERY --- */}
        {surveyData?.housingPhotos && surveyData.housingPhotos.length > 0 && (
            <div className="bg-gray-50 p-6 border-t border-gray-200 break-inside-avoid print:bg-white print:p-4">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-4">Evidencia Fotográfica de Vivienda</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {surveyData.housingPhotos.map((photo, i) => (
                        <div key={i} className="aspect-square rounded-lg overflow-hidden border border-gray-300 shadow-sm bg-white">
                            <img src={photo} alt={`Evidencia ${i+1}`} className="w-full h-full object-cover" />
                        </div>
                    ))}
                </div>
            </div>
        )}

        {/* --- MAP SOURCES --- */}
        {result.groundingChunks && result.groundingChunks.length > 0 && (
            <div className="bg-blue-50 p-4 text-xs text-gray-500 border-t border-blue-100 print:bg-gray-100">
                <p className="font-bold mb-1">Fuentes de Verificación (Google Maps):</p>
                <ul className="list-none space-y-1">
                     {result.groundingChunks.map((chunk, index) => (
                        <li key={index} className="truncate">
                            {chunk.maps ? `📍 ${chunk.maps.title} (${chunk.maps.uri})` : ''}
                        </li>
                     ))}
                </ul>
            </div>
        )}

      </div>

      <button
        onClick={onReset}
        className="w-full py-5 bg-techo-dark text-white font-display font-bold rounded-xl shadow-lg hover:bg-gray-800 transition-colors flex items-center justify-center text-lg print:hidden"
      >
        <CheckCircle2 className="w-6 h-6 mr-2" />
        Comenzar Nueva Entrevista
      </button>
    </div>
  );
};
