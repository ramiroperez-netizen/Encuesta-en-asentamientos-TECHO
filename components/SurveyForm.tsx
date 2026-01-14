
import React, { useState, useRef, useEffect } from 'react';
import { MapPin, DollarSign, CheckCircle, AlertTriangle, Camera, Phone, Calendar, Plus, Trash2, User, FileText, Globe, Image as ImageIcon, X, Mic, MicOff, Loader2, ScanLine } from 'lucide-react';
import { MaterialType, SurveyData, FamilyMember } from '../types';
import { transcribeAudio } from '../services/geminiService';
import { BlinkIDScanner, ScanResult } from './BlinkIDScanner';

interface SurveyFormProps {
  onSubmit: (data: SurveyData) => void;
  onCancel: () => void;
  initialData?: SurveyData | null;
}

// Translation Map for Materials
const materialLabels: Record<MaterialType, string> = {
    [MaterialType.Dirt]: 'Tierra',
    [MaterialType.Wood]: 'Madera',
    [MaterialType.Cement]: 'Cemento',
    [MaterialType.Tin]: 'Zinc / Lámina',
    [MaterialType.Waste]: 'Desechos / Cartón',
    [MaterialType.Brick]: 'Ladrillo / Bloque'
};

export const SurveyForm: React.FC<SurveyFormProps> = ({ onSubmit, onCancel, initialData }) => {
  const [formData, setFormData] = useState<SurveyData>({
    applicantName: '',
    phoneNumber: '',
    idPhoto: null,
    yearsInCommunity: 0,
    familyMembers: [],
    familySize: 1,
    childrenCount: 0,
    income: '',
    healthIssues: '',
    floorMaterial: MaterialType.Dirt,
    wallMaterial: MaterialType.Wood,
    roofMaterial: MaterialType.Tin,
    hasElectricity: false,
    hasWater: false,
    housingPhotos: [],
    notes: '',
    location: null
  });

  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  
  // SCANNER STATE
  // null = closed, 'applicant' = scanning main applicant, string uuid = scanning specific family member
  const [scanningTarget, setScanningTarget] = useState<'applicant' | string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const housingPhotosInputRef = useRef<HTMLInputElement>(null);
  
  // Media Recorder Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Load initial data if provided (Edit Mode)
  useEffect(() => {
    if (initialData) {
        setFormData(initialData);
    }
  }, [initialData]);

  // Auto-calculate totals
  useEffect(() => {
    const size = formData.familyMembers.length;
    const children = formData.familyMembers.filter(m => {
        const age = parseInt(m.age);
        return !isNaN(age) && age < 12;
    }).length;

    setFormData(prev => ({
        ...prev,
        familySize: size > 0 ? size : 1,
        childrenCount: children
    }));
  }, [formData.familyMembers]);

  const handleLocationClick = () => {
    setLocating(true);
    setLocationError(null);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            location: {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            }
          }));
          setLocating(false);
        },
        (error) => {
          console.error("Geolocation error:", error);
          setLocationError("No se pudo obtener la ubicación. Activa el GPS o ingresa coordenadas manuales.");
          setLocating(false);
        }
      );
    } else {
      setLocationError("Navegador no soporta geolocalización.");
      setLocating(false);
    }
  };

  const updateManualLocation = (field: 'lat' | 'lng', value: string) => {
    const num = parseFloat(value);
    setFormData(prev => {
        const currentLoc = prev.location || { lat: 0, lng: 0 };
        return {
            ...prev,
            location: {
                ...currentLoc,
                [field]: isNaN(num) ? 0 : num
            }
        };
    });
  };

  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData(prev => ({ ...prev, idPhoto: reader.result as string }));
        };
        reader.readAsDataURL(file);
    }
  };

  const handleHousingPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
        const files = Array.from(e.target.files) as File[];
        
        files.forEach(file => {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    housingPhotos: [...(prev.housingPhotos || []), reader.result as string]
                }));
            };
            reader.readAsDataURL(file);
        });
    }
  };

  const removeHousingPhoto = (index: number) => {
      setFormData(prev => ({
          ...prev,
          housingPhotos: prev.housingPhotos.filter((_, i) => i !== index)
      }));
  };

  const addFamilyMember = () => {
      const newMember: FamilyMember = {
          id: crypto.randomUUID(),
          name: '',
          age: '',
          occupation: '',
          illness: '',
          identificationNumber: ''
      };
      setFormData(prev => ({
          ...prev,
          familyMembers: [...prev.familyMembers, newMember]
      }));
  };

  const removeFamilyMember = (id: string) => {
      setFormData(prev => ({
          ...prev,
          familyMembers: prev.familyMembers.filter(m => m.id !== id)
      }));
  };

  const updateFamilyMember = (id: string, field: keyof FamilyMember, value: string) => {
      setFormData(prev => ({
          ...prev,
          familyMembers: prev.familyMembers.map(m => 
              m.id === id ? { ...m, [field]: value } : m
          )
      }));
  };

  // Helper to calculate age from BlinkID date result
  const calculateAge = (dob: {day: number, month: number, year: number}): string => {
      const today = new Date();
      let age = today.getFullYear() - dob.year;
      const m = (today.getMonth() + 1) - dob.month;
      if (m < 0 || (m === 0 && today.getDate() < dob.day)) {
          age--;
      }
      return age.toString();
  };

  // --- SCAN HANDLER ---
  const handleScanSuccess = (data: ScanResult) => {
      const fullName = `${data.firstName} ${data.lastName}`.trim();
      const calculatedAge = data.dateOfBirth ? calculateAge(data.dateOfBirth) : "";

      if (scanningTarget === 'applicant') {
          // Update Applicant
          setFormData(prev => ({
            ...prev,
            applicantName: fullName,
            idPhoto: data.fullDocumentImage || prev.idPhoto,
            // If no members, verify if we should create one or update first one
            familyMembers: prev.familyMembers.length === 0 ? [{
                id: crypto.randomUUID(),
                name: fullName,
                age: calculatedAge,
                occupation: '',
                illness: '',
                identificationNumber: data.documentNumber
            }] : prev.familyMembers
          }));
          alert(`DNI Escaneado: ${fullName}`);
      } else if (typeof scanningTarget === 'string') {
          // Update Specific Family Member
          setFormData(prev => ({
              ...prev,
              familyMembers: prev.familyMembers.map(m => {
                  if (m.id === scanningTarget) {
                      return {
                          ...m,
                          name: fullName,
                          identificationNumber: data.documentNumber,
                          age: calculatedAge || m.age // Keep existing age if scan doesn't have DOB
                      };
                  }
                  return m;
              })
          }));
          alert(`Miembro Actualizado: ${fullName}`);
      }

      setScanningTarget(null);
  };

  // --- AUDIO RECORDING LOGIC ---
  const toggleRecording = async () => {
      // STOP RECORDING
      if (isRecording) {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
              mediaRecorderRef.current.stop();
          }
          setIsRecording(false);
          return;
      }

      // START RECORDING
      try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const mediaRecorder = new MediaRecorder(stream);
          mediaRecorderRef.current = mediaRecorder;
          audioChunksRef.current = [];

          mediaRecorder.ondataavailable = (event) => {
              if (event.data.size > 0) {
                  audioChunksRef.current.push(event.data);
              }
          };

          mediaRecorder.onstop = async () => {
              setIsProcessingAudio(true);
              const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
              
              const reader = new FileReader();
              reader.readAsDataURL(audioBlob);
              reader.onloadend = async () => {
                  try {
                      const base64String = (reader.result as string).split(',')[1];
                      const text = await transcribeAudio(base64String, 'audio/webm');
                      
                      setFormData(prev => ({
                          ...prev,
                          notes: prev.notes ? `${prev.notes} ${text}` : text
                      }));
                  } catch (error) {
                      console.error("Transcription failed", error);
                      alert("No se pudo transcribir el audio. Verifica tu conexión.");
                  } finally {
                      setIsProcessingAudio(false);
                  }
              };

              stream.getTracks().forEach(track => track.stop());
          };

          mediaRecorder.start();
          setIsRecording(true);
          
      } catch (err) {
          console.error("Error accessing microphone:", err);
          alert("No se pudo acceder al micrófono. Asegúrate de dar los permisos necesarios.");
      }
  };

  const isFormValid = formData.applicantName.length > 0 && formData.location !== null && formData.location.lat !== 0;

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-lg border border-gray-100 overflow-hidden mb-12 font-sans">
      
      {/* Dynamic Scanner Modal */}
      {scanningTarget !== null && (
        <BlinkIDScanner 
            onClose={() => setScanningTarget(null)} 
            onScanSuccess={handleScanSuccess} 
        />
      )}

      <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
        <h2 className="text-xl font-display font-bold text-techo-blue flex items-center">
          <FileText className="w-6 h-6 mr-2 text-techo-cyan" />
          {initialData ? 'Editar Encuesta' : 'Nueva Encuesta'}
        </h2>
        <button onClick={onCancel} className="text-sm font-semibold text-gray-400 hover:text-techo-red transition-colors">Cancelar</button>
      </div>
      
      <div className="p-6 space-y-8">
        {/* Personal Info & Documents */}
        <section className="space-y-4">
             <h3 className="text-sm font-display font-bold text-techo-cyan uppercase tracking-wider">1. Jefe/a de Hogar</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-bold text-gray-700 mb-1">Nombre Completo</label>
                    <input
                    type="text"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-techo-cyan focus:border-transparent outline-none bg-gray-50 transition-all"
                    placeholder="Ej. María Gonzalez"
                    value={formData.applicantName}
                    onChange={(e) => setFormData({...formData, applicantName: e.target.value})}
                    />
                </div>
                 <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1 flex items-center">
                        <Phone className="w-4 h-4 mr-2 text-gray-400" /> Teléfono
                    </label>
                    <input
                    type="tel"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-techo-cyan focus:border-transparent outline-none bg-gray-50"
                    placeholder="555-0123"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                    />
                </div>
                <div>
                     <label className="block text-sm font-bold text-gray-700 mb-1 flex items-center">
                        <Camera className="w-4 h-4 mr-2 text-gray-400" /> Foto Documento (ID)
                    </label>
                    <input 
                        type="file" 
                        accept="image/*" 
                        capture="environment"
                        ref={fileInputRef}
                        onChange={handlePhotoCapture}
                        className="hidden" 
                    />
                    <div className="flex gap-2">
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className={`flex-1 py-3 border-2 border-dashed rounded-xl flex items-center justify-center transition-colors font-semibold ${formData.idPhoto ? 'border-techo-green bg-green-50 text-techo-green' : 'border-gray-300 hover:bg-gray-50 text-gray-500'}`}
                        >
                            {formData.idPhoto ? (
                                <>
                                    <CheckCircle className="w-5 h-5 mr-2" />
                                    Foto
                                </>
                            ) : (
                                <>
                                    <Camera className="w-5 h-5 mr-2" />
                                    Subir
                                </>
                            )}
                        </button>
                        <button
                            onClick={() => setScanningTarget('applicant')}
                            className="flex-1 py-3 bg-techo-dark text-white rounded-xl flex items-center justify-center font-bold hover:bg-gray-800 transition-colors shadow-sm"
                        >
                            <ScanLine className="w-5 h-5 mr-2" />
                            Escanear DNI
                        </button>
                    </div>
                </div>
             </div>
        </section>

        {/* Detailed Family Members */}
        <section className="space-y-4 pt-6 border-t border-gray-100">
             <div className="flex items-center justify-between">
                <h3 className="text-sm font-display font-bold text-techo-cyan uppercase tracking-wider">2. Composición Familiar</h3>
                <button 
                    onClick={addFamilyMember}
                    className="text-xs flex items-center font-bold text-white bg-techo-cyan px-4 py-2 rounded-full hover:bg-techo-blue transition-colors shadow-md transform hover:-translate-y-0.5"
                >
                    <Plus className="w-4 h-4 mr-1" /> Agregar Miembro
                </button>
             </div>
             
             <div className="space-y-3">
                 {formData.familyMembers.length === 0 && (
                     <div className="text-center p-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 text-sm font-medium">
                         No hay miembros agregados. Haz clic en "Agregar Miembro".
                     </div>
                 )}
                 {formData.familyMembers.map((member, index) => (
                     <div key={member.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm relative animate-in fade-in slide-in-from-left-4 duration-300">
                         <div className="flex justify-between items-start mb-3">
                             <div className="flex items-center text-sm font-bold text-techo-blue">
                                 <User className="w-4 h-4 mr-2" />
                                 Miembro #{index + 1}
                             </div>
                             <div className="flex space-x-2">
                                <button 
                                    onClick={() => setScanningTarget(member.id)}
                                    className="flex items-center text-xs font-bold text-techo-blue hover:text-techo-cyan bg-blue-50 px-2 py-1 rounded transition-colors"
                                    title="Escanear DNI de este miembro"
                                >
                                    <ScanLine className="w-3 h-3 mr-1" /> Auto-Completar
                                </button>
                                <button onClick={() => removeFamilyMember(member.id)} className="text-gray-400 hover:text-techo-red transition-colors">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                             </div>
                         </div>
                         <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                             <div className="col-span-2">
                                 <input 
                                     placeholder="Nombre" 
                                     className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 bg-gray-50"
                                     value={member.name}
                                     onChange={(e) => updateFamilyMember(member.id, 'name', e.target.value)}
                                 />
                             </div>
                             <div>
                                 <input 
                                     type="number"
                                     placeholder="Edad" 
                                     className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 bg-gray-50"
                                     value={member.age}
                                     onChange={(e) => updateFamilyMember(member.id, 'age', e.target.value)}
                                 />
                             </div>
                             <div>
                                 <input 
                                     placeholder="Ocupación" 
                                     className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 bg-gray-50"
                                     value={member.occupation}
                                     onChange={(e) => updateFamilyMember(member.id, 'occupation', e.target.value)}
                                 />
                             </div>
                             <div className="col-span-2">
                                 <input 
                                     placeholder="Enfermedad / Discapacidad" 
                                     className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-techo-red placeholder-gray-400"
                                     value={member.illness}
                                     onChange={(e) => updateFamilyMember(member.id, 'illness', e.target.value)}
                                 />
                             </div>
                             <div className="col-span-2">
                                 <input 
                                     placeholder="DNI / Documento" 
                                     className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 bg-gray-50"
                                     value={member.identificationNumber}
                                     onChange={(e) => updateFamilyMember(member.id, 'identificationNumber', e.target.value)}
                                 />
                             </div>
                         </div>
                     </div>
                 ))}
             </div>
             
             {/* Summary Stats */}
             <div className="flex gap-4 text-sm text-techo-blue bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                 <div>Total Miembros: <span className="font-bold font-display text-lg">{formData.familySize}</span></div>
                 <div>Niños ({"<"}12): <span className="font-bold font-display text-lg">{formData.childrenCount}</span></div>
             </div>
        </section>

        {/* Socio-Economic */}
        <section className="space-y-4 pt-6 border-t border-gray-100">
            <h3 className="text-sm font-display font-bold text-techo-cyan uppercase tracking-wider">3. Contexto Socioeconómico</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1 flex items-center">
                        <DollarSign className="w-4 h-4 mr-1 text-gray-400" />
                        Ingreso Mensual Total
                    </label>
                    <input
                    type="text"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-techo-cyan focus:border-transparent outline-none bg-gray-50"
                    placeholder="Ej. $150 USD, Ventas informales"
                    value={formData.income}
                    onChange={(e) => setFormData({...formData, income: e.target.value})}
                    />
                </div>
                 <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1 flex items-center">
                        <Calendar className="w-4 h-4 mr-1 text-gray-400" /> Años en la Comunidad
                    </label>
                    <input
                    type="number"
                    min="0"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-techo-cyan focus:border-transparent outline-none bg-gray-50"
                    value={formData.yearsInCommunity}
                    onChange={(e) => setFormData({...formData, yearsInCommunity: parseInt(e.target.value) || 0})}
                    />
                </div>
            </div>
        </section>

        {/* Housing Conditions */}
        <section className="pt-6 border-t border-gray-100">
           <h3 className="text-sm font-display font-bold text-techo-cyan uppercase tracking-wider mb-4 flex items-center">
            4. Condiciones de Vivienda
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
             <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Piso</label>
                <select 
                    className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-techo-cyan outline-none"
                    value={formData.floorMaterial}
                    onChange={(e) => setFormData({...formData, floorMaterial: e.target.value as MaterialType})}
                >
                    {Object.values(MaterialType).map(m => <option key={m} value={m}>{materialLabels[m]}</option>)}
                </select>
             </div>
             <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Paredes</label>
                <select 
                    className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-techo-cyan outline-none"
                    value={formData.wallMaterial}
                    onChange={(e) => setFormData({...formData, wallMaterial: e.target.value as MaterialType})}
                >
                    {Object.values(MaterialType).map(m => <option key={m} value={m}>{materialLabels[m]}</option>)}
                </select>
             </div>
             <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Techo</label>
                <select 
                    className="w-full p-3 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-techo-cyan outline-none"
                    value={formData.roofMaterial}
                    onChange={(e) => setFormData({...formData, roofMaterial: e.target.value as MaterialType})}
                >
                    {Object.values(MaterialType).map(m => <option key={m} value={m}>{materialLabels[m]}</option>)}
                </select>
             </div>
          </div>

          <div className="flex space-x-6 mt-6">
            <label className="flex items-center space-x-3 cursor-pointer group">
                <input 
                    type="checkbox" 
                    checked={formData.hasElectricity}
                    onChange={(e) => setFormData({...formData, hasElectricity: e.target.checked})}
                    className="w-6 h-6 text-techo-cyan rounded focus:ring-techo-cyan border-gray-300"
                />
                <span className="text-gray-700 font-medium group-hover:text-techo-cyan transition-colors">Tiene Electricidad</span>
            </label>
             <label className="flex items-center space-x-3 cursor-pointer group">
                <input 
                    type="checkbox" 
                    checked={formData.hasWater}
                    onChange={(e) => setFormData({...formData, hasWater: e.target.checked})}
                    className="w-6 h-6 text-techo-cyan rounded focus:ring-techo-cyan border-gray-300"
                />
                <span className="text-gray-700 font-medium group-hover:text-techo-cyan transition-colors">Tiene Agua</span>
            </label>
          </div>

          {/* Housing Photos */}
          <div className="mt-6">
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center">
                <ImageIcon className="w-4 h-4 mr-2 text-gray-400" /> Fotos de la Vivienda (IA Visual)
            </label>
            <input 
                type="file" 
                accept="image/*" 
                multiple
                ref={housingPhotosInputRef}
                onChange={handleHousingPhotos}
                className="hidden" 
            />
            <div className="grid grid-cols-3 gap-4 mb-3">
                {formData.housingPhotos?.map((photo, index) => (
                    <div key={index} className="relative aspect-square rounded-xl overflow-hidden shadow-sm border border-gray-200 group">
                        <img src={photo} alt={`Housing ${index}`} className="w-full h-full object-cover" />
                        <button 
                            onClick={() => removeHousingPhoto(index)}
                            className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <X className="w-3 h-3" />
                        </button>
                    </div>
                ))}
                <button 
                    onClick={() => housingPhotosInputRef.current?.click()}
                    className="aspect-square rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 hover:border-techo-cyan hover:bg-blue-50 hover:text-techo-cyan transition-all"
                >
                    <Plus className="w-6 h-6 mb-1" />
                    <span className="text-xs font-bold">Agregar</span>
                </button>
            </div>
            <p className="text-xs text-gray-400 italic">Agrega fotos de la fachada, techo y condiciones internas para un análisis más preciso.</p>
          </div>
        </section>

        {/* Location Section */}
        <section className="pt-6 border-t border-gray-100">
           <h3 className="text-sm font-display font-bold text-techo-cyan uppercase tracking-wider mb-4 flex items-center">
            5. Ubicación y Entorno (Grounding)
          </h3>
          
          <div className="bg-blue-50 p-5 rounded-2xl border border-blue-100">
            <p className="text-sm text-techo-blue mb-4 font-medium">
                Se requiere GPS preciso para el análisis de riesgo ambiental. Puedes usar el botón automático o ingresar coordenadas manuales de prueba.
            </p>
            
            <button 
                onClick={handleLocationClick}
                disabled={locating}
                className="flex items-center justify-center w-full py-4 bg-white border-2 border-techo-cyan text-techo-cyan font-display font-bold rounded-xl hover:bg-blue-50 transition-colors disabled:opacity-50 shadow-sm mb-4"
            >
                {locating ? (
                    <span className="animate-pulse">Buscando Satélites...</span>
                ) : (
                    <>
                        <MapPin className="w-5 h-5 mr-2" />
                        Capturar Ubicación GPS
                    </>
                )}
            </button>

            <div className="bg-white p-4 rounded-xl border border-gray-200">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center">
                    <Globe className="w-3 h-3 mr-1" />
                    Coordenadas (Edición Manual)
                </label>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <span className="text-xs font-semibold text-gray-400 mb-1 block">Latitud</span>
                        <input 
                            type="number" 
                            step="any"
                            placeholder="-12.3456"
                            className="w-full p-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-techo-cyan outline-none"
                            value={formData.location?.lat || ''}
                            onChange={(e) => updateManualLocation('lat', e.target.value)}
                        />
                    </div>
                    <div>
                        <span className="text-xs font-semibold text-gray-400 mb-1 block">Longitud</span>
                        <input 
                            type="number" 
                            step="any"
                            placeholder="-76.5432"
                            className="w-full p-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-techo-cyan outline-none"
                            value={formData.location?.lng || ''}
                            onChange={(e) => updateManualLocation('lng', e.target.value)}
                        />
                    </div>
                </div>
            </div>
            
            {locationError && (
                <div className="mt-3 flex items-center text-techo-red text-sm font-medium bg-red-50 p-3 rounded-lg">
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    {locationError}
                </div>
            )}
          </div>
        </section>
        
        {/* Notes with Voice Dictation */}
        <section>
            <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-bold text-gray-700">Observaciones Adicionales</label>
                <button 
                    onClick={toggleRecording}
                    disabled={isProcessingAudio}
                    className={`flex items-center text-xs font-bold px-3 py-1.5 rounded-full transition-all 
                        ${isRecording 
                            ? 'bg-red-500 text-white animate-pulse' 
                            : isProcessingAudio
                                ? 'bg-techo-yellow text-white cursor-wait'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                    type="button"
                >
                    {isRecording ? (
                        <>
                            <MicOff className="w-3 h-3 mr-1" /> Detener Grabación
                        </>
                    ) : isProcessingAudio ? (
                        <>
                            <Loader2 className="w-3 h-3 mr-1 animate-spin" /> Procesando...
                        </>
                    ) : (
                        <>
                            <Mic className="w-3 h-3 mr-1" /> Dictar Notas (IA)
                        </>
                    )}
                </button>
            </div>
            <textarea
              className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-techo-cyan focus:border-transparent outline-none h-32 resize-none transition-colors
                  ${isRecording ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-gray-50'}`}
              placeholder={isRecording ? "Grabando audio... Haz clic en 'Detener' para transcribir." : "Describe la condición general, peligros específicos, acceso, etc."}
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
            />
            {isRecording && <p className="text-xs text-red-500 mt-1 font-medium animate-pulse">Grabando... (El audio será procesado por Gemini al terminar)</p>}
            {isProcessingAudio && <p className="text-xs text-techo-yellow mt-1 font-bold">Transcribiendo audio con IA...</p>}
        </section>

        <button
            onClick={() => onSubmit(formData)}
            disabled={!isFormValid || isRecording || isProcessingAudio}
            className={`w-full py-5 text-white font-display font-bold text-lg rounded-xl shadow-lg transform transition-all 
                ${isFormValid && !isRecording && !isProcessingAudio
                    ? 'bg-techo-cyan hover:bg-techo-blue hover:-translate-y-1' 
                    : 'bg-gray-300 cursor-not-allowed'
                }`}
        >
            {initialData ? 'ACTUALIZAR Y RE-ANALIZAR' : 'PROCESAR Y ANALIZAR'}
        </button>
      </div>
    </div>
  );
};
