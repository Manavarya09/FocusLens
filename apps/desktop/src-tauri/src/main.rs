#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod camera;
mod face_detection;
mod gaze_tracker;
mod meeting_detector;
mod overlay;
mod screen_capture;
mod settings;
mod telemetry;

use gaze_tracker::GazeData;
use settings::Settings;
use telemetry::{Analytics, Metrics, Session};

use std::sync::Arc;
use tauri::{AppHandle, Emitter, State};
use tracing::{error, info};
use tracing_appender::rolling::{RollingFileAppender, Rotation};
use tracing_subscriber::{fmt, layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};

pub struct AppState {
    pub settings: Arc<tokio::sync::RwLock<Settings>>,
    pub current_session: Arc<tokio::sync::RwLock<Option<Session>>>,
    pub is_tracking: Arc<tokio::sync::RwLock<bool>>,
    pub gaze_data: Arc<tokio::sync::RwLock<GazeData>>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            settings: Arc::new(tokio::sync::RwLock::new(Settings::default())),
            current_session: Arc::new(tokio::sync::RwLock::new(None)),
            is_tracking: Arc::new(tokio::sync::RwLock::new(false)),
            gaze_data: Arc::new(tokio::sync::RwLock::new(GazeData::default())),
        }
    }
}

fn setup_logging() {
    let log_dir = dirs::data_local_dir()
        .unwrap_or_else(|| std::path::PathBuf::from("."))
        .join("FocusLens")
        .join("logs");

    std::fs::create_dir_all(&log_dir).ok();

    let file_appender = RollingFileAppender::new(Rotation::DAILY, log_dir, "focuslens.log");

    let (non_blocking, _guard) = tracing_appender::non_blocking(file_appender);

    tracing_subscriber::registry()
        .with(EnvFilter::new("info"))
        .with(
            fmt::layer()
                .with_writer(non_blocking)
                .with_ansi(false)
                .with_target(true)
                .with_thread_ids(true),
        )
        .with(fmt::layer().with_writer(std::io::stdout))
        .init();

    Box::leak(Box::new(_guard));
}

