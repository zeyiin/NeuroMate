import React, { useState, useEffect, useRef } from 'react';
import { PatientMode } from './components/PatientMode';
import { CaregiverMode } from './components/CaregiverMode';
import { PatientProfile, Alert, Reminder, CareLogEntry, Coordinates } from './types';
import { BrainCircuit, SplitSquareHorizontal, X } from 'lucide-react';

type AppType = 'HOME' | 'PATIENT' | 'CAREGIVER' | 'SPLIT_VIEW';

interface EmergencySession {
  isActive: boolean;
  startTime: string;
  latestTranscript: string;
  locationHistory: Coordinates[];
}

const initialProfile: PatientProfile = {
  id: 'P001',
  name: '',
  age: 0,
  condition: '',
  lastKnownLocation: { lat: 34.0522, lng: -118.2437 },
  locationName: 'Home',
  isSafe: true,
  batteryLevel: 82,
  heartRate: 72,
  weatherCondition: 'rainy',
  wearableConnected: false,
  isPaired: false
};

const initialReminders: Reminder[] = [
  { id: '1', time: '12:30 PM', task: 'Lunch with Sarah', completed: false, type: 'food' },
  { id: '2', time: '02:00 PM', task: 'Take Heart Medication', completed: false, type: 'medication', complianceCheck: true },
  { id: '3', time: '04:30 PM', task: 'Short Walk in Garden', completed: false, type: 'activity' },
];

const initialLogs: CareLogEntry[] = [
  { id: 'l1', timestamp: '10:00 AM', author: 'Nurse Joy', note: 'Patient slept well, slightly agitated during breakfast.', mood: 'neutral' }
];

