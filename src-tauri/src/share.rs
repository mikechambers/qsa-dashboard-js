// Getting a picture of the map out of the app: sharing it with the system's
// share sheet (mac and windows), saving it to a file, or copying it to the
// clipboard. The web app takes the picture (see captureMap.js) and sends the
// PNG's bytes as the raw body of the call, so they don't have to go through
// JSON. Anything else comes in headers.
use std::path::{Path, PathBuf};

use tauri::ipc::{InvokeBody, Request};
use tauri::{AppHandle, Manager, WebviewWindow};
use tauri_plugin_clipboard_manager::ClipboardExt;
use tauri_plugin_dialog::DialogExt;

// the file name to suggest when saving, or to share the picture as
const FILE_NAME_HEADER: &str = "x-file-name";
// the line of text shared with the picture, and a title for it (windows shows
// it at the top of its share window). Percent encoded, as headers are ASCII
const SHARE_TEXT_HEADER: &str = "x-share-text";
const SHARE_TITLE_HEADER: &str = "x-share-title";
// where on the page the share button is, so the mac share sheet can point at
// it. In CSS pixels from the top left
const SHARE_X_HEADER: &str = "x-share-x";
const SHARE_Y_HEADER: &str = "x-share-y";

fn header<'a>(request: &'a Request<'_>, name: &str) -> Option<&'a str> {
  request.headers().get(name).and_then(|v| v.to_str().ok())
}

// undoes the web app's encodeURIComponent
fn percent_decode(text: &str) -> String {
  let bytes = text.as_bytes();
  let mut out = Vec::with_capacity(bytes.len());
  let mut i = 0;
  while i < bytes.len() {
    let hex = bytes
      .get(i + 1..i + 3)
      .and_then(|h| std::str::from_utf8(h).ok())
      .and_then(|h| u8::from_str_radix(h, 16).ok());
    match (bytes[i], hex) {
      (b'%', Some(byte)) => {
        out.push(byte);
        i += 3;
      }
      (byte, _) => {
        out.push(byte);
        i += 1;
      }
    }
  }
  String::from_utf8_lossy(&out).into_owned()
}

// the PNG sent as the call's body
fn png_bytes<'a>(request: &'a Request<'_>) -> Result<&'a [u8], String> {
  match request.body() {
    InvokeBody::Raw(bytes) => Ok(bytes),
    InvokeBody::Json(_) => Err("expected the image as raw bytes".into()),
  }
}

// asks where to save the picture, and saves it there. Returns the file's
// name, or None if the person cancelled
#[tauri::command]
pub async fn save_image(app: AppHandle, request: Request<'_>) -> Result<Option<String>, String> {
  let bytes = png_bytes(&request)?;
  let file_name = request
    .headers()
    .get(FILE_NAME_HEADER)
    .and_then(|v| v.to_str().ok())
    .unwrap_or("map.png");

  // blocking is fine here: async commands don't run on the main thread
  let Some(file) = app
    .dialog()
    .file()
    .set_title("Save Map Image")
    .set_file_name(file_name)
    .add_filter("PNG image", &["png"])
    .blocking_save_file()
  else {
    return Ok(None);
  };

  let path = file.into_path().map_err(|e| e.to_string())?;
  std::fs::write(&path, bytes).map_err(|e| {
    log::error!("could not save the map image to {}: {e}", path.display());
    e.to_string()
  })?;

  Ok(
    path
      .file_name()
      .map(|name| name.to_string_lossy().into_owned()),
  )
}

// puts the picture on the clipboard
#[tauri::command]
pub async fn copy_image(app: AppHandle, request: Request<'_>) -> Result<(), String> {
  let image = tauri::image::Image::from_bytes(png_bytes(&request)?).map_err(|e| e.to_string())?;

  app.clipboard().write_image(&image).map_err(|e| {
    log::error!("could not copy the map image: {e}");
    e.to_string()
  })
}

// the folder pictures are written to while they are shared. Emptied when the
// app starts (see clear_shared_images)
fn share_dir(app: &AppHandle) -> Result<PathBuf, String> {
  app
    .path()
    .app_cache_dir()
    .map(|dir| dir.join("share"))
    .map_err(|e| e.to_string())
}

// removes pictures left from sharing in an earlier run. The share sheet reads
// the file after share_image has returned, so they can't be removed then
pub fn clear_shared_images(app: &AppHandle) {
  let Ok(dir) = share_dir(app) else { return };
  match std::fs::remove_dir_all(&dir) {
    Err(error) if error.kind() != std::io::ErrorKind::NotFound => {
      log::error!("could not clear {}: {error}", dir.display());
    }
    _ => {}
  }
}

