
export enum MaterialType {
  Dirt = 'Dirt',
  Wood = 'Wood',
  Cement = 'Cement',
  Tin = 'Tin',
  Waste = 'Waste Materials',
  Brick = 'Brick/Block'
}

export interface FamilyMember {
  id: string;
  name: string;
  age: string;
  occupation: string;
  illness: string;
  identificationNumber: string;
}

export interface SurveyData {
  // Personal Info
  applicantName: string;
  phoneNumber: string;
  idPhoto: string | null; // Base64 string
  
  // Demographics
  familyMembers: FamilyMember[]; // Detailed list
  familySize: number; // Computed total
  childrenCount: number; // Computed count < 12 years
  yearsInCommunity: number;
  
  // Economic / Health
  income: string;
  healthIssues: string; // General summary or deprecated in favor of specific member info
  
  // Housing
  floorMaterial: MaterialType;
  wallMaterial: MaterialType;
  roofMaterial: MaterialType;
  hasElectricity: boolean;
  hasWater: boolean;
  housingPhotos: string[]; // Array of Base64 strings for house photos
  
  notes: string;
  location: {
    lat: number;
    lng: number;
  } | null;
}

export interface GeminiAnalysisResult {
  text: string;
  score?: number;
  locationPlace?: string; // e.g. "Lima, Perú" extracted from analysis
  groundingChunks: Array<{
    web?: { uri: string; title: string };
    maps?: { 
      uri: string; 
      title: string; 
      placeAnswerSources?: { reviewSnippets?: { url: string }[] }[] 
    };
  }>;
}

export interface SavedSurvey {
  id: string;
  timestamp: number;
  data: SurveyData;
  analysis: GeminiAnalysisResult;
}

export enum AppState {
  Welcome,
  Dashboard,
  Form,
  Analyzing,
  Result,
  Error
}