const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const [currentApp, setCurrentApp] = useState<AppType>('HOME');
  const [isCaregiverLoggedIn, setIsCaregiverLoggedIn] = useState(false);
  
  const [profile, setProfile] = useState<PatientProfile>(initialProfile);
  const [reminders, setReminders] = useState<Reminder[]>(initialReminders);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [careLogs, setCareLogs] = useState<CareLogEntry[]>(initialLogs);
  
  const [sosStream, setSosStream] = useState<MediaStream | null>(null);

  const [emergencySession, setEmergencySession] = useState<EmergencySession>({
    isActive: false,
    startTime: '',
    latestTranscript: '',
    locationHistory: []
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2000); 
    return () => clearTimeout(timer);
  }, []);

  // Shared stream management for SOS
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (emergencySession.isActive) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: true })
        .then(s => {
          stream = s;
          setSosStream(s);
        })
        .catch(err => {
          console.error("SOS Stream access error:", err);
          navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            .then(s => {
              stream = s;
              setSosStream(s);
            });
        });
    } else {
      setSosStream(null);
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
    };
  }, [emergencySession.isActive]);

  const addAlert = (type: Alert['type'], message: string, severity: Alert['severity']) => {
    const newAlert: Alert = {
      id: Date.now().toString(),
      type,
      message,
      timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
      severity,
      resolved: false
    };
    setAlerts(prev => [newAlert, ...prev]);
  };

  const handleResolveAlert = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, resolved: true } : a));
  };

  const handleToggleReminder = (id: string) => {
    setReminders(prev => prev.map(r => r.id === id ? { ...r, completed: !r.completed } : r));
  };

  const handleAddReminder = (task: string, time: string, type: Reminder['type'], complianceCheck?: boolean) => {
    const newReminder: Reminder = {
      id: Date.now().toString(),
      task, time, type, completed: false, complianceCheck
    };
    setReminders(prev => [...prev, newReminder]);
  };

  const handleDeleteReminder = (id: string) => {
    setReminders(prev => prev.filter(r => r.id !== id));
  };

  const handleAddCareLog = (note: string, mood: 'happy' | 'neutral' | 'agitated') => {
    const newLog: CareLogEntry = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
      author: 'Family Caregiver',
      note, mood
    };
    setCareLogs(prev => [newLog, ...prev]);
  };

  const handleConnectDevice = (deviceName: string) => {
    setProfile(prev => ({ ...prev, wearableConnected: true, wearableDeviceName: deviceName }));
  };

  const handleDisconnectDevice = () => {
    setProfile(prev => ({ ...prev, wearableConnected: false, wearableDeviceName: undefined }));
  };

  const handleCaregiverLogin = (caregiverName: string, patientDetails: { name: string; age: number; condition: string }) => {
    setIsCaregiverLoggedIn(true);
    setProfile(prev => ({
      ...prev,
      name: patientDetails.name,
      age: patientDetails.age,
      condition: patientDetails.condition,
      isPaired: true
    }));
    handleAddCareLog(`Caregiver ${caregiverName} logged in and configured patient profile.`, 'neutral');
  };

  const handleCaregiverLogout = () => {
    setIsCaregiverLoggedIn(false);
  };

  const handleSOS = (severity: 'high' | 'critical') => {
    const time = new Date().toLocaleTimeString();
    addAlert(severity === 'critical' ? 'SOS' : 'FALL', 
      `${profile.name || 'Patient'} triggered an SOS/Fall alert!`, 
      severity
    );
    
    setEmergencySession({
      isActive: true,
      startTime: time,
      latestTranscript: 'Starting live capture...',
      locationHistory: [profile.lastKnownLocation]
    });

    setProfile(prev => ({ ...prev, heartRate: 115, isSafe: severity === 'critical' ? false : prev.isSafe }));
  };

  const handleResolveEmergency = () => {
    setEmergencySession(prev => ({ ...prev, isActive: false }));
    setProfile(prev => ({ ...prev, heartRate: 72, isSafe: true }));
    addAlert('SOS', 'Emergency session was resolved by caregiver.', 'low');
  };

  const updateEmergencyTranscript = (text: string) => {
    setEmergencySession(prev => ({ ...prev, latestTranscript: text }));
  };

  const handleLocationUpdate = (type: 'home' | 'safe' | 'park' | 'unsafe') => {
    let newLocation = { ...profile.lastKnownLocation };
    let locationName = 'Home';
    let isSafe = true;

    if (type === 'home') {
       newLocation = { lat: 34.0522, lng: -118.2437 };
       locationName = 'Home';
    } else if (type === 'park') {
       newLocation = { lat: 34.0622, lng: -118.2537 };
       locationName = 'Central Park';
    } else if (type === 'safe') {
       newLocation = { lat: 34.0530, lng: -118.2440 }; 
       locationName = 'Walking nearby';
    } else if (type === 'unsafe') {
       newLocation = { lat: 34.0722, lng: -118.2837 }; 
       locationName = 'Unknown Area';
       isSafe = false;
       addAlert('GEOFENCE', `${profile.name} has left the Safe Zone (1.5km radius).`, 'high');
    }
    
    setProfile(prev => ({ ...prev, lastKnownLocation: newLocation, locationName, isSafe }));
    
    if (emergencySession.isActive) {
      setEmergencySession(prev => ({
        ...prev,
        locationHistory: [...prev.locationHistory, newLocation]
      }));
    }
  };

  const renderPatientApp = () => (
    <PatientMode 
       profile={profile}
       reminders={reminders}
       onToggleReminder={handleToggleReminder}
       onSOS={handleSOS}
       onUpdateLocation={handleLocationUpdate}
       onSimulateErratic={() => addAlert('PRE_WANDERING', 'Erratic movement detected.', 'medium')}
       emergencyActive={emergencySession.isActive}
       sosStream={sosStream}
       onUpdateTranscript={updateEmergencyTranscript}
    />
  );

  const renderCaregiverApp = () => (
    <CaregiverMode 
       profile={profile}
       alerts={alerts}
       reminders={reminders}
       careLogs={careLogs}
       isLoggedIn={isCaregiverLoggedIn}
       sosStream={sosStream}
       emergencySession={emergencySession}
       onLogin={handleCaregiverLogin}
       onLogout={handleCaregiverLogout}
       onAddReminder={handleAddReminder}
       onResolveAlert={handleResolveAlert}
       onDeleteReminder={handleDeleteReminder}
       onAddCareLog={handleAddCareLog}
       onConnectDevice={handleConnectDevice}
       onDisconnectDevice={handleDisconnectDevice}
       onResolveEmergency={handleResolveEmergency}
     />
  );

  if (showSplash) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900 flex flex-col items-center justify-center text-white">
         <div className="animate-[pulse_3s_infinite] mb-6">
           <BrainCircuit size={64} className="text-white" />
         </div>
         <h1 className="text-4xl font-bold tracking-widest">NEUROMATE</h1>
      </div>
    );
  }

  if (currentApp === 'HOME') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="text-center mb-12">
           <div className="bg-slate-900 text-white p-4 rounded-2xl inline-block mb-4 shadow-xl">
             <BrainCircuit size={48} />
           </div>
           <h1 className="text-3xl font-bold text-slate-800 tracking-tight">NeuroMate Ecosystem</h1>
           <p className="text-slate-500 mt-2">Select your interface to begin</p>
        </div>
        <div className="flex flex-col md:flex-row gap-8 w-full max-w-4xl justify-center">
           <button onClick={() => setCurrentApp('PATIENT')} className="group flex flex-col items-center gap-4 transition-all hover:scale-105">
              <div className="w-40 h-40 bg-white rounded-[2rem] shadow-xl border border-slate-100 flex items-center justify-center group-hover:shadow-2xl transition-all">
                <BrainCircuit size={80} className="text-black" />
              </div>
              <span className="text-xl font-bold text-slate-700 group-hover:text-black">Patient Mode</span>
           </button>
           <button onClick={() => setCurrentApp('CAREGIVER')} className="group flex flex-col items-center gap-4 transition-all hover:scale-105">
              <div className="w-40 h-40 bg-black rounded-[2rem] shadow-xl flex items-center justify-center group-hover:shadow-2xl group-hover:bg-slate-900 transition-all">
                <BrainCircuit size={80} className="text-white" />
              </div>
              <span className="text-xl font-bold text-slate-700 group-hover:text-black">Caregiver Mode</span>
           </button>
        </div>
        <button onClick={() => setCurrentApp('SPLIT_VIEW')} className="mt-16 flex items-center gap-2 text-slate-400 hover:text-indigo-600 font-semibold px-6 py-3 rounded-full hover:bg-white transition-all">
           <SplitSquareHorizontal size={20} />
           <span>Open Sync Demo (Split View)</span>
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-slate-100 overflow-hidden relative">
      <div className="fixed top-4 right-4 z-[60]">
        <button onClick={() => setCurrentApp('HOME')} className="bg-slate-900 text-white p-3 rounded-full shadow-lg hover:bg-slate-800 transition-transform active:scale-95">
          <X size={20} />
        </button>
      </div>
      {currentApp === 'SPLIT_VIEW' ? (
        <div className="h-full flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-slate-300">
           <div className="flex-1 relative overflow-hidden bg-white">
              <div className="absolute top-0 left-0 bg-slate-900 text-white px-3 py-1 text-xs font-bold rounded-br-lg z-50 opacity-50">PATIENT</div>
              {renderPatientApp()}
           </div>
           <div className="flex-1 relative overflow-hidden bg-white">
              <div className="absolute top-0 left-0 bg-slate-900 text-white px-3 py-1 text-xs font-bold rounded-br-lg z-50 opacity-50">CAREGIVER</div>
              {renderCaregiverApp()}
           </div>
        </div>
      ) : (
        <div className="h-full w-full max-w-screen-2xl mx-auto shadow-2xl bg-white">
           {currentApp === 'PATIENT' ? renderPatientApp() : renderCaregiverApp()}
        </div>
      )}
    </div>
  );
};

export default App;