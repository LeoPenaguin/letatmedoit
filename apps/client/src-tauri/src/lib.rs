// The app is the web page: Rust only opens the window, official links in the browser, and the folder picker. Each capability lives in capabilities/.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_fs::init())
    // Keeps access to a folder the person picked, such as the visible copy, after a restart.
    .plugin(tauri_plugin_persisted_scope::init())
    .plugin(tauri_plugin_opener::init())
    .plugin(tauri_plugin_dialog::init())
    .run(tauri::generate_context!())
    .expect("error while running the app");
}
