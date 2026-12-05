// The native menu, laid out to each platform's conventions. The web app owns
// the screens, so picking one sends it an event, and it tells us which items
// to disable.
use std::sync::Mutex;

use serde::Deserialize;
use tauri::menu::{
  CheckMenuItem, IsMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu, HELP_SUBMENU_ID,
  WINDOW_SUBMENU_ID,
};
use tauri::{AppHandle, Emitter, Manager, State, WindowEvent, Wry};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

// the item ids, also sent to the web app (see utils/menu.js)
const DASHBOARD: &str = "dashboard";
const SETTINGS: &str = "settings";
const ABOUT: &str = "about";
const FULLSCREEN: &str = "fullscreen";
const QUIT: &str = "quit";
const HELP: &str = "help";
const ISSUES: &str = "issues";
const IMPORT_ADIF: &str = "import_adif";
// items the web app handles, sent with ACTION_EVENT (see MENU_ACTIONS in
// src/utils/menu.js)
const RESET_SESSION: &str = "reset_session";
const DELETE_QSOS: &str = "delete_qsos";
const SHARE_MAP_IMAGE: &str = "share_map_image";
const COPY_MAP_IMAGE: &str = "copy_map_image";
const SAVE_MAP_IMAGE: &str = "save_map_image";
const CENTER_HOME: &str = "center_home";
// on / off items. The web app owns the settings, so it flips them and sends
// back the new state
const SHOW_SUMMARY: &str = "show_summary";
const GREY_LINE: &str = "grey_line";
const GRID_OVERLAY: &str = "grid_overlay";
const DISTANCE_RINGS: &str = "distance_rings";
const CQ_ALERT: &str = "cq_alert";
const DARK_MODE: &str = "dark_mode";
const SHOW_TX: &str = "show_tx";
const SHOW_RX: &str = "show_rx";
const SHOW_CQ: &str = "show_cq";
const SHOW_QSOS: &str = "show_qsos";
const TOGGLES: [&str; 10] = [
  SHOW_SUMMARY,
  GREY_LINE,
  GRID_OVERLAY,
  DISTANCE_RINGS,
  CQ_ALERT,
  DARK_MODE,
  SHOW_TX,
  SHOW_RX,
  SHOW_CQ,
  SHOW_QSOS,
];

const APP_NAME: &str = "QSA Dashboard";
const HELP_URL: &str = "https://github.com/mikechambers/qsa-dashboard-js#readme";
const ISSUES_URL: &str = "https://github.com/mikechambers/qsa-dashboard-js/issues";

// Name of the event for a menu item that opens a screen
// (DesktopEvent.MENU_NAVIGATE in src/enums/DesktopEvent.js)
const NAVIGATE_EVENT: &str = "MENU_NAVIGATE";

// Name of the event with the file picked by Import ADIF
// (DesktopEvent.ADIF_FILE in src/enums/DesktopEvent.js)
const ADIF_EVENT: &str = "ADIF_FILE";

// Name of the event for a menu item the web app carries out, such as deleting
// the spots (DesktopEvent.MENU_ACTION in src/enums/DesktopEvent.js)
const ACTION_EVENT: &str = "MENU_ACTION";

// an on / off item's state, from the web app
#[derive(Deserialize, Clone, Copy, Default)]
pub struct Toggle {
  checked: bool,
  enabled: bool,
}

// which items can be picked, and which are checked. Sent by the web app (see
// getMenuState in src/utils/menu.js)
#[derive(Deserialize, Clone, Copy, Default)]
#[serde(rename_all = "camelCase")]
pub struct MenuState {
  dashboard: bool,
  settings: bool,
  about: bool,
  import_adif: bool,
  reset_session: bool,
  delete_qsos: bool,
  share_map_image: bool,
  copy_map_image: bool,
  save_map_image: bool,
  center_home: bool,
  show_summary: Toggle,
  grey_line: Toggle,
  grid_overlay: Toggle,
  distance_rings: Toggle,
  cq_alert: Toggle,
  dark_mode: Toggle,
  show_tx: Toggle,
  show_rx: Toggle,
  show_cq: Toggle,
  show_qsos: Toggle,
}

