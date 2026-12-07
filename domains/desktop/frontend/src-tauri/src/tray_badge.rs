use crate::sync_badge::SyncBadge;

const CENTER_RATIO: f32 = 0.74;
const RADIUS_RATIO: f32 = 0.2;
const RING_RATIO: f32 = 0.06;
const CHANNELS: usize = 4;
const COLOR_CHANNELS: usize = 3;
const ALPHA_CHANNEL: usize = 3;
const PIXEL_CENTER_OFFSET: f32 = 0.5;
const EDGE_SOFTNESS: f32 = 0.5;
const OPAQUE: f32 = 255.0;
const RING_COLOR: [f32; 3] = [255.0, 255.0, 255.0];
const SYNCING_COLOR: [f32; 3] = [37.0, 99.0, 235.0];
const SYNCED_COLOR: [f32; 3] = [22.0, 163.0, 74.0];
const ERROR_COLOR: [f32; 3] = [220.0, 38.0, 38.0];

pub fn compose(base: &[u8], width: u32, height: u32, badge: SyncBadge) -> Vec<u8> {
    let mut pixels = base.to_vec();
    let Some(color) = color_of(badge) else {
        return pixels;
    };
    let geometry = Geometry::for_size(width as f32, height as f32);
    for y in 0..height {
        for x in 0..width {
            let offset = (y as usize * width as usize + x as usize) * CHANNELS;
            let distance = geometry.distance_to_center(
                x as f32 + PIXEL_CENTER_OFFSET,
                y as f32 + PIXEL_CENTER_OFFSET,
            );
            blend(
                &mut pixels[offset..offset + CHANNELS],
                RING_COLOR,
                coverage(geometry.ring_radius, distance),
            );
            blend(
                &mut pixels[offset..offset + CHANNELS],
                color,
                coverage(geometry.dot_radius, distance),
            );
        }
    }
    pixels
}

struct Geometry {
    center_x: f32,
    center_y: f32,
    dot_radius: f32,
    ring_radius: f32,
}

impl Geometry {
    fn for_size(width: f32, height: f32) -> Self {
        let dot_radius = width.min(height) * RADIUS_RATIO;
        Geometry {
            center_x: width * CENTER_RATIO,
            center_y: height * CENTER_RATIO,
            dot_radius,
            ring_radius: dot_radius + width.min(height) * RING_RATIO,
        }
    }

    fn distance_to_center(&self, x: f32, y: f32) -> f32 {
        ((x - self.center_x).powi(2) + (y - self.center_y).powi(2)).sqrt()
    }
}

fn color_of(badge: SyncBadge) -> Option<[f32; 3]> {
    match badge {
        SyncBadge::Idle => None,
        SyncBadge::Syncing => Some(SYNCING_COLOR),
        SyncBadge::Synced => Some(SYNCED_COLOR),
        SyncBadge::Error => Some(ERROR_COLOR),
    }
}

fn coverage(radius: f32, distance: f32) -> f32 {
    (radius - distance + EDGE_SOFTNESS).clamp(0.0, 1.0)
}

fn blend(pixel: &mut [u8], color: [f32; 3], coverage: f32) {
    if coverage <= 0.0 {
        return;
    }
    let base_alpha = pixel[ALPHA_CHANNEL] as f32 / OPAQUE;
    let out_alpha = coverage + base_alpha * (1.0 - coverage);
    for channel in 0..COLOR_CHANNELS {
        let base = pixel[channel] as f32;
        let mixed = color[channel] * coverage + base * base_alpha * (1.0 - coverage);
        pixel[channel] = (mixed / out_alpha).round().clamp(0.0, OPAQUE) as u8;
    }
    pixel[ALPHA_CHANNEL] = (out_alpha * OPAQUE).round().clamp(0.0, OPAQUE) as u8;
}

#[cfg(test)]
mod tests {
    use super::*;

    const SIZE: u32 = 64;

    fn transparent_icon() -> Vec<u8> {
        vec![0; (SIZE * SIZE) as usize * CHANNELS]
    }

    fn pixel_at(pixels: &[u8], x: u32, y: u32) -> [u8; 4] {
        let offset = (y * SIZE + x) as usize * CHANNELS;
        [
            pixels[offset],
            pixels[offset + 1],
            pixels[offset + 2],
            pixels[offset + 3],
        ]
    }

    #[test]
    fn idle_leaves_the_icon_unchanged() {
        let base = transparent_icon();
        assert_eq!(compose(&base, SIZE, SIZE, SyncBadge::Idle), base);
    }

    #[test]
    fn a_badge_paints_an_opaque_dot_of_its_color_in_the_lower_right() {
        let center = (SIZE as f32 * CENTER_RATIO) as u32;
        let cases = [
            (SyncBadge::Syncing, [37, 99, 235, 255]),
            (SyncBadge::Synced, [22, 163, 74, 255]),
            (SyncBadge::Error, [220, 38, 38, 255]),
        ];
        for (badge, expected) in cases {
            let pixels = compose(&transparent_icon(), SIZE, SIZE, badge);
            assert_eq!(pixel_at(&pixels, center, center), expected);
        }
    }

    #[test]
    fn the_rest_of_the_icon_is_untouched() {
        let pixels = compose(&transparent_icon(), SIZE, SIZE, SyncBadge::Error);
        assert_eq!(pixel_at(&pixels, 2, 2), [0, 0, 0, 0]);
    }

    #[test]
    fn the_dot_has_a_white_ring_around_it() {
        let pixels = compose(&transparent_icon(), SIZE, SIZE, SyncBadge::Error);
        let center = SIZE as f32 * CENTER_RATIO;
        let ring_x = (center + SIZE as f32 * (RADIUS_RATIO + RING_RATIO / 2.0)) as u32;
        let ring = pixel_at(&pixels, ring_x, center as u32);
        assert_eq!(&ring[..3], &[255, 255, 255]);
    }

    #[test]
    fn the_output_keeps_the_input_size() {
        assert_eq!(
            compose(&transparent_icon(), SIZE, SIZE, SyncBadge::Synced).len(),
            transparent_icon().len()
        );
    }
}