// opens the system's share sheet with the picture and a line of text
#[tauri::command]
pub async fn share_image(
  app: AppHandle,
  window: WebviewWindow,
  request: Request<'_>,
) -> Result<(), String> {
  let bytes = png_bytes(&request)?;
  let decoded = |name| {
    header(&request, name)
      .map(percent_decode)
      .unwrap_or_default()
  };
  let text = decoded(SHARE_TEXT_HEADER);
  let title = decoded(SHARE_TITLE_HEADER);
  let position = |name| header(&request, name).and_then(|v| v.parse::<f64>().ok());
  let anchor = position(SHARE_X_HEADER).zip(position(SHARE_Y_HEADER));

  // only a file name, never a path somewhere else
  let file_name = header(&request, FILE_NAME_HEADER)
    .and_then(|name| Path::new(name).file_name())
    .and_then(|name| name.to_str())
    .unwrap_or("map.png")
    .to_owned();

  let dir = share_dir(&app)?;
  std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
  let path = dir.join(file_name);
  std::fs::write(&path, bytes).map_err(|e| {
    log::error!("could not write {}: {e}", path.display());
    e.to_string()
  })?;

  show_share_sheet(window, path, text, title, anchor).await
}

// mac: the share sheet is a popover pointing at anchor (the middle of the
// window without one). Returns once it is open
#[cfg(target_os = "macos")]
async fn show_share_sheet(
  window: WebviewWindow,
  path: PathBuf,
  text: String,
  _title: String,
  anchor: Option<(f64, f64)>,
) -> Result<(), String> {
  use std::cell::RefCell;

  use objc2::AnyThread;
  use objc2::rc::Retained;
  use objc2::runtime::AnyObject;
  use objc2_app_kit::{NSSharingServicePicker, NSView};
  use objc2_foundation::{NSArray, NSPoint, NSRect, NSRectEdge, NSSize, NSString, NSURL};

  // the open share sheet. Kept until the next one, so it isn't freed while
  // it is on screen. Only touched on the main thread
  thread_local! {
    static PICKER: RefCell<Option<Retained<NSSharingServicePicker>>> = const { RefCell::new(None) };
  }

  window
    .with_webview(move |webview| {
      // the webview is a WKWebView, which is an NSView
      let view: &NSView = unsafe { &*(webview.inner() as *const NSView) };

      let url = NSURL::fileURLWithPath(&NSString::from_str(&path.to_string_lossy()));
      let mut items: Vec<Retained<AnyObject>> = vec![unsafe { Retained::cast_unchecked(url) }];
      if !text.is_empty() {
        items.push(unsafe { Retained::cast_unchecked(NSString::from_str(&text)) });
      }
      let items = NSArray::from_retained_slice(&items);
      let picker =
        unsafe { NSSharingServicePicker::initWithItems(NSSharingServicePicker::alloc(), &items) };

      let bounds = view.bounds();
      let (width, height) = (bounds.size.width, bounds.size.height);
      let (x, y) = anchor.unwrap_or((width / 2.0, height / 2.0));

      // a view's y goes up from the bottom, unless it is flipped. The anchor's
      // goes down from the top. Open below a point in the top half, and above
      // one in the bottom half, so the sheet stays on screen
      let flipped = view.isFlipped();
      let top_half = y < height / 2.0;
      let view_y = if flipped { y } else { height - y };
      let edge = match (top_half, flipped) {
        (true, true) | (false, false) => NSRectEdge::NSMaxYEdge,
        (true, false) | (false, true) => NSRectEdge::NSMinYEdge,
      };

      let rect = NSRect::new(NSPoint::new(x, view_y), NSSize::new(1.0, 1.0));
      picker.showRelativeToRect_ofView_preferredEdge(rect, view, edge);
      PICKER.with(|open| open.replace(Some(picker)));
    })
    .map_err(|e| e.to_string())
}

// windows: the system's share window. Returns once it has the picture.
//
// The share window asks for what to share (DataRequested) on the window's own
// thread, so everything is set up there, and nothing waits on that thread
#[cfg(windows)]
async fn show_share_sheet(
  window: WebviewWindow,
  path: PathBuf,
  text: String,
  title: String,
  _anchor: Option<(f64, f64)>,
) -> Result<(), String> {
  use std::sync::mpsc;
  use std::time::Duration;

  let (ready_tx, ready_rx) = mpsc::channel();
  let main_window = window.clone();
  window
    .run_on_main_thread(move || {
      let failed = ready_tx.clone();
      if let Err(error) = windows_share(&main_window, path, text, title, ready_tx) {
        let _ = failed.send(Err(error));
      }
    })
    .map_err(|e| e.to_string())?;

  tauri::async_runtime::spawn_blocking(move || {
    ready_rx
      .recv_timeout(Duration::from_secs(10))
      .unwrap_or_else(|_| Err("the share window didn't ask for the picture".into()))
  })
  .await
  .map_err(|e| e.to_string())?
}