impl MenuState {
  fn toggle(&self, id: &str) -> Option<Toggle> {
    match id {
      SHOW_SUMMARY => Some(self.show_summary),
      GREY_LINE => Some(self.grey_line),
      GRID_OVERLAY => Some(self.grid_overlay),
      DISTANCE_RINGS => Some(self.distance_rings),
      CQ_ALERT => Some(self.cq_alert),
      DARK_MODE => Some(self.dark_mode),
      SHOW_TX => Some(self.show_tx),
      SHOW_RX => Some(self.show_rx),
      SHOW_CQ => Some(self.show_cq),
      SHOW_QSOS => Some(self.show_qsos),
      _ => None,
    }
  }
}

pub struct MenuItems {
  dashboard: MenuItem<Wry>,
  settings: MenuItem<Wry>,
  about: MenuItem<Wry>,
  import_adif: MenuItem<Wry>,
  reset_session: MenuItem<Wry>,
  delete_qsos: MenuItem<Wry>,
  // mac and windows only. Linux has no share sheet
  share_map_image: MenuItem<Wry>,
  copy_map_image: MenuItem<Wry>,
  save_map_image: MenuItem<Wry>,
  center_home: MenuItem<Wry>,
  show_summary: CheckMenuItem<Wry>,
  grey_line: CheckMenuItem<Wry>,
  grid_overlay: CheckMenuItem<Wry>,
  distance_rings: CheckMenuItem<Wry>,
  cq_alert: CheckMenuItem<Wry>,
  dark_mode: CheckMenuItem<Wry>,
  show_tx: CheckMenuItem<Wry>,
  show_rx: CheckMenuItem<Wry>,
  show_cq: CheckMenuItem<Wry>,
  show_qsos: CheckMenuItem<Wry>,
  // windows and linux only. Mac uses its own full screen item
  fullscreen: Option<CheckMenuItem<Wry>>,
  // the last state the web app sent
  state: Mutex<MenuState>,
}

impl MenuItems {
  fn check_item(&self, id: &str) -> Option<&CheckMenuItem<Wry>> {
    match id {
      SHOW_SUMMARY => Some(&self.show_summary),
      GREY_LINE => Some(&self.grey_line),
      GRID_OVERLAY => Some(&self.grid_overlay),
      DISTANCE_RINGS => Some(&self.distance_rings),
      CQ_ALERT => Some(&self.cq_alert),
      DARK_MODE => Some(&self.dark_mode),
      SHOW_TX => Some(&self.show_tx),
      SHOW_RX => Some(&self.show_rx),
      SHOW_CQ => Some(&self.show_cq),
      SHOW_QSOS => Some(&self.show_qsos),
      _ => None,
    }
  }

  // picking a check item flips its check mark straight away. Put it back, and
  // let the web app set it when it sends the new state, so the menu never shows
  // something the app didn't do
  fn restore_check(&self, id: &str) {
    let Some(item) = self.check_item(id) else {
      return;
    };
    let Ok(state) = self.state.lock() else { return };
    let Some(toggle) = state.toggle(id) else {
      return;
    };
    if let Err(error) = item.set_checked(toggle.checked) {
      log::error!("could not update menu: {error}");
    }
  }

  // ticks Full Screen to match the window (windows and linux)
  fn sync_fullscreen(&self, app: &AppHandle) {
    let (Some(item), Some(window)) = (&self.fullscreen, app.get_webview_window("main")) else {
      return;
    };
    if let Ok(on) = window.is_fullscreen() {
      if let Err(error) = item.set_checked(on) {
        log::error!("could not update menu: {error}");
      }
    }
  }
}

