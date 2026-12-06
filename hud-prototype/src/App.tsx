import React, { useState, useEffect } from 'react';
import { BiometricHudModal, type ScanStage } from './components/BiometricHudModal';
import {
  Lock,
  Unlock,
  Bluetooth,
  ShieldCheck,
  ShieldAlert,
  Users,
  History,
  Settings,
  LayoutDashboard,
  ScanFace,
  WifiOff,
  Eye,
  Sun,
  Moon,
  DoorClosed,
  BatteryCharging,
  Activity,
  ChevronRight,
  Cpu,
  UserPlus,
  CheckCircle2,
  Clock,
  Filter,
  Plus,
  X,
  Radio,
  KeyRound,
  Copy,
  Check,
  LogOut,
  Signal,
  UserCheck,
} from 'lucide-react';

type LockState = 'LOCKED' | 'UNLOCKED';
type NavTab = 'dashboard' | 'doors' | 'members' | 'history' | 'settings';
type AuthView = 'welcome' | 'signin' | 'signup' | 'forgot' | 'authenticated';
type UserRolePanel = 'owner' | 'member';

interface DoorDevice {
  id: string;
  name: string;
  hardwareId: string;
  controller: 'ESP32-S3' | 'ESP32-C3' | 'ESP32-WROOM';
  lockType: string;
  driver: string;
  firmware: string;
  bleStatus: 'Connected' | 'Paired' | 'Disconnected';
  rssi: number;
  reedSensor: 'Closed' | 'Open';
  battery: number;
  totalVerified: number;
}

interface HouseholdMember {
  id: string;
  memberCode: string; // Unique Member ID e.g. MEM-1002
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Member' | 'Guest';
  enrolled: boolean;
  schedule: string;
}

interface AccessEvent {
  id: string;
  member: string;
  role: string;
  device: string;
  method: string;
  result: 'GRANTED' | 'DENIED';
  reason?: string;
  time: string;
}

const INITIAL_DOORS: DoorDevice[] = [
  {
    id: 'door-1',
    name: 'Front Door',
    hardwareId: 'ESP32-S3-8A4F',
    controller: 'ESP32-S3',
    lockType: '12V Fail-Secure Solenoid',
    driver: 'MOSFET + Flyback Diode',
    firmware: 'v1.4.2-signed',
    bleStatus: 'Connected',
    rssi: -54,
    reedSensor: 'Closed',
    battery: 94,
    totalVerified: 142,
  },
  {
    id: 'door-2',
    name: 'Garage Entry',
    hardwareId: 'ESP32-C3-2B91',
    controller: 'ESP32-C3',
    lockType: '12V Electric Strike',
    driver: '5V Relay Module',
    firmware: 'v1.4.0-signed',
    bleStatus: 'Paired',
    rssi: -68,
    reedSensor: 'Closed',
    battery: 88,
    totalVerified: 64,
  },
];

const INITIAL_MEMBERS: HouseholdMember[] = [
  {
    id: 'mem-1',
    memberCode: 'MEM-1001',
    name: 'Father',
    email: 'owner@khanhousehold.pk',
    role: 'Owner',
    enrolled: true,
    schedule: '24/7 Unlimited',
  },
  {
    id: 'mem-2',
    memberCode: 'MEM-1002',
    name: 'Mother',
    email: 'mother@khanhousehold.pk',
    role: 'Admin',
    enrolled: true,
    schedule: '24/7 Unlimited',
  },
  {
    id: 'mem-3',
    memberCode: 'MEM-1003',
    name: 'Son',
    email: 'son@khanhousehold.pk',
    role: 'Member',
    enrolled: true,
    schedule: '06:00 AM – 11:00 PM',
  },
  {
    id: 'mem-4',
    memberCode: 'MEM-1004',
    name: 'Guest Pass #04',
    email: 'guest@khanhousehold.pk',
    role: 'Guest',
    enrolled: false,
    schedule: 'Expires in 24h',
  },
];

const INITIAL_HISTORY: AccessEvent[] = [
  {
    id: 'evt-1',
    member: 'Father',
    role: 'Owner',
    device: 'Front Door',
    method: 'Face + Liveness + BLE',
    result: 'GRANTED',
    time: '2 mins ago',
  },
  {
    id: 'evt-2',
    member: 'Son',
    role: 'Member',
    device: 'Front Door',
    method: 'Selected: Father',
    result: 'DENIED',
    reason: '1:1 Profile Mismatch',
    time: '18 mins ago',
  },
  {
    id: 'evt-3',
    member: 'Mother',
    role: 'Admin',
    device: 'Garage Entry',
    method: 'Face + Liveness + BLE',
    result: 'GRANTED',
    time: '1 hr ago',
  },
  {
    id: 'evt-4',
    member: 'Guest Pass #04',
    role: 'Guest',
    device: 'Front Door',
    method: 'Face + Liveness + BLE',
    result: 'DENIED',
    reason: 'Schedule Expired',
    time: '3 hrs ago',
  },
];

