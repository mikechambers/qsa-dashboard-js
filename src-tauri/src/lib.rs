mod menu;
mod share;
mod wsjtx;

use tauri::{AppHandle, Manager};
use tauri_plugin_prevent_default::Flags;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  let mut builder = tauri::Builder::default();

  // only one copy runs. Starting it again brings the open window to the front
  // instead, since a second copy would share the saved settings and QSOs, and
  // couldn't listen on the WSJT-X port. The plugin has to be added first
  #[cfg(desktop)]
  {
    builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
      show_window(app);
    }));
  }

  // stops the webview acting like a browser: no find, print or reload keys.
  // Left off in dev, where those are useful. It has to be added here, before the
  // window is created, for its script to load
  if !cfg!(debug_assertions) {
    // the right click menu is handled in utils/contextMenu.js, which can leave
    // it on for text fields. Shift+Tab is left alone, to move back a field
    let flags = Flags::all().difference(Flags::CONTEXT_MENU | Flags::FOCUS_MOVE);
    builder = builder.plugin(tauri_plugin_prevent_default::with_flags(flags));
  }

  // remembers the window's size and position between runs. Like the plugin
  // above, it has to be added here: it puts the saved state back as the window
  // is created, which happens before setup below runs
  #[cfg(desktop)]
  {
    builder = builder.plugin(tauri_plugin_window_state::Builder::default().build());
  }

  builder
    .manage(wsjtx::Connection::default())
    // opens links to other sites in the system browser
    .plugin(tauri_plugin_opener::init())
    // the open file dialog for File > Import ADIF, and saving map images
    .plugin(tauri_plugin_dialog::init())
    // copying map images
    .plugin(tauri_plugin_clipboard_manager::init())
    .invoke_handler(tauri::generate_handler![
      menu::set_menu_state,
      menu::exit_fullscreen,
      share::share_image,
      share::save_image,
      share::copy_image,
      wsjtx::listener::wsjtx_reply,
      wsjtx::listener::wsjtx_configure
    ])
    .setup(|app| {
      // in release builds too, so log:: messages aren't lost. They go to the
      // terminal and to a file in the app's log folder
      app.handle().plugin(
        tauri_plugin_log::Builder::default()
          .level(log::LevelFilter::Info)
          .build(),
      )?;
      menu::setup(app.handle())?;
      share::clear_shared_images(app.handle());

      fit_to_screen(app.handle());
      Ok(())
    })
    .run(tauri::generate_context!())
    .expect("error while building tauri application");
}

// brings the window to the front, for when the app is started a second time
#[cfg(desktop)]
fn show_window(app: &AppHandle) {
  let Some(window) = app.get_webview_window("main") else {
    return;
  };

  let show = || -> tauri::Result<()> {
    window.unminimize()?;
    window.show()?;
    window.set_focus()
  };

  if let Err(error) = show() {
    log::error!("could not show the window: {error}");
  }
}

// maximizes the window if it's bigger than the screen space it's on, so its
// bottom isn't cut off. Happens on the first run on a small screen (a 1080p
// laptop at 150% has 1280 x 720), or after moving to a smaller monitor
fn fit_to_screen(app: &AppHandle) {
  let Some(window) = app.get_webview_window("main") else {
    return;
  };

  let fit = || -> tauri::Result<()> {
    if window.is_maximized()? || window.is_fullscreen()? {
      return Ok(());
    }
    let Some(monitor) = window.current_monitor()? else {
      return Ok(());
    };

    let area = monitor.work_area().size;
    let size = window.outer_size()?;
    if size.width > area.width || size.height > area.height {
      window.maximize()?;
    }
    Ok(())
  };

  if let Err(error) = fit() {
    log::error!("could not fit the window to the screen: {error}");
  }
}
