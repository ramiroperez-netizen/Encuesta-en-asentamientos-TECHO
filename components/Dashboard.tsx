import React from 'react';
import { SavedSurvey } from '../types';
import { Plus, Users, ClipboardList, MapPin, Pencil, FileDown } from 'lucide-react';

interface DashboardProps {
  surveys: SavedSurvey[];
  onNewSurvey: () => void;
  onEditSurvey: (survey: SavedSurvey) => void;
  onViewReport: (survey: SavedSurvey) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ surveys, onNewSurvey, onEditSurvey, onViewReport }) => {
  // Sort by score descending (Priority)
  const sortedSurveys = [...surveys].sort((a, b) => 
    (b.analysis.score || 0) - (a.analysis.score || 0)
  );

  const getScoreColor = (score: number) => {
    if (score >= 4.0) return 'bg-red-50 text-techo-red border-red-200';
    if (score >= 3.0) return 'bg-yellow-50 text-yellow-700 border-yellow-200';
    if (score >= 2.0) return 'bg-blue-50 text-techo-blue border-blue-200';
    return 'bg-green-50 text-techo-green border-green-200';
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 font-sans">
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
           <h2 className="text-3xl font-display font-bold text-techo-blue">Panel de Encuestas</h2>
           <p className="text-gray-500 font-medium">Revisa entrevistas pasadas y rankings de prioridad</p>
        </div>
        <button 
          onClick={onNewSurvey}
          className="flex items-center justify-center px-8 py-4 bg-techo-cyan text-white font-display font-bold rounded-xl shadow-md hover:bg-techo-blue transition-colors transform hover:-translate-y-0.5"
        >
          <Plus className="w-5 h-5 mr-2" />
          Nueva Entrevista
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        {sortedSurveys.length === 0 ? (
          <div className="p-16 text-center flex flex-col items-center">
             <div className="bg-gray-50 p-6 rounded-full mb-6">
                <ClipboardList className="w-12 h-12 text-gray-300" />
             </div>
             <h3 className="text-xl font-display font-bold text-gray-800">No hay encuestas encontradas</h3>
             <p className="text-gray-500 mt-2 mb-8 max-w-xs mx-auto">Comienza tu primera evaluación de comunidad para ver resultados aquí.</p>
             <button onClick={onNewSurvey} className="text-techo-cyan font-bold hover:underline font-display tracking-wide">
                COMENZAR AHORA
             </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider font-display">Puntaje</th>
                  <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider font-display">Solicitante</th>
                  <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider font-display">Familia</th>
                  <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider font-display">Ubicación</th>
                  <th className="px-6 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider font-display">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sortedSurveys.map((survey) => (
                  <tr key={survey.id} className="hover:bg-blue-50/30 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                       <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-bold border ${getScoreColor(survey.analysis.score || 0)}`}>
                         {survey.analysis.score?.toFixed(1) || 'N/A'}
                       </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        {survey.data.idPhoto ? (
                            <img src={survey.data.idPhoto} alt="ID" className="w-10 h-10 rounded-lg object-cover mr-3 border border-gray-200" />
                        ) : (
                            <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center mr-3 text-gray-400">
                                <Users className="w-5 h-5" />
                            </div>
                        )}
                        <div>
                            <div className="font-bold text-gray-800">{survey.data.applicantName}</div>
                            <div className="text-xs text-gray-400 font-medium">{survey.data.phoneNumber || "Sin teléfono"}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">
                      {survey.data.familySize} miembros<br/>
                      <span className="text-xs text-gray-400">{survey.data.childrenCount} niños</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                       <a 
                         href={`https://www.google.com/maps/search/?api=1&query=${survey.data.location?.lat},${survey.data.location?.lng}`} 
                         target="_blank" 
                         rel="noopener noreferrer"
                         className="flex items-center hover:text-techo-cyan transition-colors font-semibold"
                       >
                         <MapPin className="w-4 h-4 mr-1" />
                         Ver Mapa
                       </a>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex space-x-2">
                             <button 
                                onClick={() => onViewReport(survey)}
                                className="flex items-center px-3 py-1.5 rounded-lg bg-gray-100 text-gray-600 hover:bg-techo-blue hover:text-white transition-colors font-bold text-xs"
                                title="Ver Reporte y Descargar PDF"
                            >
                                <FileDown className="w-3.5 h-3.5 mr-1.5" />
                                PDF
                            </button>
                            <button 
                                onClick={() => onEditSurvey(survey)}
                                className="flex items-center px-3 py-1.5 rounded-lg bg-blue-50 text-techo-blue hover:bg-techo-blue hover:text-white transition-colors font-bold text-xs"
                                title="Editar y Re-Analizar"
                            >
                                <Pencil className="w-3.5 h-3.5 mr-1.5" />
                                Editar
                            </button>
                        </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};