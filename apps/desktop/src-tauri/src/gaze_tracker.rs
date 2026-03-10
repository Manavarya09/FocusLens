use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GazeData {
    pub gaze_angle: f32,
    pub eye_contact: bool,
    pub gaze_vector: [f32; 3],
    pub head_yaw: f32,
    pub head_pitch: f32,
    pub head_roll: f32,
    pub left_eye_center: [f32; 2],
    pub right_eye_center: [f32; 2],
    pub left_pupil: [f32; 2],
    pub right_pupil: [f32; 2],
    pub blink_detected: bool,
    pub confidence: f32,
}

impl Default for GazeData {
    fn default() -> Self {
        Self {
            gaze_angle: 0.0,
            eye_contact: false,
            gaze_vector: [0.0, 0.0, 1.0],
            head_yaw: 0.0,
            head_pitch: 0.0,
            head_roll: 0.0,
            left_eye_center: [0.0, 0.0],
            right_eye_center: [0.0, 0.0],
            left_pupil: [0.0, 0.0],
            right_pupil: [0.0, 0.0],
            blink_detected: false,
            confidence: 0.0,
        }
    }
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct GazeState {
    pub is_tracking: bool,
    pub current_gaze: Option<GazeData>,
}

impl Default for GazeState {
    fn default() -> Self {
        Self {
            is_tracking: false,
            current_gaze: None,
        }
    }
}
