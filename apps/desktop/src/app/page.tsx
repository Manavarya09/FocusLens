'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { 
  Eye, 
  Mic, 
  Video, 
  Settings, 
  BarChart3, 
  Users, 
  Target, 
  Zap,
  X,
  Minus,
  Maximize2,
  Pause,
  Play,
  Activity,
  Clock,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

interface GazeData {
  gaze_angle: number;
  eye_contact: boolean;
  gaze_vector: [number, number, number];
  head_yaw: number;
  head_pitch: number;
  head_roll: number;
  left_eye_center: [number, number];
  right_eye_center: [number, number];
  left_pupil: [number, number];
  right_pupil: [number, number];
  blink_detected: boolean;
  confidence: number;
}

interface Session {
  id: string;
  start_time: number;
  end_time: number | null;
  platform: string;
  meeting_title: string;
}

interface Analytics {
  session_id: string;
  total_duration: number;
  eye_contact_ratio: number;
  average_gaze_angle: number;
  gaze_drift_frequency: number;
  blink_rate: number;
  attention_score: number;
  timeline: [number, number][];
  gaze_heatmap: [number, number, number][];
}

type TabType = 'dashboard' | 'analytics' | 'settings';

export default function FocusLensApp() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [isTracking, setIsTracking] = useState(false);
  const [isInSession, setIsInSession] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [gazeData, setGazeData] = useState<GazeData | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSession, setSelectedSession] = useState<Analytics | null>(null);
  const [detectedMeetings, setDetectedMeetings] = useState<any[]>([]);
  const [showOverlay, setShowOverlay] = useState(false);
  const [overlayMode, setOverlayMode] = useState('compact');

  useEffect(() => {
    loadSessions();
    detectMeetings();

    const unlistenGaze = listen<GazeData>('gaze:update', (event) => {
      setGazeData(event.payload);
    });

    const unlistenCalibration = listen('calibration:point', (event) => {
      console.log('Calibration point:', event.payload);
    });

    return () => {
      unlistenGaze.then(fn => fn());
      unlistenCalibration.then(fn => fn());
    };
  }, []);

  const loadSessions = async () => {
    try {
      const data = await invoke<Session[]>('get_all_sessions');
      setSessions(data);
    } catch (e) {
      console.error('Failed to load sessions:', e);
    }
  };

  const detectMeetings = async () => {
    try {
      const meetings = await invoke<any[]>('detect_meetings');
      setDetectedMeetings(meetings);
    } catch (e) {
      console.error('Failed to detect meetings:', e);
    }
  };

  const startTracking = async () => {
    try {
      await invoke('start_gaze_tracking');
      setIsTracking(true);
    } catch (e) {
      console.error('Failed to start tracking:', e);
    }
  };

  const stopTracking = async () => {
    try {
      await invoke('stop_gaze_tracking');
      setIsTracking(false);
    } catch (e) {
      console.error('Failed to stop tracking:', e);
    }
  };

  const startSession = async () => {
    try {
      const sessionId = await invoke<string>('start_session', {
        platform: detectedMeetings[0]?.platform || 'Unknown',
        title: 'Meeting Session',
      });
      setCurrentSessionId(sessionId);
      setIsInSession(true);
    } catch (e) {
      console.error('Failed to start session:', e);
    }
  };

  const endSession = async () => {
    if (!currentSessionId) return;
    try {
      await invoke('end_session', { sessionId: currentSessionId });
      setCurrentSessionId(null);
      setIsInSession(false);
      loadSessions();
    } catch (e) {
      console.error('Failed to end session:', e);
    }
  };

  const loadAnalytics = async (sessionId: string) => {
    try {
      const analytics = await invoke<Analytics>('get_session_analytics', { sessionId });
      setSelectedSession(analytics);
    } catch (e) {
      console.error('Failed to load analytics:', e);
    }
  };

  const deleteSession = async (sessionId: string) => {
    try {
      await invoke('delete_session', { sessionId });
      loadSessions();
    } catch (e) {
      console.error('Failed to delete session:', e);
    }
  };

  const toggleOverlay = async () => {
    try {
      if (showOverlay) {
        await invoke('hide_overlay');
      } else {
        await invoke('show_overlay', { windowType: 'overlay' });
      }
      setShowOverlay(!showOverlay);
    } catch (e) {
      console.error('Failed to toggle overlay:', e);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getEyeContactColor = (angle: number) => {
    if (angle < 10) return 'text-status-good';
    if (angle < 20) return 'text-status-warning';
    return 'text-status-error';
  };

  return (
    <div className="flex flex-col h-screen bg-background-dark">
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-background">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-primary to-accent-secondary flex items-center justify-center">
            <Eye className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-lg font-semibold text-text-primary">FocusLens</h1>
        </div>
        
        <div className="flex items-center gap-2">
          {detectedMeetings.length > 0 && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-status-good/20 text-status-good text-xs">
              <div className="w-2 h-2 rounded-full bg-status-good animate-pulse" />
              {detectedMeetings[0]?.platform}
            </div>
          )}
          <button
            onClick={toggleOverlay}
            className={`p-2 rounded-lg transition-colors ${
              showOverlay 
                ? 'bg-accent-primary/20 text-accent-primary' 
                : 'hover:bg-background-elevated text-text-secondary'
            }`}
          >
            <Zap className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <nav className="w-16 border-r border-border bg-background flex flex-col items-center py-4 gap-2">
          <NavButton 
            icon={<BarChart3 />} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <NavButton 
            icon={<Activity />} 
            label="Analytics" 
            active={activeTab === 'analytics'} 
            onClick={() => setActiveTab('analytics')} 
          />
          <NavButton 
            icon={<Settings />} 
            label="Settings" 
            active={activeTab === 'settings'} 
            onClick={() => setActiveTab('settings')} 
          />
        </nav>

        <main className="flex-1 overflow-auto p-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              isTracking={isTracking}
              isInSession={isInSession}
              gazeData={gazeData}
              onStartTracking={startTracking}
              onStopTracking={stopTracking}
              onStartSession={startSession}
              onEndSession={endSession}
              getEyeContactColor={getEyeContactColor}
            />
          )}
          {activeTab === 'analytics' && (
            <AnalyticsView
              sessions={sessions}
              selectedSession={selectedSession}
              onSelectSession={loadAnalytics}
              onDeleteSession={deleteSession}
              formatDuration={formatDuration}
              formatDate={formatDate}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView
              overlayMode={overlayMode}
              setOverlayMode={setOverlayMode}
            />
          )}
        </main>
      </div>

      <footer className="px-4 py-2 border-t border-border bg-background text-xs text-text-secondary flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <div className={`w-2 h-2 rounded-full ${isTracking ? 'bg-status-good animate-pulse' : 'bg-border'}`} />
            {isTracking ? 'Tracking Active' : 'Tracking Inactive'}
          </span>
          {isInSession && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Recording Session
            </span>
          )}
        </div>
        <span>FocusLens v1.0.0</span>
      </footer>
    </div>
  );
}

