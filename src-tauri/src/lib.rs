use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};

#[derive(Serialize, Deserialize, Debug, Clone)]
struct Todo {
    id: u32,
    text: String,
    done: bool,
    tag: String,
}

#[derive(Serialize, Deserialize, Debug, Clone, Default)]
struct TodoStore {
    todo_items: Vec<Todo>,
    current_id: u32,
}

fn todo_file(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let filename = if cfg!(debug_assertions) {
        "todos.dev.json"
    } else {
        "todos.json"
    };
    Ok(dir.join(filename))
}

fn save(app: &AppHandle, store: &TodoStore) -> Result<(), String> {
    let file = todo_file(app)?;
    let json = serde_json::to_string_pretty(&store).map_err(|e| e.to_string())?;
    std::fs::write(&file, &json).map_err(|e| e.to_string())?;
    Ok(())
}

fn load(app: &AppHandle) -> TodoStore {
    todo_file(app)
        .ok()
        .and_then(|path| fs::read_to_string(path).ok())
        .and_then(|json| serde_json::from_str(&json).ok())
        .unwrap_or_default()
}

#[tauri::command]
fn get_todo_items(state: State<'_, Mutex<TodoStore>>) -> Result<Vec<Todo>, String> {
    let store = state.lock().map_err(|e| e.to_string())?;
    Ok(store.todo_items.clone())
}

#[tauri::command]
fn create_todo_item(
    app: AppHandle,
    state: State<'_, Mutex<TodoStore>>,
    todo_text: String,
    tag: String,
) -> Result<Todo, String> {
    let todo_text_sanitized = todo_text.trim().to_string();
    let tag_sanitized = match tag.trim() {
        "" => "general".to_string(),
        trimmed => trimmed.to_string(),
    };

    if todo_text_sanitized.is_empty() {
        return Err("Todo item cannot be empty".into());
    }

    let mut store = state.lock().map_err(|e| e.to_string())?;
    store.current_id += 1;
    let todo = Todo {
        id: store.current_id,
        text: todo_text,
        done: false,
        tag: tag_sanitized.to_lowercase(),
    };

    store.todo_items.push(todo.clone());
    let _ = save(&app, &store)?;

    Ok(todo)
}

#[tauri::command]
fn edit_todo_item(
    app: AppHandle,
    state: State<'_, Mutex<TodoStore>>,
    new_todo: Todo
) -> Result<Todo, String> {
    let mut store = state.lock().map_err(|e| e.to_string())?;
    let index = store
        .todo_items
        .iter()
        .position(|x| x.id == new_todo.id)
        .ok_or_else(|| format!("Todo item {} not found", new_todo.id))?;
    store.todo_items[index] = new_todo;
    let _ = save(&app, &store);

    Ok(store.todo_items[index].clone())
}

#[tauri::command]
fn delete_todo_item(
    app: AppHandle,
    state: State<'_, Mutex<TodoStore>>,
    todo_id: u32,
) -> Result<Todo, String> {
    let mut store = state.lock().map_err(|e| e.to_string())?;
    let index = store
        .todo_items
        .iter()
        .position(|x| x.id == todo_id)
        .ok_or_else(|| format!("Todo item {} not found", todo_id))?;
    let removed = store.todo_items.remove(index);
    let _ = save(&app, &store);

    Ok(removed)
}

#[tauri::command]
fn update_todo_item_done_status(
    app: AppHandle,
    state: State<'_, Mutex<TodoStore>>,
    todo_id: u32,
) -> Result<Todo, String> {
    let mut store = state.lock().map_err(|e| e.to_string())?;
    let index = store
        .todo_items
        .iter()
        .position(|x| x.id == todo_id)
        .ok_or_else(|| format!("Todo item {} not found", todo_id))?;
    store.todo_items[index].done = !store.todo_items[index].done;
    let _ = save(&app, &store);
    let updated_item = store.todo_items[index].clone();

    Ok(updated_item)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let store = load(app.handle());
            app.manage(Mutex::new(store));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            create_todo_item,
            get_todo_items,
            delete_todo_item,
            update_todo_item_done_status,
            edit_todo_item,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
