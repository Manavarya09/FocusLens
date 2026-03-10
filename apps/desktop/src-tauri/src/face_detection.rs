use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct FaceDetectionResult {
    pub bounding_box: BoundingBox,
    pub confidence: f32,
    pub landmarks: Vec<Landmark>,
    pub head_yaw: f32,
    pub head_pitch: f32,
    pub head_roll: f32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct BoundingBox {
    pub x: f32,
    pub y: f32,
    pub width: f32,
    pub height: f32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Landmark {
    pub x: f32,
    pub y: f32,
    pub z: f32,
}

pub fn find_largest_face(faces: &[FaceDetectionResult]) -> Option<&FaceDetectionResult> {
    faces.iter().max_by(|a, b| {
        let area_a = a.bounding_box.width * a.bounding_box.height;
        let area_b = b.bounding_box.width * b.bounding_box.height;
        area_a
            .partial_cmp(&area_b)
            .unwrap_or(std::cmp::Ordering::Equal)
    })
}

pub fn crop_face(frame: &[u8], width: u32, height: u32, bbox: &BoundingBox) -> Vec<u8> {
    let margin = 0.2;
    let x = ((bbox.x - bbox.width * margin).max(0.0) as u32).min(width);
    let y = ((bbox.y - bbox.height * margin).max(0.0) as u32).min(height);
    let w = ((bbox.width * (1.0 + margin * 2.0)) as u32).min(width - x);
    let h = ((bbox.height * (1.0 + margin * 2.0)) as u32).min(height - y);

    let mut cropped = vec![0u8; (w * h * 4) as usize];

    for row in 0..h {
        for col in 0..w {
            let src_idx = ((y + row) * width + (x + col)) as usize * 4;
            let dst_idx = (row * w + col) as usize * 4;

            if src_idx + 3 < frame.len() {
                cropped[dst_idx..dst_idx + 4].copy_from_slice(&frame[src_idx..src_idx + 4]);
            }
        }
    }

    cropped
}