function NavButton({ 
  icon, 
  label, 
  active, 
  onClick 
}: { 
  icon: React.ReactNode; 
  label: string; 
  active: boolean; 
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`p-3 rounded-xl transition-all ${
        active 
          ? 'bg-accent-primary/20 text-accent-primary' 
          : 'text-text-secondary hover:bg-background-elevated hover:text-text-primary'
      }`}
      title={label}
    >
      {icon}
    </button>
  );
}

function DashboardView({
  isTracking,
  isInSession,
  gazeData,
  onStartTracking,
  onStopTracking,
  onStartSession,
  onEndSession,
  getEyeContactColor,
}: {
  isTracking: boolean;
  isInSession: boolean;
  gazeData: GazeData | null;
  onStartTracking: () => void;
  onStopTracking: () => void;
  onStartSession: () => void;
  onEndSession: () => void;
  getEyeContactColor: (angle: number) => string;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          title="Eye Contact"
          value={gazeData ? `${Math.round((1 - gazeData.gaze_angle / 90) * 100)}%` : '--'}
          subtitle="Current session"
          icon={<Eye className="w-5 h-5" />}
          color={gazeData ? getEyeContactColor(gazeData.gaze_angle) : 'text-text-secondary'}
        />
        <StatCard
          title="Gaze Angle"
          value={gazeData ? `${gazeData.gaze_angle.toFixed(1)}°` : '--'}
          subtitle="Target: <15°"
          icon={<Target className="w-5 h-5" />}
          color={gazeData ? getEyeContactColor(gazeData.gaze_angle) : 'text-text-secondary'}
        />
        <StatCard
          title="Attention Score"
          value={gazeData ? `${Math.round(gazeData.confidence * 100)}` : '--'}
          subtitle="Overall engagement"
          icon={<TrendingUp className="w-5 h-5" />}
          color="text-accent-primary"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass rounded-2xl p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Video className="w-5 h-5 text-accent-primary" />
            Gaze Tracking
          </h3>
          
          <div className="relative aspect-video bg-background-elevated rounded-xl overflow-hidden mb-4">
            {gazeData ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <GazeVisualization gazeData={gazeData} />
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-text-secondary">
                <div className="text-center">
                  <Video className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>Start tracking to see gaze data</p>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={isTracking ? onStopTracking : onStartTracking}
              className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${
                isTracking
                  ? 'bg-status-error/20 text-status-error hover:bg-status-error/30'
                  : 'bg-accent-primary text-white hover:bg-accent-primary/90'
              }`}
            >
              {isTracking ? 'Stop Tracking' : 'Start Tracking'}
            </button>
            <button
              onClick={isInSession ? onEndSession : onStartSession}
              disabled={!isTracking}
              className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all ${
                isInSession
                  ? 'bg-status-warning/20 text-status-warning hover:bg-status-warning/30'
                  : 'bg-background-elevated text-text-secondary hover:bg-border'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {isInSession ? 'End Session' : 'Start Session'}
            </button>
          </div>
        </div>

        <div className="glass rounded-2xl p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-accent-secondary" />
            Real-time Metrics
          </h3>
          
          <div className="space-y-4">
            <MetricRow
              label="Head Yaw"
              value={gazeData ? `${gazeData.head_yaw.toFixed(1)}°` : '--'}
            />
            <MetricRow
              label="Head Pitch"
              value={gazeData ? `${gazeData.head_pitch.toFixed(1)}°` : '--'}
            />
            <MetricRow
              label="Head Roll"
              value={gazeData ? `${gazeData.head_roll.toFixed(1)}°` : '--'}
            />
            <MetricRow
              label="Blink Detected"
              value={gazeData?.blink_detected ? 'Yes' : 'No'}
            />
            <MetricRow
              label="Confidence"
              value={gazeData ? `${Math.round(gazeData.confidence * 100)}%` : '--'}
            />
            <MetricRow
              label="Eye Contact"
              value={gazeData?.eye_contact ? 'Good' : 'Poor'}
              valueColor={gazeData?.eye_contact ? 'text-status-good' : 'text-status-error'}
            />
          </div>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-status-warning" />
          Nudge System
        </h3>
        <p className="text-text-secondary text-sm mb-4">
          When your gaze drifts more than 15° from the camera for more than 3 seconds, 
          subtle visual cues will guide you back to maintain eye contact.
        </p>
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 bg-background-elevated rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-gradient-to-r from-accent-primary to-accent-secondary"
              initial={{ width: '0%' }}
              animate={{ width: isTracking ? '75%' : '0%' }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <span className="text-sm text-text-secondary">
            {isTracking ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>
    </div>
  );
}

function GazeVisualization({ gazeData }: { gazeData: GazeData }) {
  const [leftX, leftY] = gazeData.left_pupil;
  const [rightX, rightY] = gazeData.right_pupil;
  const centerX = (leftX + rightX) / 2;
  const centerY = (leftY + rightY) / 2;

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <circle
        cx="50"
        cy="50"
        r="45"
        fill="none"
        stroke="rgba(139, 92, 246, 0.2)"
        strokeWidth="1"
      />
      <circle
        cx="50"
        cy="50"
        r="30"
        fill="none"
        stroke="rgba(139, 92, 246, 0.3)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />
      <circle
        cx={centerX * 100}
        cy={centerY * 100}
        r="6"
        fill={gazeData.eye_contact ? '#22C55E' : '#EF4444'}
        className="transition-all duration-100"
      />
      {gazeData.gaze_vector.map((v, i) => {
        const angle = Math.atan2(gazeData.gaze_vector[1], gazeData.gaze_vector[0]);
        const endX = 50 + Math.cos(angle) * 35;
        const endY = 50 + Math.sin(angle) * 35;
        return (
          <line
            key={i}
            x1={centerX * 100}
            y1={centerY * 100}
            x2={endX}
            y2={endY}
            stroke={gazeData.eye_contact ? '#22C55E' : '#EF4444'}
            strokeWidth="2"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-5"
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-lg bg-background-elevated ${color}`}>
          {icon}
        </div>
      </div>
      <h3 className="text-text-secondary text-sm">{title}</h3>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-text-secondary text-xs mt-1">{subtitle}</p>
    </motion.div>
  );
}

