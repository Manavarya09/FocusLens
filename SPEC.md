# FocusLens - Specification Document

## 1. Project Overview

### Project Name
**FocusLens** - Privacy-First Real-Time Eye Contact Assistant

### Project Type
macOS Desktop Application (Native + Web Technologies)

### Core Feature Summary
A privacy-first real-time telemetry assistant that improves eye contact and engagement during video calls through gaze tracking, active speaker display, smart nudging, and post-call analytics—all running fully locally with no cloud processing.

### Target Users
- Remote workers attending frequent video meetings
- Professionals seeking to improve their on-camera presence
- Sales and customer success teams wanting better engagement metrics
- Anyone wanting to improve their perceived eye contact during video calls

---

## 2. Technical Architecture

### Tech Stack
| Layer | Technology |
|-------|------------|
| Desktop Runtime | Tauri 2.x |
| Backend | Rust (performance-critical modules) |
| Frontend | Next.js 14 + React 18 + TypeScript |
| Styling | Tailwind CSS |
| Animations | Framer Motion |
| Computer Vision | MediaPipe Face Mesh, OpenCV, ONNX Runtime |
| GPU Acceleration | Metal (Apple Silicon) |
| Database | SQLite (rusqlite) |
| State Management | Zustand |
| Build System | TurboRepo |

### Project Structure
```
FocusLens/
├── apps/
│   ├── desktop/           # Tauri desktop application
│   └── analytics/         # Post-call analytics dashboard
├── packages/
│   ├── gaze-engine/       # Gaze tracking core (Rust + ONNX)
│   ├── face-detection/    # Face detection pipeline (Rust + Metal)
│   ├── overlay-ui/        # Overlay window components
│   ├── telemetry-core/   # SQLite telemetry storage
│   └── shared/            # Shared types and utilities
├── native/
│   ├── rust-core/         # Rust backend modules
│   └── metal-kernels/     # Metal GPU kernels
├── models/                # ONNX/TFLite model files
├── public/                # Static assets
└── package.json
```

---

## 3. UI/UX Specification

### Window Architecture
1. **Main Control Window** - Primary settings and dashboard
2. **Overlay Window** - Transparent always-on-top floating overlay
3. **Analytics Window** - Post-call analytics dashboard
4. **Calibration Window** - Eye tracking calibration wizard
5. **Settings Window** - Detailed configuration

### Visual Design

#### Color Palette
| Name | Hex Code | Usage |
|------|----------|-------|
| Background Dark | `#0D0D0F` | Main backgrounds |
| Surface | `#18181B` | Cards and panels |
| Surface Elevated | `#27272A` | Elevated elements |
| Border | `#3F3F46` | Borders and dividers |
| Text Primary | `#FAFAFA` | Primary text |
| Text Secondary | `#A1A1AA` | Secondary text |
| Accent Primary | `#8B5CF6` | Primary accent (violet) |
| Accent Secondary | `#06B6D4` | Secondary accent (cyan) |
| Success | `#22C55E` | Success states |
| Warning | `#F59E0B` | Warning states |
| Error | `#EF4444` | Error states |
| Eye Contact Good | `#22C55E` | Good eye contact |
| Eye Contact Fair | `#F59E0B` | Fair eye contact |
| Eye Contact Poor | `#EF4444` | Poor eye contact |

#### Typography
| Element | Font | Weight | Size |
|---------|------|--------|------|
| Heading 1 | SF Pro Display | 700 | 28px |
| Heading 2 | SF Pro Display | 600 | 22px |
| Heading 3 | SF Pro Display | 600 | 18px |
| Body | SF Pro Text | 400 | 14px |
| Caption | SF Pro Text | 400 | 12px |
| Mono | SF Mono | 400 | 13px |

#### Spacing System
- Base unit: 4px
- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64

### Overlay Modes

#### Compact Mode
- Size: 80x80px
- Shows: Speaker bubble (circular, 48px), gaze indicator ring
- Position: Near webcam area (configurable)

#### Expanded Mode
- Size: 320x400px
- Shows: Speaker bubble, gaze indicator ring, attention progress bar, call status, metrics
- Position: Floating near webcam

#### Speaker-Focus Mode
- Size: 280x350px
- Shows: Active speaker face crop, gaze direction indicator, engagement score
- Position: Near webcam area

