use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct MeetingInfo {
    pub platform: String,
    pub app_name: String,
    pub window_title: String,
    pub is_active: bool,
    pub confidence: f32,
}

pub fn detect_meetings() -> Vec<MeetingInfo> {
    let mut meetings = Vec::new();

    let known_apps = vec![
        ("zoom.us", "Zoom", "Zoom Meeting"),
        ("Google Chrome", "Google Meet", "Meet"),
        ("Microsoft Teams", "Microsoft Teams", "Teams"),
        ("Discord", "Discord", "Discord"),
        ("Slack", "Slack", "Slack"),
        ("FaceTime", "FaceTime", "FaceTime"),
        ("webex", "WebEx", "WebEx"),
        ("BlueJeans", "BlueJeans", "BlueJeans"),
        ("Safari", "Safari", "Safari"),
    ];

    if let Ok(output) = std::process::Command::new("osascript")
        .args([
            "-e",
            "tell application \"System Events\" to get name of every process whose background only is false",
        ])
        .output()
    {
        let output_str = String::from_utf8_lossy(&output.stdout);
        let running_apps: Vec<&str> = output_str.lines().collect();

        for (bundle_id, platform, window_hint) in known_apps {
            let is_running = running_apps.iter().any(|app| {
                app.to_lowercase().contains(&bundle_id.to_lowercase())
            });

            if is_running {
                meetings.push(MeetingInfo {
                    platform: platform.to_string(),
                    app_name: bundle_id.to_string(),
                    window_title: format!("{} Meeting", platform),
                    is_active: true,
                    confidence: 0.9,
                });
            }
        }
    }

    meetings
}

pub fn get_active_meeting() -> Option<MeetingInfo> {
    let meetings = detect_meetings();
    meetings.into_iter().find(|m| m.is_active)
}

pub fn is_meeting_app_running() -> bool {
    !detect_meetings().is_empty()
}