// on the main thread: shows the share window for the file at path. Sends on
// ready once it has been given the picture, or why not
#[cfg(windows)]
fn windows_share(
  window: &WebviewWindow,
  path: PathBuf,
  text: String,
  title: String,
  ready: std::sync::mpsc::Sender<Result<(), String>>,
) -> Result<(), String> {
  use std::cell::RefCell;

  use windows::ApplicationModel::DataTransfer::{DataRequestedEventArgs, DataTransferManager};
  use windows::Foundation::TypedEventHandler;
  use windows::Storage::{IStorageItem, StorageFile};
  use windows::Win32::System::WinRT::RoGetActivationFactory;
  use windows::Win32::UI::Shell::IDataTransferManagerInterop;
  use windows::core::{HSTRING, Interface, Ref};
  use windows_collections::IIterable;

  // the handler for the last share, removed before the next is added so they
  // don't pile up. Only touched on the main thread
  thread_local! {
    static REGISTERED: RefCell<Option<(DataTransferManager, i64)>> = const { RefCell::new(None) };
  }

  let w = |e: windows::core::Error| e.to_string();

  let hwnd = window.hwnd().map_err(|e| e.to_string())?;
  let interop: IDataTransferManagerInterop = unsafe {
    RoGetActivationFactory(&HSTRING::from(
      "Windows.ApplicationModel.DataTransfer.DataTransferManager",
    ))
  }
  .map_err(w)?;
  let manager: DataTransferManager = unsafe { interop.GetForWindow(hwnd) }.map_err(w)?;

  let path = HSTRING::from(path.to_string_lossy().as_ref());
  let title = HSTRING::from(title.as_str());
  // windows wants a description too
  let description = if text.is_empty() {
    title.clone()
  } else {
    HSTRING::from(text.as_str())
  };
  let text = HSTRING::from(text.as_str());

  // called when the share window asks for what to share
  let handler = TypedEventHandler::<DataTransferManager, DataRequestedEventArgs>::new(
    move |_, args: Ref<'_, DataRequestedEventArgs>| {
      let Some(args) = args.as_ref() else {
        return Ok(());
      };

      let start = || -> windows::core::Result<()> {
        let request = args.Request()?;
        let data = request.Data()?;
        let properties = data.Properties()?;
        properties.SetTitle(&title)?;
        properties.SetDescription(&description)?;
        if !text.is_empty() {
          data.SetText(&text)?;
        }

        // finding the file takes a moment, and this thread mustn't wait for
        // it. The deferral tells the share window to wait instead
        let deferral = request.GetDeferral()?;
        let ready = ready.clone();
        StorageFile::GetFileFromPathAsync(&path)?.when(move |file| {
          let add = || -> windows::core::Result<()> {
            let items: IIterable<IStorageItem> = vec![Some(file?.cast::<IStorageItem>()?)].into();
            data.SetStorageItemsReadOnly(&items)
          };
          let result = add().map_err(|e| e.to_string());
          let _ = deferral.Complete();
          let _ = ready.send(result);
        })
      };

      if let Err(error) = start() {
        let _ = ready.send(Err(error.to_string()));
      }
      Ok(())
    },
  );

  REGISTERED.with(|registered| {
    if let Some((old_manager, token)) = registered.borrow_mut().take() {
      let _ = old_manager.RemoveDataRequested(token);
    }
  });
  let token = manager.DataRequested(&handler).map_err(w)?;
  REGISTERED.with(|registered| registered.replace(Some((manager, token))));

  unsafe { interop.ShowShareUIForWindow(hwnd) }.map_err(w)
}

// linux has no share sheet. The web app doesn't offer it there
#[cfg(not(any(target_os = "macos", windows)))]
async fn show_share_sheet(
  _window: WebviewWindow,
  _path: PathBuf,
  _text: String,
  _title: String,
  _anchor: Option<(f64, f64)>,
) -> Result<(), String> {
  Err("sharing isn't available on this system".into())
}

#[cfg(test)]
mod tests {
  use super::percent_decode;

  #[test]
  fn decodes_encode_uri_component() {
    assert_eq!(
      percent_decode("HA5WA%20heard%20W6MSH%20%C2%B7%2020m%20FT8"),
      "HA5WA heard W6MSH · 20m FT8"
    );
    assert_eq!(percent_decode("-3%20dB"), "-3 dB");
  }

  #[test]
  fn leaves_stray_percent_signs() {
    assert_eq!(percent_decode("100%"), "100%");
    assert_eq!(percent_decode("%zz"), "%zz");
  }
}
