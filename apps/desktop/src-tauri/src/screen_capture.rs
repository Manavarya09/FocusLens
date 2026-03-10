use anyhow::Result;

pub struct ScreenCapture {
    display_id: u32,
    width: u32,
    height: u32,
    frame_rate: u32,
}

impl ScreenCapture {
    pub fn new(display_id: u32) -> Result<Self> {
        Ok(Self {
            display_id,
            width: 1920,
            height: 1080,
            frame_rate: 15,
        })
    }

    pub fn start(&self) -> Result<()> {
        Ok(())
    }

    pub fn stop(&self) -> Result<()> {
        Ok(())
    }

    pub fn get_frame(&self) -> Result<Vec<u8>> {
        Ok(vec![0u8; (self.width * self.height * 4) as usize])
    }

    pub fn set_frame_rate(&mut self, fps: u32) {
        self.frame_rate = fps;
    }
}

pub fn get_displays() -> Vec<DisplayInfo> {
    vec![DisplayInfo {
        id: 0,
        name: "Built-in Display".to_string(),
        width: 1920,
        height: 1080,
        is_main: true,
    }]
}

#[derive(Clone, Debug)]
pub struct DisplayInfo {
    pub id: u32,
    pub name: String,
    pub width: u32,
    pub height: u32,
    pub is_main: bool,
}