#### Analytics Mode
- Size: 400x500px
- Shows: Real-time metrics, timeline, mini heatmap
- Position: Floating, draggable

### Component Specifications

#### Speaker Bubble
- Circular frame with 4px border
- Border color: Accent Primary (#8B5CF6)
- Inner padding: 4px
- Shadow: 0 4px 20px rgba(139, 92, 246, 0.3)
- Face crop: Circular mask with smooth interpolation

#### Gaze Indicator Ring
- Outer diameter: 56px
- Inner diameter: 40px
- Ring thickness: 8px
- Color: Gradient based on eye contact quality
- Animation: Smooth rotation following gaze direction
- Glow effect: 12px blur at 40% opacity

#### Attention Progress Bar
- Height: 6px
- Border radius: 3px
- Background: Surface (#18181B)
- Fill: Gradient from Accent Primary to Accent Secondary
- Animation: Spring-based fill transitions

#### Call Status Indicator
- Icon: 16x16px
- States: Idle (gray), In Call (green pulse), Tracking Paused (yellow)
- Pulse animation: 2s infinite ease-in-out

### Smart Nudging System

#### Drift Detection
- Trigger: gaze_angle > 15° for > 3 seconds
- Visual feedback: Subtle glow pulse from direction of camera
- Intensity scales with drift duration

#### Nudge Types
1. **Glow Effect**: Soft radial gradient from camera position
2. **Directional Pulse**: Arrow indicator pointing toward camera
3. **Minimal Indicator**: Small dot that appears and fades
4. **Haptic**: Subtle vibration (if supported)

---

## 4. Functional Specification

### Gaze Tracking Engine

#### Input Processing
- Capture webcam frames at 30/60 FPS
- Resolution: 640x480 (configurable)
- Format: BGRA for Metal compatibility

#### Face Mesh Detection
- Model: MediaPipe Face Mesh (468 landmarks)
- Output: 3D facial landmarks with confidence scores
- Latency target: <20ms inference

#### Eye Landmark Extraction
- Left eye: 33 landmarks (indices 33-133)
- Right eye: 33 landmarks (indices 362-466)
- Pupil: Estimated from iris landmarks

#### Gaze Calculation
```
gaze_vector = normalize(pupil_center - eye_center)
gaze_angle = arccos(dot(gaze_vector, camera_vector))
eye_contact = gaze_angle < 15°
```

#### Head Pose Estimation
- Method: solvePnP with 6DOF
- Output: yaw, pitch, roll angles
- Combined gaze: head_rotation * eye_vector

#### Performance Targets
- Frame rate: 60 FPS
- End-to-end latency: <30ms
- CPU usage: <15%
- GPU usage: <20%

### Screen Face Detection

#### Screen Capture
- Framework: macOS ScreenCaptureKit
- Capture region: Active window or full screen
- Frame rate: 15 FPS (for detection)

#### Face Detection
- Primary: BlazeFace (lightweight)
- Fallback: RetinaFace (higher accuracy)
- Output: Bounding boxes, landmarks, confidence

#### Active Speaker Detection
- Criteria: Largest face, most movement, audio activity
- Update frequency: 2 Hz

#### Face Crop & Display
- Crop to bounding box with 20% margin
- Resize to 128x128 for overlay
- Interpolation: Bilinear

### Telemetry Engine

#### Data Model
```sql
CREATE TABLE sessions (
    id TEXT PRIMARY KEY,
    start_time INTEGER NOT NULL,
    end_time INTEGER,
    platform TEXT,
    meeting_title TEXT
);

CREATE TABLE metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    timestamp INTEGER NOT NULL,
    gaze_angle REAL,
    eye_contact_ratio REAL,
    head_yaw REAL,
    head_pitch REAL,
    head_roll REAL,
    blink_rate REAL,
    focus_duration INTEGER,
    speaker_engagement REAL,
    attention_score REAL,
    FOREIGN KEY (session_id) REFERENCES sessions(id)
);

CREATE TABLE calibration_points (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    screen_x REAL NOT NULL,
    screen_y REAL NOT NULL,
    gaze_x REAL NOT NULL,
    gaze_y REAL NOT NULL,
    confidence REAL,
    FOREIGN KEY (session_id) REFERENCES sessions(id)
);
```

#### Metrics Captured
- `gaze_angle`: Current gaze angle in degrees
- `eye_contact_ratio`: Percentage of time with good eye contact
- `gaze_drift_frequency`: Times per minute gaze drifts away
- `blink_rate`: blinks per minute
- `focus_duration`: Continuous seconds of attention
- `speaker_engagement`: Time looking at active speaker
- `attention_score`: Weighted composite score
- `call_duration`: Total call duration in seconds

### Calibration System

#### 9-Point Grid Calibration
- Points: 3x3 grid covering screen
- Samples per point: 30 frames
- Duration per point: 2 seconds
- Total time: ~20 seconds

#### Mapping Algorithm
- Method: Polynomial regression (2nd order)
- Features: gaze_vector (x, y, z)
- Output: screen coordinates (x, y)
- Validation: Leave-one-out cross-validation

### Meeting Detection

#### Detection Methods
1. **Window Monitoring**: Active window title matching
2. **Audio Device**: Microphone active state
3. **Process List**: Running meeting app processes

#### Supported Platforms
- Zoom
- Google Meet
- Microsoft Teams
- Discord
- Slack Huddles
- FaceTime
- WebEx
- BlueJeans

### Privacy Controls

#### Permissions Required
- Camera access (for gaze tracking)
- Screen recording (for screen capture)
- Accessibility (for window detection)

#### User Controls
- Pause/resume tracking (global hotkey)
- Session start/stop
- Telemetry data export
- Telemetry data deletion
- Permission management UI

---

## 5. API Specification

### Tauri Commands

```rust
// Gaze tracking
#[tauri::command]
fn start_gaze_tracking() -> Result<(), String>

#[tauri::command]
fn stop_gaze_tracking() -> Result<(), String>

#[tauri::command]
fn get_gaze_data() -> Result<GazeData, String>

// Screen capture
#[tauri::command]
fn start_screen_capture(display_id: u32) -> Result<(), String>

#[tauri::command]
fn stop_screen_capture() -> Result<(), String>

// Telemetry
#[tauri::command]
fn start_session(platform: String, title: String) -> Result<String, String>

#[tauri::command]
fn end_session(session_id: String) -> Result<(), String>

#[tauri::command]
fn record_metrics(session_id: String, metrics: Metrics) -> Result<(), String>

#[tauri::command]
fn get_session_analytics(session_id: String) -> Result<Analytics, String>

// Calibration
#[tauri::command]
fn start_calibration() -> Result<(), String>

#[tauri::command]
fn record_calibration_point(screen_x: f64, screen_y: f64) -> Result<(), String>

#[tauri::command]
fn finish_calibration() -> Result<CalibrationData, String>

// Settings
#[tauri::command]
fn get_settings() -> Result<Settings, String>

#[tauri::command]
fn update_settings(settings: Settings) -> Result<(), String>
```

### Event Emitters

```typescript
// Gaze events
'gaze:update' -> { angle: number, vector: [number, number, number], eyeContact: boolean }
'face:detected' -> { landmarks: number[], boundingBox: BoundingBox }
'speaker:update' -> { face: CroppedFace, position: Position }

// Session events
'session:start' -> { sessionId: string }
'session:end' -> { sessionId: string, summary: SessionSummary }

// Alert events
'gaze:drift' -> { duration: number, angle: number }
'meeting:detected' -> { platform: string, appName: string }
```

---

## 6. Acceptance Criteria

### Core Functionality
- [ ] Gaze tracking achieves <30ms latency at 60 FPS
- [ ] Eye contact detection accuracy >85% within 15° threshold
- [ ] Screen face detection identifies active speaker correctly
- [ ] Overlay renders at consistent frame rate without lag
- [ ] Telemetry stores all metrics correctly in SQLite

### UI/UX
- [ ] All overlay modes display correctly
- [ ] Animations are smooth (60 FPS)
- [ ] Nudging triggers appropriately on gaze drift
- [ ] Analytics dashboard shows all visualizations

### Performance
- [ ] CPU usage <15% during active tracking
- [ ] GPU usage <20% with Metal acceleration
- [ ] Memory usage <200MB
- [ ] App launches in <2 seconds

### Privacy
- [ ] All processing runs locally
- [ ] Pause tracking works via hotkey
- [ ] Data export and deletion function correctly

### Build & Deployment
- [ ] DMG installer builds successfully
- [ ] App runs on macOS 13+ (Ventura and later)
- [ ] Auto-update mechanism functions