export function App() {
  // Auth & Panel State
  const [authView, setAuthView] = useState<AuthView>('welcome');
  const [panelRole, setPanelRole] = useState<UserRolePanel>('owner');
  const [loginMode, setLoginMode] = useState<UserRolePanel>('owner');
  const [loggedInMember, setLoggedInMember] = useState<HouseholdMember>(INITIAL_MEMBERS[0]);

  // Sign Up / Sign In Form States
  const [householdName, setHouseholdName] = useState('Khan Household');
  const [ownerName, setOwnerName] = useState('Tariq Khan');
  const [ownerPhone, setOwnerPhone] = useState('+92 300 1234567');
  const [houseAddress, setHouseAddress] = useState('Sector F-7, Islamabad');
  const [authEmail, setAuthEmail] = useState('owner@khanhousehold.pk');
  const [authPassword, setAuthPassword] = useState('••••••••');

  // Member Login Form States
  const [memberLoginName, setMemberLoginName] = useState('Mother');
  const [memberLoginEmail, setMemberLoginEmail] = useState('mother@khanhousehold.pk');
  const [memberLoginCode, setMemberLoginCode] = useState('MEM-1002');
  const [loginError, setLoginError] = useState('');

  // UI & Theme State
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [reduceMotion, setReduceMotion] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  // Domain State
  const [doors, setDoors] = useState<DoorDevice[]>(INITIAL_DOORS);
  const [selectedDoorId, setSelectedDoorId] = useState<string>('door-1');
  const [members, setMembers] = useState<HouseholdMember[]>(INITIAL_MEMBERS);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('mem-1');
  const [history, setHistory] = useState<AccessEvent[]>(INITIAL_HISTORY);
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'GRANTED' | 'DENIED'>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Lock & Modals
  const [lockState, setLockState] = useState<LockState>('LOCKED');
  const [relockSeconds, setRelockSeconds] = useState<number>(0);
  const [showScanModal, setShowScanModal] = useState<boolean>(false);
  const [scanStage, setScanStage] = useState<ScanStage>('DETECTING');
  const [showAddDoorModal, setShowAddDoorModal] = useState<boolean>(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState<boolean>(false);
  const [showBleModal, setShowBleModal] = useState<boolean>(false);
  const [bleScanning, setBleScanning] = useState<boolean>(false);
  const [showEnrollModal, setShowEnrollModal] = useState<boolean>(false);
  const [enrollStep, setEnrollStep] = useState<number>(0);
  const [forgotEmail, setForgotEmail] = useState('owner@khanhousehold.pk');
  const [forgotSent, setForgotSent] = useState<boolean>(false);

  // Add Door + Hardware Form
  const [newDoorName, setNewDoorName] = useState('');
  const [newDoorHwId, setNewDoorHwId] = useState('ESP32-S3-');
  const [newDoorController, setNewDoorController] = useState<'ESP32-S3' | 'ESP32-C3' | 'ESP32-WROOM'>('ESP32-S3');
  const [newDoorLockType, setNewDoorLockType] = useState('12V Fail-Secure Solenoid');

  // Add Member Form
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberEmail, setNewMemberEmail] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'Admin' | 'Member' | 'Guest'>('Member');

  const selectedDoor = doors.find((d) => d.id === selectedDoorId) || doors[0];
  const selectedMember =
    panelRole === 'member'
      ? loggedInMember
      : members.find((m) => m.id === selectedMemberId) || members[0];

  useEffect(() => {
    if (lockState !== 'UNLOCKED') return;
    if (relockSeconds <= 0) {
      setLockState('LOCKED');
      return;
    }
    const timer = setTimeout(() => setRelockSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [lockState, relockSeconds]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedId(code);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const startFaceScan = (simulateFail = false) => {
    setShowScanModal(true);
    setScanStage('DETECTING');

    setTimeout(() => setScanStage('LIVENESS'), 800);
    setTimeout(() => {
      if (simulateFail) {
        setScanStage('DENIED');
        setHistory((prev) => [
          {
            id: `evt-${Date.now()}`,
            member: selectedMember.name,
            role: selectedMember.role,
            device: selectedDoor.name,
            method: '1:1 Face Verification',
            result: 'DENIED',
            reason: 'Liveness / Profile Mismatch',
            time: 'Just now',
          },
          ...prev,
        ]);
      } else {
        setScanStage('MATCHING');
        setTimeout(() => setScanStage('BLE_HANDSHAKE'), 800);
        setTimeout(() => {
          setScanStage('GRANTED');
          setLockState('UNLOCKED');
          setRelockSeconds(5);
          setDoors((prev) =>
            prev.map((d) =>
              d.id === selectedDoor.id ? { ...d, totalVerified: d.totalVerified + 1 } : d
            )
          );
          setHistory((prev) => [
            {
              id: `evt-${Date.now()}`,
              member: selectedMember.name,
              role: selectedMember.role,
              device: selectedDoor.name,
              method: 'Face + Liveness + BLE',
              result: 'GRANTED',
              time: 'Just now',
            },
            ...prev,
          ]);
        }, 1600);
      }
    }, 1600);
  };

  const handleOwnerSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setPanelRole('owner');
    setLoggedInMember(members[0]);
    setAuthView('authenticated');
  };

  const handleMemberSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const found = members.find(
      (m) =>
        m.memberCode.toLowerCase() === memberLoginCode.trim().toLowerCase() &&
        m.email.toLowerCase() === memberLoginEmail.trim().toLowerCase()
    );
    if (!found) {
      setLoginError('Invalid Name, Email, or Unique Member ID. Ask the Household Owner for your Member ID.');
      return;
    }
    setLoginError('');
    setPanelRole('member');
    setLoggedInMember(found);
    setSelectedMemberId(found.id);
    setAuthView('authenticated');
  };

  const handleOwnerSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    setPanelRole('owner');
    setAuthView('authenticated');
  };

  const handleAddDoor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDoorName.trim()) return;
    const created: DoorDevice = {
      id: `door-${Date.now()}`,
      name: newDoorName.trim(),
      hardwareId: newDoorHwId.trim() || `${newDoorController}-NEW`,
      controller: newDoorController,
      lockType: newDoorLockType,
      driver: 'MOSFET + Flyback Diode',
      firmware: 'v1.4.2-signed',
      bleStatus: 'Paired',
      rssi: -60,
      reedSensor: 'Closed',
      battery: 100,
      totalVerified: 0,
    };
    setDoors((prev) => [...prev, created]);
    setSelectedDoorId(created.id);
    setNewDoorName('');
    setNewDoorHwId('ESP32-S3-');
    setShowAddDoorModal(false);
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim() || !newMemberEmail.trim()) return;
    const randomCode = `MEM-${Math.floor(1005 + Math.random() * 8990)}`;
    const created: HouseholdMember = {
      id: `mem-${Date.now()}`,
      memberCode: randomCode,
      name: newMemberName.trim(),
      email: newMemberEmail.trim(),
      role: newMemberRole,
      enrolled: true,
      schedule: newMemberRole === 'Guest' ? 'Expires in 24h' : '24/7 Unlimited',
    };
    setMembers((prev) => [...prev, created]);
    setSelectedMemberId(created.id);
    setNewMemberName('');
    setNewMemberEmail('');
    setShowAddMemberModal(false);
  };

  const handleBleConnect = (doorId: string) => {
    setBleScanning(true);
    setTimeout(() => {
      setDoors((prev) =>
        prev.map((d) =>
          d.id === doorId ? { ...d, bleStatus: 'Connected', rssi: -52 } : d
        )
      );
      setSelectedDoorId(doorId);
      setBleScanning(false);
    }, 800);
  };

  // Solid, non-glassy theme tokens
  const bgMain = darkMode ? 'bg-[#030712] text-slate-100' : 'bg-slate-100 text-slate-900';
  const bgSurface = darkMode ? 'bg-[#0b1220] border-slate-800' : 'bg-white border-slate-200 shadow-sm';
  const bgSubtle = darkMode ? 'bg-[#060b16] border-slate-800' : 'bg-slate-50 border-slate-200';
  const bgSidebar = darkMode ? 'bg-[#070d1a] border-slate-800' : 'bg-white border-slate-200';
  const textMuted = darkMode ? 'text-slate-400' : 'text-slate-500';
  const accentText = darkMode ? 'text-cyan-400' : 'text-blue-600';

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    panelRole === 'owner'
      ? [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'doors', label: 'Doors & HW', icon: DoorClosed },
          { id: 'members', label: 'Members', icon: Users },
          { id: 'history', label: 'History', icon: History },
          { id: 'settings', label: 'Settings', icon: Settings },
        ]
      : [
          { id: 'dashboard', label: 'My Unlock', icon: LayoutDashboard },
          { id: 'doors', label: 'My Doors', icon: DoorClosed },
          { id: 'history', label: 'My History', icon: History },
          { id: 'settings', label: 'Settings', icon: Settings },
        ];

  const visibleHistory =
    panelRole === 'member'
      ? history.filter((h) => h.member.toLowerCase() === loggedInMember.name.toLowerCase())
      : history;

  const filteredHistory = visibleHistory.filter((evt) =>
    historyFilter === 'ALL' ? true : evt.result === historyFilter
  );

  // UNAUTHENTICATED VIEWS (Welcome, Sign In, Sign Up)
  if (authView !== 'authenticated') {
    return (
      <div className={`min-h-screen w-full flex flex-col justify-between p-4 sm:p-8 transition-colors duration-200 ${bgMain}`}>
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-sm font-bold tracking-tight">AI Smart Door</span>
          </div>
          <button
            onClick={() => setDarkMode((v) => !v)}
            title="Toggle Light / Dark Mode"
            className={`p-2.5 rounded-xl border transition cursor-pointer ${bgSurface} ${textMuted}`}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
        </div>

        <div className="max-w-md w-full mx-auto my-6">
          {authView === 'welcome' && (
            <div className={`rounded-3xl border p-6 sm:p-8 space-y-6 ${bgSurface}`}>
              <div className="text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center mx-auto">
                  <ScanFace className={`w-8 h-8 ${accentText}`} />
                </div>
                <span className={`inline-block text-[11px] font-bold tracking-widest uppercase ${accentText}`}>
                  Welcome to AI Smart Door
                </span>
                <h1 className="text-2xl font-bold tracking-tight">
                  Face-Verified, BLE-Controlled Access
                </h1>
                <p className={`text-xs leading-relaxed ${textMuted}`}>
                  Separate Household Owner & Member panels with on-device 1:1 face verification, liveness detection, and signed ESP32 BLE unlock.
                </p>
              </div>

              <div className="space-y-2.5">
                {[
                  { icon: ScanFace, title: '1:1 Face + Liveness', desc: 'Verifies the selected household member on-device.' },
                  { icon: Bluetooth, title: 'Signed BLE Handshake', desc: 'Works offline with nonce & HMAC-SHA-256.' },
                  { icon: UserCheck, title: 'Owner & Member Panels', desc: 'Owner issues unique Member IDs for family login.' },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className={`rounded-2xl border p-3.5 flex items-center gap-3 ${bgSubtle}`}>
                      <Icon className={`w-5 h-5 shrink-0 ${accentText}`} />
                      <div>
                        <p className="text-xs font-bold">{item.title}</p>
                        <p className={`text-[11px] ${textMuted}`}>{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5 pt-2">
                <button
                  onClick={() => setAuthView('signin')}
                  className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition cursor-pointer"
                >
                  Sign In (Owner / Member)
                </button>
                <button
                  onClick={() => setAuthView('signup')}
                  className={`w-full py-3.5 rounded-2xl border text-sm font-semibold transition cursor-pointer ${bgSubtle}`}
                >
                  Create Household Account (Owner Sign Up)
                </button>
              </div>
            </div>
          )}

          {authView === 'signin' && (
            <div className={`rounded-3xl border p-6 sm:p-8 space-y-5 ${bgSurface}`}>
              <div>
                <button
                  type="button"
                  onClick={() => setAuthView('welcome')}
                  className={`text-xs font-semibold mb-3 cursor-pointer ${accentText}`}
                >
                  ← Back to Welcome
                </button>
                <h1 className="text-xl font-bold">Sign In</h1>
                <p className={`text-xs mt-1 ${textMuted}`}>
                  Choose your panel: Household Owner or Family Member
                </p>
              </div>

              {/* Owner vs Member Toggle */}
              <div className={`grid grid-cols-2 gap-1.5 p-1 rounded-xl border ${bgSubtle}`}>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('owner');
                    setLoginError('');
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    loginMode === 'owner' ? 'bg-blue-600 text-white' : textMuted
                  }`}
                >
                  Owner Panel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode('member');
                    setLoginError('');
                  }}
                  className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    loginMode === 'member' ? 'bg-blue-600 text-white' : textMuted
                  }`}
                >
                  Member Panel
                </button>
              </div>

              {loginMode === 'owner' ? (
                <form onSubmit={handleOwnerSignIn} className="space-y-3.5">
                  <div>
                    <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Owner Email</label>
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Password</label>
                    <input
                      type="password"
                      required
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotSent(false);
                        setAuthView('forgot');
                      }}
                      className={`text-xs font-medium cursor-pointer ${accentText}`}
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition cursor-pointer"
                  >
                    Sign In to Owner Panel
                  </button>
                </form>
              ) : (
                <form onSubmit={handleMemberSignIn} className="space-y-3.5">
                  <div>
                    <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Full Name</label>
                    <input
                      type="text"
                      required
                      value={memberLoginName}
                      onChange={(e) => setMemberLoginName(e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Member Email</label>
                    <input
                      type="email"
                      required
                      value={memberLoginEmail}
                      onChange={(e) => setMemberLoginEmail(e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-xs font-medium mb-1 ${textMuted}`}>
                      Unique Member ID (from Owner)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., MEM-1002"
                      value={memberLoginCode}
                      onChange={(e) => setMemberLoginCode(e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono outline-none ${bgSubtle}`}
                    />
                  </div>
                  {loginError && (
                    <p className="text-xs text-rose-500 font-medium">{loginError}</p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition cursor-pointer"
                  >
                    Sign In to Member Panel
                  </button>
                </form>
              )}

              <p className={`text-xs text-center ${textMuted}`}>
                New household?{' '}
                <button
                  type="button"
                  onClick={() => setAuthView('signup')}
                  className={`font-semibold cursor-pointer ${accentText}`}
                >
                  Create Owner Account
                </button>
              </p>
            </div>
          )}

          {authView === 'forgot' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setForgotSent(true);
              }}
              className={`rounded-3xl border p-6 sm:p-8 space-y-5 ${bgSurface}`}
            >
              <div>
                <button
                  type="button"
                  onClick={() => setAuthView('signin')}
                  className={`text-xs font-semibold mb-3 cursor-pointer ${accentText}`}
                >
                  ← Back to Sign In
                </button>
                <h1 className="text-xl font-bold">Reset Password</h1>
                <p className={`text-xs mt-1 ${textMuted}`}>
                  Enter your verified email to receive a password reset link
                </p>
              </div>

              <div>
                <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Email Address</label>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
                />
              </div>

              {forgotSent && (
                <p className="text-xs text-emerald-500 font-semibold">
                  Reset link sent to {forgotEmail}. Check your inbox.
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition cursor-pointer"
              >
                Send Reset Link
              </button>
            </form>
          )}

          {authView === 'signup' && (
            <form
              onSubmit={handleOwnerSignUp}
              className={`rounded-3xl border p-6 sm:p-8 space-y-4 ${bgSurface}`}
            >
              <div>
                <button
                  type="button"
                  onClick={() => setAuthView('welcome')}
                  className={`text-xs font-semibold mb-2 cursor-pointer ${accentText}`}
                >
                  ← Back to Welcome
                </button>
                <h1 className="text-xl font-bold">Owner Sign Up</h1>
                <p className={`text-xs mt-1 ${textMuted}`}>
                  Enter your personal & household details to set up your smart lock system
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Owner Full Name</label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${bgSubtle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${bgSubtle}`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-medium mb-1 ${textMuted}`}>House / Household Name</label>
                <input
                  type="text"
                  required
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${bgSubtle}`}
                />
              </div>

              <div>
                <label className={`block text-xs font-medium mb-1 ${textMuted}`}>House Address / City</label>
                <input
                  type="text"
                  required
                  value={houseAddress}
                  onChange={(e) => setHouseAddress(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${bgSubtle}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Email</label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${bgSubtle}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Password</label>
                  <input
                    type="password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-sm outline-none ${bgSubtle}`}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition cursor-pointer"
              >
                Create Household & Open Owner Panel
              </button>
            </form>
          )}
        </div>

        <p className={`text-[11px] text-center ${textMuted}`}>
          AI-Powered Smart Door Lock System • Phase 2 UI/UX Prototype
        </p>
      </div>
    );
  }

  // AUTHENTICATED DASHBOARD (OWNER OR MEMBER PANEL)
  return (
    <div
      className={`min-h-screen w-full flex flex-col lg:flex-row transition-colors duration-200 ${bgMain} ${
        reduceMotion ? 'reduce-motion' : ''
      }`}
    >
      {/* Desktop & Tablet Sidebar */}
      <aside className={`hidden md:flex md:w-20 lg:w-64 flex-col justify-between border-r shrink-0 ${bgSidebar}`}>
        <div>
          <div className="h-16 px-4 lg:px-6 flex items-center gap-3 border-b border-inherit">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="hidden lg:block overflow-hidden">
              <p className="text-sm font-bold tracking-tight truncate">{householdName}</p>
              <p className={`text-[11px] truncate ${accentText} font-semibold uppercase`}>
                {panelRole === 'owner' ? 'Owner Panel' : `Member: ${loggedInMember.name}`}
              </p>
            </div>
          </div>

          <nav className="p-3 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-center lg:justify-start gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                    active
                      ? darkMode
                        ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                      : `${textMuted} hover:bg-slate-800/30`
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="hidden lg:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 hidden lg:block space-y-3">
          <button
            onClick={() => setShowBleModal(true)}
            className={`w-full p-3.5 rounded-2xl border text-left transition cursor-pointer ${bgSubtle}`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold flex items-center gap-1.5">
                <Bluetooth className={`w-4 h-4 ${accentText}`} />
                {selectedDoor.name}
              </span>
              <span className="text-[10px] text-emerald-500 font-bold">● {selectedDoor.bleStatus}</span>
            </div>
            <p className={`text-[11px] ${textMuted}`}>
              {selectedDoor.controller} • {selectedDoor.rssi} dBm
            </p>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Solid Top Header */}
        <header
          className={`h-16 px-4 sm:px-6 lg:px-8 border-b flex items-center justify-between sticky top-0 z-20 ${
            darkMode ? 'bg-[#070d1a] border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="md:hidden w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight capitalize">
                  {activeTab === 'dashboard' ? `${selectedDoor.name}` : activeTab}
                </h1>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    panelRole === 'owner'
                      ? 'bg-blue-600/15 text-blue-500'
                      : 'bg-emerald-500/15 text-emerald-500'
                  }`}
                >
                  {panelRole === 'owner' ? 'Owner' : loggedInMember.memberCode}
                </span>
              </div>
              <p className={`text-xs hidden sm:block ${textMuted}`}>
                {householdName} • {houseAddress}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setShowBleModal(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                darkMode
                  ? 'bg-[#0b1220] border-cyan-500/30 text-cyan-300'
                  : 'bg-blue-50 border-blue-200 text-blue-700'
              }`}
            >
              <Bluetooth className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">BLE: {selectedDoor.bleStatus}</span>
            </button>

            <button
              onClick={() => setReduceMotion((v) => !v)}
              title="Toggle Reduce Motion"
              className={`p-2 rounded-xl border transition cursor-pointer ${
                reduceMotion
                  ? darkMode
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                    : 'border-blue-500 bg-blue-50 text-blue-600'
                  : `${bgSurface} ${textMuted}`
              }`}
            >
              <Eye className="w-4 h-4" />
            </button>

            <button
              onClick={() => setDarkMode((v) => !v)}
              title="Toggle Light / Dark Mode"
              className={`p-2 rounded-xl border transition cursor-pointer ${bgSurface} ${textMuted}`}
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {activeTab === 'dashboard' && (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Upgraded Lock Status & Unlock Module */}
                <section
                  className={`lg:col-span-7 rounded-3xl border p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 ${bgSurface}`}
                >
                  <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
                    <div
                      className={`absolute inset-0 rounded-full border-2 border-dashed ${
                        lockState === 'UNLOCKED'
                          ? 'border-emerald-500'
                          : darkMode
                          ? 'border-cyan-500/60'
                          : 'border-blue-500/60'
                      } hud-spin`}
                    />
                    <div
                      className={`absolute inset-3 rounded-full border-2 border-t-transparent border-b-transparent ${
                        lockState === 'UNLOCKED'
                          ? 'border-emerald-400'
                          : darkMode
                          ? 'border-blue-500'
                          : 'border-blue-600'
                      } hud-spin-reverse`}
                    />
                    <div
                      className={`w-32 h-32 rounded-full flex flex-col items-center justify-center border-2 transition-colors ${
                        lockState === 'UNLOCKED'
                          ? darkMode
                            ? 'bg-emerald-950 border-emerald-500'
                            : 'bg-emerald-50 border-emerald-500'
                          : darkMode
                          ? 'bg-[#060b16] border-cyan-500/50'
                          : 'bg-blue-50 border-blue-300'
                      }`}
                    >
                      {lockState === 'UNLOCKED' ? (
                        <Unlock className="w-8 h-8 text-emerald-500 mb-1" />
                      ) : (
                        <Lock className={`w-8 h-8 mb-1 ${accentText}`} />
                      )}
                      <span
                        className={`text-sm font-bold tracking-widest ${
                          lockState === 'UNLOCKED' ? 'text-emerald-500' : accentText
                        }`}
                      >
                        {lockState}
                      </span>
                      <span className={`text-[11px] mt-0.5 ${textMuted}`}>
                        {lockState === 'UNLOCKED' ? `Relock in ${relockSeconds}s` : 'Fail-Secure'}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-4 w-full">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                            lockState === 'UNLOCKED'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : darkMode
                              ? 'bg-cyan-500/15 text-cyan-300'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          <Activity className="w-3.5 h-3.5" />
                          {lockState === 'UNLOCKED' ? 'Solenoid Energised' : 'Door Secured'}
                        </span>
                        <span className={`text-xs font-mono ${textMuted}`}>
                          {selectedDoor.hardwareId}
                        </span>
                      </div>
                      <h2 className="text-xl font-bold mt-2">
                        {lockState === 'UNLOCKED' ? `${selectedDoor.name} Unlocked` : 'Ready for Verification'}
                      </h2>
                    </div>

                    {/* Door & Member Selectors */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className={`block text-[11px] font-medium mb-1 ${textMuted}`}>
                          Target Door
                        </label>
                        <select
                          value={selectedDoorId}
                          onChange={(e) => setSelectedDoorId(e.target.value)}
                          className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold outline-none ${bgSubtle}`}
                        >
                          {doors.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.controller})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={`block text-[11px] font-medium mb-1 ${textMuted}`}>
                          Member Profile (1:1)
                        </label>
                        {panelRole === 'owner' ? (
                          <select
                            value={selectedMemberId}
                            onChange={(e) => setSelectedMemberId(e.target.value)}
                            className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold outline-none ${bgSubtle}`}
                          >
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name} ({m.role})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold ${bgSubtle}`}>
                            {loggedInMember.name} ({loggedInMember.memberCode})
                          </div>
                        )}
                      </div>
                    </div>

                    {lockState === 'LOCKED' ? (
                      <button
                        onClick={() => startFaceScan(false)}
                        className="w-full py-3.5 px-5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <ScanFace className="w-5 h-5" />
                        <span>Scan Face & Unlock {selectedDoor.name}</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setLockState('LOCKED');
                          setRelockSeconds(0);
                        }}
                        className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <Lock className="w-5 h-5" />
                        <span>Relock {selectedDoor.name} Now</span>
                      </button>
                    )}
                  </div>
                </section>

                {/* Hardware & Door Telemetry Cards */}
                <section className="lg:col-span-5 grid grid-cols-2 gap-4">
                  <div className={`rounded-2xl border p-4 flex flex-col justify-between ${bgSurface}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-medium ${textMuted}`}>Battery</span>
                      <BatteryCharging className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="mt-3">
                      <p className="text-lg font-bold">{selectedDoor.battery}%</p>
                      <p className={`text-[11px] ${textMuted}`}>12V backup healthy</p>
                    </div>
                  </div>

                  <div className={`rounded-2xl border p-4 flex flex-col justify-between ${bgSurface}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-medium ${textMuted}`}>Total Verified</span>
                      <UserCheck className={`w-4 h-4 ${accentText}`} />
                    </div>
                    <div className="mt-3">
                      <p className="text-lg font-bold">{selectedDoor.totalVerified}</p>
                      <p className={`text-[11px] ${textMuted}`}>1:1 unlocks on door</p>
                    </div>
                  </div>

                  <div className={`rounded-2xl border p-4 flex flex-col justify-between ${bgSurface}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-medium ${textMuted}`}>Door Sensor</span>
                      <DoorClosed className={`w-4 h-4 ${accentText}`} />
                    </div>
                    <div className="mt-3">
                      <p className="text-lg font-bold">{selectedDoor.reedSensor}</p>
                      <p className={`text-[11px] ${textMuted}`}>Reed switch normal</p>
                    </div>
                  </div>

                  <div className={`rounded-2xl border p-4 flex flex-col justify-between ${bgSurface}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-medium ${textMuted}`}>Offline Path</span>
                      <WifiOff className="w-4 h-4 text-blue-500" />
                    </div>
                    <div className="mt-3">
                      <p className="text-lg font-bold">Ready</p>
                      <p className={`text-[11px] ${textMuted}`}>Cached auth active</p>
                    </div>
                  </div>
                </section>
              </div>

              {/* Recent Access Events */}
              <section className={`rounded-3xl border p-5 sm:p-6 ${bgSurface}`}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold">
                      {panelRole === 'owner' ? 'Recent Household Events' : 'My Recent Unlocks'}
                    </h2>
                    <p className={`text-xs ${textMuted}`}>Append-only audit trail</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('history')}
                    className={`text-xs font-medium flex items-center gap-1 cursor-pointer ${accentText}`}
                  >
                    View all <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {visibleHistory.slice(0, 4).map((evt) => (
                    <div
                      key={evt.id}
                      className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${bgSubtle}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`p-2 rounded-xl border shrink-0 ${
                            evt.result === 'GRANTED'
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                              : 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                          }`}
                        >
                          {evt.result === 'GRANTED' ? (
                            <ShieldCheck className="w-4 h-4" />
                          ) : (
                            <ShieldAlert className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {evt.member} • {evt.device}
                          </p>
                          <p className={`text-xs truncate ${textMuted}`}>
                            {evt.reason ? `${evt.method} • ${evt.reason}` : evt.method}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            evt.result === 'GRANTED'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-rose-500/15 text-rose-500'
                          }`}
                        >
                          {evt.result}
                        </span>
                        <p className={`text-[11px] mt-1 ${textMuted}`}>{evt.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {activeTab === 'doors' && (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold">
                    {panelRole === 'owner' ? 'Doors & Hardware Info' : 'My Granted Doors'}
                  </h2>
                  <p className={`text-xs ${textMuted}`}>
                    {panelRole === 'owner'
                      ? 'Register doors with ESP32 hardware, monitor battery, verified users, and pair Bluetooth'
                      : `Doors where ${loggedInMember.name} (${loggedInMember.memberCode}) has granted access`}
                  </p>
                </div>
                {panelRole === 'owner' && (
                  <button
                    onClick={() => setShowAddDoorModal(true)}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Register Door & Hardware
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {doors.map((door) => {
                  const isSelected = selectedDoorId === door.id;
                  return (
                    <div
                      key={door.id}
                      onClick={() => setSelectedDoorId(door.id)}
                      className={`rounded-2xl border p-5 space-y-4 transition cursor-pointer ${
                        isSelected
                          ? darkMode
                            ? 'bg-[#0b1220] border-cyan-400'
                            : 'bg-white border-blue-600 ring-1 ring-blue-600'
                          : bgSurface
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                              darkMode ? 'bg-slate-800 text-cyan-300' : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            <DoorClosed className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold">{door.name}</h3>
                            <span className={`text-xs font-mono ${textMuted}`}>{door.hardwareId}</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-500">
                          {door.bleStatus}
                        </span>
                      </div>

                      {/* Detailed Hardware Info Grid */}
                      <div className={`grid grid-cols-2 gap-2.5 p-3 rounded-xl border text-xs ${bgSubtle}`}>
                        <div>
                          <span className={`block text-[10px] ${textMuted}`}>Controller</span>
                          <span className="font-semibold">{door.controller}</span>
                        </div>
                        <div>
                          <span className={`block text-[10px] ${textMuted}`}>Lock Mechanism</span>
                          <span className="font-semibold truncate block">{door.lockType}</span>
                        </div>
                        <div>
                          <span className={`block text-[10px] ${textMuted}`}>Battery & Sensor</span>
                          <span className="font-semibold">{door.battery}% • {door.reedSensor}</span>
                        </div>
                        <div>
                          <span className={`block text-[10px] ${textMuted}`}>Total Users Verified</span>
                          <span className="font-semibold">{door.totalVerified} unlocks</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] ${textMuted}`}>FW: {door.firmware}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowBleModal(true);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-blue-600/15 text-blue-500 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Bluetooth className="w-3.5 h-3.5" />
                          BLE Pair
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'members' && panelRole === 'owner' && (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold">Household Members</h2>
                  <p className={`text-xs ${textMuted}`}>
                    Register members to generate their unique Member ID for Member Panel login
                  </p>
                </div>
                <button
                  onClick={() => setShowAddMemberModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Add Family Member
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {members.map((member) => {
                  const isSelected = selectedMemberId === member.id;
                  return (
                    <div
                      key={member.id}
                      onClick={() => setSelectedMemberId(member.id)}
                      className={`rounded-2xl border p-5 transition cursor-pointer ${
                        isSelected
                          ? darkMode
                            ? 'bg-[#0b1220] border-cyan-400'
                            : 'bg-white border-blue-600 ring-1 ring-blue-600'
                          : bgSurface
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm ${
                              darkMode ? 'bg-slate-800 text-cyan-300' : 'bg-blue-100 text-blue-700'
                            }`}
                          >
                            {member.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <h3 className="text-sm font-bold">{member.name}</h3>
                            <p className={`text-xs ${textMuted}`}>{member.email}</p>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                            member.enrolled
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-amber-500/15 text-amber-500'
                          }`}
                        >
                          {member.enrolled ? 'Face Enrolled' : 'Pending'}
                        </span>
                      </div>

                      {/* Unique Member ID Pill */}
                      <div className={`mt-3 px-3 py-2 rounded-xl border flex items-center justify-between ${bgSubtle}`}>
                        <div>
                          <span className={`text-[10px] block ${textMuted}`}>Unique Member ID</span>
                          <span className={`text-xs font-mono font-bold ${accentText}`}>
                            {member.memberCode}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyCode(member.memberCode);
                          }}
                          className={`p-1.5 rounded-lg border cursor-pointer ${bgSurface}`}
                          title="Copy Member ID"
                        >
                          {copiedId === member.memberCode ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <div
                        className={`mt-3 pt-3 border-t flex items-center justify-between gap-2 text-xs ${
                          darkMode ? 'border-slate-800' : 'border-slate-200'
                        }`}
                      >
                        <span className={`flex items-center gap-1.5 ${textMuted}`}>
                          <Clock className="w-3.5 h-3.5" />
                          {member.schedule}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedMemberId(member.id);
                              setEnrollStep(0);
                              setShowEnrollModal(true);
                            }}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${bgSubtle}`}
                          >
                            {member.enrolled ? 'Re-enroll' : 'Enroll Face'}
                          </button>
                          {member.role !== 'Owner' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMembers((prev) => prev.filter((m) => m.id !== member.id));
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 text-[11px] font-semibold cursor-pointer"
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'history' && (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold">
                    {panelRole === 'owner' ? 'Household Access History' : 'My Access History'}
                  </h2>
                  <p className={`text-xs ${textMuted}`}>Complete per-member and per-device audit trail</p>
                </div>

                <div className="flex items-center gap-2">
                  <Filter className={`w-4 h-4 ${textMuted}`} />
                  {(['ALL', 'GRANTED', 'DENIED'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setHistoryFilter(f)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        historyFilter === f
                          ? darkMode
                            ? 'bg-cyan-500/15 border-cyan-400 text-cyan-300'
                            : 'bg-blue-600 border-blue-600 text-white'
                          : `${bgSurface} ${textMuted}`
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`rounded-3xl border p-4 sm:p-6 space-y-3 ${bgSurface}`}>
                {filteredHistory.map((evt) => (
                  <div
                    key={evt.id}
                    className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${bgSubtle}`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2.5 rounded-xl border shrink-0 ${
                          evt.result === 'GRANTED'
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                            : 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                        }`}
                      >
                        {evt.result === 'GRANTED' ? (
                          <ShieldCheck className="w-4 h-4" />
                        ) : (
                          <ShieldAlert className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-bold">
                          {evt.member} <span className={`text-xs font-normal ${textMuted}`}>({evt.role})</span>
                        </p>
                        <p className={`text-xs ${textMuted}`}>
                          {evt.device} • {evt.method}
                          {evt.reason ? ` • ${evt.reason}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          evt.result === 'GRANTED'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {evt.result}
                      </span>
                      <span className={`text-xs ${textMuted}`}>{evt.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'settings' && (
            <section className={`rounded-3xl border p-6 space-y-4 ${bgSurface}`}>
              <h2 className="text-lg font-bold">Settings & Account</h2>
              <div className="flex items-center justify-between py-2 border-b border-inherit">
                <div>
                  <p className="text-sm font-semibold">Theme Mode</p>
                  <p className={`text-xs ${textMuted}`}>Switch between Light and Dark theme</p>
                </div>
                <button
                  onClick={() => setDarkMode((v) => !v)}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold cursor-pointer"
                >
                  {darkMode ? 'Switch to Light' : 'Switch to Dark'}
                </button>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-inherit">
                <div>
                  <p className="text-sm font-semibold">Reduce Motion</p>
                  <p className={`text-xs ${textMuted}`}>Disable HUD ring animations</p>
                </div>
                <button
                  onClick={() => setReduceMotion((v) => !v)}
                  className="px-4 py-2 rounded-xl border border-inherit text-xs font-semibold cursor-pointer"
                >
                  {reduceMotion ? 'Enabled' : 'Disabled'}
                </button>
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-semibold">Sign Out</p>
                  <p className={`text-xs ${textMuted}`}>
                    Return to Welcome screen (switch between Owner & Member panels)
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveTab('dashboard');
                    setAuthView('welcome');
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Log Out
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Solid Mobile Bottom Navigation */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-30 border-t px-2 py-2 grid ${
          panelRole === 'owner' ? 'grid-cols-5' : 'grid-cols-4'
        } gap-1 ${darkMode ? 'bg-[#070d1a] border-slate-800' : 'bg-white border-slate-200'}`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition cursor-pointer ${
                active
                  ? darkMode
                    ? 'text-cyan-400 bg-cyan-500/10'
                    : 'text-blue-600 bg-blue-50'
                  : textMuted
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* FACE ENROLLMENT MODAL (MULTI-POSE CAPTURE) */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 space-y-5 ${bgSurface}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-[11px] font-bold tracking-widest uppercase ${accentText}`}>
                  Face Enrollment (On-Device)
                </p>
                <h3 className="text-base font-bold">{selectedMember.name}</h3>
              </div>
              <button
                onClick={() => setShowEnrollModal(false)}
                className={`p-2 rounded-xl border cursor-pointer ${bgSubtle}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`h-52 rounded-2xl border flex flex-col items-center justify-center ${bgSubtle}`}>
              <ScanFace className={`w-14 h-14 mb-3 ${accentText}`} />
              <p className="text-xs font-bold uppercase tracking-wider">
                {['Pose 1/4: Look Straight (Frontal)', 'Pose 2/4: Turn Slightly Left', 'Pose 3/4: Turn Slightly Right', 'Pose 4/4: Dim Light Check'][enrollStep] || 'Enrollment Complete!'}
              </p>
              <p className={`text-[11px] mt-1 ${textMuted}`}>
                No raw photos saved • Encrypted embedding only
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-semibold">
              {['Frontal', 'Left', 'Right', 'Dim Light'].map((pose, idx) => (
                <div
                  key={pose}
                  className={`py-1.5 rounded-lg border ${
                    enrollStep > idx
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                      : bgSubtle
                  }`}
                >
                  {pose}
                </div>
              ))}
            </div>

            {enrollStep < 4 ? (
              <button
                onClick={() => {
                  const next = enrollStep + 1;
                  setEnrollStep(next);
                  if (next === 4) {
                    setMembers((prev) =>
                      prev.map((m) => (m.id === selectedMember.id ? { ...m, enrolled: true } : m))
                    );
                  }
                }}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
              >
                Capture Pose {enrollStep + 1} / 4
              </button>
            ) : (
              <button
                onClick={() => setShowEnrollModal(false)}
                className="w-full py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold cursor-pointer"
              >
                Save Encrypted Template & Done
              </button>
            )}
          </div>
        </div>
      )}

      {/* BLUETOOTH (BLE) PAIRING & CONNECTION MODAL */}
      {showBleModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 space-y-4 ${bgSurface}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bluetooth className={`w-5 h-5 ${accentText}`} />
                <h3 className="text-base font-bold">Bluetooth Low Energy (BLE)</h3>
              </div>
              <button
                onClick={() => setShowBleModal(false)}
                className={`p-2 rounded-xl border cursor-pointer ${bgSubtle}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-xs ${textMuted}`}>
              Connect your mobile device to ESP32 lock controllers using LE Secure Connections (ECDH + HMAC).
            </p>

            <div className="space-y-2.5">
              {doors.map((door) => (
                <div
                  key={door.id}
                  className={`rounded-2xl border p-3.5 flex items-center justify-between ${bgSubtle}`}
                >
                  <div>
                    <p className="text-sm font-bold">{door.name}</p>
                    <p className={`text-[11px] font-mono ${textMuted}`}>
                      {door.hardwareId} • <Signal className="w-3 h-3 inline" /> {door.rssi} dBm
                    </p>
                  </div>
                  <button
                    onClick={() => handleBleConnect(door.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                      door.bleStatus === 'Connected'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-blue-600 text-white'
                    }`}
                  >
                    {bleScanning ? 'Pairing...' : door.bleStatus === 'Connected' ? 'Connected' : 'Connect'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FACE SCANNING HUD MODAL (LIVE WEBCAM + 60FPS CANVAS) */}
      {showScanModal && (
        <BiometricHudModal
          memberName={selectedMember.name}
          doorName={selectedDoor.name}
          scanStage={scanStage}
          onScan={startFaceScan}
          onClose={() => setShowScanModal(false)}
        />
      )}

      {/* REGISTER DOOR & HARDWARE MODAL */}
      {showAddDoorModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddDoor}
            className={`w-full max-w-md rounded-3xl border p-6 space-y-4 ${bgSurface}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Radio className={`w-4 h-4 ${accentText}`} />
                Register Door & Hardware
              </h3>
              <button
                type="button"
                onClick={() => setShowAddDoorModal(false)}
                className={`p-2 rounded-xl border cursor-pointer ${bgSubtle}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Door Name</label>
              <input
                type="text"
                required
                placeholder="e.g., Back Gate"
                value={newDoorName}
                onChange={(e) => setNewDoorName(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Controller</label>
                <select
                  value={newDoorController}
                  onChange={(e) =>
                    setNewDoorController(e.target.value as 'ESP32-S3' | 'ESP32-C3' | 'ESP32-WROOM')
                  }
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
                >
                  <option value="ESP32-S3">ESP32-S3</option>
                  <option value="ESP32-C3">ESP32-C3</option>
                  <option value="ESP32-WROOM">ESP32-WROOM</option>
                </select>
              </div>
              <div>
                <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Hardware ID</label>
                <input
                  type="text"
                  required
                  value={newDoorHwId}
                  onChange={(e) => setNewDoorHwId(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
                />
              </div>
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Lock Mechanism</label>
              <select
                value={newDoorLockType}
                onChange={(e) => setNewDoorLockType(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
              >
                <option value="12V Fail-Secure Solenoid">12V Fail-Secure Solenoid</option>
                <option value="12V Electric Strike">12V Electric Strike</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
            >
              Pair & Register Door + Hardware
            </button>
          </form>
        </div>
      )}

      {/* ADD MEMBER MODAL (GENERATES UNIQUE MEMBER ID) */}
      {showAddMemberModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddMember}
            className={`w-full max-w-md rounded-3xl border p-6 space-y-4 ${bgSurface}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold flex items-center gap-2">
                <KeyRound className={`w-4 h-4 ${accentText}`} />
                Register Household Member
              </h3>
              <button
                type="button"
                onClick={() => setShowAddMemberModal(false)}
                className={`p-2 rounded-xl border cursor-pointer ${bgSubtle}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Member Name</label>
              <input
                type="text"
                required
                placeholder="e.g., Daughter"
                value={newMemberName}
                onChange={(e) => setNewMemberName(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
              />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Member Email</label>
              <input
                type="email"
                required
                placeholder="e.g., daughter@khanhousehold.pk"
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
              />
            </div>
            <div>
              <label className={`block text-xs font-medium mb-1 ${textMuted}`}>Role</label>
              <select
                value={newMemberRole}
                onChange={(e) => setNewMemberRole(e.target.value as 'Admin' | 'Member' | 'Guest')}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${bgSubtle}`}
              >
                <option value="Admin">Admin</option>
                <option value="Member">Member</option>
                <option value="Guest">Guest</option>
              </select>
            </div>
            <p className={`text-[11px] ${textMuted}`}>
              A unique Member ID (e.g. MEM-4821) will be generated automatically for Member Panel login.
            </p>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
            >
              Create Member & Generate Unique ID
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
