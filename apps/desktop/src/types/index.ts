export interface GazeData {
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

export interface Session {
  id: string;
  start_time: number;
  end_time: number | null;
  platform: string;
  meeting_title: string;
}

export interface Metrics {
  timestamp: number;
  gaze_angle?: number;
  eye_contact_ratio?: number;
  head_yaw?: number;
  head_pitch?: number;
  head_roll?: number;
  blink_rate?: number;
  focus_duration?: number;
  speaker_engagement?: number;
  attention_score?: number;
}

export interface Analytics {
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

export interface Settings {
  overlay_mode: string;
  overlay_position: OverlayPosition;
  overlay_opacity: number;
  eye_contact_threshold: number;
  nudge_enabled: boolean;
  nudge_intensity: number;
  auto_start_meetings: boolean;
  show_speaker_bubble: boolean;
  show_gaze_indicator: boolean;
  show_attention_bar: boolean;
  calibration_data?: CalibrationData;
  debug_mode: boolean;
  target_fps: number;
  webcam_index: number;
  microphone_enabled: boolean;
  telemetry_enabled: boolean;
}

export interface OverlayPosition {
  x: number;
  y: number;
  monitor: number;
}

export interface CalibrationData {
  points: CalibrationPoint[];
  mapping_matrix: number[][];
  accuracy: number;
  created_at: number;
}

export interface CalibrationPoint {
  screen_x: number;
  screen_y: number;
  gaze_x: number;
  gaze_y: number;
  confidence: number;
}

export interface MeetingInfo {
  platform: string;
  app_name: string;
  window_title: string;
  is_active: boolean;
  confidence: number;
}

export type OverlayMode = 'compact' | 'expanded' | 'speaker-focus' | 'analytics';