pub fn setup(app: &AppHandle) -> tauri::Result<()> {
  let mac = cfg!(target_os = "macos");

  // mac marks items that need more input with an ellipsis. The & marks the Alt
  // key letter on windows and linux, and is removed on mac
  let settings_text = if mac { "Settings…" } else { "&Settings" };

  let about_text = if mac {
    format!("About {APP_NAME}")
  } else {
    format!("&About {APP_NAME}")
  };

  let items = MenuItems {
    dashboard: item(app, DASHBOARD, "&Dashboard", Some("CmdOrCtrl+D"))?,
    settings: item(app, SETTINGS, settings_text, Some("CmdOrCtrl+,"))?,
    about: item(app, ABOUT, &about_text, None)?,
    import_adif: item(app, IMPORT_ADIF, "&Import ADIF…", Some("CmdOrCtrl+I"))?,
    reset_session: item(app, RESET_SESSION, "&Reset Session…", None)?,
    // D is taken by Quit on linux
    delete_qsos: item(app, DELETE_QSOS, "&Delete QSO History…", None)?,
    share_map_image: item(app, SHARE_MAP_IMAGE, "&Share Map Image…", None)?,
    copy_map_image: item(app, COPY_MAP_IMAGE, "&Copy Map Image", Some("CmdOrCtrl+Shift+C"))?,
    save_map_image: item(app, SAVE_MAP_IMAGE, "Save &Map Image…", Some("CmdOrCtrl+Shift+S"))?,
    center_home: item(app, CENTER_HOME, "Center on &Home", None)?,
    show_summary: check_item(app, SHOW_SUMMARY, "Show &Summary")?,
    grey_line: check_item(app, GREY_LINE, "&Grey Line")?,
    grid_overlay: check_item(app, GRID_OVERLAY, "G&rid Overlay")?,
    distance_rings: check_item(app, DISTANCE_RINGS, "Distance R&ings")?,
    cq_alert: check_item(app, CQ_ALERT, "New CQ &Alert")?,
    dark_mode: check_item(app, DARK_MODE, "Dar&k Mode")?,
    // named as in the type filter (SPOT_TYPE_INFO in src/enums/SpotType.js)
    show_tx: check_item(app, SHOW_TX, "Spots (&TX)")?,
    show_rx: check_item(app, SHOW_RX, "Spots (R&X)")?,
    show_cq: check_item(app, SHOW_CQ, "C&Q")?,
    show_qsos: check_item(app, SHOW_QSOS, "QS&Os")?,
    // the standard full screen item only exists on mac
    fullscreen: if mac {
      None
    } else {
      Some(CheckMenuItem::with_id(
        app,
        FULLSCREEN,
        "&Full Screen",
        true,
        false,
        Some("F11"),
      )?)
    },
    state: Mutex::new(MenuState::default()),
  };

  let menu = if mac {
    mac_menu(app, &items)?
  } else {
    window_menu_bar(app, &items)?
  };

  app.set_menu(menu)?;
  app.manage(items);

  app.on_menu_event(|app, event| {
    let id = event.id().as_ref();
    if [DASHBOARD, SETTINGS, ABOUT].contains(&id) {
      if let Err(error) = app.emit(NAVIGATE_EVENT, id) {
        log::error!("could not send menu event: {error}");
      }
    } else if id == FULLSCREEN {
      if let Err(error) = toggle_fullscreen(app) {
        log::error!("could not toggle full screen: {error}");
      }
    } else if id == QUIT {
      app.exit(0);
    } else if id == HELP {
      open_link(app, HELP_URL);
    } else if id == ISSUES {
      open_link(app, ISSUES_URL);
    } else if id == IMPORT_ADIF {
      import_adif(app);
    } else if [
      RESET_SESSION,
      DELETE_QSOS,
      SHARE_MAP_IMAGE,
      COPY_MAP_IMAGE,
      SAVE_MAP_IMAGE,
      CENTER_HOME,
    ]
    .contains(&id)
    {
      if let Err(error) = app.emit(ACTION_EVENT, id) {
        log::error!("could not send menu event: {error}");
      }
    } else if TOGGLES.contains(&id) {
      app.state::<MenuItems>().restore_check(id);
      if let Err(error) = app.emit(ACTION_EVENT, id) {
        log::error!("could not send menu event: {error}");
      }
    }
  });

  // full screen can also change without the menu (Esc, or the window manager),
  // and a full screen change resizes the window
  if !mac {
    if let Some(window) = app.get_webview_window("main") {
      let handle = app.clone();
      window.on_window_event(move |event| {
        if let WindowEvent::Resized(_) = event {
          handle.state::<MenuItems>().sync_fullscreen(&handle);
        }
      });
    }
  }

  Ok(())
}