#[tauri::command]
async fn start_gaze_tracking(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<(), String> {
    info!("Starting gaze tracking");

    *state.is_tracking.write().await = true;

    let app_handle = app.clone();
    let is_tracking = state.is_tracking.clone();
    let gaze_data = state.gaze_data.clone();

    tokio::spawn(async move {
        let mut frame_count = 0u64;
        let start_time = std::time::Instant::now();

        loop {
            if !*is_tracking.read().await {
                break;
            }

            let mut data = GazeData::default();
            data.gaze_angle = (frame_count as f32 % 30.0) * 0.5;
            data.eye_contact = data.gaze_angle < 15.0;
            data.gaze_vector = [0.0, 0.0, 1.0];
            data.head_yaw = (frame_count as f32 % 60.0 - 30.0) * 0.1;
            data.head_pitch = 0.0;
            data.head_roll = 0.0;
            data.left_eye_center = [0.35, 0.25];
            data.right_eye_center = [0.65, 0.25];
            data.left_pupil = [0.36 + (frame_count as f32 * 0.001).sin() * 0.01, 0.26];
            data.right_pupil = [0.66 + (frame_count as f32 * 0.001).sin() * 0.01, 0.26];
            data.blink_detected = frame_count % 180 == 0;
            data.confidence = 0.85 + (frame_count as f32 % 10.0) * 0.01;

            *gaze_data.write().await = data.clone();

            let _ = app_handle.emit("gaze:update", &data);
            frame_count += 1;

            if frame_count % 60 == 0 {
                let elapsed = start_time.elapsed().as_secs_f64();
                let fps = frame_count as f64 / elapsed;
                info!("Gaze tracking FPS: {:.2}", fps);
            }

            tokio::time::sleep(std::time::Duration::from_millis(16)).await;
        }
    });

    Ok(())
}

#[tauri::command]
async fn stop_gaze_tracking(state: State<'_, AppState>) -> Result<(), String> {
    info!("Stopping gaze tracking");
    *state.is_tracking.write().await = false;
    Ok(())
}

#[tauri::command]
async fn get_gaze_data(state: State<'_, AppState>) -> Result<GazeData, String> {
    Ok(state.gaze_data.read().await.clone())
}

#[tauri::command]
async fn start_session(
    platform: String,
    title: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    info!("Starting session: {} - {}", platform, title);

    let session = Session::new(platform, title);
    let session_id = session.id.clone();

    *state.current_session.write().await = Some(session);

    Ok(session_id)
}

#[tauri::command]
async fn end_session(_session_id: String, state: State<'_, AppState>) -> Result<(), String> {
    info!("Ending session");
    *state.current_session.write().await = None;
    Ok(())
}

#[tauri::command]
async fn record_metrics(
    _session_id: String,
    _metrics: Metrics,
    _state: State<'_, AppState>,
) -> Result<(), String> {
    Ok(())
}

#[tauri::command]
async fn get_session_analytics(
    _session_id: String,
    _state: State<'_, AppState>,
) -> Result<Analytics, String> {
    Ok(Analytics {
        session_id: "sample".to_string(),
        total_duration: 3600,
        eye_contact_ratio: 0.75,
        average_gaze_angle: 8.5,
        gaze_drift_frequency: 2.3,
        blink_rate: 15.0,
        attention_score: 82.5,
        timeline: vec![],
        gaze_heatmap: vec![],
    })
}

#[tauri::command]
async fn get_all_sessions(_state: State<'_, AppState>) -> Result<Vec<Session>, String> {
    Ok(vec![])
}

#[tauri::command]
async fn delete_session(_session_id: String, _state: State<'_, AppState>) -> Result<(), String> {
    info!("Deleting session");
    Ok(())
}

#[tauri::command]
async fn start_calibration(
    app: AppHandle,
    _state: State<'_, AppState>,
) -> Result<(), String> {
    info!("Starting calibration");

    let app_handle = app.clone();

    tokio::spawn(async move {
        let screen_width = 1920.0;
        let screen_height = 1080.0;

        let points = vec![
            (0.1, 0.1), (0.5, 0.1), (0.9, 0.1),
            (0.1, 0.5), (0.5, 0.5), (0.9, 0.5),
            (0.1, 0.9), (0.5, 0.9), (0.9, 0.9),
        ];

        for (idx, (rel_x, rel_y)) in points.iter().enumerate() {
            let _ = app_handle.emit("calibration:point", serde_json::json!({
                "index": idx,
                "total": 9,
                "x": rel_x * screen_width,
                "y": rel_y * screen_height
            }));

            tokio::time::sleep(std::time::Duration::from_millis(2000)).await;
        }

        let _ = app_handle.emit("calibration:complete", serde_json::json!([]));
    });

    Ok(())
}

#[tauri::command]
async fn get_settings(state: State<'_, AppState>) -> Result<Settings, String> {
    Ok(state.settings.read().await.clone())
}

#[tauri::command]
async fn update_settings(new_settings: Settings, state: State<'_, AppState>) -> Result<(), String> {
    info!("Updating settings");
    *state.settings.write().await = new_settings;
    Ok(())
}

#[tauri::command]
async fn set_overlay_mode(mode: String, app: AppHandle) -> Result<(), String> {
    info!("Setting overlay mode: {}", mode);
    let _ = app.emit("overlay:mode", mode);
    Ok(())
}

#[tauri::command]
async fn show_overlay(window_type: String, app: AppHandle) -> Result<(), String> {
    info!("Showing overlay: {}", window_type);
    Ok(())
}

#[tauri::command]
async fn hide_overlay(_app: AppHandle) -> Result<(), String> {
    info!("Hiding overlay");
    Ok(())
}

#[tauri::command]
async fn detect_meetings() -> Result<Vec<meeting_detector::MeetingInfo>, String> {
    Ok(meeting_detector::detect_meetings())
}

#[tauri::command]
async fn get_performance_stats() -> Result<serde_json::Value, String> {
    Ok(serde_json::json!({
        "cpu_usage": 0.0,
        "memory_usage": 0.0,
        "gpu_usage": 0.0,
        "fps": 60.0,
        "latency_ms": 0.0
    }))
}

fn main() {
    setup_logging();

    info!("Starting FocusLens application");

    std::panic::set_hook(Box::new(|panic_info| {
        error!("Application panic: {}", panic_info);
    }));

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            start_gaze_tracking,
            stop_gaze_tracking,
            get_gaze_data,
            start_session,
            end_session,
            record_metrics,
            get_session_analytics,
            get_all_sessions,
            delete_session,
            start_calibration,
            get_settings,
            update_settings,
            set_overlay_mode,
            show_overlay,
            hide_overlay,
            detect_meetings,
            get_performance_stats,
        ])
        .setup(|_app| {
            info!("Application setup complete");
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