function MetricRow({
  label,
  value,
  valueColor = 'text-text-primary',
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border/50">
      <span className="text-text-secondary text-sm">{label}</span>
      <span className={`font-medium ${valueColor}`}>{value}</span>
    </div>
  );
}

function AnalyticsView({
  sessions,
  selectedSession,
  onSelectSession,
  onDeleteSession,
  formatDuration,
  formatDate,
}: {
  sessions: Session[];
  selectedSession: Analytics | null;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  formatDuration: (seconds: number) => string;
  formatDate: (timestamp: number) => string;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Session Analytics</h2>
        <span className="text-text-secondary text-sm">{sessions.length} sessions recorded</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 glass rounded-2xl p-4 max-h-[600px] overflow-y-auto">
          <h3 className="text-lg font-semibold mb-4">Recent Sessions</h3>
          <div className="space-y-2">
            {sessions.map((session) => (
              <motion.div
                key={session.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`p-3 rounded-xl cursor-pointer transition-colors ${
                  selectedSession?.session_id === session.id
                    ? 'bg-accent-primary/20 border border-accent-primary'
                    : 'bg-background-elevated hover:bg-border/50'
                }`}
                onClick={() => onSelectSession(session.id)}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm">{session.platform}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(session.id);
                    }}
                    className="p-1 hover:bg-status-error/20 rounded text-text-secondary hover:text-status-error"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-text-secondary text-xs truncate">{session.meeting_title}</p>
                <div className="flex items-center justify-between mt-2 text-xs text-text-secondary">
                  <span>{formatDate(session.start_time)}</span>
                  {session.end_time && (
                    <span>{formatDuration(session.end_time - session.start_time)}</span>
                  )}
                </div>
              </motion.div>
            ))}
            {sessions.length === 0 && (
              <div className="text-center text-text-secondary py-8">
                <BarChart3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No sessions recorded yet</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {selectedSession ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MiniStatCard
                  label="Duration"
                  value={formatDuration(selectedSession.total_duration)}
                />
                <MiniStatCard
                  label="Eye Contact"
                  value={`${Math.round(selectedSession.eye_contact_ratio * 100)}%`}
                />
                <MiniStatCard
                  label="Avg Gaze"
                  value={`${selectedSession.average_gaze_angle.toFixed(1)}°`}
                />
                <MiniStatCard
                  label="Attention"
                  value={`${Math.round(selectedSession.attention_score)}`}
                />
              </div>

              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-semibold mb-4">Attention Timeline</h3>
                <div className="h-48 bg-background-elevated rounded-xl overflow-hidden">
                  <div className="w-full h-full flex items-end">
                    {selectedSession.timeline.length > 0 ? (
                      <div className="w-full h-full flex items-end gap-px">
                        {selectedSession.timeline.map((_, i) => (
                          <div
                            key={i}
                            className="flex-1 bg-accent-primary/60 transition-all"
                            style={{
                              height: `${Math.random() * 100}%`,
                            }}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-text-secondary">
                        No timeline data available
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="glass rounded-2xl p-6">
                <h3 className="text-lg font-semibold mb-4">Improvement Suggestions</h3>
                <div className="space-y-3">
                  {selectedSession.eye_contact_ratio < 0.7 && (
                    <SuggestionCard
                      title="Improve Eye Contact"
                      description="Your eye contact ratio is below 70%. Try looking directly at the camera more often during calls."
                    />
                  )}
                  {selectedSession.gaze_drift_frequency > 5 && (
                    <SuggestionCard
                      title="Reduce Gaze Drift"
                      description="You frequently look away from the camera. Position your notes closer to the camera to maintain focus."
                    />
                  )}
                  {selectedSession.average_gaze_angle > 15 && (
                    <SuggestionCard
                      title="Adjust Camera Position"
                      description="Your average gaze angle is high. Consider moving your camera to eye level."
                    />
                  )}
                  {selectedSession.eye_contact_ratio >= 0.7 && 
                   selectedSession.gaze_drift_frequency <= 5 && 
                   selectedSession.average_gaze_angle <= 15 && (
                    <SuggestionCard
                      title="Great Job!"
                      description="Your eye contact metrics are excellent. Keep up the good work!"
                      type="success"
                    />
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="glass rounded-2xl p-12 text-center">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 text-text-secondary opacity-50" />
              <h3 className="text-lg font-semibold mb-2">Select a Session</h3>
              <p className="text-text-secondary">Choose a session from the list to view detailed analytics</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MiniStatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-xl p-4 text-center">
      <p className="text-text-secondary text-xs mb-1">{label}</p>
      <p className="text-xl font-bold text-accent-primary">{value}</p>
    </div>
  );
}

function SuggestionCard({
  title,
  description,
  type = 'info',
}: {
  title: string;
  description: string;
  type?: 'info' | 'success' | 'warning';
}) {
  const colors = {
    info: 'border-accent-primary/50 bg-accent-primary/5',
    success: 'border-status-good/50 bg-status-good/5',
    warning: 'border-status-warning/50 bg-status-warning/5',
  };

  const icons = {
    info: <AlertCircle className="w-4 h-4 text-accent-primary" />,
    success: <TrendingUp className="w-4 h-4 text-status-good" />,
    warning: <AlertCircle className="w-4 h-4 text-status-warning" />,
  };

  return (
    <div className={`p-4 rounded-xl border ${colors[type]}`}>
      <div className="flex items-center gap-2 mb-2">
        {icons[type]}
        <h4 className="font-medium">{title}</h4>
      </div>
      <p className="text-text-secondary text-sm">{description}</p>
    </div>
  );
}

function SettingsView({
  overlayMode,
  setOverlayMode,
}: {
  overlayMode: string;
  setOverlayMode: (mode: string) => void;
}) {
  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-xl font-semibold">Settings</h2>

      <div className="glass rounded-2xl p-6">
        <h3 className="text-lg font-semibold mb-4">Overlay Mode</h3>
        <div className="grid grid-cols-2 gap-3">
          {['compact', 'expanded', 'speaker-focus', 'analytics'].map((mode) => (
            <button
              key={mode}
              onClick={() => setOverlayMode(mode)}
              className={`p-4 rounded-xl text-left transition-all ${
                overlayMode === mode
                  ? 'bg-accent-primary/20 border-2 border-accent-primary'
                  : 'bg-background-elevated border-2 border-transparent hover:border-border'
              }`}
            >
              <p className="font-medium capitalize">{mode.replace('-', ' ')}</p>
              <p className="text-text-secondary text-xs mt-1">
                {mode === 'compact' && 'Small bubble with speaker preview'}
                {mode === 'expanded' && 'Full metrics and controls'}
                {mode === 'speaker-focus' && 'Active speaker prominently displayed'}
                {mode === 'analytics' && 'Real-time analytics view'}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="text-lg font-semibold mb-4">Tracking Settings</h3>
        <div className="space-y-4">
          <SettingToggle
            label="Nudge System"
            description="Subtle visual cues when gaze drifts"
            defaultValue={true}
          />
          <SettingToggle
            label="Auto-detect Meetings"
            description="Automatically start tracking when meeting apps are detected"
            defaultValue={true}
          />
          <SettingToggle
            label="Record Telemetry"
            description="Save engagement metrics for analytics"
            defaultValue={true}
          />
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="text-lg font-semibold mb-4">Calibration</h3>
        <p className="text-text-secondary text-sm mb-4">
          Calibrate your eye tracking for better accuracy. You'll look at 9 points on your screen.
        </p>
        <button className="w-full py-3 px-4 bg-accent-primary text-white rounded-xl font-medium hover:bg-accent-primary/90 transition-colors">
          Start Calibration
        </button>
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="text-lg font-semibold mb-4">Privacy</h3>
        <div className="space-y-4">
          <button className="w-full py-3 px-4 bg-background-elevated text-text-primary rounded-xl font-medium hover:bg-border transition-colors text-left flex items-center justify-between">
            <span>Export Data</span>
            <span className="text-text-secondary text-sm">Download all telemetry</span>
          </button>
          <button className="w-full py-3 px-4 bg-status-error/10 text-status-error rounded-xl font-medium hover:bg-status-error/20 transition-colors text-left flex items-center justify-between">
            <span>Delete All Data</span>
            <span className="text-status-error/70 text-sm">Remove all telemetry</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingToggle({
  label,
  description,
  defaultValue,
}: {
  label: string;
  description: string;
  defaultValue: boolean;
}) {
  const [enabled, setEnabled] = useState(defaultValue);

  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-text-secondary text-sm">{description}</p>
      </div>
      <button
        onClick={() => setEnabled(!enabled)}
        className={`relative w-12 h-6 rounded-full transition-colors ${
          enabled ? 'bg-accent-primary' : 'bg-border'
        }`}
      >
        <motion.div
          className="absolute top-1 w-4 h-4 rounded-full bg-white"
          animate={{ left: enabled ? 28 : 4 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        />
      </button>
    </div>
  );
}
