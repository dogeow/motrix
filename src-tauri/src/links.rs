use std::path::Path;
use std::sync::Mutex;

use tauri::{AppHandle, Emitter, Manager, Url};

/// Magnet links / URLs / .torrent paths that arrived before the webview was
/// ready to listen. Drained once by the frontend on startup.
#[derive(Default)]
pub struct PendingTargets(Mutex<TargetQueue>);

#[derive(Default)]
struct TargetQueue {
    ready: bool,
    targets: Vec<String>,
}

const SCHEMES: [&str; 5] = ["magnet:", "http://", "https://", "ftp://", "motrix://"];

fn is_torrent(path: &Path) -> bool {
    path.extension()
        .and_then(|ext| ext.to_str())
        .is_some_and(|ext| ext.eq_ignore_ascii_case("torrent"))
}

/// Keep only things worth downloading: known URL schemes and .torrent files.
pub fn filter_targets<I, S>(candidates: I) -> Vec<String>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    candidates
        .into_iter()
        .filter_map(|raw| {
            let value = raw.as_ref().trim().to_string();
            if value.is_empty() || value.starts_with('-') {
                return None;
            }
            let lower = value.to_lowercase();
            if SCHEMES.iter().any(|scheme| lower.starts_with(scheme)) {
                return Some(value);
            }
            // macOS hands file associations over as file:// URLs.
            if lower.starts_with("file:") {
                let path = Url::parse(&value).ok()?.to_file_path().ok()?;
                return is_torrent(&path).then(|| path.to_string_lossy().into_owned());
            }
            let path = Path::new(&value);
            if is_torrent(path) && path.is_file() {
                return Some(value);
            }
            None
        })
        .collect()
}

/// Hand targets to the webview, buffering them until it has started listening.
pub fn dispatch(app: &AppHandle, targets: Vec<String>) {
    if targets.is_empty() {
        return;
    }
    crate::tray::show_main_window(app);

    let state = app.state::<PendingTargets>();
    {
        let mut queue = state.0.lock().unwrap();
        if !queue.ready {
            queue.targets.extend(targets);
            return;
        }
    }
    let _ = app.emit("open-targets", targets);
}

/// Called once by the frontend when its listener is live.
pub fn take_pending(app: &AppHandle) -> Vec<String> {
    let state = app.state::<PendingTargets>();
    let mut queue = state.0.lock().unwrap();
    queue.ready = true;
    std::mem::take(&mut queue.targets)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn file_association_preserves_case_spaces_and_unicode() {
        let path = std::env::temp_dir().join("Mixed Case 測試 #1.TORRENT");
        let url = Url::from_file_path(&path).unwrap();
        assert_eq!(filter_targets([url.as_str()]), [path.to_str().unwrap()]);
    }

    #[test]
    fn only_torrent_file_urls_are_imported() {
        let path = std::env::temp_dir().join("Notes.txt");
        let url = Url::from_file_path(&path).unwrap();
        assert!(filter_targets([url.as_str()]).is_empty());
    }
}