fn toggle_fullscreen(app: &AppHandle) -> tauri::Result<()> {
  if let Some(window) = app.get_webview_window("main") {
    window.set_fullscreen(!window.is_fullscreen()?)?;
  }
  app.state::<MenuItems>().sync_fullscreen(app);
  Ok(())
}

// Esc leaves full screen on windows and linux (sent by useDesktopMenu.js). Mac
// has its own full screen, and is left alone
#[tauri::command]
pub fn exit_fullscreen(app: AppHandle) -> tauri::Result<()> {
  if cfg!(target_os = "macos") {
    return Ok(());
  }
  if let Some(window) = app.get_webview_window("main") {
    if window.is_fullscreen()? {
      window.set_fullscreen(false)?;
    }
  }
  app.state::<MenuItems>().sync_fullscreen(&app);
  Ok(())
}

// asks for an ADIF file, and sends its text to the web app, which reads and
// keeps the QSOs. Sends { name, text }, plus latin1: true when the file isn't
// UTF-8, or { name, error } if it can't be read
fn import_adif(app: &AppHandle) {
  let handle = app.clone();

  app
    .dialog()
    .file()
    .set_title("Import ADIF")
    .add_filter("ADIF log", &["adi", "adif"])
    .pick_file(move |file| {
      // cancelled
      let Some(file) = file else { return };

      let payload = match file.into_path() {
        Ok(path) => {
          let name = path
            .file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or_else(|| "log".into());

          match std::fs::read(&path) {
            // ADIF lengths count bytes, so the web app needs the exact bytes
            // back. UTF-8 goes as is. Anything else (older loggers write
            // Windows code pages) goes one character per byte, flagged so the
            // web app turns it back into bytes
            Ok(bytes) => match String::from_utf8(bytes) {
              Ok(text) => serde_json::json!({ "name": name, "text": text }),
              Err(error) => {
                let text: String = error.into_bytes().into_iter().map(char::from).collect();
                serde_json::json!({ "name": name, "text": text, "latin1": true })
              }
            },
            Err(error) => serde_json::json!({ "name": name, "error": error.to_string() }),
          }
        }
        Err(error) => serde_json::json!({ "name": "log", "error": error.to_string() }),
      };

      if let Err(error) = handle.emit(ADIF_EVENT, payload) {
        log::error!("could not send ADIF file: {error}");
      }
    });
}

// opens in the system browser
fn open_link(app: &AppHandle, url: &str) {
  if let Err(error) = app.opener().open_url(url, None::<&str>) {
    log::error!("could not open {url}: {error}");
  }
}

fn item(app: &AppHandle, id: &str, text: &str, keys: Option<&str>) -> tauri::Result<MenuItem<Wry>> {
  MenuItem::with_id(app, id, text, true, keys)
}

// unchecked until the web app sends its state
fn check_item(app: &AppHandle, id: &str, text: &str) -> tauri::Result<CheckMenuItem<Wry>> {
  CheckMenuItem::with_id(app, id, text, true, false, None::<&str>)
}

