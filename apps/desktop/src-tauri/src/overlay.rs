use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct OverlayConfig {
    pub mode: OverlayMode,
    pub position: Position,
    pub size: Size,
    pub opacity: f32,
    pub always_on_top: bool,
    pub click_through: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
pub enum OverlayMode {
    Compact,
    Expanded,
    SpeakerFocus,
    Analytics,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Position {
    pub x: f32,
    pub y: f32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Size {
    pub width: f32,
    pub height: f32,
}

impl Default for OverlayConfig {
    fn default() -> Self {
        Self {
            mode: OverlayMode::Compact,
            position: Position { x: 0.5, y: 0.05 },
            size: Size {
                width: 80.0,
                height: 80.0,
            },
            opacity: 0.95,
            always_on_top: true,
            click_through: false,
        }
    }
}

impl OverlayConfig {
    pub fn for_mode(mode: OverlayMode) -> Self {
        match mode {
            OverlayMode::Compact => Self {
                mode: OverlayMode::Compact,
                size: Size {
                    width: 80.0,
                    height: 80.0,
                },
                ..Default::default()
            },
            OverlayMode::Expanded => Self {
                mode: OverlayMode::Expanded,
                size: Size {
                    width: 320.0,
                    height: 400.0,
                },
                ..Default::default()
            },
            OverlayMode::SpeakerFocus => Self {
                mode: OverlayMode::SpeakerFocus,
                size: Size {
                    width: 280.0,
                    height: 350.0,
                },
                ..Default::default()
            },
            OverlayMode::Analytics => Self {
                mode: OverlayMode::Analytics,
                size: Size {
                    width: 400.0,
                    height: 500.0,
                },
                ..Default::default()
            },
        }
    }
}
