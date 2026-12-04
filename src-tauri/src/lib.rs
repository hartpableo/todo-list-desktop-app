use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Debug, Clone)]
// @todo: support "tags" so i can tag by client/project for example
struct Todo {
    id: i32,
    text: String,
    done: bool,
}

#[tauri::command]
fn create_todo_item(todo_text: String) -> Result<Todo, String> {
    let todo_text_sanitized = todo_text.trim().to_string();

    if todo_text_sanitized.is_empty() {
        return Err("Todo item cannot be empty".into());
    }

    Ok(Todo {
        id: 0,
        text: todo_text_sanitized,
        done: false,
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            create_todo_item
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