// the on / off items in the View menu, on every platform
fn view_toggles(
  app: &AppHandle,
  items: &MenuItems,
) -> tauri::Result<Vec<Box<dyn IsMenuItem<Wry>>>> {
  Ok(vec![
    Box::new(items.show_summary.clone()),
    Box::new(PredefinedMenuItem::separator(app)?),
    Box::new(items.dark_mode.clone()),
  ])
}

// everything that acts on the map, the same on every platform except Share,
// as linux has no share sheet. The & is removed on mac
fn map_menu(app: &AppHandle, items: &MenuItems) -> tauri::Result<Submenu<Wry>> {
  let separator = PredefinedMenuItem::separator(app)?;
  let mut map_items: Vec<&dyn IsMenuItem<Wry>> = vec![
    &items.center_home,
    &separator,
    &items.grey_line,
    &items.grid_overlay,
    &items.distance_rings,
    &separator,
    &items.cq_alert,
    &separator,
  ];
  if cfg!(any(target_os = "macos", windows)) {
    map_items.push(&items.share_map_image);
  }
  map_items.extend([&items.copy_map_image as &dyn IsMenuItem<Wry>, &items.save_map_image]);
  Submenu::with_items(app, "&Map", true, &map_items)
}

// built in full, rather than from Menu::default, which names Hide and Quit
// after the bundle, has no Show All and lists Close Window twice
fn mac_menu(app: &AppHandle, items: &MenuItems) -> tauri::Result<Menu<Wry>> {
  let app_menu = Submenu::with_items(
    app,
    APP_NAME,
    true,
    &[
      &items.about,
      &PredefinedMenuItem::separator(app)?,
      &items.settings,
      &PredefinedMenuItem::separator(app)?,
      &PredefinedMenuItem::services(app, None)?,
      &PredefinedMenuItem::separator(app)?,
      &PredefinedMenuItem::hide(app, Some(&format!("Hide {APP_NAME}")))?,
      &PredefinedMenuItem::hide_others(app, None)?,
      &PredefinedMenuItem::show_all(app, None)?,
      &PredefinedMenuItem::separator(app)?,
      &PredefinedMenuItem::quit(app, Some(&format!("Quit {APP_NAME}")))?,
    ],
  )?;

  let file = Submenu::with_items(
    app,
    "File",
    true,
    &[
      &items.import_adif,
      &PredefinedMenuItem::separator(app)?,
      &PredefinedMenuItem::close_window(app, None)?,
    ],
  )?;

  // needed for copy and paste to work
  let edit = Submenu::with_items(
    app,
    "Edit",
    true,
    &[
      &PredefinedMenuItem::undo(app, None)?,
      &PredefinedMenuItem::redo(app, None)?,
      &PredefinedMenuItem::separator(app)?,
      &PredefinedMenuItem::cut(app, None)?,
      &PredefinedMenuItem::copy(app, None)?,
      &PredefinedMenuItem::paste(app, None)?,
      &PredefinedMenuItem::select_all(app, None)?,
    ],
  )?;

  let toggles = view_toggles(app, items)?;
  let separator = PredefinedMenuItem::separator(app)?;
  let fullscreen = PredefinedMenuItem::fullscreen(app, None)?;
  let mut view_items: Vec<&dyn IsMenuItem<Wry>> = vec![&items.dashboard, &separator];
  view_items.extend(toggles.iter().map(|item| item.as_ref()));
  view_items.extend([&separator as &dyn IsMenuItem<Wry>, &fullscreen]);
  let view = Submenu::with_items(app, "View", true, &view_items)?;

  let map = map_menu(app, items)?;
  let spots = spots_menu(app, items)?;

  // the ids let mac add its own items to these two
  let window = Submenu::with_id_and_items(
    app,
    WINDOW_SUBMENU_ID,
    "Window",
    true,
    &[
      &PredefinedMenuItem::minimize(app, None)?,
      &PredefinedMenuItem::maximize(app, None)?,
    ],
  )?;

  let help = Submenu::with_id_and_items(
    app,
    HELP_SUBMENU_ID,
    "Help",
    true,
    &[
      &item(app, HELP, &format!("{APP_NAME} Help"), None)?,
      &item(app, ISSUES, "Report an Issue", None)?,
    ],
  )?;

  // mac puts the app's own menus between View and Window
  Menu::with_items(
    app,
    &[&app_menu, &file, &edit, &view, &map, &spots, &window, &help],
  )
}

