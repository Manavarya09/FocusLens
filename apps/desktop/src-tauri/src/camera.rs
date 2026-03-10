use std::sync::{Arc, RwLock};

pub struct Camera {
    device_index: u32,
    width: u32,
    height: u32,
    is_running: Arc<RwLock<bool>>,
}

impl Camera {
    pub fn new(device_index: u32) -> std::io::Result<Self> {
        Ok(Self {
            device_index,
            width: 640,
            height: 480,
            is_running: Arc::new(RwLock::new(false)),
        })
    }

    pub fn start(&self) -> std::io::Result<()> {
        *self
            .is_running
            .write()
            .map_err(|_| std::io::Error::new(std::io::ErrorKind::Other, "Lock error"))? = true;
        Ok(())
    }

    pub fn stop(&self) -> std::io::Result<()> {
        *self
            .is_running
            .write()
            .map_err(|_| std::io::Error::new(std::io::ErrorKind::Other, "Lock error"))? = false;
        Ok(())
    }

    pub fn is_running(&self) -> bool {
        self.is_running.read().map(|v| *v).unwrap_or(false)
    }

    pub fn set_resolution(&mut self, width: u32, height: u32) {
        self.width = width;
        self.height = height;
    }

    pub fn get_frame(&self) -> Vec<u8> {
        vec![0u8; (self.width * self.height * 4) as usize]
    }
}
