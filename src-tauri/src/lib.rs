use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::State;

#[derive(Serialize, Deserialize, Debug, Clone)]
// @todo: support "tags" so i can tag by client/project for example
struct Todo {
    id: u32,
    text: String,
    done: bool,
}

#[derive(Serialize, Deserialize, Debug, Clone, Default)]
struct TodoStore {
    todo_items: Vec<Todo>,
    next_id: u32,
}

#[tauri::command]
fn get_todo_items(state: State<'_, Mutex<TodoStore>>) -> Result<Vec<Todo>, String> {
    let store = state.lock().map_err(|e| e.to_string())?;
    Ok(store.todo_items.clone())
}

#[tauri::command]
fn create_todo_item(
    state: State<'_, Mutex<TodoStore>>,
    todo_text: String
) -> Result<Todo, String> {
    let todo_text_sanitized = todo_text.trim().to_string();

    if todo_text_sanitized.is_empty() {
        return Err("Todo item cannot be empty".into());
    }

    let mut store = state.lock().map_err(|e| e.to_string())?;

    store.next_id += 1;
    let todo = Todo {
        id: store.next_id,
        text: todo_text,
        done: false,
    };

    store.todo_items.push(todo.clone());

    Ok(todo)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Mutex::new(TodoStore::default()))
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            create_todo_item,
            get_todo_items,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
