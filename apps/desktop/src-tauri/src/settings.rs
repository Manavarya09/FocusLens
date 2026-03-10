use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Settings {
    pub overlay_mode: String,
    pub overlay_position: OverlayPosition,
    pub overlay_opacity: f32,
    pub eye_contact_threshold: f32,
    pub nudge_enabled: bool,
    pub nudge_intensity: f32,
    pub auto_start_meetings: bool,
    pub show_speaker_bubble: bool,
    pub show_gaze_indicator: bool,
    pub show_attention_bar: bool,
    pub calibration_data: Option<CalibrationData>,
    pub debug_mode: bool,
    pub target_fps: u32,
    pub webcam_index: u32,
    pub microphone_enabled: bool,
    pub telemetry_enabled: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct OverlayPosition {
    pub x: f32,
    pub y: f32,
    pub monitor: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CalibrationData {
    pub points: Vec<CalibrationPoint>,
    pub mapping_matrix: Vec<Vec<f64>>,
    pub accuracy: f64,
    pub created_at: i64,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct CalibrationPoint {
    pub screen_x: f64,
    pub screen_y: f64,
    pub gaze_x: f64,
    pub gaze_y: f64,
    pub confidence: f64,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            overlay_mode: "compact".to_string(),
            overlay_position: OverlayPosition {
                x: 0.5,
                y: 0.05,
                monitor: 0,
            },
            overlay_opacity: 0.95,
            eye_contact_threshold: 15.0,
            nudge_enabled: true,
            nudge_intensity: 0.5,
            auto_start_meetings: true,
            show_speaker_bubble: true,
            show_gaze_indicator: true,
            show_attention_bar: true,
            calibration_data: None,
            debug_mode: false,
            target_fps: 60,
            webcam_index: 0,
            microphone_enabled: true,
            telemetry_enabled: true,
        }
    }
}

impl Settings {
    fn get_config_path() -> Result<PathBuf> {
        let config_dir = dirs::config_dir()
            .ok_or_else(|| anyhow::anyhow!("Could not find config directory"))?
            .join("FocusLens");

        Ok(config_dir.join("settings.json"))
    }

    pub fn load() -> Result<Self> {
        let path = Self::get_config_path()?;

        if !path.exists() {
            let default_settings = Self::default();
            default_settings.save()?;
            return Ok(default_settings);
        }

        let content = std::fs::read_to_string(&path)?;
        let settings: Settings = serde_json::from_str(&content)?;
        Ok(settings)
    }

    pub fn save(&self) -> Result<()> {
        let path = Self::get_config_path()?;

        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
        }

        let content = serde_json::to_string_pretty(self)?;
        std::fs::write(&path, content)?;
        Ok(())
    }
}
