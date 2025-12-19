
export enum AppMode {
  SELECTION = 'SELECTION',
  PATIENT = 'PATIENT',
  CAREGIVER = 'CAREGIVER'
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface PatientProfile {
  id: string;
  name: string;
  age: number;
  condition: string;
  lastKnownLocation: Coordinates;
  locationName: string; // e.g., "Home", "Central Park", "Unknown"
  isSafe: boolean;
  batteryLevel: number;
  heartRate: number;
  weatherCondition: 'sunny' | 'rainy' | 'cold';
  wearableConnected: boolean;
  wearableDeviceName?: string;
  isPaired: boolean; // New field for pairing status
}

export interface Alert {
  id: string;
  type: 'GEOFENCE' | 'FALL' | 'SOS' | 'INACTIVITY' | 'PRE_WANDERING';
  message: string;
  timestamp: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  resolved: boolean;
}

export interface Reminder {
  id: string;
  time: string;
  task: string;
  completed: boolean;
  type: 'medication' | 'activity' | 'food' | 'wellness';
  complianceCheck?: boolean; // Requires photo/confirmation
}

export interface ActivityData {
  time: string;
  activityLevel: number; // 0-100
  heartRate: number;
}

export interface RecognitionResult {
  identified: boolean;
  name?: string;
  relationship?: string;
  description: string;
}

export interface CareLogEntry {
  id: string;
  timestamp: string;
  author: string;
  note: string;
  mood: 'happy' | 'neutral' | 'agitated';
}