// windows and linux
fn window_menu_bar(app: &AppHandle, items: &MenuItems) -> tauri::Result<Menu<Wry>> {
  // windows calls it Exit, and already closes with Alt+F4. The built in quit
  // item doesn't work on linux, so both use our own
  let (quit_text, quit_keys) = if cfg!(windows) {
    ("E&xit", None)
  } else {
    ("&Quit", Some("Ctrl+Q"))
  };

  let file = Submenu::with_items(
    app,
    "&File",
    true,
    &[
      &items.import_adif,
      &PredefinedMenuItem::separator(app)?,
      &items.settings,
      &PredefinedMenuItem::separator(app)?,
      &item(app, QUIT, quit_text, quit_keys)?,
    ],
  )?;

  let toggles = view_toggles(app, items)?;
  let separator = PredefinedMenuItem::separator(app)?;
  let mut view_items: Vec<&dyn IsMenuItem<Wry>> = vec![&items.dashboard, &separator];
  view_items.extend(toggles.iter().map(|item| item.as_ref()));
  if let Some(fullscreen) = &items.fullscreen {
    view_items.extend([&separator as &dyn IsMenuItem<Wry>, fullscreen]);
  }
  let view = Submenu::with_items(app, "&View", true, &view_items)?;

  let map = map_menu(app, items)?;
  let spots = spots_menu(app, items)?;

  let help = Submenu::with_items(
    app,
    "&Help",
    true,
    &[
      &item(app, HELP, &format!("{APP_NAME} &Help"), None)?,
      &item(app, ISSUES, "&Report an Issue", None)?,
      &PredefinedMenuItem::separator(app)?,
      &items.about,
    ],
  )?;

  // the app's own menus go between View and Help
  Menu::with_items(app, &[&file, &view, &map, &spots, &help])
}

// the app's own data, the same on every platform: which kinds of spot are
// shown, then clearing them. The & is removed on mac
fn spots_menu(app: &AppHandle, items: &MenuItems) -> tauri::Result<Submenu<Wry>> {
  Submenu::with_items(
    app,
    "&Spots",
    true,
    &[
      &items.show_tx,
      &items.show_rx,
      &items.show_cq,
      &items.show_qsos,
      &PredefinedMenuItem::separator(app)?,
      &items.reset_session,
      &items.delete_qsos,
    ],
  )
}

// which items can be picked, and which are checked
#[tauri::command]
pub fn set_menu_state(items: State<MenuItems>, state: MenuState) -> tauri::Result<()> {
  items.dashboard.set_enabled(state.dashboard)?;
  items.settings.set_enabled(state.settings)?;
  items.about.set_enabled(state.about)?;
  items.import_adif.set_enabled(state.import_adif)?;
  items.reset_session.set_enabled(state.reset_session)?;
  items.delete_qsos.set_enabled(state.delete_qsos)?;
  items.share_map_image.set_enabled(state.share_map_image)?;
  items.copy_map_image.set_enabled(state.copy_map_image)?;
  items.save_map_image.set_enabled(state.save_map_image)?;
  items.center_home.set_enabled(state.center_home)?;

  for id in TOGGLES {
    if let (Some(item), Some(toggle)) = (items.check_item(id), state.toggle(id)) {
      item.set_checked(toggle.checked)?;
      item.set_enabled(toggle.enabled)?;
    }
  }

  if let Ok(mut saved) = items.state.lock() {
    *saved = state;
  }
  Ok(())
}
